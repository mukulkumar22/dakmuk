// Guest photo uploads for dakmuk.in/photos/
// Receives one file per request and stores it in R2 under <event>/<file>.
// Open only between OPEN_FROM and OPEN_UNTIL; outside that window an upload
// needs the TEST_KEY (so the two of us can test before the wedding).

const EVENTS = new Set([
  'arrival', 'haldi', 'tilak', 'sangeet', 'ghadoli', 'ghudchari', 'jaimala', 'pheras', 'other',
]);
const MAX_BYTES = 95 * 1024 * 1024; // Workers accept request bodies up to 100 MB on the free plan

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const testing = !!env.TEST_KEY && req.headers.get('x-test-key') === env.TEST_KEY;
    const open = isOpen(env) || testing;

    if (url.pathname === '/status' && req.method === 'GET') {
      const full = open && !!env.PHOTOS && (await storedBytes(env)) >= capBytes(env) - 50e6;
      return json({ open, full, testing: testing && !isOpen(env), opensAt: env.OPEN_FROM, closesAt: env.OPEN_UNTIL }, 200, cors);
    }

    if (url.pathname === '/upload' && req.method === 'PUT') {
      if (!open) return json({ error: 'closed' }, 403, cors);

      const size = Number(req.headers.get('content-length') || 0);
      if (!size) return json({ error: 'empty' }, 400, cors);
      if (size > MAX_BYTES) return json({ error: 'too_big' }, 413, cors);
      if (env.PHOTOS && (await storedBytes(env)) + size > capBytes(env)) return json({ error: 'full' }, 507, cors);

      const p = url.searchParams;
      const event = EVENTS.has(p.get('event')) ? p.get('event') : 'other';
      const id = clean(p.get('id'), 40) || crypto.randomUUID();
      const name = clean(p.get('name'), 40) || 'guest';
      const ext = (clean(p.get('ext'), 5) || 'bin').toLowerCase();
      const taken = clean(p.get('taken'), 20); // e.g. 20260220-1432
      const key = `${testing && !isOpen(env) ? 'test/' : ''}${event}/${taken || 'undated'}_${name}_${id}.${ext}`;

      // The same id sent twice (a retry after a lost reply) lands on the same name, so no duplicates.
      const meta = {
        guest: p.get('name') || '',
        original: (p.get('filename') || '').slice(0, 120),
        taken: taken || '',
        source: p.get('src') || '',
      };
      const type = req.headers.get('content-type') || 'application/octet-stream';
      const stored = env.PHOTOS
        ? (await env.PHOTOS.put(key, req.body, { httpMetadata: { contentType: type }, customMetadata: meta }), 'ok')
        : await b2Put(env, key, req.body, size, type, meta);
      if (stored === 'full') return json({ error: 'full' }, 507, cors);
      if (stored !== 'ok') return json({ error: 'storage_busy' }, 503, cors); // the page retries
      if (usage) usage.bytes += size;
      return json({ ok: true, key }, 200, cors);
    }

    return json({ error: 'not_found' }, 404, cors);
  },
};

// ── Backblaze B2 ──
// Secrets B2_KEY_ID and B2_APP_KEY: an application key limited to the one bucket, read and write.
// Without a card on file B2 refuses uploads once the free 10 GB is used, so there's never a bill.
let b2auth = null;
async function b2Auth(env, fresh) {
  if (b2auth && !fresh && Date.now() - b2auth.at < 20 * 3600e3) return b2auth;
  const r = await fetch('https://api.backblazeb2.com/b2api/v3/b2_authorize_account', {
    headers: { authorization: 'Basic ' + btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`) },
  });
  if (!r.ok) throw new Error('b2 auth ' + r.status);
  const a = await r.json();
  const api = a.apiInfo.storageApi;
  b2auth = { at: Date.now(), token: a.authorizationToken, apiUrl: api.apiUrl, bucketId: env.B2_BUCKET_ID || api.bucketId };
  return b2auth;
}

async function b2Put(env, key, body, size, type, meta) {
  try {
    let auth = await b2Auth(env);
    let u = await fetch(`${auth.apiUrl}/b2api/v3/b2_get_upload_url?bucketId=${auth.bucketId}`, { headers: { authorization: auth.token } });
    if (u.status === 401) {
      auth = await b2Auth(env, true);
      u = await fetch(`${auth.apiUrl}/b2api/v3/b2_get_upload_url?bucketId=${auth.bucketId}`, { headers: { authorization: auth.token } });
    }
    if (!u.ok) return 'busy';
    const { uploadUrl, authorizationToken } = await u.json();
    const headers = {
      authorization: authorizationToken,
      'x-bz-file-name': key.split('/').map(encodeURIComponent).join('/'),
      'content-type': type,
      'content-length': String(size),
      'x-bz-content-sha1': 'do_not_verify',
    };
    for (const [k, v] of Object.entries(meta)) if (v) headers['x-bz-info-' + k] = encodeURIComponent(v);
    let stream = body;
    if (typeof FixedLengthStream !== 'undefined') { // send with a length, not chunked, as B2 requires
      const fixed = new FixedLengthStream(size);
      body.pipeTo(fixed.writable);
      stream = fixed.readable;
    }
    const r = await fetch(uploadUrl, { method: 'POST', headers, body: stream });
    if (r.ok) return 'ok';
    const err = await r.json().catch(() => ({}));
    if (r.status === 403 && /cap/.test(err.code || '')) return 'full';
    return 'busy';
  } catch (_) {
    return 'busy';
  }
}

// Hard budget: never store more than MAX_TOTAL_GB (default 9.5), so R2 stays inside its free 10 GB.
// The total comes from listing the bucket, remembered for a minute in this Worker instance.
let usage = null;
const capBytes = (env) => Number(env.MAX_TOTAL_GB || 9.5) * 1e9;
async function storedBytes(env) {
  if (usage && Date.now() - usage.at < 60000) return usage.bytes;
  let bytes = 0, cursor;
  do {
    const page = await env.PHOTOS.list({ cursor, limit: 1000 });
    for (const o of page.objects) bytes += o.size;
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  usage = { bytes, at: Date.now() };
  return bytes;
}

function isOpen(env) {
  const now = Date.now();
  const from = Date.parse(env.OPEN_FROM || '');
  const until = Date.parse(env.OPEN_UNTIL || '');
  return !Number.isNaN(from) && !Number.isNaN(until) && now >= from && now <= until;
}

// Keep letters (any script), digits and dashes, so names in Hindi survive.
function clean(s, max) {
  return (s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, max);
}

function corsHeaders(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim());
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'access-control-allow-origin': ok ? origin : allowed[0] || '',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
    'access-control-allow-headers': 'content-type, x-test-key',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });
}

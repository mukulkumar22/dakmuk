// The real décor, hanging over each event: marigold strings and clay bells (Haldi), a canopy of fairy
// lights that comes on as night falls (Sangeet), ivory flowers (Jaimala), crystal and brass (Pheras).
// Everything is drawn here in the paintings' ink-and-wash style. Strings sway with the scroll, and
// part when a finger or mouse brushes past. With reduced motion they are drawn once and hang still.
//   <canvas class="hanging" data-hang="marigold"></canvas>   inside a .beat
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 2), TAU = Math.PI * 2, INK = '#5a3216';
  let seed = 7;
  const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // ── Little painted things, drawn once each and then stamped ──
  function sprite(size, draw) {
    const c = document.createElement('canvas'), s = 3; c.width = c.height = size * s;
    const g = c.getContext('2d'); g.scale(s, s); g.translate(size / 2, size / 2); g.lineJoin = g.lineCap = 'round';
    draw(g); c.size = size; return c;
  }
  function ruffle(g, r, n, depth, turn) {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * TAU, b = a + TAU / n, m = (a + b) / 2, d = r * (1 + depth);
      if (!i) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      g.quadraticCurveTo(Math.cos(m) * d * 1.12, Math.sin(m) * d * 1.12, Math.cos(b) * r, Math.sin(b) * r);
    }
    g.closePath();
  }
  const marigold = function (dark, mid, light) {
    return sprite(24, function (g) {
      [[8.4, 13, dark], [6.4, 11, mid], [4.2, 9, light], [2, 6, mid]].forEach(function (l, i) {
        ruffle(g, l[0], l[1], .16, i * .5); g.fillStyle = l[2]; g.fill();
        g.strokeStyle = INK; g.globalAlpha = i ? .35 : .85; g.lineWidth = i ? .45 : .7; g.stroke(); g.globalAlpha = 1;
      });
    });
  };
  function leafShape(g, len, w, fill) {
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, len * .4, 0, len); g.quadraticCurveTo(-w, len * .4, 0, 0);
    g.fillStyle = fill; g.fill(); g.strokeStyle = '#33471f'; g.lineWidth = .6; g.stroke();
    g.beginPath(); g.moveTo(0, 1); g.lineTo(0, len * .8); g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1;
  }
  const leaf = function (fill) { return sprite(44, function (g) { leafShape(g, 20, 6.5, fill); }); };
  const bell = function (a, b, c, edge) {
    return sprite(34, function (g) {
      g.beginPath(); g.arc(0, 11.5, 2.1, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = edge; g.lineWidth = .7; g.stroke();
      g.beginPath(); g.moveTo(-2.4, -9); g.bezierCurveTo(-6, -7, -5, 3, -8.6, 9); g.quadraticCurveTo(0, 12, 8.6, 9);
      g.bezierCurveTo(5, 3, 6, -7, 2.4, -9); g.closePath();
      const f = g.createLinearGradient(-8, 0, 8, 0); f.addColorStop(0, a); f.addColorStop(.35, b); f.addColorStop(1, c);
      g.fillStyle = f; g.fill(); g.lineWidth = .8; g.stroke();
      g.beginPath(); g.moveTo(-6.6, 5.4); g.quadraticCurveTo(0, 8, 6.6, 5.4); g.globalAlpha = .55; g.stroke();
    });
  };
  const jasmine = sprite(26, function (g) {
    for (let i = 0; i < 6; i++) {
      g.save(); g.rotate(i / 6 * TAU); g.beginPath(); g.ellipse(0, -5.4, 3.3, 5, 0, 0, TAU);
      const f = g.createLinearGradient(0, -10, 0, 0); f.addColorStop(0, '#fffdf6'); f.addColorStop(1, '#efe0bf');
      g.fillStyle = f; g.fill(); g.strokeStyle = '#8a6a42'; g.lineWidth = .55; g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(0, 0, 2.3, 0, TAU); g.fillStyle = '#d9a436'; g.fill(); g.stroke();
  });
  const bud = sprite(14, function (g) {
    g.beginPath(); g.ellipse(0, 0, 2.7, 3.8, 0, 0, TAU); g.fillStyle = '#fff9ea'; g.fill(); g.strokeStyle = '#8a6a42'; g.lineWidth = .5; g.stroke();
  });
  const crystal = function (h, w) {
    return sprite(h * 2 + 6, function (g) {
      const P = [[0, -h], [w, -h * .25], [0, h], [-w, -h * .25]];
      const face = function (p, c) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); g.fillStyle = c; g.fill(); };
      face([P[0], P[1], [0, -h * .1]], 'rgba(255,246,222,.95)'); face([P[0], P[3], [0, -h * .1]], 'rgba(255,255,255,.98)');
      face([P[3], P[2], [0, -h * .1]], 'rgba(244,214,170,.85)'); face([P[1], P[2], [0, -h * .1]], 'rgba(214,160,130,.8)');
      face(P, 'rgba(0,0,0,0)'); g.strokeStyle = 'rgba(255,240,205,.9)'; g.lineWidth = .6; g.stroke();
    });
  };
  const glow = sprite(26, function (g) {
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 12);
    f.addColorStop(0, 'rgba(255,253,240,1)'); f.addColorStop(.13, 'rgba(255,240,195,.95)'); f.addColorStop(.3, 'rgba(255,205,110,.32)'); f.addColorStop(1, 'rgba(255,180,80,0)');
    g.fillStyle = f; g.fillRect(-13, -13, 26, 26);
  });
  const art = {
    orange: marigold('#d96a12', '#f08a1d', '#f9ab36'), yellow: marigold('#e39a12', '#f7bb27', '#ffd860'), peach: marigold('#e58a5b', '#f6ab7d', '#fcd0ab'),
    leaf: leaf('#6d8f3c'), leaf2: leaf('#4f7434'), sage: leaf('#8a9f68'),
    clay: bell('#a9552e', '#dd8d5c', '#a04d28', '#5a2a14'), brass: bell('#a87722', '#ffe39a', '#a06a1a', '#5b3a0d'),
    jasmine: jasmine, bud: bud, drop: crystal(10, 4.6), bead: crystal(4, 3)
  };

  // ── What each string carries: [what, how far below the last thing] ──
  const strings = {
    marigold: { cord: '#6f8440', gap: 23, long: 74, short: 26, load: function (len, i) {
      const out = [], pick = ['orange', 'yellow', 'orange', 'peach', 'yellow']; let y = 16 + rnd() * 8, k = i;
      while (y < len - 14) { out.push([pick[k++ % 5], y, .82 + rnd() * .22]); y += k % 3 ? 14.5 : 24; }
      out.push(i % 2 ? ['clay', len + 4, .92] : ['leaf', len - 4, .8]); return out; } },
    ivory: { cord: '#a08a55', gap: 25, long: 205, short: 34, load: function (len, i) {
      const out = []; let y = 14 + rnd() * 10, k = i;
      while (y < len - 8) { if (k % 3 === 0) { out.push(['sage', y, .62, .8], ['sage', y, .62, -.8], ['jasmine', y, .88]); y += 16; } else { out.push(['bud', y, .95]); y += 9; } k++; }
      out.push(['jasmine', len, .72]); return out; } },
    crystal: { cord: 'rgba(246,220,150,.75)', gap: 19, long: 235, short: 30, load: function (len, i) {
      const out = []; let y = 12 + rnd() * 8;
      while (y < len - 14) { out.push(['bead', y, .9]); y += 10.5; }
      out.push(i % 3 === 1 ? ['brass', len + 6, .82] : ['drop', len + 2, 1]); return out; } }
  };

  const hangings = [].map.call(document.querySelectorAll('canvas.hanging'), function (cv) {
    const h = { cv: cv, g: cv.getContext('2d'), kind: cv.dataset.hang, on: false, items: [], lit: still ? 1 : 0 };
    h.build = function () {
      h.w = cv.clientWidth; h.h = cv.clientHeight; if (!h.w) return;
      cv.width = h.w * DPR; cv.height = h.h * DPR; seed = 7 + h.kind.length * 31; h.items = [];
      if (h.kind === 'lights') {
        for (let i = 0; i < 15; i++) {   // strands fan out from the top of the tent
          const a = Math.PI * (-.1 + 1.2 * i / 14), ex = h.w / 2 + Math.cos(a) * h.w * .6, ey = 74 + Math.sin(a) * 62;
          const n = Math.max(7, Math.round(Math.hypot(ex - h.w / 2, ey - 14) / 11)), b = [];
          for (let k = 1; k <= n; k++) b.push([k / n, rnd() * TAU, .55 + rnd() * .5]);
          h.items.push({ ex: ex, ey: ey, sag: 16 + rnd() * 9, bulbs: b });
        }
        return;
      }
      const s = strings[h.kind], n = Math.floor(h.w / s.gap);
      for (let i = 0; i <= n; i++) {
        const x = (h.w - n * s.gap) / 2 + i * s.gap, off = Math.abs(x / h.w - .5) * 2;
        if (h.kind === 'crystal' && off < .5) continue;   // the mandap's crystal hangs at the sides only
        const len = s.short + (s.long - s.short) * Math.pow(off, 2.6) * (.86 + rnd() * .2) + rnd() * 16;
        h.items.push({ x: x, y: rope(h, x), len: len, load: s.load(len, i), a: 0, v: 0, p: rnd() * TAU, soft: .75 + rnd() * .5 });
      }
    };
    return h;
  });
  // The rope everything is tied to dips three times across the page
  function rope(h, x) { return 23 + 11 * Math.abs(Math.sin(x / h.w * Math.PI * 3)); }

  function drawStrings(h, t) {
    const g = h.g, s = strings[h.kind];
    g.lineCap = 'round'; g.strokeStyle = s.cord; g.lineWidth = 1;
    h.items.forEach(function (st) {
      const at = function (d) { const q = st.a * (.55 + .45 * d / st.len); return [st.x + Math.sin(q) * d, st.y + Math.cos(q) * d]; };
      const m = at(st.len * .5), e = at(st.len);
      g.beginPath(); g.moveTo(st.x, st.y); g.quadraticCurveTo(2 * m[0] - (st.x + e[0]) / 2, 2 * m[1] - (st.y + e[1]) / 2, e[0], e[1]); g.stroke();
      st.load.forEach(function (o, i) {
        const p = at(o[1]), im = art[o[0]], z = im.size * o[2];
        g.save(); g.translate(p[0], p[1]); g.rotate(-st.a * 1.2 + (o[3] || 0));
        g.drawImage(im, -z / 2, -z / 2, z, z); g.restore();
        if (h.kind === 'crystal') {   // now and then a facet catches the fire
          const f = still ? (i % 5 ? 0 : .6) : Math.pow(Math.max(0, Math.sin(t * .0013 + st.p * 3 + i * 1.9 + st.a * 9)), 14);
          if (f > .05) { g.globalAlpha = f; g.drawImage(glow, p[0] - 9, p[1] - 9, 18, 18); g.globalAlpha = 1; }
        }
      });
    });
    // the rope itself, dressed the way each event is
    g.strokeStyle = h.kind === 'marigold' ? '#8b6b3a' : h.kind === 'ivory' ? '#b08d46' : '#d9ae55'; g.lineWidth = 1.6;
    g.beginPath(); for (let x = 0; x <= h.w + 4; x += 4) g[x ? 'lineTo' : 'moveTo'](x, rope(h, x)); g.stroke();
    if (h.kind === 'crystal') return;
    const leaves = h.kind === 'marigold' ? ['leaf', 'leaf2'] : ['sage', 'sage'];
    for (let x = 3, i = 0; x < h.w; x += 8.5, i++) {
      const im = art[leaves[i % 2]], z = im.size * (.62 + (i * 7 % 5) * .05);
      g.save(); g.translate(x, rope(h, x)); g.rotate(Math.sin(i * 2.3) * .55 + (still ? 0 : Math.sin(t * .0011 + i * .7) * .05)); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore();
    }
    for (let k = 0; k <= 3; k++) {   // a cluster where the rope is tied up
      const x = Math.min(h.w - 8, Math.max(8, h.w * k / 3)), c = h.kind === 'marigold' ? ['orange', 'yellow', 'peach'] : ['jasmine', 'jasmine', 'jasmine'];
      [[-9, 6], [9, 7], [0, 10]].forEach(function (o, i) { const im = art[c[i]], z = im.size * 1.02; g.drawImage(im, x + o[0] - z / 2, o[1] + 16 - z / 2, z, z); });
    }
  }
  function drawLights(h, t) {
    const g = h.g, cx = h.w / 2, cy = 14;
    h.items.forEach(function (st, si) {
      const sway = still ? 0 : Math.sin(t * .0007 + si) * 1.6, mx = (cx + st.ex) / 2, my = (cy + st.ey) / 2 + st.sag + sway;
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(40,24,48,.5)'; g.lineWidth = .7;
      g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, st.ex, st.ey); g.stroke();
      g.globalCompositeOperation = 'lighter';
      st.bulbs.forEach(function (b) {
        const u = b[0], v = 1 - u, x = v * v * cx + 2 * u * v * mx + u * u * st.ex, y = v * v * cy + 2 * u * v * my + u * u * st.ey;
        const on = Math.min(1, Math.max(0, (h.lit * 1.25 - u) / .22)), tw = still ? 1 : .78 + .22 * Math.sin(t * .0022 + b[1]);
        if (!on) return;
        const z = 21 * b[2]; g.globalAlpha = on * tw; g.drawImage(glow, x - z / 2, y - z / 2, z, z);
      });
      g.globalAlpha = 1;
    });
    const z = 46 * h.lit; g.globalAlpha = h.lit; g.drawImage(glow, cx - z / 2, cy - z / 2, z, z); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function draw(h, t) {
    if (!h.w) return;
    h.g.setTransform(DPR, 0, 0, DPR, 0, 0); h.g.clearRect(0, 0, h.w, h.h);
    (h.kind === 'lights' ? drawLights : drawStrings)(h, t);
  }

  let lastY = scrollY, push = 0, raf = 0, lastT = 0, touch = null;
  function frame(t) {
    const dt = Math.min(32, t - lastT || 16) / 16.7; lastT = t;
    const dy = scrollY - lastY; lastY = scrollY; push += (Math.max(-60, Math.min(60, dy)) - push) * .25;
    let any = false;
    hangings.forEach(function (h) {
      if (!h.on) return; any = true;
      const box = h.cv.getBoundingClientRect();
      if (h.kind === 'lights') {   // night falls, lights come on
        const want = Math.min(1, Math.max(0, (innerHeight * .8 - box.top) / (innerHeight * .4))); h.lit += (want - h.lit) * .08 * dt;
      } else h.items.forEach(function (s) {
        let f = -s.a * .011 * s.soft + Math.sin(t * .0009 + s.x * .012) * .00035 + push * .00006 * Math.sin(s.p + s.x * .02);
        if (touch) { const tx = touch.x - box.left - s.x, ty = touch.y - box.top - s.y; if (Math.abs(tx) < 26 && ty > 0 && ty < s.len + 20) f += Math.max(-.02, Math.min(.02, touch.vx * .0016)); }
        s.v = (s.v + f * dt) * Math.pow(.972, dt); s.a = Math.max(-.6, Math.min(.6, s.a + s.v * dt));
      });
      draw(h, t);
    });
    if (touch) touch.vx *= .8;
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (!raf && !still) { lastY = scrollY; lastT = 0; raf = requestAnimationFrame(frame); } }

  hangings.forEach(function (h) { h.build(); draw(h, 0); });
  addEventListener('resize', function () { hangings.forEach(function (h) { if (h.cv.clientWidth !== h.w) { h.build(); draw(h, 0); } }); });
  if (still) return;
  addEventListener('pointermove', function (e) { touch = { x: e.clientX, y: e.clientY, vx: touch ? e.clientX - touch.x : 0 }; }, { passive: true });
  addEventListener('pointerleave', function () { touch = null; });
  const io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { hangings.find(function (h) { return h.cv === e.target; }).on = e.isIntersecting; }); start();
  }, { rootMargin: '80px' });
  hangings.forEach(function (h) { io.observe(h.cv); });
})();

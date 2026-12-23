// Between the Sangeet's night and the wedding morning, the sun comes up behind Orchha's chhatris.
// The skyline is cut from the main page painting (prototype/hero/skyline.py). It starts as a dark
// outline and warms as the guest scrolls; the river below carries the light into day two's sky.
//   <canvas class="daybreak" data-daybreak aria-hidden="true"></canvas>   between the two days
(function () {
  const c = document.querySelector('[data-daybreak]');
  if (!c) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const g = c.getContext('2d'), DPR = Math.min(devicePixelRatio || 1, 2), TAU = Math.PI * 2;
  const night = document.createElement('canvas'), pool = document.createElement('canvas'), pic = new Image();
  let W = 0, H = 0, ready = false, p = still ? 1 : 0, seen = false, raf = 0;
  const clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  const ease = function (x) { x = clamp(x); return x * x * (3 - 2 * x); };

  function size() {
    W = c.clientWidth; H = c.clientHeight;
    c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
  }
  // How far the sun is up: 0 as the skyline comes into view, 1 once it is around mid-screen
  function goal() {
    const r = c.getBoundingClientRect(), water = r.top + H * .76;
    return clamp((innerHeight * .98 - water) / (innerHeight * .46));
  }

  const birds = [[.47, .30, 1, 0], [.53, .25, .8, 1.3], [.58, .31, .7, 2.4], [.40, .22, .62, 3.4], [.66, .20, .55, 4.6]];
  function bird(x, y, s, flap) {
    const w = 6.5 * s, up = 3.4 * s * flap;
    g.beginPath(); g.moveTo(x - w, y - up);
    g.quadraticCurveTo(x - w * .45, y - up * .9 - 1.4 * s, x, y);
    g.quadraticCurveTo(x + w * .45, y - up * .9 - 1.4 * s, x + w, y - up);
    g.stroke();
  }

  function draw(t) {
    const w = W + 6, sh = w * pic.height / pic.width, water = Math.round(H * .76), top = water - sh;
    const rise = ease(p), sx = W * .315, r = W * .062;
    const wall = top + sh * .75, sy = wall + r * 1.1 - rise * (sh * .5 + r * .6);   // clears the wall, stays below the spires
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);

    // Light spreading through the sky from where the sun is
    let k = g.createRadialGradient(sx, sy, 0, sx, sy, W * (.3 + .26 * rise));
    k.addColorStop(0, 'rgba(255,236,170,' + (.35 + .6 * rise) + ')');
    k.addColorStop(.35, 'rgba(255,204,136,' + (.15 + .25 * rise) + ')');
    k.addColorStop(1, 'rgba(255,170,130,0)');
    g.fillStyle = k; g.fillRect(0, 0, W, water);
    // The sun: a painted disc with a slightly deeper rim, like a drop of watercolour
    k = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    k.addColorStop(0, '#fff0b8'); k.addColorStop(.72, '#ffe08e'); k.addColorStop(.88, '#fdca74'); k.addColorStop(1, 'rgba(252,186,100,0)');
    g.fillStyle = k; g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fill();

    // Birds lift off from behind the spires
    const fly = ease((p - .25) / .75);
    if (fly > 0) {
      g.strokeStyle = '#4a2b3f'; g.lineWidth = 1.25; g.lineCap = 'round'; g.globalAlpha = fly * .85;
      birds.forEach(function (b) {
        const s = t / 1000 + b[3];
        bird(W * (b[0] - .1 * (1 - fly)) + Math.sin(s * .35) * 5, H * (b[1] + .16 * (1 - fly)) + Math.sin(s * .6) * 2.5, b[2] * W / 390, still ? .8 : Math.sin(s * 5.2) * .6 + .4);
      });
      g.globalAlpha = 1;
    }

    // Skyline: the dark outline, with the painting warming through it
    const city = function () {
      g.globalAlpha = 1; g.drawImage(night, -3, top, w, sh);
      g.globalAlpha = rise * .62; g.drawImage(pic, -3, top, w, sh); g.globalAlpha = 1;
    };
    city();

    // The river: the skyline upside down, broken into drifting slices
    const deep = H - water;
    g.save(); g.beginPath(); g.rect(0, water, W, deep); g.clip();
    // Reflected through a small canvas, so it comes out soft like wet paint
    const mh = Math.ceil(deep), mw = Math.round(W * .6);
    if (pool.width !== mw || pool.height !== mh) { pool.width = mw; pool.height = mh; }
    const q = pool.getContext('2d'); q.clearRect(0, 0, mw, mh);
    q.save(); q.translate(0, mh); q.scale(1, -1);
    q.drawImage(c, 0, Math.round((water - deep * 2.2) * DPR), c.width, Math.round(deep * 2.2 * DPR), 0, 0, mw, mh);
    q.restore();
    k = g.createLinearGradient(0, water, 0, H);
    k.addColorStop(0, 'rgba(232,158,124,.75)'); k.addColorStop(.6, 'rgba(244,200,150,.45)'); k.addColorStop(1, 'rgba(244,214,170,0)');
    g.fillStyle = k; g.fillRect(0, water, W, deep);
    for (let y = 0; y < deep; y++) {
      const off = Math.sin(y * .34 + t / 800) * (.3 + y * .028) + Math.sin(y * .13 - t / 1300) * y * .03;
      g.globalAlpha = .6 * (1 - y / deep);
      g.drawImage(pool, 0, y, mw, 1, off - 4, water + y, W + 8, 1);
    }
    // The sun's path on the water
    g.globalAlpha = 1; g.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const y = water + 4 + i * deep * .062, len = (7 + (i * 37 % 11)) * W / 390 * (1 + i * .05);
      const x = sx + Math.sin(i * 2.4 + t / 900) * (2 + i * .7);
      g.strokeStyle = 'rgba(255,226,150,' + rise * .8 * (1 - i / 14) + ')'; g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(x - len, y); g.lineTo(x + len, y); g.stroke();
    }
    g.restore();
    // The far bank's edge, then the water thins out into the morning
    g.fillStyle = 'rgba(58,32,56,.35)'; g.fillRect(0, water - .5, W, 1.2);
    g.globalCompositeOperation = 'destination-out';
    k = g.createLinearGradient(0, water + deep * .35, 0, H);
    k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(1, '#000');
    g.fillStyle = k; g.fillRect(0, water + deep * .35, W, H); 
    k = g.createLinearGradient(0, 0, 0, H * .2);              // no hard top edge to the glow
    k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k; g.fillRect(0, 0, W, H * .2);
    g.globalCompositeOperation = 'source-over';
  }

  function frame(t) {
    raf = 0;
    const to = goal(); p += (to - p) * .14; if (Math.abs(to - p) < .002) p = to;
    draw(t);
    if (seen) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!ready) return; if (still) draw(0); else if (seen && !raf) raf = requestAnimationFrame(frame); }

  pic.onload = function () {
    night.width = pic.width; night.height = pic.height;
    const n = night.getContext('2d');
    n.drawImage(pic, 0, 0); n.globalCompositeOperation = 'source-atop';
    n.fillStyle = 'rgba(52,28,58,.8)'; n.fillRect(0, 0, night.width, night.height);
    ready = true; size(); if (!still) p = goal(); wake();
  };
  // Fetch the skyline only when the guest is getting near it
  new IntersectionObserver(function (e, o) {
    if (e[e.length - 1].isIntersecting) { pic.src = '/assets/img/skyline.webp'; o.disconnect(); }
  }, { rootMargin: '1500px' }).observe(c);
  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(c);
  addEventListener('resize', function () { if (ready && (c.clientWidth !== W || c.clientHeight !== H)) { size(); if (still) draw(0); } });
})();

// Apple / Outlook calendar file for the wedding weekend
const icsBtn = document.getElementById('ics-btn');
if (icsBtn) {
  icsBtn.addEventListener('click', function () {
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
      'DTSTART;VALUE=DATE:20270220',
      'DTEND;VALUE=DATE:20270222',
      'SUMMARY:' + (document.documentElement.lang === 'hi' ? 'Mukul & Daksha' : 'Daksha & Mukul') + '\'s Wedding',
      'DESCRIPTION:Daksha & Mukul and their families invite you to their wedding. Schedule at dakmuk.in',
      'LOCATION:Amar Mahal\\, Orchha\\, Madhya Pradesh',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'daksha-mukul-wedding.ics';
    a.click();
  });
}

// Days to go, on the schedule page
const countdown = document.getElementById('countdown');
if (countdown) {
  const days = Math.ceil((new Date('2027-02-20T00:00:00+05:30') - new Date()) / 86400000);
  if (days > 0) {
    countdown.textContent = document.documentElement.lang === 'hi' ? days + ' दिन बाकी' : days + (days === 1 ? ' day to go' : ' days to go');
  }
}

// Invite: the two names take turns to lead. Every few seconds they trade places,
// circling the "&" clockwise the way the couple circles the fire in the pheras.
// Tapping the names trades them straight away.
const turns = document.querySelector('.names[data-turns]');
if (turns && turns.animate) {
  const amp = turns.querySelector('.amp');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  const trade = function () {
    if (busy || document.hidden || turns.getBoundingClientRect().bottom < 0) return;
    // Hold still while seen through the haveli arch: the invite is scaled there, and the names should read
    const arch = document.querySelector('.doors .gate');
    if (arch && arch.style.visibility !== 'hidden') return;
    const pair = turns.querySelectorAll('.nm');
    const a = pair[0], b = pair[1];
    const from = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    const afterA = a.nextSibling;
    turns.insertBefore(a, b.nextSibling);
    turns.insertBefore(b, afterA);
    const to = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    busy = true;
    const ms = calm ? 700 : 1800;
    [a, b].forEach(function (el, i) {
      if (calm) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); return; }
      // Start where the name used to be and travel to its new place along a clockwise arc
      const sx = from[i].left - to[i].left, sy = from[i].top - to[i].top;
      const dist = Math.hypot(sx, sy) || 1;
      const lift = Math.min(dist * 0.32, 44) * 2;
      const cx = sx / 2 + (-sy / dist) * lift, cy = sy / 2 + (sx / dist) * lift;
      const depth = i === 0 ? 0.07 : -0.09;
      const frames = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map(function (t) {
        const u = 1 - t, swell = Math.sin(Math.PI * t);
        return {
          offset: t,
          transform: 'translate(' + (u * u * sx + 2 * u * t * cx).toFixed(1) + 'px,' + (u * u * sy + 2 * u * t * cy).toFixed(1) + 'px) scale(' + (1 + depth * swell).toFixed(3) + ')',
          opacity: i === 0 ? 1 : 1 - 0.3 * swell
        };
      });
      el.animate(frames, { duration: ms, easing: 'cubic-bezier(.5,0,.2,1)' });
    });
    if (amp && !calm) {
      amp.animate([
        { transform: 'scale(1)', textShadow: '0 0 0 rgba(255,205,150,0)' },
        { transform: 'scale(1.2)', textShadow: '0 0 22px rgba(255,205,150,.95)' },
        { transform: 'scale(1)', textShadow: '0 0 0 rgba(255,205,150,0)' }
      ], { duration: ms, easing: 'ease-in-out' });
    }
    setTimeout(function () { busy = false; }, ms + 60);
  };
  setTimeout(function () { trade(); setInterval(trade, 6500); }, 2600);
  turns.addEventListener('click', trade);
}

// Schedule: reveal each day's heading and each event as it scrolls into view
const flowBits = document.querySelectorAll('.flow-date, .beat');
if (flowBits.length) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        // A clipped date reads as invisible, so its day label (just above) triggers it
        const el = e.target.classList.contains('day-label') ? e.target.nextElementSibling : e.target;
        el.classList.add('seen'); io.unobserve(e.target);
        if (el.querySelector('img[src*="ev-jaimala"]')) showerPetals(el);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    flowBits.forEach(function (el) { io.observe(el.classList.contains('flow-date') && el.previousElementSibling ? el.previousElementSibling : el); });
  } else {
    flowBits.forEach(function (el) { el.classList.add('seen'); });
  }
}

// Schedule: the sky follows the clock. Each event carries the colour of the sky at its hour
// (data-sky); the day's background blends from one to the next, centred on each event, so
// scrolling through a day passes from afternoon sun to dusk to night.
function paintSkies() {
  document.querySelectorAll('.flow-day[data-start]').forEach(function (day) {
    const h = day.offsetHeight;
    if (!h) return;
    const stops = ['transparent 0px', day.dataset.start + ' 80px'];
    // Hold each event's colour behind its words; the sky changes along the bead string between events
    day.querySelectorAll('.beat[data-sky]').forEach(function (b) {
      stops.push(b.dataset.sky + ' ' + Math.round(b.offsetTop + 56) + 'px', b.dataset.sky + ' ' + Math.round(b.offsetTop + b.offsetHeight) + 'px');
    });
    stops.push(day.dataset.end + ' ' + (h - 24) + 'px', 'transparent ' + h + 'px');
    day.style.background = 'linear-gradient(180deg, ' + stops.join(', ') + ')';
  });
}
if (document.querySelector('.flow-day[data-start]')) {
  paintSkies();
  addEventListener('resize', paintSkies);
  if (document.fonts) document.fonts.ready.then(paintSkies);
}

// Jaimala: a shower of rose and marigold petals as the garlands are exchanged
function showerPetals(beat) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colours = ['#e4572e', '#f2a623', '#d64b6a', '#f4c0d1', '#b8322a'];
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('span');
    p.className = 'petal-fall';
    p.style.left = (8 + Math.random() * 84) + '%';
    p.style.background = colours[i % colours.length];
    p.style.setProperty('--d', (0.3 + Math.random() * 1.4).toFixed(2) + 's');
    p.style.setProperty('--t', (2.4 + Math.random() * 1.6).toFixed(2) + 's');
    p.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
    p.style.setProperty('--rot', Math.round(Math.random() * 540 - 270) + 'deg');
    beat.appendChild(p);
    setTimeout(function () { p.remove(); }, 5000);
  }
}



// Schedule: the Sangeet night fills up as you scroll through it. Stars come out one by one and
// paper lanterns drift up into the dark; scrolling back puts them away again.
(function () {
  const night = document.querySelector('.beat-night');
  if (!night) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sky = document.createElement('div');
  sky.className = 'night-sky';
  sky.setAttribute('aria-hidden', 'true');
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const stars = [], lanterns = [];
  for (let i = 0; i < 46; i++) {
    const s = document.createElement('span');
    s.className = 'nstar' + (Math.random() < 0.18 ? ' big' : '');
    s.style.left = rnd(2, 98) + '%';
    s.style.top = rnd(4, 92) + '%';
    s.style.animationDelay = rnd(0, 3) + 's';
    sky.appendChild(s);
    stars.push({ el: s, at: rnd(0.05, 0.6) });
  }
  for (let i = 0; i < 9; i++) {
    const l = document.createElement('span');
    l.className = 'lantern';
    const side = i % 2 ? rnd(4, 26) : rnd(74, 94); // keep to the sides, clear of the painting and words
    l.style.left = side + '%';
    l.style.setProperty('--sz', rnd(0.7, 1.15).toFixed(2));
    sky.appendChild(l);
    lanterns.push({ el: l, start: rnd(0.05, 0.4), speed: rnd(0.9, 1.5), sway: rnd(8, 18), phase: rnd(0, 6) });
  }
  night.insertBefore(sky, night.firstChild);

  let ticking = false;
  function paint() {
    ticking = false;
    const r = night.getBoundingClientRect();
    // 0 as the night's top reaches the bottom of the screen, 1 as its bottom leaves the top
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
    night.style.setProperty('--night', p.toFixed(3));
    stars.forEach(function (s) { s.el.classList.toggle('on', calm || p > s.at); });
    const h = r.height;
    lanterns.forEach(function (l) {
      const t = calm ? 0.5 : Math.max(0, (p - l.start) * l.speed);
      const y = h * 0.95 - t * h * 1.35;
      const x = Math.sin(t * 6 + l.phase) * l.sway;
      l.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(var(--sz))';
      l.el.style.opacity = t <= 0 ? 0 : Math.min(1, t * 5, (1 - t / 0.95) * 4).toFixed(2);
    });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  paint();
})();

// Schedule: every event is its own little world (the Sangeet's stars and lanterns are above).
// As each event scrolls past, its own things drift through it: petals and turmeric dust at the
// Haldi, diya motes at the Tilak, jasmine at the Ghadoli, baraat confetti at the Ghudchari, rose
// petals at the Jaimala, embers at the Pheras. They keep to the sides, clear of paintings and words.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const worlds = {
    haldi:     { dir: 1,  n: 16, kinds: [['petal', ['#f2a623', '#e4782a', '#f2c230']], ['dust', ['#f2c230', '#f7d65c']]] },
    tilak:     { dir: -1, n: 14, kinds: [['mote', ['#e8962e', '#f0a830', '#d9782a']]] },
    ghadoli:   { dir: 1,  n: 12, kinds: [['jasmine', ['#fffaf0']], ['leaf', ['#8fb87a', '#6f9a58']]] },
    ghudchari: { dir: 1,  n: 18, kinds: [['petal', ['#d64b6a', '#f2a623', '#e4572e', '#f4c0d1']], ['confetti', ['#d9b45a', '#c41e1e', '#2f7d6d']]] },
    jaimala:   { dir: 1,  n: 16, kinds: [['petal', ['#b8322a', '#d64b6a', '#e4572e', '#f4c0d1']]] },
    pheras:    { dir: -1, n: 16, kinds: [['ember', ['#ffb347', '#ff7a2f', '#ffd27a']]] }
  };
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const pick = function (l) { return l[Math.floor(Math.random() * l.length)]; };
  const scenes = [];
  document.querySelectorAll('.beat:not(.beat-night)').forEach(function (beat) {
    const img = beat.querySelector('.beat-art');
    const key = img && (img.getAttribute('src').match(/ev-(\w+)\./) || [])[1];
    const w = worlds[key];
    if (!w) return;
    const box = document.createElement('div');
    box.className = 'ambient';
    box.setAttribute('aria-hidden', 'true');
    const bits = [];
    for (let i = 0; i < w.n; i++) {
      const k = pick(w.kinds), el = document.createElement('span');
      el.className = 'amb amb-' + k[0];
      const c = pick(k[1]);
      if (k[0] === 'mote' || k[0] === 'ember') el.style.color = c; else el.style.background = c;
      el.style.left = (i % 2 ? rnd(2, 24) : rnd(76, 98)) + '%';
      box.appendChild(el);
      bits.push({ el: el, s: w.dir < 0 ? rnd(-0.55, 0.2) : rnd(-0.2, 0.5), v: rnd(0.9, 1.6), sway: rnd(6, 20), ph: rnd(0, 6), rot: rnd(-540, 540) });
    }
    beat.insertBefore(box, beat.firstChild);
    scenes.push({ beat: beat, dir: w.dir, bits: bits });
  });
  if (!scenes.length) return;
  let ticking = false;
  function paint() {
    ticking = false;
    scenes.forEach(function (sc) {
      const r = sc.beat.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      const h = r.height + 60;
      sc.bits.forEach(function (b) {
        const t = (p - b.s) * b.v; // 0 → 1 as this one crosses the scene
        const f = sc.dir > 0 ? t : 1 - t;
        const y = h * (-0.08 + f * 1.1);
        const x = Math.sin(t * 7 + b.ph) * b.sway;
        b.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (t * b.rot).toFixed(0) + 'deg)';
        b.el.style.opacity = (t <= 0 || t >= 1) ? 0 : Math.min(1, t * 6, (1 - t) * 6).toFixed(2);
      });
    });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  paint();
})();

// Invite: the haveli doors. Shut until the first scroll, then they swing inward and the arch grows
// past the screen's edges until the guest is standing in the invite. Scrolling back shuts them.
(function () {
  const root = document.documentElement, ent = document.querySelector('.entrance');
  if (!ent || !root.classList.contains('doors')) return;
  const q = function (c) { return ent.querySelector(c); };
  const stage = q('.stage'), inside = q('.inside'), gate = q('.gate'), left = q('.gate-l'), right = q('.gate-r'), cue = q('.gate-cue');
  const ease = function (t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  let queued = false, remembered = false;
  function paint() {
    queued = false;
    if (!root.classList.contains('doors')) return;
    const p = Math.min(1, Math.max(0, -ent.getBoundingClientRect().top / (ent.offsetHeight - stage.offsetHeight)));
    const open = ease(p / 0.55), walk = ease((p - 0.3) / 0.65), zoom = 1 + walk * walk * 2.6;
    left.style.transform = 'rotateY(' + 104 * open + 'deg)';
    right.style.transform = 'rotateY(' + -104 * open + 'deg)';
    gate.style.setProperty('--shade', (open * 0.5).toFixed(3));
    gate.style.transform = 'scale(' + zoom.toFixed(4) + ')';
    gate.style.opacity = 1 - ease((p - 0.8) / 0.15);
    gate.style.visibility = p > 0.96 ? 'hidden' : '';
    const size = Math.min(1, 0.7 * zoom); // set a little low at first, where the arch is wide enough for the names
    inside.style.transform = p > 0.96 ? 'none' : 'translateY(' + ((1 - size) * 110).toFixed(1) + 'px) scale(' + size.toFixed(4) + ')';
    cue.style.opacity = 1 - ease(p / 0.15);
    root.classList.toggle('gate-through', p > 0.72); // the menu slides up once they are through the arch
    if (p > 0.9 && !remembered) { // next time they go straight in
      remembered = true;
      try { localStorage.setItem('doors-opened', '1'); } catch (e) {}
    }
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  paint();

  // Show the gate once its painting is in; if it fails or is too slow, just show the invite
  function skip() { if (!root.classList.contains('gate-ready')) { root.classList.remove('doors'); inside.style.transform = ''; } }
  const timer = setTimeout(skip, 5000);
  Promise.all(['wall', 'door'].map(function (n) {
    return new Promise(function (ok, no) { const i = new Image(); i.onload = ok; i.onerror = no; i.src = '/assets/img/gate-' + n + '.svg'; });
  })).then(function () { clearTimeout(timer); root.classList.add('gate-ready'); }, skip);
})();

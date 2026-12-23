// Wet paint: a finished painting is painted again in front of the guest. A pencil sketch comes up on
// the paper, drops of colour land where data-drops says, and each one soaks outward with a ragged,
// darker wet edge. Behind the edge the wash is soft; it sharpens into the real painting as it dries.
//
// data-drops: "x y when; x y when; ..."  x and y run 0-1 from the painting's top left, when is 0-1.
// Without WebGL 2, or with reduced motion, the plain <img> is left exactly as it was.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const MAX_DROPS = 8;
  const FASTEST = 2.2; // seconds: however fast the scroll, the painting takes at least this long
  const VERT = '#version 300 es\nin vec2 a; out vec2 uv; void main() { uv = vec2(a.x, -a.y) * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
  const FRAG = `#version 300 es
  precision highp float;
  in vec2 uv; out vec4 o;
  uniform sampler2D img; uniform float p; uniform vec3 drops[${MAX_DROPS}]; uniform int n;
  float hash(vec2 q) { q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }
  float noise(vec2 q) {
    vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 q) { float s = 0., k = .55; for (int i = 0; i < 3; i++) { s += k * noise(q); q = q * 2.03 + 17.; k *= .5; } return s; }
  float lum(vec2 q) { return dot(textureLod(img, q, .8).rgb, vec3(.3, .59, .11)); }
  void main() {
    // When the water reaches this spot: the nearest drop, bent by the paper so the edge wanders
    vec2 bend = vec2(fbm(uv * 5.), fbm(uv * 5. + 40.)) - .48;
    vec2 q = uv + bend * .2;
    float when = 9.;
    for (int i = 0; i < n; i++) when = min(when, drops[i].z + distance(q, drops[i].xy) * .85);
    when += (fbm(uv * 16.) - .48) * .05;
    float wet = p * .86 - when;

    float cover = smoothstep(0., .022, wet);
    float dry = smoothstep(.05, .27, wet);
    float rim = smoothstep(0., .014, wet) * (1. - smoothstep(.014, .075, wet));

    // Loose wash: the painting's own colours, run together
    vec3 wash = vec3(0.);
    for (int i = 0; i < 12; i++) {
      float t = float(i) * 2.4, r = .012 + .045 * sqrt(float(i) / 12.);
      wash += textureLod(img, uv + bend * .05 + vec2(cos(t), sin(t)) * r, 3.).rgb;
    }
    wash /= 12.;
    float grey = dot(wash, vec3(.3, .59, .11));
    wash = clamp(mix(vec3(grey), wash, 1.5) * 1.12, 0., 1.);  // wet pigment is bright and full
    vec3 hue = wash / max(max(wash.r, wash.g), max(wash.b, .01));
    wash *= .94 + .12 * fbm(uv * 9. + 7.);                   // and pools unevenly
    vec3 real = textureLod(img, uv, 0.).rgb;
    vec3 paint = mix(wash, real, dry);
    paint *= mix(vec3(1.), hue * .9, rim * .6);
    paint = mix(paint, paint * vec3(.96, .91, .83), rim * .6); // faint tide line even on bare paper

    // Pencil under-drawing, taken from the painting's edges
    vec2 e = vec2(.0022, 0.);
    float g = length(vec2(lum(uv + e.xy) - lum(uv - e.xy), lum(uv + e.yx) - lum(uv - e.yx)));
    float line = smoothstep(.09, .34, g) * (.6 + .4 * noise(uv * 260.));
    float drawn = smoothstep(0., .1, p * 1.3 - uv.x * .13 - fbm(uv * 6.) * .06);
    float pencil = line * drawn * (1. - dry) * .7;

    vec3 c = mix(vec3(1.), paint, cover) * mix(vec3(1.), vec3(.36, .31, .28), pencil);
    o = vec4(mix(c, real, smoothstep(.95, 1., p)), 1.);
  }`;

  function start(img) {
    const canvas = document.createElement('canvas');
    canvas.className = img.className + ' wet-paint';
    canvas.setAttribute('aria-hidden', 'true');
    const size = canvas.width = canvas.height = Math.min(img.naturalWidth, Math.round((img.clientWidth || 300) * Math.min(devicePixelRatio || 1, 2)));
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) return;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      const sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(prog, sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const drops = img.dataset.drops.split(';').slice(0, MAX_DROPS).map(function (d) { return d.trim().split(/\s+/).map(Number); });
    gl.uniform3fv(gl.getUniformLocation(prog, 'drops'), new Float32Array(drops.flat()));
    gl.uniform1i(gl.getUniformLocation(prog, 'n'), drops.length);
    gl.viewport(0, 0, size, size);
    const uP = gl.getUniformLocation(prog, 'p');
    function draw(p) { gl.uniform1f(uP, p); gl.drawArrays(gl.TRIANGLES, 0, 3); }

    let shown = 0, goal = 0, last = 0, running = false, lost = false;
    function measure() {
      const r = canvas.getBoundingClientRect(), vh = innerHeight;
      if (r.top > vh) { goal = shown = 0; draw(0); return; } // back below the screen: a clean sheet again
      // Starts as a quarter of it is showing, done by the time it is comfortably in view. Paint never un-soaks.
      // If it already peeks in at the top of the page, it waits for the first scroll.
      const from = Math.min(vh - r.height * 0.25, r.top + scrollY), to = Math.min(vh * 0.3, from - 120);
      goal = Math.max(goal, Math.min(1, Math.max(0, (from - r.top) / (from - to))));
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const step = Math.min((goal - shown) * dt * 5 + 0.0006, dt / FASTEST);
      shown = Math.min(goal, shown + step);
      draw(shown);
      if (shown < goal && !lost) requestAnimationFrame(frame); else running = false;
    }
    function wake() {
      if (lost) return;
      measure();
      if (!running && shown < goal) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    }
    canvas.addEventListener('webglcontextlost', function () { lost = true; canvas.remove(); img.hidden = false; });
    img.after(canvas);
    img.hidden = true;
    draw(0);

    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    wake();
  }

  document.querySelectorAll('img[data-drops]').forEach(function (img) {
    img.loading = 'eager';
    img.decode().then(function () { start(img); }, function () {});
  });
})();

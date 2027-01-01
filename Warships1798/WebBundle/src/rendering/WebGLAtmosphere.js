// Real-Time WebGL2 J.M.W. Turner Oil-Painted Ocean & 2D Chiaroscuro Lighting Engine
window.WW = window.WW || {};

WW.WebGLAtmosphere = (function () {
  const MAX_LIGHTS = 64;

  const VERT_SRC = `#version 300 es
  in vec2 a_pos;
  out vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }`;

  // PASS 1: J.M.W. TURNER OIL-PAINTED LIVING SEA SHADER
  // Rolling wind swells, shallow turquoise Aboukir Reefs, moonlight glints & real-time wet-wave lantern/cannon reflections!
  const OCEAN_FRAG = `#version 300 es
  precision highp float;
  in vec2 v_uv;
  out vec4 fragColor;

  uniform vec2 u_res;
  uniform vec2 u_cam;      // world camera center
  uniform float u_zoom;
  uniform float u_time;
  uniform vec2 u_windDir;  // unit vector wind is blowing TOWARD
  uniform float u_lightning;

  // Shoal reefs (up to 4 rotated ellipses: cx, cy, rx, ry; and angle in u_reefAng)
  uniform vec4 u_reefs[4];
  uniform float u_reefAng[4];
  uniform int u_reefCount;

  // Dynamic lights reflecting on wet waves: xy=world pos, z=radius, w=intensity
  uniform vec4 u_lightsPos[64];
  uniform vec4 u_lightsCol[64];
  uniform int u_lightCount;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 m = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = m * p * 2.04;
      a *= 0.48;
    }
    return v;
  }

  // Signed normalized distance to reef shoals (<1.0 inside shoal)
  float reefField(vec2 wp, float nWarp) {
    float best = 9.0;
    for (int i = 0; i < 4; i++) {
      if (i >= u_reefCount) break;
      vec2 d = wp - u_reefs[i].xy;
      float c = cos(-u_reefAng[i]);
      float s = sin(-u_reefAng[i]);
      vec2 r = vec2(d.x * c - d.y * s, d.x * s + d.y * c);
      vec2 q = r / u_reefs[i].zw;
      float dist = length(q) + (nWarp - 0.5) * 0.24;
      best = min(best, dist);
    }
    return best;
  }

  void main() {
    vec2 screenPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
    vec2 wp = u_cam + (screenPx - u_res * 0.5) / u_zoom;

    // Wind-aligned rolling swells (J.M.W. Turner brushstrokes)
    vec2 wPerp = vec2(-u_windDir.y, u_windDir.x);
    float along = dot(wp, u_windDir);
    float across = dot(wp, wPerp);

    vec2 p1 = vec2(along * 0.0095 - u_time * 0.45, across * 0.0062);
    vec2 p2 = vec2(along * 0.019 - u_time * 0.80, across * 0.015 + u_time * 0.12);
    float w1 = fbm(p1);
    float w2 = fbm(p2 + vec2(w1 * 1.35, -w1 * 0.8));
    float swell = sin(along * 0.028 - u_time * 1.30 + w1 * 3.8) * 0.5 + 0.5;
    float waveH = mix(w2, swell, 0.36);

    // Subtle wave normal approximation for glints & light reflections
    float eps = 3.5;
    float hX = fbm((wp + vec2(eps, 0.0)) * 0.018 - u_windDir * u_time * 0.85);
    float hY = fbm((wp + vec2(0.0, eps)) * 0.018 - u_windDir * u_time * 0.85);
    vec2 grad = vec2(hX - w2, hY - w2) * 3.2;

    // Deep stormy Prussian indigo -> Turner tempestuous teal-emerald
    vec3 deepSea = vec3(0.024, 0.068, 0.128);
    vec3 midSea  = vec3(0.048, 0.145, 0.195);
    vec3 crest   = vec3(0.115, 0.255, 0.295);
    vec3 col = mix(deepSea, midSea, smoothstep(0.22, 0.68, waveH));
    col = mix(col, crest, smoothstep(0.68, 0.94, waveH) * 0.65);

    // Subtle moonlight specular sheen across wave crests
    float moonSpec = pow(max(0.0, waveH * 0.92 + grad.y * 0.45), 6.0);
    col += vec3(0.22, 0.34, 0.42) * moonSpec * (0.38 + u_lightning * 1.6);

    // Organic turquoise & sandy Aboukir Reef shoals
    float rDist = reefField(wp, w1);
    float shallowGlow = 1.0 - smoothstep(0.85, 1.48, rDist);
    float sandBar = 1.0 - smoothstep(0.42, 0.96, rDist);
    float breaker = smoothstep(0.76, 0.92, rDist) * (1.0 - smoothstep(0.92, 1.12, rDist));
    float foamNoise = smoothstep(0.48, 0.82, w2 + sin(u_time * 2.2 - rDist * 14.0) * 0.18);

    vec3 tealShoal = vec3(0.11, 0.42, 0.42);
    vec3 sandTint  = vec3(0.48, 0.43, 0.25);
    col = mix(col, tealShoal, shallowGlow * 0.68);
    col = mix(col, sandTint, sandBar * 0.62);
    // White-gold breaking surf along 2-fathom reef rim!
    col += vec3(0.55, 0.62, 0.58) * breaker * foamNoise * 0.42;

    // Subtle oil-canvas brushstroke grain
    float grain = noise(wp * 0.16) * 0.045;
    col += grain * vec3(0.7, 0.65, 0.55);

    // REAL-TIME DYNAMIC LIGHT REFLECTIONS ON WET ROLLING WAVES!
    for (int i = 0; i < 24; i++) {
      if (i >= u_lightCount) break;
      vec2 lp = u_lightsPos[i].xy;
      float rad = u_lightsPos[i].z;
      float inten = u_lightsPos[i].w;
      vec2 dv = wp - lp;
      float d = length(dv);
      if (d < rad) {
        float atten = pow(1.0 - d / rad, 2.0) * inten;
        // Shimmer stretched across disturbed water facets
        float shimmer = 0.55 + 0.85 * pow(max(0.0, waveH + dot(normalize(dv + 0.001), grad) * 0.7), 2.2);
        col += u_lightsCol[i].rgb * atten * shimmer * 0.72;
      }
    }

    // Storm lightning illumination across the entire bay
    col += vec3(0.42, 0.52, 0.68) * u_lightning * (0.45 + waveH * 0.55);

    // Subtle hydrographic rhumb-line tint (very faint chart soul embedded in the sea)
    float gridX = smoothstep(0.985, 1.0, abs(cos(wp.x * 0.0042)));
    float gridY = smoothstep(0.985, 1.0, abs(cos(wp.y * 0.0042)));
    col = mix(col, col + vec3(0.12, 0.11, 0.08), max(gridX, gridY) * 0.16);

    fragColor = vec4(col, 1.0);
  }`;

  // PASS 2: CHIAROSCURO DARKNESS, DRIFTING TURNER FOG & DYNAMIC LANTERN POOLS
  const LIGHT_FRAG = `#version 300 es
  precision highp float;
  in vec2 v_uv;
  out vec4 fragColor;

  uniform vec2 u_res;
  uniform vec2 u_cam;
  uniform float u_zoom;
  uniform float u_time;
  uniform vec2 u_windDir;
  uniform float u_lightning;
  uniform float u_darkShip; // 1.0 when flagship douses lanterns

  uniform vec4 u_lightsPos[64]; // xy=world pos, z=radius, w=intensity
  uniform vec4 u_lightsCol[64];
  uniform int u_lightCount;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 screenPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
    vec2 wp = u_cam + (screenPx - u_res * 0.5) / u_zoom;

    // Drifting nocturnal sea-fog wisps moving downwind
    float fog = fbm(wp * 0.0026 - u_windDir * u_time * 0.12);
    float fog2 = fbm(wp * 0.0056 - u_windDir * u_time * 0.22 + vec2(3.1, 1.7));
    float mist = smoothstep(0.32, 0.85, fog * 0.65 + fog2 * 0.35);

    // Base midnight darkness (brooding Turner night — never unreadable, always moody!)
    float darkness = 0.54 + mist * 0.22 + u_darkShip * 0.08;
    darkness *= (1.0 - u_lightning * 0.88);

    vec3 glowAccum = vec3(0.0);
    float punchOut = 0.0;

    for (int i = 0; i < 24; i++) {
      if (i >= u_lightCount) break;
      vec2 lp = u_lightsPos[i].xy;
      float rad = u_lightsPos[i].z;
      float inten = u_lightsPos[i].w;
      float d = length(wp - lp);
      if (d < rad) {
        float k = 1.0 - d / rad;
        float smoothK = k * k * (3.0 - 2.0 * k);
        punchOut = max(punchOut, smoothK * min(1.0, inten * 1.05));
        glowAccum += u_lightsCol[i].rgb * (k * k) * inten * 0.42;
      }
    }

    float alpha = clamp(darkness * (1.0 - punchOut * 0.92), 0.0, 0.84);
    vec3 fogTint = mix(vec3(0.015, 0.028, 0.055), vec3(0.075, 0.11, 0.145), mist);

    // Subtle warm candlelight haze around screen borders + additive lantern halo
    vec2 vc = v_uv - 0.5;
    float edgeVig = smoothstep(0.38, 0.78, length(vc));
    alpha = clamp(alpha + edgeVig * 0.24, 0.0, 0.88);

    // Combine atmospheric shadow veil with warm light bloom
    vec3 outCol = fogTint + glowAccum * 1.15 + vec3(0.45, 0.55, 0.72) * u_lightning * 0.35;
    float outAlpha = max(alpha, min(0.55, length(glowAccum) * 0.55));
    fragColor = vec4(outCol, outAlpha);
  }`;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("WebGL2 shader compile error:", gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function createProgram(gl, fragSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("WebGL2 link error:", gl.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }

  function initPass(canvas, fragSrc) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: false });
    if (!gl) return null;
    const prog = createProgram(gl, fragSrc);
    if (!prog) return null;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n) => gl.getUniformLocation(prog, n);
    return {
      gl, prog, vao,
      u: {
        res: u("u_res"), cam: u("u_cam"), zoom: u("u_zoom"), time: u("u_time"),
        windDir: u("u_windDir"), lightning: u("u_lightning"), darkShip: u("u_darkShip"),
        reefs: u("u_reefs"), reefAng: u("u_reefAng"), reefCount: u("u_reefCount"),
        lightsPos: u("u_lightsPos"), lightsCol: u("u_lightsCol"), lightCount: u("u_lightCount")
      }
    };
  }

  let oceanPass = null;
  let lightPass = null;
  let fallbackMode = false;
  let oceanCanvas = null;
  let lightCanvas = null;

  const posBuf = new Float32Array(MAX_LIGHTS * 4);
  const colBuf = new Float32Array(MAX_LIGHTS * 4);
  const reefBuf = new Float32Array(4 * 4);
  const reefAngBuf = new Float32Array(4);

  function init(cOcean, cLight) {
    oceanCanvas = cOcean;
    lightCanvas = cLight;
    oceanPass = initPass(cOcean, OCEAN_FRAG);
    lightPass = initPass(cLight, LIGHT_FRAG);
    fallbackMode = !(oceanPass && lightPass);
    if (fallbackMode) {
      console.log("WebGL2 unavailable — using graceful Canvas2D nocturnal fallback.");
    }
    return !fallbackMode;
  }

  function resize(w, h) {
    // Cap DPR at 1.25 for silky 60 FPS on iPhone/iPad Safari GPUs!
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const pw = Math.max(1, Math.floor(w * dpr));
    const ph = Math.max(1, Math.floor(h * dpr));
    if (oceanCanvas) { oceanCanvas.width = pw; oceanCanvas.height = ph; }
    if (lightCanvas) { lightCanvas.width = pw; lightCanvas.height = ph; }
    if (oceanPass) oceanPass.gl.viewport(0, 0, pw, ph);
    if (lightPass) lightPass.gl.viewport(0, 0, pw, ph);
  }

  function render(state) {
    const { camX, camY, zoom, time, windAngle, lightning, darkShip, reefs, lights } = state;
    const wdx = Math.cos(windAngle);
    const wdy = Math.sin(windAngle);

    if (fallbackMode) {
      renderFallback(state);
      return;
    }

    const lCount = Math.min(MAX_LIGHTS, lights.length);
    for (let i = 0; i < lCount; i++) {
      const L = lights[i];
      posBuf[i * 4 + 0] = L.x;
      posBuf[i * 4 + 1] = L.y;
      posBuf[i * 4 + 2] = L.radius;
      posBuf[i * 4 + 3] = L.intensity;
      colBuf[i * 4 + 0] = L.r;
      colBuf[i * 4 + 1] = L.g;
      colBuf[i * 4 + 2] = L.b;
      colBuf[i * 4 + 3] = 1.0;
    }

    const rCount = Math.min(4, reefs.length);
    for (let i = 0; i < rCount; i++) {
      const R = reefs[i];
      reefBuf[i * 4 + 0] = R.x;
      reefBuf[i * 4 + 1] = R.y;
      reefBuf[i * 4 + 2] = R.rx;
      reefBuf[i * 4 + 3] = R.ry;
      reefAngBuf[i] = R.angle || 0;
    }

    // CSS logical res vs shader pixel res -> pass logical res so camera math matches BattleRenderer 1:1
    const logicalW = oceanCanvas.clientWidth || window.innerWidth;
    const logicalH = oceanCanvas.clientHeight || window.innerHeight;

    // 1. Render Living Turner Ocean
    {
      const { gl, prog, vao, u } = oceanPass;
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.res, logicalW, logicalH);
      gl.uniform2f(u.cam, camX, camY);
      gl.uniform1f(u.zoom, zoom);
      gl.uniform1f(u.time, time);
      gl.uniform2f(u.windDir, wdx, wdy);
      gl.uniform1f(u.lightning, lightning);
      gl.uniform4fv(u.reefs, reefBuf);
      gl.uniform1fv(u.reefAng, reefAngBuf);
      gl.uniform1i(u.reefCount, rCount);
      gl.uniform4fv(u.lightsPos, posBuf);
      gl.uniform4fv(u.lightsCol, colBuf);
      gl.uniform1i(u.lightCount, lCount);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Render Chiaroscuro Darkness, Drifting Fog & Lantern Pools
    {
      const { gl, prog, vao, u } = lightPass;
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, logicalW, logicalH);
      gl.uniform2f(u.cam, camX, camY);
      gl.uniform1f(u.zoom, zoom);
      gl.uniform1f(u.time, time);
      gl.uniform2f(u.windDir, wdx, wdy);
      gl.uniform1f(u.lightning, lightning);
      gl.uniform1f(u.darkShip, darkShip ? 1.0 : 0.0);
      gl.uniform4fv(u.lightsPos, posBuf);
      gl.uniform4fv(u.lightsCol, colBuf);
      gl.uniform1i(u.lightCount, lCount);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function renderFallback(state) {
    const ctx = oceanCanvas.getContext("2d");
    if (!ctx) return;
    const w = oceanCanvas.width, h = oceanCanvas.height;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 50, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    g.addColorStop(0, "#0b2434");
    g.addColorStop(1, "#040d18");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  return { init, resize, render, isWebGL: () => !fallbackMode };
})();

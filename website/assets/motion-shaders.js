/* Prismata's optical shader layer.
 *
 * Strictly an enhancement. Every material renders completely without this file,
 * and nothing here may change a resting appearance: shaders paint only while a
 * motion is in flight, and gate G6 proves the preview is pixel-identical when
 * WebGL2 is unavailable. If anything in here throws, the surface is left exactly
 * as the stylesheet drew it.
 *
 * The contract lives in assets/shaders/manifest.json. This is the web
 * implementation of it; a platform library honours the same uniforms its own way.
 */
(function (root) {
  'use strict';

  /* The shaders are the library's, so they are read from the library's copy in
     the site, beside its headless core. Every page loads `core/spring.js`
     before this file, and that script's own URL locates the library at any
     depth, under any origin or subpath, without naming its package. A
     page-relative 'assets/shaders/...' 404s from /docs/, and `assets/shaders/`
     beside this file does not exist; either way the runtime fails quietly and
     the optical layer is lost with no visible symptom. This script's own folder
     is kept only as the fallback for a page without the core script. */
  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  const CORE_SCRIPT = document.querySelector('script[src$="/assets/core/spring.js"]');
  const SHADER_DIR = CORE_SCRIPT
    ? new URL('../shaders/', CORE_SCRIPT.src).href
    : new URL('shaders/', SCRIPT_SRC ? new URL('.', SCRIPT_SRC).href : 'assets/').href;
  const MANIFEST_URL = new URL('manifest.json', SHADER_DIR).href;

  const VERTEX = `#version 300 es
in vec2 a_position;
void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }`;

  const state = { manifest: null, common: null, sources: new Map(), active: new Map() };

  const prefers = (query) => {
    try { return matchMedia(query).matches; } catch { return false; }
  };

  /* Every condition that must hold for a shader to run. Checked on attach and
     re-checked whenever the environment changes, because a user can turn
     reduced motion on while a page is open. */
  function permitted() {
    if (prefers('(prefers-reduced-motion: reduce)')) return false;
    if (prefers('(prefers-reduced-transparency: reduce)')) return false;
    if (prefers('(forced-colors: active)')) return false;
    if (document.hidden) return false;
    return true;
  }

  /* One context for the page, and each program built once.
   *
   * This file used to make a context as it loaded, on every page, to learn
   * whether WebGL 2 exists, and then a context for every attach, in which it
   * compiled, linked and asked for the link status. Asking makes the page wait
   * for the GPU process: about 300 ms the first time on an M2 Pro (30 November
   * 2026), with nothing on the page able to respond. A context was also made on
   * every page that never plays a shader, which is every page there is today.
   *
   * So: whether WebGL 2 exists is answered from the interface, without a
   * context. The context is made by the first `warm` or `attach`. Programs are
   * built without waiting, and their completion is polled. Each frame is drawn
   * into the foot of the context's own canvas, which is never in the page, and
   * copied to the surface's 2D canvas in the same task; that composites to
   * within one level per channel of a WebGL canvas placed on the surface.
   *
   * `undefined`: not started. `null`: this browser cannot give a context. */
  let runtime;

  function start() {
    if (runtime !== undefined) return runtime;
    runtime = null;
    if (!('WebGL2RenderingContext' in root)) return null;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
      if (!gl) return null;
      /* The browser may take a context back at any time. Whatever is playing
         stops, and the next call starts again from nothing. */
      canvas.addEventListener('webglcontextlost', () => { detachAll(); runtime = undefined; });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      /* No GL blending. The corner is cleared every frame and the triangle
         covers it, so the shader's output is the pixel. Blending it over the
         cleared canvas multiplied its alpha by itself (0.3 became 0.09) and
         left the layer a fraction of its authored strength. The compositor
         applies the alpha once, through the surface canvas's mix-blend-mode. */
      const parallel = gl.getExtension('KHR_parallel_shader_compile');
      runtime = { canvas, gl, completion: parallel ? parallel.COMPLETION_STATUS_KHR : null, programs: new Map() };
    } catch { runtime = null; }
    return runtime;
  }

  const whenIdle = (fn) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 1500 });
    else setTimeout(fn, 200);
  };

  /* Start building a program and return at once. `built.ready` settles to
     whether it linked. Asking for the link status is what waits, so it is asked
     only once the program reports itself complete, or, where the browser
     cannot say, in idle time. */
  function build(rt, id, fragmentSource) {
    const known = rt.programs.get(id);
    if (known) return known;
    const { gl } = rt;
    const compiled = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragmentSource]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(compiled, shader);
      return shader;
    });
    /* One vertex layout for every program, set once in `start`. */
    gl.bindAttribLocation(compiled, 0, 'a_position');
    gl.linkProgram(compiled);
    const built = { program: compiled, state: 'pending', locations: null, ready: null };
    built.ready = new Promise((resolve) => {
      const finish = () => {
        if (runtime !== rt) { resolve(false); return; }
        if (gl.getProgramParameter(compiled, gl.LINK_STATUS)) {
          const uniform = (name) => gl.getUniformLocation(compiled, name);
          built.locations = {
            time: uniform('u_time'), resolution: uniform('u_resolution'),
            progress: uniform('u_progress'), pressure: uniform('u_pressure'),
            contact: uniform('u_contact'), tint: uniform('u_tint'),
            intensity: uniform('u_intensity'), radius: uniform('u_radius'),
          };
          built.state = 'ready';
        } else {
          built.state = 'failed';
        }
        for (const shader of shaders) gl.deleteShader(shader);
        resolve(built.state === 'ready');
      };
      if (rt.completion === null) { whenIdle(finish); return; }
      const poll = () => {
        if (runtime !== rt) { resolve(false); return; }
        if (gl.isContextLost() || gl.getProgramParameter(compiled, rt.completion)) finish();
        else setTimeout(poll, 30);
      };
      setTimeout(poll, 0);
    });
    rt.programs.set(id, built);
    return built;
  }

  async function load() {
    if (state.manifest) return state.manifest;
    const manifest = await fetch(MANIFEST_URL).then((r) => r.json());
    /* The shared GLSL is spliced in after the #version directive, which the
       language requires to be the literal first line of the source. */
    state.common = await fetch(`${SHADER_DIR}_common.glsl`).then((r) => r.text());
    state.manifest = manifest;
    return manifest;
  }

  async function sourceFor(entry) {
    if (state.sources.has(entry.id)) return state.sources.get(entry.id);
    const body = await fetch(SHADER_DIR + entry.file).then((r) => r.text());
    const match = body.match(/^\s*#version[^\n]*\n/);
    const source = match
      ? match[0] + state.common + body.slice(match[0].length)
      : state.common + body;
    state.sources.set(entry.id, source);
    return source;
  }

  /* Read the material tint from the resolved palette rather than choosing a
     colour here, so a shader can never introduce colour the token set did not
     sanction. */
  /* `--pr-companion` is the token the shadow tint is mixed from in
     PrismataMotion.exportCSS. Refracted light and the shadow it casts have to agree
     about what colour the light is, so both read that one token. No palette
     defines `--pr-accent`; reading it would refract the hardcoded fallback for
     every palette. The fallback is kept only for a surface queried before the
     theme resolves, and is the default palette's own companion linearised. */
  /* Palette tokens are authored as hex, so a bare digit scan reads "#EF48C6" as
     the two numbers 48 and 6 and falls through to the default every time. Both
     notations are parsed explicitly. */
  function parseColour(value) {
    const text = (value || '').trim();
    const hex = /^#([0-9a-f]{3,8})$/i.exec(text);
    if (hex) {
      const digits = hex[1].length < 6
        ? hex[1].slice(0, 3).split('').map((c) => c + c).join('')
        : hex[1].slice(0, 6);
      return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
    }
    const parts = (text.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    return parts.length === 3 && parts.every(Number.isFinite) ? parts : null;
  }

  function tintOf(element) {
    const value = getComputedStyle(element).getPropertyValue('--pr-companion')
      || getComputedStyle(document.documentElement).getPropertyValue('--pr-companion');
    const parts = parseColour(value);
    /* sRGB to linear, because the shader mixes light rather than pixels. */
    if (parts) return parts.map((c) => Math.pow(c / 255, 2.2));
    return [0.867, 0.062, 0.573];
  }

  function detach(element) {
    const entry = state.active.get(element);
    if (!entry) return;
    cancelAnimationFrame(entry.frame);
    entry.canvas.remove();
    /* Put back exactly what was there, so a detached surface is indistinguishable
       from one that never had a shader. */
    element.style.position = entry.previousPosition || '';
    element.style.isolation = entry.previousIsolation || '';
    state.active.delete(element);
  }

  /* Build shaders ahead of the motion that will use them, in idle time after
     the page has loaded. A page that plays a shader on a press calls this as it
     starts, so the first press has a program; a page that never calls it, or
     `attach`, never makes a context. Resolves to whether they can play here. */
  function warm(ids) {
    return new Promise((resolve) => {
      const go = () => whenIdle(async () => {
        try {
          const manifest = await load();
          const rt = start();
          if (!rt) { resolve(false); return; }
          const entries = manifest.shaders.filter((s) => !ids || ids.includes(s.id));
          const results = await Promise.all(entries.map(async (entry) => build(rt, entry.id, await sourceFor(entry)).ready));
          resolve(results.every(Boolean));
        } catch { resolve(false); }
      });
      if (document.readyState === 'complete') go();
      else root.addEventListener('load', go, { once: true });
    });
  }

  /* Attach a shader to a surface for the duration of one motion.
     `options.progress` is supplied by the caller and is expected to be spring
     displacement rather than a linear ramp, which ties the optical layer to
     the same physics as the geometry. It is a number, or a function of the
     milliseconds since attach that is read every frame; without one the layer
     is drawn at full strength. `options.contact` is the normalised contact
     point, [x, y] or a function returning it, and defaults to the centre. */
  async function attach(element, shaderId, options = {}) {
    if (runtime === null || !('WebGL2RenderingContext' in root) || !permitted()) return null;
    if (state.active.has(element)) detach(element);
    const started = performance.now();

    let entry, built, rt;
    try {
      const manifest = await load();
      entry = manifest.shaders.find((s) => s.id === shaderId);
      if (!entry) return null;
      const source = await sourceFor(entry);
      rt = start();
      if (!rt) return null;
      built = build(rt, entry.id, source);
      /* A program still being built is waited for without holding the page,
         and only while the motion it belongs to could still be in flight. */
      const limit = options.duration ? Math.min(options.duration, 400) : 400;
      const ready = await Promise.race([built.ready, new Promise((resolve) => setTimeout(() => resolve(false), limit))]);
      if (!ready || runtime !== rt || !permitted()) return null;
    } catch { return null; }
    if (state.active.has(element)) detach(element);
    const { gl } = rt;

    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width = Math.round(rect.width * dpr);
    const height = canvas.height = Math.round(rect.height * dpr);
    const surface = canvas.getContext('2d');
    if (!surface) return null;
    /* The context's canvas only grows, because resizing it reallocates its buffer. */
    if (rt.canvas.width < width) rt.canvas.width = width;
    if (rt.canvas.height < height) rt.canvas.height = height;
    /* Never in the content flow, never interactive, never announced. */
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none', mixBlendMode: entry.blend || 'screen',
      borderRadius: getComputedStyle(element).borderRadius,
      /* Below the surface's own content. A negative z-index paints after the
         element's background but before its in-flow children, which is where an
         optical layer belongs: light plays on the material, not on the label
         sitting on it. Painting above the content would put a translucent wash
         over text whose contrast is verified. */
      zIndex: '-1',
    });

    const locations = built.locations;
    const read = (value, elapsed) => (typeof value === 'function' ? value(elapsed) : value);

    /* The surface must establish a containing block for the absolutely
       positioned canvas. Recorded so it can be put back on detach. */
    const previousPosition = element.style.position;
    const previousIsolation = element.style.isolation;
    if (getComputedStyle(element).position === 'static') element.style.position = 'relative';
    /* A negative z-index only stays inside this element if the element is its
       own stacking context; without isolation the canvas would sink behind the
       element's background, or further. Isolation also confines the blend to
       this surface, so a shader can never tint the page around it. */
    element.style.isolation = 'isolate';
    element.appendChild(canvas);

    /* The shader must mask itself to the surface's real shape. A fixed 0.17 of
       the short side is a rounded rectangle, and on a pill (every action control
       in Prismata is one) that paints a visible rectangle inside a stadium: a
       36px corner rendered as a 12px one. Read the computed radius, expressed in
       the same short-side units the geometry uses, and clamp at 0.5, which is a
       pill. */
    const shortSide = Math.min(rect.width, rect.height) || 1;
    const corner = parseFloat(getComputedStyle(element).borderRadius) || 0;
    const radius = Math.min(0.5, corner / shortSide);

    const tint = tintOf(element);
    const record = { canvas, frame: 0, previousPosition, previousIsolation, element };
    state.active.set(element, record);

    /* A frame that throws (a caller's progress function, a lost context)
       detaches, so the surface is left as the stylesheet drew it rather than
       holding a canvas that never paints again. */
    const draw = (now) => {
      if (!permitted() || runtime !== rt || gl.isContextLost()) { detach(element); return; }
      try { frame(now); } catch { detach(element); return; }
      if (options.duration && (now - started) >= options.duration) { detach(element); return; }
      record.frame = requestAnimationFrame(draw);
    };
    const frame = (now) => {
      /* Counted from the call to `attach`, so a caller's progress function
         stays in step with the motion it started at the same moment. */
      const elapsed = Math.max(0, now - started);
      const seconds = elapsed / 1000;
      const progress = Number(read(options.progress, elapsed) ?? 1);
      const contact = read(options.contact, elapsed);
      gl.viewport(0, 0, width, height);
      gl.scissor(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(built.program);
      gl.uniform1f(locations.time, seconds);
      gl.uniform2f(locations.resolution, width, height);
      gl.uniform1f(locations.progress, Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 1);
      gl.uniform1f(locations.pressure, options.pressure ?? 0);
      gl.uniform2f(locations.contact, contact?.[0] ?? 0.5, contact?.[1] ?? 0.5);
      gl.uniform3f(locations.tint, tint[0], tint[1], tint[2]);
      gl.uniform1f(locations.intensity, options.intensity ?? 1);
      gl.uniform1f(locations.radius, radius);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      /* GL's origin is the bottom left, so the frame sits at the foot of the
         context's canvas. Copied now, before the browser clears the buffer. */
      surface.clearRect(0, 0, width, height);
      surface.drawImage(rt.canvas, 0, rt.canvas.height - height, width, height, 0, 0, width, height);
    };
    record.frame = requestAnimationFrame(draw);
    return { detach: () => detach(element) };
  }

  function detachAll() { for (const element of [...state.active.keys()]) detach(element); }

  document.addEventListener('visibilitychange', () => { if (document.hidden) detachAll(); });

  /* The ambient tier is deferred to a later version of Prismata. What remains is
     the optical layer for a motion a person starts, which is what `attach` is. */

  root.PrismataShaders = Object.freeze({
    attach, detach, detachAll, warm, permitted, manifestUrl: MANIFEST_URL,
    /* Read from the interface, and from whether a context was ever refused.
       It used to be read from a context made as this file loaded. */
    get supported() { return 'WebGL2RenderingContext' in root && runtime !== null; },
  });

})(window);

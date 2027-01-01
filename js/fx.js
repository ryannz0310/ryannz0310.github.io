/* Visual layer: hero light shader, film grain, scroll lean, cursor ring, magnetic buttons, 3D photo tilt.
   Everything here is decoration: if a piece fails or motion is reduced, the page works exactly as before. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const $ = s => document.querySelector(s);

  /* ---------- 1. Hero: flowing violet light, drawn by a small WebGL shader ---------- */
  (() => {
    const hero = $(".hero"); if (!hero) return;
    const cv = document.createElement("canvas"); cv.className = "hero-gl"; cv.setAttribute("aria-hidden", "true");
    hero.prepend(cv);
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
    if (!gl) { cv.remove(); return; }
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision mediump float;
      uniform vec2 r;uniform float t;uniform vec2 m;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
      void main(){
        vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.);float s=t*.05;
        vec2 q=vec2(fbm(p*1.5+s),fbm(p*1.5-s+5.2));
        float f=fbm(p*1.15+q*1.9+vec2(s*.8,-s)+m*.18);
        float ribbon=smoothstep(.16,0.,abs(f-.56-.22*(uv.x-.55)));
        float ribbon2=smoothstep(.10,0.,abs(f-.42+.18*(uv.y-.5)));
        vec3 deep=vec3(.020,.012,.035),vio=vec3(.40,.15,.90),lil=vec3(.78,.58,1.);
        vec3 col=deep+vio*smoothstep(.35,.95,f)*.42;
        col+=lil*ribbon*.32+vio*ribbon2*.22;
        float glow=smoothstep(.55,0.,distance(uv,vec2(.5+m.x*.25,.55+m.y*.2)));
        col+=vio*glow*.10;
        col*=smoothstep(1.25,.15,length((uv-vec2(.72,.68))*vec2(1.,1.25)));
        gl_FragColor=vec4(col,1.);
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) { cv.remove(); return; }
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uM = gl.getUniformLocation(pr, "m");
    const scale = .4, mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const size = () => { const w = hero.clientWidth, h = hero.clientHeight; cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale)); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener("resize", size);
    if (fine) hero.addEventListener("pointermove", e => { const b = hero.getBoundingClientRect(); mouse.tx = (e.clientX - b.left) / b.width - .5; mouse.ty = .5 - (e.clientY - b.top) / b.height; });
    let seen = false, raf = 0, last = 0, t0 = performance.now();
    const draw = now => {
      mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
      gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, (now - t0) / 1000 + 20); gl.uniform2f(uM, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = now => { raf = 0; if (!seen || document.hidden) return; if (now - last > 30) { draw(now); last = now; } raf = requestAnimationFrame(loop); };
    const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
    if (reduce) { draw(performance.now()); return; }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(hero);
    document.addEventListener("visibilitychange", wake);
  })();

  /* ---------- 2. Film grain over the whole page ---------- */
  (() => {
    const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d"), d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255 | 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    const el = document.createElement("div"); el.className = "grain" + (reduce ? " still" : ""); el.setAttribute("aria-hidden", "true");
    el.style.backgroundImage = `url(${c.toDataURL("image/png")})`;
    document.body.appendChild(el);
  })();

  if (!window.gsap) return;

  if (!fine || reduce) return;

  /* ---------- 3. Photo wall leans a little with scroll speed (native scrolling, no hijack) ---------- */
  (() => {
    const wall = $(".gallery"); if (!wall || reduce) return;
    const skewTo = gsap.quickTo(wall, "skewY", { duration: .6, ease: "power3" });
    let lastY = scrollY, lastT = performance.now(), idle;
    addEventListener("scroll", () => {
      const now = performance.now(), v = (scrollY - lastY) / Math.max(8, now - lastT); lastY = scrollY; lastT = now;
      skewTo(Math.max(-2.5, Math.min(2.5, v * 1.4)));
      clearTimeout(idle); idle = setTimeout(() => skewTo(0), 90);
    }, { passive: true });
  })();

  if (!fine || reduce) return;

  /* ---------- 4. Cursor ring: follows the normal pointer and says what a click does ---------- */
  (() => {
    const ring = document.createElement("div"); ring.className = "cur-ring"; ring.innerHTML = "<span></span>"; ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring);
    const label = ring.firstChild, pos = { x: -100, y: -100 }, rp = { x: -100, y: -100 };
    const rules = [["[data-src]", "View"], [".film-play, .clip-screen", "Play"], [".pitch", "Shoot"], [".cup3d canvas", "Spin"], [".reel", "Drag"], ["a, button, [role=button], .trophy", ""]];
    addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; pos.x = e.clientX; pos.y = e.clientY; ring.classList.remove("is-out"); }, { passive: true });
    document.addEventListener("pointerleave", () => ring.classList.add("is-out"));
    addEventListener("pointerdown", () => ring.classList.add("is-down")); addEventListener("pointerup", () => ring.classList.remove("is-down"));
    document.addEventListener("pointerover", e => {
      let hit = null; for (const [sel, text] of rules) { if (e.target.closest(sel)) { hit = text; break; } }
      ring.classList.toggle("is-hover", hit !== null); ring.classList.toggle("is-label", !!hit); if (hit) label.textContent = hit;
    });
    gsap.ticker.add(() => {
      if (Math.abs(pos.x - rp.x) + Math.abs(pos.y - rp.y) < .1) return;
      rp.x += (pos.x - rp.x) * .38; rp.y += (pos.y - rp.y) * .38;
      ring.style.transform = `translate3d(${rp.x.toFixed(1)}px, ${rp.y.toFixed(1)}px, 0)`;
    });
  })();

  /* ---------- 5. Magnetic buttons ---------- */
  document.querySelectorAll(".btn, .reel-btn, .shot-type, .film-btn, .lb-btn").forEach(el => {
    const k = el.classList.contains("btn") ? .25 : .15;
    const xTo = gsap.quickTo(el, "x", { duration: .45, ease: "power3" }), yTo = gsap.quickTo(el, "y", { duration: .45, ease: "power3" });
    el.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = el.getBoundingClientRect(); xTo((e.clientX - b.left - b.width / 2) * k); yTo((e.clientY - b.top - b.height / 2) * k * 1.3); });
    el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
  });

  /* ---------- 6. Photos tilt in 3D toward the pointer, with a light sheen ---------- */
  const tilt = (el, max) => {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, "rotationX", { duration: .5, ease: "power3" }), ry = gsap.quickTo(el, "rotationY", { duration: .5, ease: "power3" });
    el.classList.add("tilt");
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      ry((x - .5) * max); rx((.5 - y) * max * .8);
      el.style.setProperty("--sx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--sy", (y * 100).toFixed(1) + "%");
    });
    el.addEventListener("pointerleave", () => { rx(0); ry(0); });
  };
  document.querySelectorAll("#galleryGrid .shot").forEach(el => tilt(el, 9));
  document.querySelectorAll(".ch-main, .frame").forEach(el => tilt(el, 7));
  document.querySelectorAll(".film").forEach(el => tilt(el, 4));
})();

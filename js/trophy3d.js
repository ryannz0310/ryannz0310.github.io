/* The gold cup above the trophy cabinet. It turns slowly, turns faster with the scroll, and can be spun by hand.
   Rendered only while it is on screen. */
import * as THREE from "three";

export function startTrophy(box) {
  const canvas = box.querySelector("canvas");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 50);
  camera.position.set(0, .5, 8.6); camera.lookAt(0, .02, 0);

  /* Studio for the reflections: dark room, white strip lights, violet walls */
  const room = new THREE.Scene(); room.background = new THREE.Color(0x07030f);
  const panel = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(0xffffff, 9, 1.1, 7, -4.5, 1.5, 3.5); panel(0xffffff, 6, .7, 6, 4.8, 1, 2.6);
  panel(0xfff0d0, 5, 5, 1.6, 0, 6, 1.5); panel(0x8a46ff, 4.5, 5, 6, 5.5, 0, -3.5); panel(0x6a2be0, 5, 4, 6, -6, -1, -3);
  panel(0xffd08a, 2.6, 9, 5, 0, .5, 7.5); panel(0xffe6b8, 3, 1.4, 6, -1.8, 0, 7); panel(0x2a1050, 3, 8, 8, 0, -6, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .025).texture; pm.dispose();

  const gold = new THREE.MeshStandardMaterial({ color: 0xf0b73f, metalness: 1, roughness: .17, side: THREE.DoubleSide });
  const satin = new THREE.MeshStandardMaterial({ color: 0xd99a2b, metalness: 1, roughness: .42 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x120a1e, metalness: .35, roughness: .22 });
  const cup = new THREE.Group(); scene.add(cup);
  const lathe = (pts, mat, seg = 96) => {
    const curve = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const m = new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(90), seg), mat); cup.add(m); return m;
  };
  const ring = (r, t, y, mat = gold) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 96), mat); m.rotation.x = Math.PI / 2; m.position.y = y; cup.add(m); };

  lathe([[.1, -.28], [.34, -.2], [.62, .06], [.8, .48], [.87, .95], [.93, 1.38], [1.0, 1.56]], gold);           // bowl, outside
  lathe([[.0, .0], [.5, .1], [.74, .5], [.82, .95], [.88, 1.38], [1.0, 1.56]], satin);                           // bowl, inside
  ring(1.0, .035, 1.56); ring(.9, .018, 1.16); ring(.885, .018, 1.06);
  lathe([[.1, -.28], [.2, -.36], [.11, -.48], [.1, -.66], [.15, -.82], [.36, -.96], [.56, -1.04], [.6, -1.1]], gold); // stem and foot
  ring(.17, .045, -.4); ring(.6, .035, -1.1);
  /* Flutes around the lower bowl */
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, at = (r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    cup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(.24, -.24), at(.47, -.08), at(.655, .12), at(.765, .38), at(.8, .56)]), 20, .022, 8), gold));
  }
  for (const s of [-1, 1]) {                                                                                      // handles
    const v = (x, y) => new THREE.Vector3(s * x, y, 0);
    cup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.9, 1.3), v(1.2, 1.46), v(1.47, 1.22), v(1.44, .78), v(1.14, .4), v(.88, .26), v(.7, .2)]), 64, .06, 14), gold));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.095, 24, 16), gold); knob.position.set(s * 1.47, 1.2, 0); cup.add(knob);
  }
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.74, .84, .52, 96), stone); plinth.position.y = -1.4; cup.add(plinth);
  ring(.745, .022, -1.145); ring(.845, .026, -1.66);
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#e9b548"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#5a3606"; g.lineWidth = 8; g.strokeRect(18, 18, 476, 220);
  g.fillStyle = "#2a1503"; g.font = "italic 900 190px Montserrat, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("7", 246, 138);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const plateMat = new THREE.MeshStandardMaterial({ map: tex, metalness: .75, roughness: .35 });
  for (const turn of [0, Math.PI]) { const plate = new THREE.Mesh(new THREE.CylinderGeometry(.775, .825, .32, 32, 1, true, turn - .42, .84), plateMat); plate.position.y = -1.4; cup.add(plate); }
  cup.scale.setScalar(.98);

  /* Gold dust */
  const N = 70, P = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 1.1 + Math.random() * 1.3; P.set([Math.cos(a) * r, Math.random() * 4 - 2, Math.sin(a) * r * .8], i * 3); seed.push(.08 + Math.random() * .2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  const dot = document.createElement("canvas"); dot.width = dot.height = 32; const d = dot.getContext("2d"), rg = d.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, "#fff"); rg.addColorStop(.3, "rgba(255,255,255,.7)"); rg.addColorStop(1, "rgba(255,255,255,0)"); d.fillStyle = rg; d.fillRect(0, 0, 32, 32);
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: 0xffd98a, size: .06, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = camera.aspect < .95 ? 8.6 * .95 / camera.aspect : 8.6; camera.updateProjectionMatrix(); if (still) renderer.render(scene, camera); };
  size(); new ResizeObserver(size).observe(box);
  cup.rotation.y = -.35;
  if (still) { renderer.render(scene, camera); return; }

  let on = false, raf = 0, last = 0, spin = .45, held = false, px = 0, sy = scrollY, lean = 0, aim = 0, slow = 0, count = 0, skip = false, odd = false;
  const frame = now => {
    if (!on) { raf = 0; return; }
    const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
    /* Slow machine: first fewer pixels, then every other frame, so the page scroll always comes first */
    slow += gap > 24 ? 1 : 0;
    if (++count === 24) { if (slow > 12) { if (ratio > .8) { ratio = Math.max(.75, ratio * .7); renderer.setPixelRatio(ratio); } else skip = true; } count = slow = 0; }
    const dy = scrollY - sy; sy = scrollY; if (!held) { spin += dy * .0022; spin += (.45 - spin) * (1 - Math.exp(-dt * 1.6)); cup.rotation.y += Math.max(-7, Math.min(7, spin)) * dt; }
    lean += (aim - lean) * (1 - Math.exp(-dt * 5)); cup.rotation.x = .05 + lean * .16; cup.position.y = Math.sin(now / 1400) * .035;
    for (let i = 0; i < N; i++) { P[i * 3 + 1] += seed[i] * dt; if (P[i * 3 + 1] > 2.1) P[i * 3 + 1] = -2; }
    geo.attributes.position.needsUpdate = true; dust.rotation.y += dt * .06;
    odd = !odd; if (!skip || odd) renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  const wake = v => { on = v && !document.hidden; if (on && !raf) { last = performance.now(); sy = scrollY; raf = requestAnimationFrame(frame); } };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(seen); }).observe(box);
  document.addEventListener("visibilitychange", () => wake(seen));
  canvas.addEventListener("pointerdown", e => { held = true; px = e.clientX; spin = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => {
    const b = canvas.getBoundingClientRect(); if (e.pointerType === "mouse") aim = (e.clientY - b.top) / b.height - .5;
    if (!held) return; const dx = e.clientX - px; px = e.clientX; cup.rotation.y += dx * .012; spin = dx * .5;
  });
  const drop = () => { held = false; }; canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("pointerleave", () => { aim = 0; });
}

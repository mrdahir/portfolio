/* Bahdon Dahir — WebGL scenes (hero centerpiece + contact centerpiece)
   Three.js is loaded only after the page is ready, only when WebGL works,
   and each scene renders only while it is on screen. Without WebGL the
   CSS fallback orb stays in place. */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const saveData = !!(navigator.connection && navigator.connection.saveData);

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

function whenIdle(fn) {
  const go = () => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
}

let threePromise = null;
const loadThree = () => (threePromise ||= import("./vendor/three.module.min.js"));

/* soft round sprite for particles */
function dotTexture(THREE) {
  const s = 64, c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,.8)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PALETTE = [0xe8c07d, 0x8b7bff, 0x6fd3ff, 0xf3d9a6];

function particles(THREE, count, spread, size) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = spread * Math.cbrt(Math.random());
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.6;
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.9;
    pos[i * 3 + 2] = r * Math.cos(ph) - spread * 0.3;
    c.setHex(PALETTE[(Math.random() * PALETTE.length) | 0]);
    const k = 0.4 + Math.random() * 0.6;
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size, map: dotTexture(THREE), vertexColors: true, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

/* Shared scene shell: renderer, resize, visibility, pointer, loop */
function createStage(THREE, stage, canvas, build) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: window.devicePixelRatio < 2, powerPreference: "high-performance",
    });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 11);

  const state = { mx: 0, my: 0, tx: 0, ty: 0, scroll: 0, width: 1, height: 1, mobile: false };
  const api = build(THREE, scene, camera, state);

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    state.width = w; state.height = h; state.mobile = w < 980;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    api.layout && api.layout();
    if (!running) renderer.render(scene, camera);
  }

  window.addEventListener("pointermove", (e) => {
    state.tx = (e.clientX / window.innerWidth) * 2 - 1;
    state.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const clock = new THREE.Clock();
  let running = false, visible = false, raf = 0;

  function frame() {
    raf = 0;
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    state.mx += (state.tx - state.mx) * Math.min(1, dt * 3);
    state.my += (state.ty - state.my) * Math.min(1, dt * 3);
    const r = stage.getBoundingClientRect();
    state.scroll = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height)));
    api.update(t, dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function setRunning(on) {
    on = on && !reduceMotion && !document.hidden && visible;
    if (on === running) return;
    running = on;
    if (on) { clock.getDelta(); if (!raf) raf = requestAnimationFrame(frame); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    setRunning(true);
  }, { rootMargin: "100px 0px" }).observe(stage);
  document.addEventListener("visibilitychange", () => setRunning(true));
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize);

  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  api.update(0.0, 0.016);
  renderer.render(scene, camera);
  stage.classList.add("is-live");
  return { renderer };
}

/* ── Hero: faceted core, wire shell, orbit rings, floating geometry, particles ── */
function buildHero(THREE, scene, camera, state) {
  const mobile = window.innerWidth < 980;
  const root = new THREE.Group();
  scene.add(root);
  const center = new THREE.Group();
  root.add(center);

  scene.add(new THREE.AmbientLight(0x50506e, 1.6));
  const sun = new THREE.DirectionalLight(0xf3d9a6, 1.4); sun.position.set(3, 5, 6); scene.add(sun);
  const moon = new THREE.DirectionalLight(0x8b7bff, 1.2); moon.position.set(-6, -2, 2); scene.add(moon);
  const key = new THREE.PointLight(0xe8c07d, 60, 30); key.position.set(4, 3, 6); scene.add(key);
  const rim = new THREE.PointLight(0x8b7bff, 70, 30); rim.position.set(-5, -2, 3); scene.add(rim);
  const fill = new THREE.PointLight(0x6fd3ff, 40, 30); fill.position.set(0, 5, -4); scene.add(fill);

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.25, 0),
    new THREE.MeshStandardMaterial({ color: 0x1a1830, metalness: 0.85, roughness: 0.22, flatShading: true, emissive: 0x120d24 })
  );
  center.add(core);

  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.05, 1)),
    new THREE.LineBasicMaterial({ color: 0xe8c07d, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  center.add(shell);

  const nodesGeo = new THREE.IcosahedronGeometry(2.05, 1);
  const nodes = new THREE.Points(nodesGeo, new THREE.PointsMaterial({
    size: 0.09, map: dotTexture(THREE), color: 0xf3d9a6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  center.add(nodes);

  const rings = [];
  [[3.0, 0xe8c07d, 0.5, [1.2, 0.2, 0]], [3.5, 0x8b7bff, 0.45, [1.45, -0.5, 0.3]], [4.1, 0x6fd3ff, 0.28, [1.0, 0.7, -0.2]]]
    .forEach(([r, color, op, rot], i) => {
      const g = new THREE.Group();
      g.rotation.set(rot[0], rot[1], rot[2]);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.008, 6, 160),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      g.add(ring);
      const sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 12),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      sat.userData = { r, speed: 0.35 - i * 0.08, phase: i * 2.1 };
      g.add(sat);
      center.add(g);
      rings.push({ g, sat });
    });

  // floating "tech" objects
  const floaters = [];
  const geos = [
    new THREE.OctahedronGeometry(0.32), new THREE.TetrahedronGeometry(0.34), new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.TorusGeometry(0.24, 0.07, 10, 28), new THREE.IcosahedronGeometry(0.3, 0), new THREE.DodecahedronGeometry(0.28),
  ];
  const solid = new THREE.MeshStandardMaterial({ color: 0x8f7a58, metalness: 0.75, roughness: 0.28, flatShading: true, emissive: 0x1a1426, transparent: true, opacity: 0.9 });
  const count = mobile ? 8 : 16;
  for (let i = 0; i < count; i++) {
    const geo = geos[i % geos.length];
    const wire = i % 3 !== 0;
    const obj = wire
      ? new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({
          color: PALETTE[i % PALETTE.length], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
        }))
      : new THREE.Mesh(geo, solid);
    // keep floaters off the text column: spread them on the right half and along the top and bottom edges
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const rad = 4.6 + Math.random() * 3;
    let x = Math.cos(a) * rad * 1.5, yy = Math.sin(a) * rad * 0.7;
    if (!mobile && x < 1 && Math.abs(yy) < 3.4) x = 1 + Math.random() * 6;
    obj.position.set(x, yy, -2 - Math.random() * 5);
    obj.userData = { base: obj.position.clone(), rs: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(0.8), ph: Math.random() * 6, depth: 0.4 + Math.random() };
    obj.scale.setScalar(0.7 + Math.random() * 0.8);
    root.add(obj);
    floaters.push(obj);
  }

  const dust = particles(THREE, mobile ? 650 : 1500, 9, mobile ? 0.06 : 0.05);
  scene.add(dust);

  const anchor = new THREE.Vector3();
  function layout() {
    // desktop: centerpiece sits behind the portrait on the right; mobile: behind it at the top
    // centre the orb on the portrait so the rings orbit around the photo
    const stageEl = document.querySelector(".hero__stage");
    const el = document.querySelector(".portrait__frame");
    const z = -1;
    const halfH = (11 - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    if (el && stageEl) {
      const sr = stageEl.getBoundingClientRect(), r = el.getBoundingClientRect();
      const nx = ((r.left + r.width / 2 - sr.left) / sr.width) * 2 - 1;
      const ny = -(((r.top + r.height / 2 - sr.top) / sr.height) * 2 - 1);
      anchor.set(nx * halfH * camera.aspect, ny * halfH, z);
      const ph = (r.height / sr.height) * 2 * halfH;
      center.scale.setScalar(Math.max(0.4, (0.56 * ph) / 2.05));
    } else {
      anchor.set(state.mobile ? 0 : 3, state.mobile ? 2 : 0, z);
    }
    center.position.copy(anchor);
  }

  function update(t, dt) {
    const s = state.scroll;
    core.rotation.x = t * 0.18; core.rotation.y = t * 0.24;
    shell.rotation.y = -t * 0.08 + state.mx * 0.3; shell.rotation.x = t * 0.05 + state.my * 0.2;
    nodes.rotation.copy(shell.rotation);
    rings.forEach(({ g, sat }, i) => {
      g.rotation.z += dt * (0.06 + i * 0.03);
      const u = sat.userData, a = t * u.speed + u.phase;
      sat.position.set(Math.cos(a) * u.r, Math.sin(a) * u.r, 0);
    });
    floaters.forEach((o) => {
      const u = o.userData;
      o.rotation.x += u.rs.x * dt; o.rotation.y += u.rs.y * dt;
      o.position.x = u.base.x - state.mx * u.depth * 0.6;
      o.position.y = u.base.y + Math.sin(t * 0.6 + u.ph) * 0.18 + state.my * u.depth * 0.4 + s * u.depth * 3;
    });
    dust.rotation.y = t * 0.015 + state.mx * 0.05;
    dust.rotation.x = state.my * 0.03;
    center.rotation.y = state.mx * 0.35 + s * 1.2;
    center.rotation.x = state.my * 0.2;
    center.position.y = anchor.y + Math.sin(t * 0.7) * 0.08 + s * 2.2;
    camera.position.x = state.mx * 0.45;
    camera.position.y = -state.my * 0.3;
    camera.position.z = 11 + s * 3;
    camera.lookAt(0, s * 1.2, 0);
  }

  return { update, layout };
}

/* ── Contact: woven torus knot of light ── */
function buildContact(THREE, scene, camera, state) {
  const mobile = window.innerWidth < 980;
  const group = new THREE.Group();
  scene.add(group);

  const knotGeo = new THREE.TorusKnotGeometry(2.4, 0.62, mobile ? 140 : 220, 14, 2, 3);
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(knotGeo),
    new THREE.LineBasicMaterial({ color: 0x8b7bff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  group.add(wire);
  const pts = new THREE.Points(knotGeo, new THREE.PointsMaterial({
    size: 0.055, map: dotTexture(THREE), color: 0xe8c07d, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  group.add(pts);

  const dust = particles(THREE, mobile ? 400 : 900, 10, 0.05);
  scene.add(dust);

  function layout() { group.scale.setScalar(state.mobile ? 0.62 : 0.86); }
  function update(t) {
    group.rotation.x = t * 0.08 + state.my * 0.25;
    group.rotation.y = t * 0.12 + state.mx * 0.35;
    dust.rotation.y = -t * 0.02;
    camera.position.x = state.mx * 0.4;
    camera.position.y = -state.my * 0.3;
    camera.lookAt(0, 0, 0);
  }
  return { update, layout };
}

/* ── boot ── */
if (!saveData && webglAvailable()) {
  const heroStage = document.querySelector(".hero__stage");
  const heroCanvas = document.getElementById("hero-canvas");
  const contactStage = document.querySelector(".contact__stage");
  const contactCanvas = document.getElementById("contact-canvas");

  whenIdle(() => {
    loadThree().then((THREE) => {
      if (heroStage && heroCanvas) createStage(THREE, heroStage, heroCanvas, buildHero);
    }).catch(() => { /* keep the CSS fallback */ });
  });

  if (contactStage && contactCanvas && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      loadThree().then((THREE) => createStage(THREE, contactStage, contactCanvas, buildContact)).catch(() => {});
    }, { rootMargin: "600px 0px" });
    io.observe(contactStage);
  }
}

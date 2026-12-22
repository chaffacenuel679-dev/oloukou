// Scène 3D de l'accueil : une petite ville où chaque service de Gbola PSD est en action.
// - Chantier : un immeuble se construit étage par étage, avec une grue
// - Foncier : une maison sur sa parcelle bornée, avec un repère de localisation
// - Démarches : un bâtiment administratif et un dossier validé
// - Partenaires : deux personnes qui se rencontrent
// - Logistique : un camion fait le tour de la ville ; un avion rappelle la distance
//
// Chargée après l'affichage de la page (voir anim.js). Tant qu'elle n'est pas prête,
// ou si l'appareil ne gère pas WebGL, l'image assets/scene.webp reste affichée.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Color,
  BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, CapsuleGeometry, RingGeometry, TorusGeometry, ExtrudeGeometry, Shape,
  MeshStandardMaterial, HemisphereLight, DirectionalLight, PCFSoftShadowMap, SRGBColorSpace
} from './vendor/three.min.js';

const C = { blue: 0x1d4f91, blueMid: 0x4b84c9, blueSoft: 0xcfe0f3, green: 0x2e8b57, greenLight: 0x8fce9f, red: 0xc8102e, white: 0xffffff, grey: 0xb4c1d0, road: 0x8b9bb0, sand: 0xf0dfc0, wood: 0x9a6b43, skin: 0x7a4a2c, amber: 0xf0b541 };
const START_ANGLE = -0.55;

const mats = new Map();
const mat = color => { if (!mats.has(color)) mats.set(color, new MeshStandardMaterial({ color: new Color(color), roughness: 0.75, metalness: 0 })); return mats.get(color); };

function add(parent, geo, color, x = 0, y = 0, z = 0) {
  const m = new Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** Boîte posée sur le sol local (y = base de la boîte). */
const box = (p, w, h, d, color, x = 0, y = 0, z = 0) => add(p, new BoxGeometry(w, h, d), color, x, y + h / 2, z);
const cyl = (p, r1, r2, h, color, x = 0, y = 0, z = 0, seg = 20) => add(p, new CylinderGeometry(r1, r2, h, seg), color, x, y + h / 2, z);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };

const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

/* ---------- Éléments de la ville ---------- */
function ground(city) {
  cyl(city, 5.2, 5.2, 0.28, C.white, 0, -0.28, 0, 72);
  cyl(city, 5.38, 4.9, 0.42, C.blue, 0, -0.7, 0, 72);
  const lawn = cyl(city, 3.35, 3.35, 0.05, 0xdcefe2, 0, 0, 0, 64); lawn.castShadow = false;
  const road = add(city, new RingGeometry(3.55, 4.55, 80), C.road, 0, 0.012, 0);
  road.rotation.x = -Math.PI / 2; road.castShadow = false;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const d = box(city, 0.34, 0.012, 0.06, C.white, Math.cos(a) * 4.05, 0.014, Math.sin(a) * 4.05);
    d.rotation.y = -a + Math.PI / 2; d.castShadow = false;
  }
}

function tree(p, x, z, s = 1) {
  const g = group(p, x, 0.05, z); g.scale.setScalar(s);
  cyl(g, 0.05, 0.07, 0.35, C.wood, 0, 0, 0, 8);
  add(g, new SphereGeometry(0.27, 14, 12), C.green, 0, 0.55, 0);
  add(g, new SphereGeometry(0.19, 12, 10), C.greenLight, 0.12, 0.72, 0.05);
}

function site(city) {
  const g = group(city, -1.15, 0.05, -1.25, 0.18);
  box(g, 2.0, 0.08, 1.7, C.sand);
  const floors = [];
  for (let i = 0; i < 5; i++) {
    const f = group(g, 0, 0.08 + i * 0.56, 0);
    for (const [x, z] of [[-0.66, -0.5], [0.66, -0.5], [-0.66, 0.5], [0.66, 0.5]]) box(f, 0.11, 0.48, 0.11, C.grey, x, 0, z);
    box(f, 1.22, 0.48, 0.9, i % 2 ? C.blueMid : C.blue);
    for (const x of [-0.4, 0, 0.4]) { box(f, 0.24, 0.26, 0.93, C.blueSoft, x, 0.12, 0); }
    box(f, 1.52, 0.08, 1.2, C.white, 0, 0.48, 0);
    floors.push(f);
  }
  // Grue
  const crane = group(city, -2.55, 0.05, -0.55);
  box(crane, 0.5, 0.12, 0.5, C.grey);
  box(crane, 0.16, 3.7, 0.16, C.red, 0, 0.1, 0);
  const jib = group(crane, 0, 3.75, 0);
  box(jib, 0.3, 0.3, 0.3, C.white, 0, 0, 0);
  box(jib, 2.5, 0.1, 0.12, C.red, 0.95, 0.3, 0);
  box(jib, 0.35, 0.3, 0.28, C.blue, -0.5, 0.1, 0);
  const hook = group(jib, 1.6, 0.3, 0);
  const cable = box(hook, 0.025, 1, 0.025, C.grey, 0, -1, 0);
  const load = box(hook, 0.55, 0.12, 0.3, C.amber, 0, -1.12, 0);
  return t => {
    // Cycle de 14 s : montée des 5 étages, pause, puis on recommence
    const k = ((t + 7.5) % 14) / 14;
    floors.forEach((f, i) => {
      const up = ease((k * 14 - 0.4 - i * 1.25) / 0.9), down = ease((k * 14 - 12.6) / 1.2);
      const s = Math.max(0.0001, up * (1 - down));
      f.visible = s > 0.01;
      f.scale.setScalar(s);
      f.position.y = 0.08 + i * 0.56 + (1 - up) * 0.9;
    });
    jib.rotation.y = -0.45 + Math.sin(t * 0.45) * 0.55;
    const len = 0.75 + (Math.sin(t * 0.9) + 1) * 0.28;
    cable.scale.y = len; cable.position.y = -len / 2; load.position.y = -len - 0.06;
  };
}

function land(city) {
  const g = group(city, 1.75, 0.05, -1.35, -0.45);
  box(g, 1.9, 0.05, 1.6, C.greenLight);
  for (const [x, z] of [[-0.9, -0.75], [0.9, -0.75], [-0.9, 0.75], [0.9, 0.75], [0, -0.75], [-0.9, 0], [0.9, 0]]) {
    box(g, 0.08, 0.3, 0.08, C.white, x, 0.04, z); box(g, 0.09, 0.08, 0.09, C.red, x, 0.3, z);
  }
  box(g, 0.95, 0.6, 0.8, C.white, 0, 0.05, -0.1);
  box(g, 0.2, 0.36, 0.03, C.wood, -0.15, 0.05, 0.31);
  box(g, 0.2, 0.2, 0.03, C.blueMid, 0.22, 0.28, 0.31);
  const roof = new Shape(); roof.moveTo(-0.62, 0); roof.lineTo(0.62, 0); roof.lineTo(0, 0.5); roof.closePath();
  add(g, new ExtrudeGeometry(roof, { depth: 1, bevelEnabled: false }), C.red, 0, 0.65, -0.6);
  // Repère de localisation
  const pin = group(g, 0, 1.95, -0.1);
  add(pin, new SphereGeometry(0.27, 22, 18), C.green, 0, 0.2, 0);
  const tip = add(pin, new ConeGeometry(0.21, 0.45, 22), C.green, 0, -0.13, 0); tip.rotation.x = Math.PI;
  add(pin, new TorusGeometry(0.12, 0.045, 10, 22), C.white, 0, 0.2, 0.24);
  return t => { pin.position.y = 1.6 + Math.abs(Math.sin(t * 1.8)) * 0.28; pin.rotation.y = t * 1.2; };
}

function office(city) {
  const g = group(city, -1.75, 0.05, 1.35, 0.5);
  box(g, 1.7, 0.1, 1.15, C.white);
  box(g, 1.55, 0.08, 1.0, C.blueSoft, 0, 0.1, 0);
  box(g, 1.25, 0.72, 0.6, C.blueMid, 0, 0.18, -0.12);
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) cyl(g, 0.055, 0.065, 0.72, C.white, x, 0.18, 0.34, 12);
  box(g, 1.5, 0.1, 0.98, C.white, 0, 0.9, 0);
  const ped = new Shape(); ped.moveTo(-0.75, 0); ped.lineTo(0.75, 0); ped.lineTo(0, 0.36); ped.closePath();
  add(g, new ExtrudeGeometry(ped, { depth: 0.9, bevelEnabled: false }), C.blue, 0, 1.0, -0.45);
  // Dossier validé
  const doc = group(g, 0, 2.0, 0);
  box(doc, 0.62, 0.8, 0.05, C.white, 0, -0.4, 0);
  for (const y of [0.24, 0.12]) box(doc, 0.4, 0.045, 0.065, C.grey, 0, y, 0);
  const a = box(doc, 0.075, 0.18, 0.08, C.green, -0.1, -0.24, 0.01); a.rotation.z = 0.75;
  const b = box(doc, 0.075, 0.36, 0.08, C.green, 0.07, -0.29, 0.01); b.rotation.z = -0.65;
  return t => { doc.position.y = 2.0 + Math.sin(t * 1.5) * 0.09; doc.rotation.y = Math.sin(t * 0.8) * 0.6; };
}

function people(city) {
  const g = group(city, 1.05, 0.05, 1.55, 0.35);
  const disc = cyl(g, 0.95, 0.95, 0.05, C.white, 0, 0, 0, 40); disc.castShadow = false;
  const person = (x, color, dir) => {
    const p = group(g, x, 0.05, 0);
    box(p, 0.11, 0.34, 0.13, 0x24344f, -0.08, 0, 0); box(p, 0.11, 0.34, 0.13, 0x24344f, 0.08, 0, 0);
    add(p, new CapsuleGeometry(0.17, 0.32, 6, 14), color, 0, 0.62, 0);
    add(p, new SphereGeometry(0.155, 18, 14), C.skin, 0, 1.05, 0);
    const arm = group(p, dir * 0.14, 0.72, 0.05);
    const m = box(arm, 0.32, 0.085, 0.085, color, dir * 0.15, -0.04, 0);
    add(arm, new SphereGeometry(0.06, 10, 8), C.skin, dir * 0.33, 0, 0); m.castShadow = true;
    return { p, arm };
  };
  const a = person(-0.46, C.red, 1), b = person(0.46, C.green, -1);
  box(g, 0.24, 0.2, 0.09, C.wood, -0.72, 0.05, 0.1);
  return t => { // poignée de main
    const s = Math.sin(t * 5) * 0.12 * Math.max(0, Math.sin(t * 0.9));
    a.arm.rotation.z = s - 0.12; b.arm.rotation.z = -s + 0.12;
    a.p.position.y = 0.05 + Math.abs(Math.sin(t * 1.6)) * 0.015; b.p.position.y = 0.05 + Math.abs(Math.cos(t * 1.6)) * 0.015;
  };
}

function truck(city) {
  const pivot = group(city);
  const g = group(pivot, 4.05, 0.02, 0);
  box(g, 0.5, 0.1, 1.45, 0x24344f, 0, 0.14, 0);
  box(g, 0.56, 0.62, 0.92, C.white, 0, 0.24, -0.24);
  box(g, 0.58, 0.14, 0.93, C.green, 0, 0.42, -0.24);
  box(g, 0.52, 0.46, 0.4, C.red, 0, 0.24, 0.5);
  box(g, 0.46, 0.2, 0.05, C.blueSoft, 0, 0.44, 0.69);
  const wheels = [];
  for (const x of [-0.27, 0.27]) for (const z of [-0.45, 0.48]) {
    const w = add(g, new CylinderGeometry(0.14, 0.14, 0.1, 16), 0x24344f, x, 0.14, z); w.rotation.z = Math.PI / 2; wheels.push(w);
  }
  return { anchor: g, tick: t => { pivot.rotation.y = 0.35 - t * 0.28; g.position.y = 0.02 + Math.abs(Math.sin(t * 9)) * 0.012; } };
}

function plane(city) {
  const pivot = group(city, 0, 4.35, 0);
  const g = group(pivot, 3.7, 0, 0); g.scale.setScalar(0.85);
  const body = add(g, new CapsuleGeometry(0.17, 0.95, 8, 16), C.white); body.rotation.x = Math.PI / 2;
  box(g, 1.7, 0.05, 0.34, C.blue, 0, -0.04, 0.05);
  box(g, 0.66, 0.045, 0.2, C.blue, 0, 0.02, -0.55);
  box(g, 0.05, 0.34, 0.24, C.red, 0, 0.08, -0.55);
  return t => { pivot.rotation.y = 2.5 + t * 0.35; g.rotation.z = -0.22; pivot.position.y = 4.35 + Math.sin(t * 0.7) * 0.15; g.rotation.y = Math.PI; };
}

/* ---------- Mise en route ---------- */
/**
 * @param stage  bloc qui contient l'image de remplacement, le canvas et les étiquettes [data-spot]
 * @returns promesse résolue quand la première image est dessinée
 */
export function startScene(stage) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2);

  const scene = new Scene();
  const camera = new PerspectiveCamera(27, 1, 1, 60);
  scene.add(new HemisphereLight(0xffffff, 0xbcd3ea, 2.1));
  const sun = new DirectionalLight(0xfff4e0, 2.3);
  sun.position.set(6, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 26 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  const city = new Group();
  scene.add(city);
  ground(city);
  const lorry = truck(city);
  const ticks = [site(city), land(city), office(city), people(city), plane(city), lorry.tick];
  [[0.2, -2.7, 1.1], [3, 0.2, 1], [-3.05, 0.45, 0.8], [0.05, 0.35, 0.9], [-0.35, 2.85, 1], [2.55, 1.35, 1.15], [0.55, -2.35, .75]].forEach(a => tree(city, ...a));

  // Étiquettes HTML accrochées aux éléments de la scène
  const spots = { chantier: [-1.15, 3.45, -1.25], foncier: [1.75, 2.75, -1.35], demarches: [-1.75, 2.85, 1.35], partenaires: [1.05, 1.75, 1.55] };
  const labels = [...stage.querySelectorAll('[data-spot]')].map(el => ({ el, at: spots[el.dataset.spot] && new Vector3(...spots[el.dataset.spot]), lorry: el.dataset.spot === 'logistique' })).filter(l => l.at || l.lorry);

  let W = 0, H = 0;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };

  /* Interaction : la souris incline la ville, on peut la faire tourner en glissant */
  let spin = 0, vel = 0, drag = null, px = 0, py = 0, sx = 0, sy = 0;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });
  stage.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; drag = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('grabbing'); });
  stage.addEventListener('pointermove', e => { if (drag === null) return; vel = (e.clientX - drag) * 0.008; spin += vel; drag = e.clientX; });
  const release = () => { drag = null; stage.classList.remove('grabbing'); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(ev, release);

  const v = new Vector3();
  function frame(t, dt) {
    ticks.forEach(f => f(t));
    if (drag === null) { spin += vel; vel *= Math.pow(0.05, dt); }
    sx += (px - sx) * Math.min(1, dt * 4); sy += (py - sy) * Math.min(1, dt * 4);
    city.rotation.y = START_ANGLE + Math.sin(t * 0.16) * 0.42 + spin + sx * 0.35;
    city.position.y = Math.sin(t * 0.9) * 0.06;
    const el = 0.5 + sy * 0.18, R = 21.5;
    camera.position.set(0, 1.5 + Math.sin(el) * R, Math.cos(el) * R);
    camera.lookAt(0, 1.6, 0);
    renderer.render(scene, camera);
    for (const l of labels) {
      if (l.lorry) lorry.anchor.getWorldPosition(v).setY(v.y + 1.25); else city.localToWorld(v.copy(l.at));
      const depth = v.z;
      v.project(camera);
      l.el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px) scale(${(1 + depth * 0.025).toFixed(3)})`;
      l.el.style.zIndex = Math.round(50 + depth * 5);
    }
  }

  /* Boucle : arrêtée hors écran ou onglet caché ; qualité réduite si l'appareil peine */
  let raf = 0, last = 0, time = 0, visible = true, slow = 0, lost = false;
  const loop = now => {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw);
    last = now; time += dt;
    slow = raw > 0.034 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40) {
      slow = 0;
      if (ratio > 1) { ratio = 1; resize(); }
      else if (sun.castShadow) { sun.castShadow = false; }
    }
    frame(time, dt);
    raf = requestAnimationFrame(loop);
  };
  const sync = () => {
    const run = visible && !document.hidden && !lost;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  resize();
  frame(0, 0);
  stage.append(canvas);
  stage.classList.add('live');
  new ResizeObserver(() => { resize(); if (!lost) frame(time, 0); }).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; stage.classList.remove('live'); sync(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; stage.classList.add('live'); sync(); });
  sync();
}

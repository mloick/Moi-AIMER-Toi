/* Scènes 3D : les avatars de chacun et la rose faite de « je t'aime ».
   Three.js est servi depuis js/three (pas de CDN, pas d'étape de build). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

export const LANGS = ["je t'aime", 'I love you', 'te quiero', 'ti amo', 'ich liebe dich', 'eu te amo', '愛してる', '사랑해', '我爱你', 'ik hou van jou',
  'jag älskar dig', 'kocham cię', 'seni seviyorum', "σ' αγαπώ", 'я тебя люблю', 'mahal kita', 'nakupenda', 'aloha au iā ʻoe', 'szeretlek', "t'estimo",
  'maite zaitut', "rwy'n dy garu di", 'is breá liom thú', 'miluji tě', 'volim te', 'te iubesc', 'mina armastan sind', 'aš tave myliu', 'es tevi mīlu',
  'Ég elska þig', 'jeg elsker deg', 'rakastan sinua', 'main tumse pyar karta hoon', 'anh yêu em', 'mi amas vin', 'te amo', 'saya cintakan awak',
  "t'aime fort", 'ndagukunda', 'nagligivaget', 'ua here vau ia oe', "mwen renmen w", 'ana bahebak', 'ani ohev otach', 'dua te', 'obicham te'];

/* ---------------------------------------------------------- avatars */
export const SKIN = ['#ffdcc4', '#f1c09e', '#d99b72', '#a86a45', '#6e4228', '#4f2e1c'];
export const HAIRC = ['#1f1412', '#4a2a1a', '#9a5a2c', '#e3c07a', '#ff8fb7', '#8f7bff'];
export const OUTC = ['#e8173f', '#ff8fb7', '#7b5cff', '#7cdcc0', '#ffd23f', '#f5f5f5', '#1d1d2b', '#6b2f22', '#1c58d6'];
export const OPTS = [
  { k: 'skin', l: 'Peau', sw: SKIN },
  { k: 'hair', l: 'Coiffure', ch: [['court', 'Court'], ['long', 'Long'], ['chignon', 'Chignon'], ['boucles', 'Bouclé'], ['afro', 'Afro court'], ['volume', 'Boucles volume']] },
  { k: 'hairC', l: 'Couleur des cheveux', sw: HAIRC },
  { k: 'out', l: 'Tenue', ch: [['sweat', 'Sweat'], ['robe', 'Robe'], ['tee', 'T-shirt'], ['leopard', 'Chemise léopard']] },
  { k: 'outC', l: 'Couleur de la tenue', sw: OUTC },
  { k: 'acc', l: 'Accessoire', ch: [['aucun', 'Aucun'], ['bonnet', 'Bonnet'], ['lunettes', 'Lunettes'], ['fleurs', 'Couronne de fleurs'], ['casquette', 'Casquette']] },
  { k: 'face', l: 'Barbe', ch: [['aucun', 'Aucune'], ['bouc', 'Bouc et moustache']] },
  { k: 'bijou', l: 'Bijou', ch: [['aucun', 'Aucun'], ['chaine', 'Chaîne argentée'], ['bracelet', 'Bracelet doré'], ['les2', 'Chaîne et bracelet']] },
];
export const AV_DEFAULT = [
  { skin: SKIN[4], hair: 'afro', hairC: HAIRC[0], out: 'tee', outC: OUTC[7], acc: 'aucun', face: 'bouc', bijou: 'chaine' },
  { skin: SKIN[4], hair: 'volume', hairC: HAIRC[0], out: 'leopard', outC: OUTC[5], acc: 'aucun', face: 'aucun', bijou: 'bracelet' },
];
export function cleanAvatar(a, i) {
  const d = AV_DEFAULT[i % 2], out = { ...d };
  if (a && typeof a === 'object') for (const o of OPTS) {
    const v = a[o.k];
    if (o.sw ? o.sw.includes(v) : o.ch.some((c) => c[0] === v)) out[o.k] = v;
  }
  return out;
}

const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, metalness: 0 }, o));
const G = {}; // géométries partagées entre tous les avatars
const geo = (k, f) => G[k] || (G[k] = f());

// imprimé léopard dessiné une fois sur un canvas, partagé par toutes les tenues léopard
let LEO = null;
function leoTex() {
  if (LEO) return LEO;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
  let sd = 7; const r = () => ((sd = (sd * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 46; i++) {
    const x = r() * 256, y = r() * 256, rr = 11 + r() * 9;
    g.fillStyle = '#b9853f'; g.beginPath(); g.ellipse(x, y, rr * 0.6, rr * 0.45, r() * 3, 0, 7); g.fill();
    g.strokeStyle = '#1b120a'; g.lineWidth = 5 + r() * 3; g.beginPath(); g.arc(x, y, rr, r() * 6, r() * 6 + 3.6); g.stroke();
  }
  LEO = new THREE.CanvasTexture(cv); LEO.colorSpace = THREE.SRGBColorSpace; LEO.wrapS = LEO.wrapT = THREE.RepeatWrapping; LEO.repeat.set(1.5, 1.5);
  return LEO;
}
export function makeAvatar(c) {
  const g = new THREE.Group(), skin = mat(c.skin), hair = mat(c.hairC, { roughness: 0.7 }), out = c.out === 'leopard' ? mat('#ffffff', { map: leoTex(), roughness: 0.6 }) : mat(c.outC), dark = mat('#1a1020', { roughness: 0.3 });
  const body = new THREE.Group(); g.add(body);
  const legM = mat(c.out === 'robe' ? c.skin : '#2a2a44'), shoeM = mat('#ffffff');
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(geo('leg', () => new THREE.CapsuleGeometry(0.11, 0.22, 4, 10)), legM); l.position.set(s * 0.13, 0.2, 0); body.add(l);
    const sh = new THREE.Mesh(geo('shoe', () => new THREE.SphereGeometry(0.13, 16, 12)), shoeM); sh.scale.set(1, 0.6, 1.35); sh.position.set(s * 0.13, 0.06, 0.04); body.add(sh);
  }
  if (c.out === 'robe') {
    const om = mat(c.outC, { side: THREE.DoubleSide });
    const sk = new THREE.Mesh(geo('skirt', () => new THREE.ConeGeometry(0.42, 0.55, 28, 1, true)), om); sk.position.y = 0.47; body.add(sk);
    const t = new THREE.Mesh(geo('torsoS', () => new THREE.CapsuleGeometry(0.24, 0.18, 4, 16)), out); t.position.y = 0.78; body.add(t);
  } else {
    const t = new THREE.Mesh(geo('torso', () => new THREE.CapsuleGeometry(0.3, 0.32, 6, 20)), out); t.position.y = 0.62; body.add(t);
    if (c.out === 'sweat') {
      const hood = new THREE.Mesh(geo('hood', () => new THREE.TorusGeometry(0.2, 0.07, 10, 24)), out); hood.rotation.x = Math.PI / 2.3; hood.position.set(0, 0.93, -0.08); body.add(hood);
      const pk = new THREE.Mesh(geo('pocket', () => new THREE.BoxGeometry(0.3, 0.12, 0.05)), mat(new THREE.Color(c.outC).multiplyScalar(0.82))); pk.position.set(0, 0.52, 0.29); body.add(pk);
    }
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.33, 0.82, 0);
    const a = new THREE.Mesh(geo('arm', () => new THREE.CapsuleGeometry(0.085, 0.3, 4, 10)), c.out === 'sweat' || c.out === 'leopard' ? out : skin); a.position.y = -0.2; p.add(a);
    if (s === -1 && (c.bijou === 'bracelet' || c.bijou === 'les2')) { const br = new THREE.Mesh(geo('bracelet', () => new THREE.TorusGeometry(0.095, 0.022, 8, 20)), mat('#e2b33c', { metalness: 0.9, roughness: 0.25 })); br.rotation.x = Math.PI / 2; br.position.y = -0.33; p.add(br); }
    const hnd = new THREE.Mesh(geo('hand', () => new THREE.SphereGeometry(0.09, 14, 10)), skin); hnd.position.y = -0.4; p.add(hnd);
    p.rotation.z = s * 0.25; body.add(p); arms.push(p);
  }
  const head = new THREE.Group(); head.position.y = 1.22; body.add(head);
  const sk = new THREE.Mesh(geo('head', () => new THREE.SphereGeometry(0.42, 32, 24)), skin); sk.scale.set(1, 0.95, 0.95); head.add(sk);
  const eyes = new THREE.Group(); head.add(eyes);
  const white = mat('#fff', { emissive: '#fff' }), blush = new THREE.MeshBasicMaterial({ color: '#ff7fa0', transparent: true, opacity: 0.55 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(geo('eye', () => new THREE.SphereGeometry(0.06, 16, 12)), dark); e.scale.set(1, 1.25, 0.6); e.position.set(s * 0.15, 0.02, 0.38); eyes.add(e);
    const hl = new THREE.Mesh(geo('hl', () => new THREE.SphereGeometry(0.018, 8, 6)), white); hl.position.set(s * 0.15 + 0.02, 0.05, 0.42); eyes.add(hl);
    const bl = new THREE.Mesh(geo('blush', () => new THREE.CircleGeometry(0.065, 20)), blush); bl.position.set(s * 0.25, -0.08, 0.355); bl.rotation.y = s * 0.5; head.add(bl);
  }
  const sm = new THREE.Mesh(geo('smile', () => new THREE.TorusGeometry(0.06, 0.014, 8, 20, Math.PI)), dark); sm.rotation.z = Math.PI; sm.position.set(0, -0.1, 0.4); head.add(sm);
  const cap = new THREE.Mesh(geo('cap', () => new THREE.SphereGeometry(0.45, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55)), hair); cap.rotation.x = -0.35; cap.position.set(0, 0.03, -0.02); head.add(cap);
  if (c.hair === 'long') { const b = new THREE.Mesh(geo('long', () => new THREE.CapsuleGeometry(0.36, 0.45, 6, 20)), hair); b.scale.z = 0.55; b.position.set(0, -0.3, -0.18); head.add(b); }
  if (c.hair === 'chignon') { const b = new THREE.Mesh(geo('bun', () => new THREE.SphereGeometry(0.17, 20, 16)), hair); b.position.set(0, 0.43, -0.12); head.add(b); }
  if (c.hair === 'boucles') {
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2, b = new THREE.Mesh(geo('curl', () => new THREE.SphereGeometry(0.11, 12, 10)), hair);
      b.position.set(Math.cos(a) * 0.4, 0.17 + Math.sin(i * 2.3) * 0.12, Math.sin(a) * 0.36 - 0.05);
      if (b.position.z > 0.25 && b.position.y < 0.25) continue;
      head.add(b);
    }
  }
  if (c.hair === 'afro') {
    for (let i = 0; i < 46; i++) {
      const y = 1 - (i + 0.5) / 46, ang = i * 2.4, rad = Math.sqrt(1 - y * y);
      if (y < 0.05) continue;
      const b = new THREE.Mesh(geo('afroc', () => new THREE.SphereGeometry(0.1, 10, 8)), hair);
      b.position.set(Math.cos(ang) * rad * 0.44, 0.1 + y * 0.36, Math.sin(ang) * rad * 0.42 - 0.04);
      if (b.position.z > 0.28 && b.position.y < 0.3) continue;
      head.add(b);
    }
  }
  if (c.hair === 'volume') {
    for (let i = 0; i < 70; i++) {
      const y = 1 - (i + 0.5) / 70 * 1.7, ang = i * 2.4, rad = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y)));
      const b = new THREE.Mesh(geo('volc', () => new THREE.SphereGeometry(0.13, 10, 8)), hair);
      b.position.set(Math.cos(ang) * (0.45 + rad * 0.12), 0.12 + y * 0.42, Math.sin(ang) * (0.42 + rad * 0.1) - 0.1);
      if (b.position.z > 0.2 && b.position.y < 0.32) continue;
      head.add(b);
    }
    for (const x of [-0.16, 0, 0.16]) { const f = new THREE.Mesh(geo('bang', () => new THREE.SphereGeometry(0.1, 10, 8)), hair); f.scale.set(1.1, 0.8, 0.8); f.position.set(x, 0.33, 0.3); head.add(f); }
  }
  if (c.face === 'bouc') {
    const fm = mat(c.hairC === '#1f1412' ? '#120c0a' : c.hairC, { roughness: 0.8 });
    const gt = new THREE.Mesh(geo('goatee', () => new THREE.SphereGeometry(0.075, 12, 10)), fm); gt.scale.set(1, 0.8, 0.6); gt.position.set(0, -0.3, 0.33); head.add(gt);
    const ms = new THREE.Mesh(geo('stache', () => new THREE.CapsuleGeometry(0.014, 0.13, 4, 8)), fm); ms.rotation.z = Math.PI / 2; ms.position.set(0, -0.05, 0.405); head.add(ms);
  }
  if (c.bijou === 'chaine' || c.bijou === 'les2') {
    const cm = mat('#d7dbe0', { metalness: 1, roughness: 0.2 });
    const ch = new THREE.Mesh(geo('chain', () => new THREE.TorusGeometry(0.17, 0.012, 6, 32, Math.PI)), cm); ch.rotation.set(Math.PI / 2 + 0.6, 0, Math.PI); ch.position.set(0, 0.9, 0.12); body.add(ch);
    const pd = new THREE.Mesh(geo('pend', () => new THREE.OctahedronGeometry(0.035)), cm); pd.position.set(0, 0.8, 0.29); body.add(pd);
  }
  if (c.hair === 'court') { const f = new THREE.Mesh(geo('fringe', () => new THREE.SphereGeometry(0.16, 16, 12)), hair); f.scale.set(1.6, 0.6, 0.8); f.position.set(0.08, 0.3, 0.3); f.rotation.z = -0.3; head.add(f); }
  if (c.acc === 'bonnet') {
    const bn = new THREE.Mesh(geo('beanie', () => new THREE.SphereGeometry(0.47, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45)), mat('#ff6b6b')); bn.position.y = 0.06; bn.rotation.x = -0.2; head.add(bn);
    const pom = new THREE.Mesh(geo('pom', () => new THREE.SphereGeometry(0.1, 14, 10)), mat('#fff')); pom.position.set(0, 0.52, -0.08); head.add(pom);
    const band = new THREE.Mesh(geo('band', () => new THREE.TorusGeometry(0.42, 0.06, 10, 32)), mat('#fff')); band.rotation.x = Math.PI / 2 - 0.2; band.position.set(0, 0.18, 0.02); head.add(band);
  }
  if (c.acc === 'lunettes') {
    const gm = mat('#111', { roughness: 0.2 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(geo('lens', () => new THREE.TorusGeometry(0.09, 0.016, 8, 24)), gm); r.position.set(s * 0.15, 0.02, 0.42); head.add(r); }
    const br = new THREE.Mesh(geo('bridge', () => new THREE.CylinderGeometry(0.012, 0.012, 0.1, 6)), gm); br.rotation.z = Math.PI / 2; br.position.set(0, 0.04, 0.43); head.add(br);
  }
  if (c.acc === 'fleurs') {
    const fc = ['#ff7fa0', '#ffd23f', '#ffffff', '#b69cff'];
    for (let i = 0; i < 9; i++) {
      const ang = (i / 8 - 0.5) * Math.PI * 1.1, f = new THREE.Mesh(geo('flower', () => new THREE.SphereGeometry(0.075, 12, 10)), mat(fc[i % 4]));
      f.position.set(Math.sin(ang) * 0.4, 0.3 + Math.cos(ang) * 0.02, Math.cos(ang) * 0.12 - 0.02); head.add(f);
    }
  }
  if (c.acc === 'casquette') {
    const cm = mat(c.outC === '#f5f5f5' ? '#1d1d2b' : '#f5f5f5');
    const cp = new THREE.Mesh(geo('capc', () => new THREE.SphereGeometry(0.46, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42)), cm); cp.position.y = 0.07; head.add(cp);
    const v = new THREE.Mesh(geo('visor', () => new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24, 1, false, -Math.PI / 2, Math.PI)), cm); v.scale.z = 1.1; v.position.set(0, 0.2, 0.3); v.rotation.x = 0.12; head.add(v);
  }
  g.userData = { head, eyes, arms, body, jump: 0, jv: 0, wave: 0 };
  return g;
}
export function disposeAvatar(g) {
  g.traverse((o) => { if (o.isMesh) o.material.dispose(); });
}
export function animateAvatar(a, t, dt, look, phase) {
  const u = a.userData;
  if (u.jump > 0 || u.jv) { u.jv -= 9.8 * dt; u.jump += u.jv * dt; if (u.jump <= 0) { u.jump = 0; u.jv = 0; } }
  u.body.position.y = Math.sin(t * 2 + phase) * 0.025 + u.jump;
  u.head.rotation.y = damp(u.head.rotation.y, look.x * 0.6, 5, dt);
  u.head.rotation.x = damp(u.head.rotation.x, -look.y * 0.3, 5, dt);
  u.eyes.scale.y = damp(u.eyes.scale.y, (t + phase) % 4 < 0.12 ? 0.1 : 1, 30, dt);
  const w = u.wave > 0; if (w) u.wave -= dt;
  u.arms[1].rotation.z = damp(u.arms[1].rotation.z, w ? 2.6 + Math.sin(t * 14) * 0.35 : 0.25, 8, dt);
  u.arms[0].rotation.z = damp(u.arms[0].rotation.z, -0.25 + Math.sin(t * 1.5 + phase) * 0.05, 4, dt);
}
export function cheer(a) { if (a) { a.userData.jv = 3.2; a.userData.wave = 1.4; } }

/* ---------------------------------------------------------- moteur */
function webglOk() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
function makeView(host, opts) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
  r.domElement.setAttribute('role', 'img'); r.domElement.setAttribute('aria-label', opts.label);
  host.prepend(r.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; pm.dispose();
  const cam = new THREE.PerspectiveCamera(opts.fov || 32, 1, 0.1, 60);
  const key = new THREE.DirectionalLight('#fff', 1.9); key.position.set(3, 5, 4); scene.add(key);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cc6688', 0.6));
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; opts.frame(cam, w, h); cam.updateProjectionMatrix(); if (!on) r.render(scene, cam);
  };
  let on = false, raf = 0, last = 0, vis = true, active = true;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    opts.update(now / 1000, dt); r.render(scene, cam);
  };
  const sync = () => {
    const want = vis && active && !document.hidden;
    if (want && !on) {
      if (RM.matches) { opts.update(0, 0); r.render(scene, cam); return; }
      on = true; last = performance.now(); raf = requestAnimationFrame(loop);
    } else if (!want && on) { on = false; cancelAnimationFrame(raf); }
  };
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
  RM.addEventListener('change', () => { on = false; cancelAnimationFrame(raf); sync(); });
  size();
  return { r, scene, cam, setActive(a) { active = a; if (a) size(); sync(); }, render() { r.render(scene, cam); } };
}

/* ---------------------------------------------------------- la rose */
function makeRose() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 512, 0, 0);
  gr.addColorStop(0, '#b80030'); gr.addColorStop(1, '#ff8aa5'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#fff0f4'; x.globalAlpha = 0.55; x.font = '600 21px sans-serif';
  let i = 0;
  for (let y = 22; y < 520; y += 26) { let xx = -((y * 7) % 90); while (xx < 512) { const w = LANGS[i++ % LANGS.length]; x.fillText(w, xx, y); xx += x.measureText(w).width + 18; } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.6, emissive: '#ff2a6a', emissiveIntensity: 0.08 });
  const N = 34;
  for (let k = 0; k < N; k++) {
    const t = Math.pow(k / (N - 1), 0.85), w = 0.26 + 0.6 * t, h = 0.36 + 0.42 * t;
    const pg = new THREE.PlaneGeometry(w, h, 10, 10); pg.translate(0, h / 2, 0);
    const R = 0.1 + 0.55 * t, pos = pg.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const px0 = pos.getX(j), y = pos.getY(j), a = px0 / R, yy = y / h;
      let px = R * Math.sin(a), pz = -(R - R * Math.cos(a));
      pz += (0.03 + 0.22 * t) * yy * yy * yy; px *= 1 - 0.25 * (1 - yy) * (1 - yy);
      pos.setXYZ(j, px, y, pz);
    }
    pg.computeVertexNormals();
    const mesh = new THREE.Mesh(pg, m), piv = new THREE.Group(); piv.add(mesh);
    mesh.rotation.x = 0.02 + 0.62 * t * t * t; mesh.position.z = 0.01 + 0.1 * t;
    piv.rotation.y = k * 2.399; piv.position.y = -0.12 * t; g.add(piv);
  }
  const sep = new THREE.MeshStandardMaterial({ color: '#2f7a4b', roughness: 0.6, side: THREE.DoubleSide });
  for (let k = 0; k < 5; k++) {
    const cg = new THREE.ConeGeometry(0.09, 0.5, 6); cg.translate(0, 0.25, 0);
    const s = new THREE.Mesh(cg, sep), p = new THREE.Group(); p.add(s); s.rotation.x = 1.9; p.rotation.y = k * 1.256; p.position.y = -0.08; g.add(p);
  }
  return g;
}
function canvasTex(draw, n = 128) {
  const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return new THREE.CanvasTexture(c);
}

/* ---------------------------------------------------------- accueil */
export function createHome(host, { onTap } = {}) {
  if (!webglOk()) return null;
  const pointer = new THREE.Vector2(), look = { x: 0, y: 0 };
  let avatars = [];
  const pr = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.32, 64), mat('#ffffff', { roughness: 0.35 })); ped.position.y = -0.16;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.02, 64), mat('#ffd6e2')); top.position.y = 0.005;
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({
    map: canvasTex((x, n) => { const gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(120,0,40,.28)'); gr.addColorStop(1, 'rgba(120,0,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, n, n); }),
    transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = -0.33;
  const rose = makeRose(); rose.position.y = 1.3; rose.scale.setScalar(1.15);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 8), mat('#2f7a4b')); stem.position.y = 0.6;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), mat('#3d9a5f')); leaf.scale.set(1, 0.25, 0.5); leaf.position.set(0.15, 0.55, 0); leaf.rotation.z = 0.5;
  pr.add(ped, top, blob, rose, stem, leaf);
  const n = 60, pg = new THREE.BufferGeometry(), pa = new Float32Array(n * 3), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { pa[i * 3] = (Math.random() - 0.5) * 4.5; pa[i * 3 + 1] = Math.random() * 3.2; pa[i * 3 + 2] = (Math.random() - 0.5) * 3; sp[i] = 0.15 + Math.random() * 0.35; }
  pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const heartTex = canvasTex((x) => { x.fillStyle = '#fff'; x.font = '52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥', 32, 36); }, 64);
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.13, map: heartTex, transparent: true, depthWrite: false, color: '#ff4d6d', opacity: 0.85 }));
  pr.add(pts);

  const view = makeView(host, {
    label: "Nos deux avatars en 3D autour d'une rose faite de je t'aime",
    fov: 30,
    frame: (cam, w, h) => { const port = h > w * 1.05; cam.position.set(0, port ? 2.6 : 2.3, port ? 10.5 : 8.2); cam.userData.base = cam.position.clone(); cam.lookAt(0, 1, 0); },
    update: (t, dt) => {
      look.x = damp(look.x, pointer.x, 4, dt); look.y = damp(look.y, pointer.y, 4, dt);
      const cam = view.cam, b = cam.userData.base;
      cam.position.x = damp(cam.position.x, b.x + pointer.x * 0.6, 3, dt); cam.position.y = damp(cam.position.y, b.y + pointer.y * 0.35, 3, dt); cam.lookAt(0, 1, 0);
      rose.rotation.y += dt * 0.25;
      const s = rose.userData.pulse || 0; rose.userData.pulse = Math.max(0, s - dt * 1.5);
      rose.scale.setScalar(1.15 * (1 + Math.sin(s * 6) * 0.08 * s)); rose.position.y = 1.3 + Math.sin(t * 1.2) * 0.05;
      const p = pts.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) + sp[i] * dt; if (y > 3.4) y = 0; p.setY(i, y); }
      p.needsUpdate = true;
      avatars.forEach((a, i) => animateAvatar(a, t, dt, { x: look.x + (a.position.x < 0 ? 0.5 : -0.5), y: look.y }, i * 1.3));
    },
  });
  view.scene.add(pr);
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const at = (e) => { const r = host.getBoundingClientRect(); return v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)); };
  host.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') pointer.copy(at(e)); });
  host.addEventListener('pointerleave', () => pointer.set(0, 0));
  host.addEventListener('click', (e) => {
    ray.setFromCamera(at(e), view.cam);
    for (let i = 0; i < avatars.length; i++) if (ray.intersectObject(avatars[i], true).length) { cheer(avatars[i]); onTap && onTap('avatar', i); return; }
    if (ray.intersectObject(rose, true).length) { rose.userData.pulse = 1; onTap && onTap('rose'); }
  });
  return {
    setAvatars(list) {
      avatars.forEach((a) => { view.scene.remove(a); disposeAvatar(a); });
      avatars = list.map((cfg, i) => {
        const a = makeAvatar(cfg);
        const x = list.length === 1 ? -1.25 : (i === 0 ? -1.25 : 1.25);
        a.position.set(x, 0, 0.3); a.rotation.y = x < 0 ? 0.35 : -0.35; view.scene.add(a); return a;
      });
      if (RM.matches) view.render();
    },
    setActive: view.setActive,
  };
}

/* ---------------------------------------------------------- studio */
export function createStudio(host) {
  if (!webglOk()) return null;
  let av = null, drag = null;
  const spin = { t: 0.4, v: 0.4 };
  const view = makeView(host, {
    label: 'Ton avatar en 3D',
    fov: 28,
    frame: (cam) => { cam.position.set(0, 1.3, 5.6); cam.lookAt(0, 0.85, 0); },
    update: (t, dt) => {
      if (!av) return;
      spin.v = damp(spin.v, spin.t, 6, dt); av.rotation.y = spin.v; if (drag === null) spin.t += dt * 0.15;
      animateAvatar(av, t, dt, { x: 0, y: 0 }, 0);
    },
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 0.12, 48), mat('#ffffff', { roughness: 0.35 })); disc.position.y = -0.06; view.scene.add(disc);
  host.addEventListener('pointerdown', (e) => { drag = e.clientX; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => { if (drag === null) return; spin.t += (e.clientX - drag) * 0.012; drag = e.clientX; });
  const up = () => { drag = null; };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  return {
    set(cfg, happy) {
      if (av) { view.scene.remove(av); disposeAvatar(av); }
      av = makeAvatar(cfg); view.scene.add(av); if (happy) av.userData.wave = 0.8;
      if (RM.matches) view.render();
    },
    cheer() { cheer(av); },
    setActive: view.setActive,
  };
}

/* ---------------------------------------------------------- portrait (mini-avatar du profil, des messages…) */
let pr = null;
const portraits = new Map();
export function avatarPortrait(cfg, px = 128) {
  const key = JSON.stringify(cfg) + px;
  if (portraits.has(key)) return portraits.get(key);
  if (!webglOk()) return '';
  if (!pr) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; pm.dispose();
    const key2 = new THREE.DirectionalLight('#fff', 2); key2.position.set(2, 4, 5); scene.add(key2, new THREE.HemisphereLight('#fff', '#cc6688', 0.7));
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30); cam.position.set(0, 1.45, 3.4); cam.lookAt(0, 1.18, 0);
    pr = { r, scene, cam };
  }
  pr.r.setSize(px, px, false);
  const a = makeAvatar(cfg); a.rotation.y = 0.25; pr.scene.add(a);
  pr.r.render(pr.scene, pr.cam);
  const url = pr.r.domElement.toDataURL('image/png');
  pr.scene.remove(a); disposeAvatar(a);
  portraits.set(key, url); return url;
}

/* ---------------------------------------------------------- le duo : vos deux avatars dans un coin, qui réagissent */
export function createBuddy(host) {
  if (!webglOk()) return null;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  r.domElement.setAttribute('aria-hidden', 'true'); host.prepend(r.domElement);
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; pm.dispose();
  const key = new THREE.DirectionalLight('#fff', 1.8); key.position.set(3, 5, 4); scene.add(key, new THREE.HemisphereLight('#fff', '#cc6688', 0.6));
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30); cam.position.set(0, 1.2, 5.2); cam.lookAt(0, 0.8, 0);
  const heartTex = canvasTex((g, n) => { g.fillStyle = '#ff3d71'; g.scale(n / 24, n / 24); g.fill(new Path2D('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z')); }, 64);
  let avs = [], hearts = [], awake = 0, raf = 0, last = 0, on = false, t = 0;
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); r.render(scene, cam); };
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; t += dt; awake -= dt;
    avs.forEach((a, i) => animateAvatar(a, t, dt, { x: i === 0 ? 0.5 : -0.5, y: 0 }, i * 1.3));
    hearts = hearts.filter((h) => {
      h.userData.life -= dt; h.position.y += dt * 0.9; h.position.x += Math.sin(t * 4 + h.userData.s) * dt * 0.3;
      h.material.opacity = Math.min(1, h.userData.life); if (h.userData.life <= 0) { scene.remove(h); h.material.dispose(); return false; } return true;
    });
    r.render(scene, cam);
    if (awake > 0 || hearts.length) raf = requestAnimationFrame(frame); else on = false;
  };
  const wake = (sec) => { awake = Math.max(awake, sec); if (!on && !RM.matches) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); } else if (RM.matches) r.render(scene, cam); };
  new ResizeObserver(size).observe(host);
  return {
    set(cfgs) {
      avs.forEach((a) => { scene.remove(a); disposeAvatar(a); });
      avs = cfgs.map((c, i) => { const a = makeAvatar(c); a.scale.setScalar(0.82); a.position.x = cfgs.length > 1 ? (i === 0 ? -0.62 : 0.62) : 0; a.rotation.y = cfgs.length > 1 ? (i === 0 ? 0.45 : -0.45) : 0.2; scene.add(a); return a; });
      wake(1.5);
    },
    /* i : quel avatar réagit (0 = moi, 1 = l'autre) ; love : des cœurs s'envolent */
    react(i = 0, love = true) {
      const a = avs[Math.min(i, avs.length - 1)]; if (!a) return;
      cheer(a);
      if (love) for (let k = 0; k < 5; k++) {
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false }));
        h.scale.setScalar(0.22 + Math.random() * 0.12); h.position.set(a.position.x + (Math.random() - 0.5) * 0.5, 1.5 + Math.random() * 0.3, 0.3);
        h.userData = { life: 1.4 + Math.random() * 0.8, s: Math.random() * 6 }; scene.add(h); hearts.push(h);
      }
      wake(2.6);
    },
  };
}

/* La rose « je t'aime » : pétales, tige, feuilles et sépales sont entièrement
   couverts de mots (des milliers d'instances, un seul appel de dessin), sur un
   corps translucide. Rendu « cinéma » : environnement HDR procédural, ombres
   douces, occlusion ambiante, sol réfléchissant, lumière volumétrique,
   poussière dans le faisceau, bloom, étalonnage et grain.
   Qualité adaptée à l'appareil : tout est allégé sur mobile. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeAvatar, animateAvatar, disposeAvatar, cheer } from './scene.js';

export const WORDS = [
  ["je t'aime", 'français'], ['I love you', 'anglais'], ['te quiero', 'espagnol'], ['ti amo', 'italien'], ['ich liebe dich', 'allemand'],
  ['eu te amo', 'portugais'], ['愛してる', 'japonais'], ['사랑해', 'coréen'], ['我爱你', 'chinois'], ['ik hou van jou', 'néerlandais'],
  ['jag älskar dig', 'suédois'], ['kocham cię', 'polonais'], ['seni seviyorum', 'turc'], ["σ' αγαπώ", 'grec'], ['я тебя люблю', 'russe'],
  ['mahal kita', 'tagalog'], ['nakupenda', 'swahili'], ['szeretlek', 'hongrois'], ["t'estimo", 'catalan'], ['te iubesc', 'roumain'],
  ['volim te', 'croate'], ['rakastan sinua', 'finnois'], ['anh yêu em', 'vietnamien'], ['mi amas vin', 'espéranto'], ['jeg elsker deg', 'norvégien'],
  ['miluji tě', 'tchèque'], ['aš tave myliu', 'lituanien'], ['es tevi mīlu', 'letton'], ['ég elska þig', 'islandais'], ['is breá liom thú', 'irlandais'],
  ["rwy'n dy garu di", 'gallois'], ['maite zaitut', 'basque'], ['aloha au iā ʻoe', 'hawaïen'], ['ua here vau ia oe', 'tahitien'], ['ndagukunda', 'kinyarwanda'],
  ['un nyi wɛ', 'fon'], ['mo nifẹ rẹ', 'yoruba'], ['nan ninna preetisuttene', 'kannada'], ['main tumse pyar karta hoon', 'hindi'], ['saya cintakan awak', 'malais'],
  ['mwen renmen w', 'créole haïtien'], ['ti tengu caru', 'corse'], ['obicham te', 'bulgare'], ['dua te', 'albanais'], ['ljubim te', 'slovène'], ['te amo', 'latin'],
];

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const rnd = (() => { let s = 20231110; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/* ------------------------------------------------------ atlas de mots */
function wordAtlas() {
  const S = 2048, RH = 96, COLS = 4, CW = S / COLS;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const slots = WORDS.map(([w], i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    let size = 70; x.font = `italic 600 ${size}px "Times New Roman", Tinos, Times, serif`;
    let wd = x.measureText(w).width;
    if (wd > CW - 20) { size = Math.floor(size * (CW - 20) / wd); x.font = `italic 600 ${size}px "Times New Roman", Tinos, Times, serif`; wd = x.measureText(w).width; }
    x.fillText(w, col * CW + 10, row * RH + 72);
    return { u: (col * CW + 6) / S, v: 1 - ((row + 1) * RH) / S, su: (wd + 8) / S, sv: RH / S, aspect: (wd + 8) / RH };
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, slots };
}

/* ------------------------------------------------------ géométrie de la rose */
const N_PETALS = 36;
function petalParams(k) {
  const t = Math.pow(k / (N_PETALS - 1), 0.9);
  return { t, w: 0.22 + 0.78 * t, h: 0.3 + 0.36 * t, R: 0.07 + 0.42 * t, curl: 0.02 + 0.42 * t * t,
    M: new THREE.Matrix4().makeRotationY(k * 2.39996).multiply(new THREE.Matrix4().makeTranslation(0, -0.2 * t * t, 0.015 + 0.2 * t)).multiply(new THREE.Matrix4().makeRotationX(0.04 + 1.15 * Math.pow(t, 2.4))) };
}
const outline = (v) => (0.55 + 0.45 * Math.sin(Math.PI * v * 0.75)) * (v > 0.82 ? Math.sqrt(Math.max(0, 1 - ((v - 0.82) / 0.18) ** 2)) : 1);
function petalPoint(p, u, v, out) {
  const x = u * p.w, y = v * p.h, a = x / p.R;
  let px = p.R * Math.sin(a), pz = -(p.R - p.R * Math.cos(a));
  pz += p.curl * v * v * v; px *= 1 - 0.25 * (1 - v) * (1 - v);
  return out.set(px, y, pz).applyMatrix4(p.M);
}
function leafPoint(L, u, v, out) {
  // u : -0.5..0.5 en travers, v : 0..1 de la base à la pointe
  const half = 0.5 * L.W * Math.pow(Math.sin(Math.PI * Math.min(v * 1.02, 1)), 0.8);
  const xw = u * 2 * half;
  const ax = v * L.len, ay = L.lift * v - L.droop * v * v;
  return out.set(ax, ay - L.fold * xw * xw * 4, xw).applyMatrix4(L.M);
}

/* le corps translucide de chaque pétale / feuille, sous les mots */
function surfaceGeometry(fn, nu, nv, clampU) {
  const pos = [], idx = [], uvs = [], P = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv; let u = i / nu - 0.5; if (clampU) u *= clampU(v);
    fn(u, v, P); pos.push(P.x, P.y, P.z); uvs.push(i / nu, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
function merge(geos) {
  let n = 0; const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + n);
    n += g.attributes.position.count; g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx); return m;
}

/* place les mots sur une surface, rangée par rangée */
function wordsOnSurface(list, fn, { rows, wordH, along = 'u', widthAt, colorAt, both = true, gap = 0.28, radial }) {
  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), Tu = new THREE.Vector3(), Tv = new THREE.Vector3(), Nn = new THREE.Vector3();
  const e = 0.004;
  for (const r of rows) {
    const span = widthAt(r); if (span.world < wordH * 1.6) continue;
    const picks = []; let used = 0;
    while (true) {
      const si = Math.floor(rnd() * WORDS.length), ww = wordH * list.slots[si].aspect;
      if (used + ww + (picks.length ? gap * wordH : 0) > span.world) break;
      used += ww + (picks.length ? gap * wordH : 0); picks.push([si, ww]);
      if (picks.length > 12) break;
    }
    if (!picks.length) continue;
    let cur = -used / 2;
    for (const [si, ww] of picks) {
      const c = (cur + ww / 2) / span.world * span.param; cur += ww + gap * wordH;
      const u = along === 'u' ? c : r, v = along === 'u' ? r : 0.5 + c;
      if (v < 0 || v > 1) continue;
      fn(u, v, P);
      Tu.subVectors(fn(u + e, v, A), fn(u - e, v, B)); Tv.subVectors(fn(u, v + e, A), fn(u, v - e, B));
      Nn.crossVectors(Tu, Tv).normalize();
      if (radial && Nn.dot(radial(P)) < 0) Nn.negate();
      const dir = (along === 'u' ? Tu : Tv).clone().normalize();
      const up = along === 'u' ? Tv : Tu;
      for (const side of both ? [1, -1] : [1]) {
        const Z = Nn.clone().multiplyScalar(side), X = dir.clone();
        let Y = new THREE.Vector3().crossVectors(Z, X);
        if (along === 'u' ? (Y.y < -0.2 || (Y.y < 0.2 && Y.dot(up) < 0)) : Y.y < 0) { X.negate(); Y = new THREE.Vector3().crossVectors(Z, X); }
        list.items.push({ p: P.clone().addScaledVector(Z, 0.0045), X, Y, Z, w: ww, h: wordH, si, col: colorAt(u, v) });
      }
    }
  }
}

function buildRose(atlas, hi) {
  const group = new THREE.Group();
  const list = { slots: atlas.slots, items: [] };
  const bodies = [], greens = [];
  const crimson = new THREE.Color('#ff3b6b'), blush = new THREE.Color('#ffc2d4'), gold = new THREE.Color('#ffe2a8');
  const radialOf = (P) => new THREE.Vector3(P.x, 0, P.z).normalize();
  // pétales
  for (let k = 0; k < N_PETALS; k++) {
    const p = petalParams(k), f = (u, v, o) => petalPoint(p, u, v, o);
    bodies.push(surfaceGeometry(f, 14, 14, outline));
    const wordH = 0.026 + 0.022 * p.t, rows = [];
    for (let v = 0.05; v < 0.97; v += (wordH * 1.12) / p.h) rows.push(v);
    wordsOnSurface(list, f, {
      rows, wordH, radial: radialOf,
      widthAt: (v) => ({ world: p.w * outline(v) * (1 - 0.25 * (1 - v) * (1 - v)) * 0.96, param: outline(v) * 0.96 }),
      colorAt: (u, v) => crimson.clone().lerp(blush, Math.min(1, v * 0.8 + p.t * 0.35 + rnd() * 0.15)).lerp(gold, rnd() < 0.06 ? 0.5 : 0),
    });
  }
  // tige
  const stemPts = []; for (let i = 0; i <= 12; i++) { const y = -0.1 - i * 0.118; stemPts.push(new THREE.Vector3(0.05 * Math.sin(y * 2.1), y, 0.03 * Math.cos(y * 1.7))); }
  const curve = new THREE.CatmullRomCurve3(stemPts), SR = 0.042;
  greens.push(new THREE.TubeGeometry(curve, 80, SR, 14, false));
  const leafGreen = new THREE.Color('#7fe08f'), deep = new THREE.Color('#3fbf7a');
  {
    const len = curve.getLength(), wordH = 0.024, ncol = Math.max(6, Math.floor((Math.PI * 2 * SR) / (wordH * 1.12)));
    const P = new THREE.Vector3(), T = new THREE.Vector3();
    for (let c = 0; c < ncol; c++) {
      let d = rnd() * 0.08;
      while (true) {
        const si = Math.floor(rnd() * WORDS.length), ww = wordH * atlas.slots[si].aspect;
        if (d + ww > len * 0.99) break;
        const s = (d + ww / 2) / len; d += ww + wordH * 0.3;
        curve.getPointAt(s, P); curve.getTangentAt(s, T);
        const ref = new THREE.Vector3(1, 0, 0);
        const n1 = new THREE.Vector3().crossVectors(T, ref).normalize(), n2 = new THREE.Vector3().crossVectors(T, n1).normalize();
        const ang = (c / ncol) * Math.PI * 2 + s * 5.0;
        const Z = n1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(n2, Math.sin(ang)).normalize();
        const X = T.clone().normalize(), Y = new THREE.Vector3().crossVectors(Z, X);
        list.items.push({ p: P.clone().addScaledVector(Z, SR + 0.004), X, Y, Z, w: ww, h: wordH, si, col: deep.clone().lerp(leafGreen, rnd()) });
      }
    }
  }
  // feuilles et sépales
  const leaves = [
    { at: 0.42, len: 0.8, W: 0.34, lift: 0.28, droop: 0.32, fold: 0.18, yaw: 0.4, tilt: 0.1 },
    { at: 0.68, len: 0.62, W: 0.3, lift: 0.22, droop: 0.28, fold: 0.18, yaw: Math.PI + 0.5, tilt: -0.1 },
  ];
  for (let i = 0; i < 5; i++) leaves.push({ sepal: true, len: 0.3, W: 0.1, lift: -0.02, droop: 0.12, fold: 0.1, yaw: i * 1.2566 + 0.3, tilt: 0 });
  for (const L of leaves) {
    const base = L.sepal ? new THREE.Vector3(0, -0.1, 0) : curve.getPointAt(L.at);
    L.M = new THREE.Matrix4().makeTranslation(base.x, base.y, base.z).multiply(new THREE.Matrix4().makeRotationY(L.yaw)).multiply(new THREE.Matrix4().makeRotationX(L.tilt));
    const f = (u, v, o) => leafPoint(L, u, v, o);
    greens.push(surfaceGeometry(f, 8, 16));
    const wordH = L.sepal ? 0.016 : 0.026, rows = [];
    for (let u = -0.36; u <= 0.37; u += (wordH * 1.15) / (L.W)) rows.push(u);
    wordsOnSurface(list, f, {
      rows, wordH, along: 'v', gap: 0.35,
      widthAt: (u) => ({ world: L.len * 0.9 * Math.max(0, 1 - Math.abs(u) * 1.6), param: 0.9 * Math.max(0, 1 - Math.abs(u) * 1.6) }),
      colorAt: () => deep.clone().lerp(leafGreen, 0.3 + rnd() * 0.7),
    });
  }

  // matériaux
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: '#7a0526', roughness: 0.42, metalness: 0, side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color('#ff7a9c'), sheenRoughness: 0.45,
    transmission: hi ? 0.35 : 0, thickness: 0.15, transparent: !hi, opacity: hi ? 1 : 0.88, emissive: '#2a0010', emissiveIntensity: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5,
  });
  const greenMat = new THREE.MeshPhysicalMaterial({ color: '#174a2a', roughness: 0.5, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#9be7a7'), emissive: '#03140a' });
  const petalsMesh = new THREE.Mesh(merge(bodies), petalMat); petalsMesh.castShadow = true; petalsMesh.receiveShadow = true;
  const greenMesh = new THREE.Mesh(merge(greens.map((g) => (g.index ? g : g))), greenMat); greenMesh.castShadow = true;
  group.add(petalsMesh, greenMesh);

  // les mots : un seul InstancedMesh
  const U = { uTime: { value: 0 }, uPulse: { value: 0 } };
  const wordMat = new THREE.MeshStandardMaterial({ map: atlas.tex, alphaTest: 0.42, roughness: 0.35, metalness: 0.05, side: THREE.FrontSide });
  wordMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uPulse = U.uPulse;
    sh.vertexShader = 'attribute vec4 aUv;\nattribute float aSeed;\nvarying float vSeed;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aUv.xy + uv * aUv.zw;\nvSeed = aSeed;');
    sh.fragmentShader = 'uniform float uTime;\nuniform float uPulse;\nvarying float vSeed;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nfloat tw = 0.5 + 0.5 * sin(uTime * 1.4 + vSeed * 40.0);\ntotalEmissiveRadiance += diffuseColor.rgb * (0.28 + 0.55 * tw * tw + uPulse * 1.2);');
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  const n = list.items.length;
  const aUv = new Float32Array(n * 4), aSeed = new Float32Array(n);
  const words = new THREE.InstancedMesh(quad, wordMat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), rot = new THREE.Matrix4();
  list.items.forEach((it, i) => {
    rot.makeBasis(it.X.normalize(), it.Y.normalize(), it.Z.normalize()); q.setFromRotationMatrix(rot);
    m.compose(it.p, q, sc.set(it.w, it.h, 1)); words.setMatrixAt(i, m); words.setColorAt(i, it.col);
    const s = atlas.slots[it.si]; aUv.set([s.u, s.v, s.su, s.sv], i * 4); aSeed[i] = rnd();
  });
  quad.setAttribute('aUv', new THREE.InstancedBufferAttribute(aUv, 4)); quad.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
  words.instanceMatrix.needsUpdate = true; words.instanceColor.needsUpdate = true;
  words.userData.items = list.items;
  group.add(words);
  return { group, words, U, count: n };
}

/* ------------------------------------------------------ lumière volumétrique */
const NOISE = `
float h31(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vnoise(p); p *= 2.02; a *= 0.5; } return s; }`;
function lightCone(top, height, radius) {
  const g = new THREE.CylinderGeometry(0.15, radius, height, 48, 24, true); g.translate(0, -height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffd9e2') }, uH: { value: height } },
    vertexShader: `varying vec3 vW; varying vec3 vN; varying float vY;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vY = -position.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uH; varying vec3 vW; varying vec3 vN; varying float vY; ${NOISE}
      void main(){ vec3 V = normalize(cameraPosition - vW); float edge = pow(abs(dot(normalize(vN), V)), 1.6);
        float along = clamp(vY / uH, 0.0, 1.0); float fade = smoothstep(0.0, 0.15, along) * (1.0 - smoothstep(0.65, 1.0, along));
        float n = fbm(vW * 1.3 + vec3(0.0, -uTime * 0.25, uTime * 0.08));
        float a = edge * fade * (0.35 + 0.9 * n) * 0.16; gl_FragColor = vec4(uColor * a, a); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.position.copy(top); mesh.renderOrder = 5;
  return mesh;
}

/* ------------------------------------------------------ poussière et cœurs */
function dust(count) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rnd()) * 3.2, a = rnd() * Math.PI * 2;
    p.set([Math.cos(a) * r, rnd() * 4.5, Math.sin(a) * r], i * 3); s[i] = rnd();
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
    vertexShader: `uniform float uTime; uniform float uPR; attribute float aSeed; varying float vA;
      void main(){ vec3 p = position; float t = uTime * (0.08 + 0.12 * aSeed);
        p.y = mod(p.y + t * 1.2, 4.5);
        p.x += sin(p.y * 1.7 + aSeed * 30.0 + uTime * 0.3) * 0.25; p.z += cos(p.y * 1.3 + aSeed * 21.0 + uTime * 0.25) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float tw = 0.5 + 0.5 * sin(uTime * 2.0 + aSeed * 50.0);
        vA = (0.25 + 0.75 * tw) * smoothstep(0.0, 0.6, p.y) * (1.0 - smoothstep(3.6, 4.5, p.y));
        gl_PointSize = (2.0 + 5.0 * aSeed) * uPR * (6.0 / -mv.z); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; gl_FragColor = vec4(vec3(1.0, 0.86, 0.9) * a, a); }`,
  });
  return new THREE.Points(g, mat);
}

/* ------------------------------------------------------ étalonnage + grain */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec2 off = c * r2 * 0.012;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.08);
      col += mix(vec3(0.03, -0.01, 0.03), vec3(0.025, 0.008, -0.02), smoothstep(0.1, 0.7, l));
      col = pow(max(col, 0.0), vec3(0.97, 1.0, 1.02));
      col *= 1.0 - smoothstep(0.18, 0.75, r2) * 0.55;
      col += (hash(vUv * uRes + fract(uTime) * 100.0) - 0.5) * 0.035;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

/* ------------------------------------------------------ la scène */
export function createRoseHero(host, { onTap, onWord } = {}) {
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return null; } catch (e) { return null; }
  const coarse = matchMedia('(pointer: coarse)').matches;
  const hi = !coarse && innerWidth > 900 && (navigator.hardwareConcurrency || 4) >= 4;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const PR = Math.min(devicePixelRatio, hi ? 1.75 : 1.3);
  renderer.setPixelRatio(PR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', "Une rose en 3D entièrement écrite avec « je t'aime » dans des dizaines de langues, entre nos deux avatars");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#12030a');
  scene.fog = new THREE.FogExp2('#12030a', 0.06);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture; scene.environmentIntensity = 0.45; pm.dispose();

  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80);
  cam.position.set(0, 2.45, 6.5);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.target.set(0, 1.62, 0); controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false; controls.enableZoom = false; controls.minDistance = 0.9; controls.maxDistance = 12;
  controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI * 0.52;
  controls.autoRotate = !RM.matches; controls.autoRotateSpeed = 0.45; controls.rotateSpeed = 0.6;
  controls.enabled = !coarse;
  controls.update();

  // lumières
  const key = new THREE.SpotLight('#fff1f4', 160, 20, 0.42, 0.85, 2);
  key.position.set(0.6, 7.2, 2.2); key.target.position.set(0, 1.2, 0);
  key.castShadow = true; key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 6;
  key.shadow.camera.near = 2; key.shadow.camera.far = 14;
  scene.add(key, key.target);
  const rim = new THREE.PointLight('#ff4d8d', 14, 9, 2); rim.position.set(-1.8, 2.6, -2.4); scene.add(rim);
  const rim2 = new THREE.PointLight('#8f7bff', 8, 9, 2); rim2.position.set(2.2, 1.6, -2); scene.add(rim2);
  scene.add(new THREE.HemisphereLight('#ffd6e2', '#1a0208', 0.25));

  // sol : miroir velours + ombres
  const floorR = 9;
  if (hi) {
    const mirror = new Reflector(new THREE.CircleGeometry(floorR, 64), { color: '#5a3040', textureWidth: 1024, textureHeight: 1024, clipBias: 0.003 });
    mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
    const veil = new THREE.Mesh(new THREE.CircleGeometry(floorR, 64), new THREE.MeshStandardMaterial({ color: '#1c040c', roughness: 0.55, transparent: true, opacity: 0.78 }));
    veil.rotation.x = -Math.PI / 2; veil.position.y = 0.002; veil.receiveShadow = true; scene.add(veil);
  } else {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(floorR, 64), new THREE.MeshStandardMaterial({ color: '#230610', roughness: 0.32, metalness: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  }
  const shadowCatcher = new THREE.Mesh(new THREE.CircleGeometry(floorR, 64), new THREE.ShadowMaterial({ opacity: 0.55, color: '#000000' }));
  shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.004; shadowCatcher.receiveShadow = true; scene.add(shadowCatcher);

  // la rose
  const atlas = wordAtlas();
  const rose = buildRose(atlas, hi);
  rose.group.scale.setScalar(1.3); rose.group.position.y = 1.95;
  scene.add(rose.group);

  // lumière volumétrique + poussière
  const cone = lightCone(new THREE.Vector3(0.6, 7.2, 2.2), 7.6, 2.6);
  cone.lookAt(new THREE.Vector3(0, 1.2, 0)); cone.rotateX(-Math.PI / 2);
  scene.add(cone);
  const motes = dust(hi ? 900 : 320); motes.material.uniforms.uPR.value = PR; scene.add(motes);

  // avatars
  let avatars = [];
  function setAvatars(list) {
    avatars.forEach((a) => { scene.remove(a); disposeAvatar(a); });
    avatars = list.map((cfg, i) => {
      const a = makeAvatar(cfg); a.scale.setScalar(0.78);
      const x = i === 0 ? -1.45 : 1.45; a.position.set(x, 0, 0.9); a.rotation.y = x < 0 ? 0.5 : -0.5;
      a.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(a); return a;
    });
    if (!running) draw(0);
  }

  // post-traitement
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: hi ? 4 : 2 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, cam));
  let gtao = null;
  if (hi) {
    gtao = new GTAOPass(scene, cam, 1, 1); gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.85;
    // les mots sont des cartes découpées : on les retire du calcul d'occlusion (sinon des rectangles sombres apparaissent)
    const r0 = gtao.render.bind(gtao);
    gtao.render = (...a) => { rose.words.visible = false; motes.visible = false; cone.visible = false; r0(...a); rose.words.visible = true; motes.visible = true; cone.visible = true; };
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.55, 0.74); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); composer.addPass(grade);

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2); grade.uniforms.uRes.value.set(w * PR, h * PR);
    cam.aspect = w / h;
    const port = h > w * 1.05; cam.fov = port ? 42 : 30;
    cam.updateProjectionMatrix(); if (!running) draw(0);
  };

  // interaction
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), look = { x: 0, y: 0 }, ptr = { x: 0, y: 0 };
  let down = null;
  const toNdc = (e) => { const r = host.getBoundingClientRect(); return v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)); };
  renderer.domElement.addEventListener('pointermove', (e) => { const p = toNdc(e); ptr.x = p.x; ptr.y = p.y; });
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; controls.autoRotate = false; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
    down = null;
    ray.setFromCamera(toNdc(e), cam);
    for (let i = 0; i < avatars.length; i++) if (ray.intersectObject(avatars[i], true).length) { cheer(avatars[i]); onTap && onTap('avatar', i); return; }
    const hit = ray.intersectObject(rose.words, false)[0];
    if (hit && hit.instanceId != null) {
      const it = rose.words.userData.items[hit.instanceId];
      pulse = 1; onWord && onWord(WORDS[it.si][0], WORDS[it.si][1]);
    } else if (ray.intersectObject(rose.group, true).length) { pulse = 1; onTap && onTap('rose'); }
  });
  let idleT = 0;
  controls.addEventListener('start', () => { idleT = 0; controls.autoRotate = false; });
  controls.addEventListener('end', () => { idleT = 0; });

  // boucle
  let running = false, visible = true, active = true, raf = 0, last = 0, pulse = 0, t0 = performance.now();
  function draw(dt) {
    const t = (performance.now() - t0) / 1000;
    rose.U.uTime.value = t; rose.U.uPulse.value = pulse;
    cone.material.uniforms.uTime.value = t; motes.material.uniforms.uTime.value = t; grade.uniforms.uTime.value = t;
    look.x = damp(look.x, ptr.x, 3, dt); look.y = damp(look.y, ptr.y, 3, dt);
    avatars.forEach((a, i) => animateAvatar(a, t, dt, { x: look.x * 0.8 + (i === 0 ? 0.45 : -0.45), y: look.y * 0.6 }, i * 1.3));
    rose.group.rotation.y += dt * 0.05;
    rose.group.position.y = 1.95 + Math.sin(t * 0.9) * 0.02;
    pulse = Math.max(0, pulse - dt * 1.2);
    controls.update(dt);
    composer.render(dt);
  }
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    idleT += dt; if (idleT > 6 && !RM.matches && !explore) controls.autoRotate = true;
    draw(dt);
  };
  const sync = () => {
    const want = visible && active && !document.hidden;
    if (want && !running) { if (RM.matches) { draw(0); return; } running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!want && running) { running = false; cancelAnimationFrame(raf); }
  };
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
  size();

  let explore = false;
  return {
    words: rose.count,
    setAvatars,
    setActive(a) { active = a; if (a) size(); sync(); },
    setExplore(on) {
      explore = on;
      controls.enabled = on || !coarse; controls.enableZoom = on; controls.enablePan = false;
      if (on) controls.autoRotate = false;
      controls.target.set(0, on ? 1.95 : 1.62, 0); controls.update();
      size();
    },
    zoom(f) {
      const off = cam.position.clone().sub(controls.target);
      off.setLength(THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance));
      cam.position.copy(controls.target).add(off); controls.update(); if (!running) draw(0);
    },
    focusBloom() { controls.target.set(0, 2.05, 0); const off = new THREE.Vector3(0.5, 0.9, 1.7); cam.position.copy(controls.target).add(off); controls.update(); if (!running) draw(0); },
  };
}

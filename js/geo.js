/* Moi aimer Toi · la distance entre nous
   Un globe en points (terres Natural Earth, domaine public, échantillonnées tous les 1,5°),
   l'arc du grand cercle entre vos deux villes et un cœur qui fait l'aller-retour. Canvas 2D, pas de 3D lourde. */
export const CITIES = [
  ['Paris', 'France', 48.857, 2.352, 'Europe/Paris'], ['Lyon', 'France', 45.764, 4.836, 'Europe/Paris'], ['Marseille', 'France', 43.296, 5.37, 'Europe/Paris'],
  ['Toulouse', 'France', 43.605, 1.444, 'Europe/Paris'], ['Bordeaux', 'France', 44.838, -0.579, 'Europe/Paris'], ['Lille', 'France', 50.629, 3.057, 'Europe/Paris'],
  ['Nantes', 'France', 47.218, -1.554, 'Europe/Paris'], ['Strasbourg', 'France', 48.573, 7.752, 'Europe/Paris'], ['Nice', 'France', 43.71, 7.262, 'Europe/Paris'],
  ['Montpellier', 'France', 43.611, 3.877, 'Europe/Paris'], ['Rennes', 'France', 48.117, -1.678, 'Europe/Paris'], ['Grenoble', 'France', 45.188, 5.724, 'Europe/Paris'],
  ['Rouen', 'France', 49.443, 1.1, 'Europe/Paris'], ['Reims', 'France', 49.258, 4.032, 'Europe/Paris'], ['Dijon', 'France', 47.322, 5.041, 'Europe/Paris'],
  ['Tours', 'France', 47.394, 0.685, 'Europe/Paris'], ['Le Havre', 'France', 49.494, 0.108, 'Europe/Paris'], ['Clermont-Ferrand', 'France', 45.778, 3.087, 'Europe/Paris'],
  ['Metz', 'France', 49.12, 6.176, 'Europe/Paris'], ['Orléans', 'France', 47.903, 1.909, 'Europe/Paris'], ['Angers', 'France', 47.478, -0.563, 'Europe/Paris'],
  ['Le Mans', 'France', 48.006, 0.199, 'Europe/Paris'], ['Brest', 'France', 48.39, -4.486, 'Europe/Paris'], ['Limoges', 'France', 45.834, 1.261, 'Europe/Paris'],
  ['Amiens', 'France', 49.894, 2.296, 'Europe/Paris'], ['Perpignan', 'France', 42.699, 2.895, 'Europe/Paris'], ['Nancy', 'France', 48.692, 6.184, 'Europe/Paris'],
  ['Cotonou', 'Bénin', 6.366, 2.418, 'Africa/Porto-Novo'], ['Porto-Novo', 'Bénin', 6.497, 2.605, 'Africa/Porto-Novo'], ['Abomey-Calavi', 'Bénin', 6.448, 2.355, 'Africa/Porto-Novo'],
  ['Ouidah', 'Bénin', 6.363, 2.085, 'Africa/Porto-Novo'], ['Parakou', 'Bénin', 9.337, 2.63, 'Africa/Porto-Novo'], ['Bohicon', 'Bénin', 7.178, 2.067, 'Africa/Porto-Novo'],
  ['Lomé', 'Togo', 6.131, 1.223, 'Africa/Lome'], ['Lagos', 'Nigeria', 6.524, 3.379, 'Africa/Lagos'], ['Abidjan', "Côte d'Ivoire", 5.36, -4.008, 'Africa/Abidjan'],
  ['Accra', 'Ghana', 5.603, -0.187, 'Africa/Accra'], ['Dakar', 'Sénégal', 14.716, -17.467, 'Africa/Dakar'], ['Douala', 'Cameroun', 4.051, 9.768, 'Africa/Douala'],
  ['Bruxelles', 'Belgique', 50.85, 4.352, 'Europe/Brussels'], ['Genève', 'Suisse', 46.204, 6.143, 'Europe/Zurich'], ['Londres', 'Royaume-Uni', 51.507, -0.128, 'Europe/London'],
  ['Montréal', 'Canada', 45.502, -73.567, 'America/Toronto'], ['Casablanca', 'Maroc', 33.573, -7.59, 'Africa/Casablanca'],
].map(([n, c, lat, lng, tz]) => ({ n, c, lat, lng, tz }));
export const cityByName = (n) => CITIES.find((c) => c.n === n) || null;

const R2D = 180 / Math.PI, D2R = Math.PI / 180;
export function km(a, b) {
  const dl = (b.lat - a.lat) * D2R, dg = (b.lng - a.lng) * D2R;
  const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(dg / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
export const localTime = (tz) => { try { return new Date().toLocaleTimeString('fr-FR', { timeZone: tz, hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

const MASK = 'ANyPAQIAoPqDAAAAgLx/ABAMAAB0+AEA8GAAgHj4AQDhKwAAaBn8AAD4fwyAAOaHD4AB6v8/wO91Gn4Axk8AACD+//////8DAwAAAID////////BAAAAAAD4//9qOBjg//////8P/P//QHAAwP3//////4P//z8YMADg/f////8/B/74/4EJBAB4+P////+fASDw/wc/AADA+f////8fCAAA+P8HHwAABvv/////P3AAAMD///EDAIAw/v////8fMAAAgP7/5w8AgIX///////8BAgAAgP//+w8AgO7///////8fBAAAAPz//38AAMD/////////CwAAAAD8//8vAQAA/v///////z8AAAAAAP///+MAAOD/////////PwAAAAAA/P//XwAAAPz/9/n/////AwAAAACA////GwAAAP7/9Pz/////BwAAAAAA/P//DwAAAOzZD57/////fwwAAAAAAP7//wcAAAD8lE84/v///z8IAAAAAAD4//8PAAAAwEOU/uf///9/BwIAAAAAAPz//wcAAADAAyD/z/////8QCAAAAAAAwP//fwAAAAA8QOT/+f///38EAQAAAAAAwP//PwAAAACAHwD8//////8YBwAAAAAAAP7//wAAAACA/wGA//////8fOQAAAAAAAAD+/z8AAAAAwP8BwP//////PxgAAAAAAAAA6P9/AAAAAAD/Px7+//////8HAAAAAAAAAAD6/xAAAAAAwP/////+/////wMAAAAAAAAAAPAfIAAAAACA//////v/////HwIAAAAAAAAAQP4AAgAAAAD8//+///T/////AQAAAAAAAAAAQH8AAAAAAAD+//8//+H/////AwAAAAAAAAAAAP0AAAAAAAD8////+T/g////BwAAAAAAAAAAAIAP0AAAAADA////P/8f+P/+PwQAAAAAAAAAAADgg8EAAAAA4P///7//D/gf/wsAAAAAAABAAAAAwI8BDAAAAMD///9//A/AH/gzAAAAAAAAAAAAAAD8BwQBAAAA/v///+d/AP6AP4AAAAAAAAAAAAAAAP4AAAAAAOD/////+QOAD/AfIAAAAAAAAAAAAAAA+AEAAAAA8P/////5AIAHwB8QAAAAAAAAAAAAAADAAQAAAADg/////zcAAAeAPuAAAAAAAAAAAAAAAAAGBAAAAID/////PwAAOADkAQAAAAAAAAAAAAAAACDwCgAAAPj/////OwCAAQAGAAAAAAAAAAAAAAAAALT/AQAAAP7/////BwBQAAQAEAAAAAAAAAAAAAAAAPr/AAAAgP//////AAAQAAEABwAAAAAAAAAAAAAAAPz/AAAAgD/+//8/AAAAAAMIAQAAAAAAAAAAAAAAAP7/AwAAgAD9//8PAAAAsAEHAAAAAAAAAAAAAAAAAP//AwAAAAD4//8HAAAAYIUDAAAAAAAAAAAAAAAAgP//BwAAAAD8//8DAAAAwOIHAAAAAAAAAAAAAAAAgP//AwAAAAD8//8BAAAAwOEDAAAAAAAAAAAAAAAAwP//NwAAAAD8//8AAAAAgOMzEAAAAAAAAAAAAAAAwP///wMAAAD4/38AAAAAAIcptgcAAAAAAAAAAAAAwP///wMAAAD4/z8AAAAAAAMQwA8BAAAAAAAAAAAA4P///wcAAAD4/w8AAAAAAAAEwG8CAAAAAAAAAAAA8P///wMAAAD8/wcAAAAAAA8A8AMAAAAAAAAAAAAA+P//fwAAAID//wEAAAAAAAgCmAABAAAAAAAAAAAA////BwAAAPD/PwAAAAAAAAAAIAAAAAAAAAAAAADw//8/AAAAgP//AQAAAAAAACAIAAAAAAAAAAAAAID//38AAAAA/v8HAQAAAAAA4BAAAAAAAAAAAAAAAP///wAAAAD+/4cBAAAAAADscAAAAAAAAAAA8P////9/AAAAAP//8QAAAAAAgP8cAAAEAAAAAAAAAAD//w8AAADw/w8OAAAAAAD8/wMAIAAAAAAAAAAA8P9/AAAAAP8/cAAAAAAA8P8fAAAAAAAAAAAAAOD//wAAAAD+f3AIAAAAAP7/P4AAAAAAAAAAAADg/z8AAAAA/j84AAAAAMD//x8AAAAAAAAAAAAA/P8AAAAA4P+DAQAAAAD8//8BAAAAAAAAAAAA8P8BAAAAgP8DAAAAAAD4//8HAAAAAAAAAAAA8P8BAAAAgP8DAAAAAAD8//8BAAAAAAAAAAAA/j8AAAAA8B8AAAAAAMD//x8AAAAAAAAAAAD4fwAAAADAPwAAAAAAwP//HwAAAAAAAAAAAPwfAAAAAOAHAAAAAADw//8DAAAAAAAAAADA/wAAAAAAHwAAAAAAwAf7AwAAAAAAAAAA4F8AAAAAAAAAAAAAACCA/gAAAAAAAAAAAPwDAAAAAAAAAAAAAAAA8AMAAAAAAAAAAPwHAAAAAAAAAAAAAAAA+AAgAAAAAAAAgB8AAAAAAAAAAAAAAAAAAgADAAAAAAAAPgAAAAAAAAAAAAAAAAAAAAAAAAAAAOADAAAAAAAAAAAAAAAABIAAAAAAAACABwAAAAAAAAAAAAAAAAAQAAAAAAAAeAAAAAAAAAAAAAAAAABgAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAMADAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAgAEAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
let DOTS = null;
function dots() {
  if (DOTS) return DOTS;
  const bin = atob(MASK), out = [];
  let i = 0;
  for (let lat = 79.5; lat >= -57; lat -= 1.5) {
    const cols = Math.max(1, Math.round(240 * Math.cos(lat * D2R)));
    for (let k = 0; k < cols; k++, i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) out.push(vec(lat, -180 + (k + 0.5) * 360 / cols));
  }
  return (DOTS = out);
}
function vec(lat, lng) { const p = lat * D2R, l = lng * D2R; return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]; }
let HEARTP = null; const HEART_D = 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z';

/* host contient un <canvas> et deux étiquettes .gl-a / .gl-b positionnées par-dessus */
export function createGlobe(host) {
  const cv = host.querySelector('canvas'), g = cv.getContext('2d');
  const la = host.querySelector('.gl-a'), lb = host.querySelector('.gl-b');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  let A = null, B = null, arc = [], W = 0, H = 0, dpr = 1, raf = 0, on = false, vis = false, t0 = performance.now();
  let rest = { lam: 0, phi: 0 }, drag = { lam: 0, phi: 0 }, dragT = { lam: 0, phi: 0 }, down = null;
  const size = () => {
    const r = host.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (!on) draw(performance.now());
  };
  function set(a, b) {
    A = a; B = b; arc = [];
    if (!a || !b) { draw(performance.now()); return; }
    const va = vec(a.lat, a.lng), vb = vec(b.lat, b.lng);
    const dot = Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]), om = Math.acos(dot) || 1e-6;
    for (let i = 0; i <= 64; i++) {
      const t = i / 64, s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
      const lift = 1 + Math.min(0.32, 0.12 + om * 0.9) * Math.sin(Math.PI * t);
      arc.push([(va[0] * s1 + vb[0] * s2) * lift, (va[1] * s1 + vb[1] * s2) * lift, (va[2] * s1 + vb[2] * s2) * lift]);
    }
    const m = [va[0] + vb[0], va[1] + vb[1], va[2] + vb[2]], n = Math.hypot(...m) || 1;
    rest = { lam: Math.atan2(m[0] / n, m[2] / n) + 0.5, phi: Math.asin(m[1] / n) * 0.55 + 12 * D2R };
    draw(performance.now());
  }
  function draw(now) {
    const t = (now - t0) / 1000;
    drag.lam += (dragT.lam - drag.lam) * 0.08; drag.phi += (dragT.phi - drag.phi) * 0.08;
    if (!down) { dragT.lam *= 0.985; dragT.phi *= 0.985; }
    const lam = rest.lam + drag.lam + (RM.matches ? 0 : Math.sin(t * 0.16) * 0.12), phi = Math.max(-1.2, Math.min(1.2, rest.phi + drag.phi));
    const cl = Math.cos(lam), sl = Math.sin(lam), cp = Math.cos(phi), sp = Math.sin(phi);
    // rotation : d'abord autour de Y (longitude), puis autour de X (latitude)
    const rot = (v) => { const x = v[0] * cl - v[2] * sl, z1 = v[0] * sl + v[2] * cl; return [x, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp]; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * 0.4, cx = W / 2, cy = H / 2;
    const P = (v) => [cx + v[0] * R, cy - v[1] * R, v[2]];
    // halo d'atmosphère
    let gr = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35);
    gr.addColorStop(0, 'rgba(255,61,113,.28)'); gr.addColorStop(0.4, 'rgba(123,92,255,.12)'); gr.addColorStop(1, 'rgba(123,92,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill();
    // sphère
    gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.45, R * 0.1, cx, cy, R);
    gr.addColorStop(0, '#3a0d24'); gr.addColorStop(0.7, '#1c0512'); gr.addColorStop(1, '#0d0208');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    // méridiens et parallèles
    g.lineWidth = 0.6; g.strokeStyle = 'rgba(255,180,205,.10)';
    for (let lo = -180; lo < 180; lo += 20) line(Array.from({ length: 37 }, (_, i) => vec(-90 + i * 5, lo)));
    for (let la2 = -60; la2 <= 75; la2 += 15) line(Array.from({ length: 73 }, (_, i) => vec(la2, -180 + i * 5)));
    function line(pts) {
      g.beginPath(); let pen = false;
      for (const v of pts) { const r = rot(v); if (r[2] < 0) { pen = false; continue; } const [x, y] = P(r); if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; } }
      g.stroke();
    }
    // terres en points, plus lumineux face à nous
    const ds = dots();
    for (let pass = 0; pass < 3; pass++) {
      g.fillStyle = ['rgba(255,143,183,.32)', 'rgba(255,170,200,.6)', 'rgba(255,214,228,.92)'][pass];
      g.beginPath();
      for (const v of ds) {
        const r = rot(v); if (r[2] <= 0.02) continue;
        const band = r[2] < 0.35 ? 0 : r[2] < 0.75 ? 1 : 2; if (band !== pass) continue;
        const [x, y] = P(r), s = 0.7 + r[2] * 0.9; g.moveTo(x + s, y); g.arc(x, y, s, 0, 6.3);
      }
      g.fill();
    }
    // reflet spéculaire
    gr = g.createRadialGradient(cx - R * 0.4, cy - R * 0.5, 0, cx - R * 0.4, cy - R * 0.5, R * 0.8);
    gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    if (!arc.length) { la && (la.hidden = true); lb && (lb.hidden = true); return; }
    // arc : caché derrière la sphère
    const pts = arc.map((v) => { const r = rot(v); const [x, y] = P(r); const hid = r[2] < 0 && Math.hypot(x - cx, y - cy) < R; return [x, y, hid]; });
    const stroke = (w, col, blur, dash, off) => {
      g.save(); g.lineWidth = w; g.strokeStyle = col; g.shadowColor = '#ff3d71'; g.shadowBlur = blur; g.lineCap = 'round';
      g.setLineDash(dash || []); g.lineDashOffset = off || 0; g.beginPath(); let pen = false;
      for (const [x, y, hid] of pts) { if (hid) { pen = false; continue; } if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; } }
      g.stroke(); g.restore();
    };
    stroke(5, 'rgba(255,61,113,.25)', 18);
    stroke(1.6, 'rgba(255,200,220,.95)', 8);
    stroke(2.4, '#fff', 10, [2, 14], -t * 30);
    // villes
    const city = (c, el, ph) => {
      const r = rot(vec(c.lat, c.lng)); const [x, y] = P(r); const seen = r[2] > 0;
      if (el) { el.hidden = !seen; el.style.transform = `translate(${x}px, ${y}px)`; }
      if (!seen) return;
      const k = RM.matches ? 0.5 : ((t * 0.6 + ph) % 1);
      g.strokeStyle = `rgba(255,120,160,${1 - k})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 4 + k * 18, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.shadowColor = '#ff3d71'; g.shadowBlur = 12; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.shadowBlur = 0;
    };
    city(A, la, 0); city(B, lb, 0.5);
    // le cœur voyageur (aller-retour, avec un léger battement)
    const u = RM.matches ? 0.5 : (Math.sin(t * 0.45 - Math.PI / 2) + 1) / 2;
    const f = u * (pts.length - 1), i0 = Math.floor(f), i1 = Math.min(pts.length - 1, i0 + 1), fr = f - i0;
    const hx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * fr, hy = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * fr;
    if (!pts[i0][2]) {
      const beat = 1 + 0.14 * Math.max(0, Math.sin(t * 7.5)) ** 8, s = 0.95 * beat;
      g.save(); g.translate(hx, hy); g.scale(s, s); g.translate(-12, -13); g.shadowColor = '#ff3d71'; g.shadowBlur = 16; g.fillStyle = '#ff3d71'; g.fill(HEARTP || (HEARTP = new Path2D(HEART_D))); g.restore();
    }
  }
  const loop = (now) => { raf = requestAnimationFrame(loop); draw(now); };
  const sync = () => {
    const want = vis && !document.hidden && !RM.matches;
    if (want && !on) { on = true; raf = requestAnimationFrame(loop); } else if (!want && on) { on = false; cancelAnimationFrame(raf); }
  };
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, l: dragT.lam, p: dragT.phi }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!down) return; dragT.lam = down.l + (e.clientX - down.x) * 0.008; dragT.phi = down.p + (e.clientY - down.y) * 0.006; if (!on) draw(performance.now()); });
  const up = () => { down = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
  size();
  return { set };
}

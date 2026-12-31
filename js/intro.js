/* Moi aimer Toi · l'ouverture
   Des milliers de particules dorées montent, dessinent une rose rien que pour elle, écrivent « je t'aime »
   dans quelques langues, refont la rose, puis se dissipent sur le site. Canvas 2D, environ 9 secondes, « Passer » à tout moment. */
// une rose au trait : cœur en spirale, pétales en coupe, tige et deux feuilles (dessin original)
function drawRose(c, w, h) {
  const R = Math.min(w * 0.2, h * 0.15), cx = w / 2, cy = h * 0.33;
  c.save(); c.translate(cx, cy); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = Math.max(3, R * 0.07);
  c.beginPath(); // la spirale du cœur
  for (let a = 0; a < Math.PI * 3.6; a += 0.08) { const r = R * (0.04 + a * 0.04); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.75 - R * 0.2; a ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke();
  const P = (pts) => { c.beginPath(); c.moveTo(pts[0] * R, pts[1] * R); for (let i = 2; i < pts.length; i += 6) c.bezierCurveTo(pts[i] * R, pts[i + 1] * R, pts[i + 2] * R, pts[i + 3] * R, pts[i + 4] * R, pts[i + 5] * R); c.stroke(); };
  P([-0.62, -0.2, -0.7, 0.35, -0.3, 0.6, 0, 0.62, 0.3, 0.6, 0.7, 0.35, 0.62, -0.2]); // pétale intérieur
  P([-0.62, -0.2, -0.5, -0.62, -0.1, -0.7, 0.05, -0.48]); P([0.62, -0.2, 0.55, -0.66, 0.15, -0.72, 0.0, -0.5]);
  P([-1, -0.25, -1.15, 0.45, -0.55, 1.0, 0, 1.0, 0.55, 1.0, 1.15, 0.45, 1, -0.25]); // la coupe
  P([-1, -0.25, -0.95, -0.75, -0.55, -0.95, -0.25, -0.62]); P([1, -0.25, 0.98, -0.78, 0.55, -0.98, 0.25, -0.62]);
  P([-1, -0.25, -1.35, -0.05, -1.3, 0.55, -0.85, 0.82]); P([1, -0.25, 1.35, -0.05, 1.3, 0.55, 0.85, 0.82]);
  P([-0.25, 0.98, -0.6, 1.1, -0.75, 1.0, -0.85, 0.82]); P([0.25, 0.98, 0.6, 1.1, 0.75, 1.0, 0.85, 0.82]); // sépales
  c.lineWidth = Math.max(3, R * 0.06);
  P([0, 1.02, 0.1, 1.8, -0.12, 2.6, 0.05, 3.5]); // la tige
  P([0.02, 2.0, 0.4, 1.7, 0.85, 1.75, 1.05, 1.95]); P([0.02, 2.0, 0.45, 2.2, 0.85, 2.15, 1.05, 1.95]); P([0.05, 2.0, 0.5, 1.95, 0.8, 1.97, 1.0, 1.95]);
  P([-0.04, 2.6, -0.4, 2.3, -0.82, 2.35, -0.98, 2.55]); P([-0.04, 2.6, -0.45, 2.78, -0.82, 2.75, -0.98, 2.55]);
  c.restore();
}


function sample(W, H, n, draw) {
  // dessine la forme hors écran, puis tire n points au hasard parmi ses pixels
  const s = Math.min(1, 900 / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x / s, y / s]);
  const out = [];
  for (let i = 0; i < n; i++) { const p = pts[(Math.random() * pts.length) | 0] || [W / 2, H / 2]; out.push([p[0] + (Math.random() - 0.5) * 2, p[1] + (Math.random() - 0.5) * 2]); }
  return out;
}

export function playIntro({ words = ["je t'aime"], font = "'Times New Roman', Tinos, serif" } = {}) {
  return new Promise((done) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const box = document.createElement('div'); box.className = 'intro'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ouverture');
    box.innerHTML = '<canvas aria-hidden="true"></canvas><p class="intro-say" aria-live="polite"></p><button class="intro-skip">Passer</button>';
    document.body.append(box);
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), say = box.querySelector('.intro-say');
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
    const N = W < 700 ? 1800 : 3200;
    const P = Array.from({ length: N }, () => ({ x: Math.random() * W, y: H + Math.random() * H * 0.5, vx: 0, vy: 0, tx: W / 2, ty: H / 2, s: 1 + Math.random() * 1.8, h: Math.random(), k: 0.018 + Math.random() * 0.03 }));
    const rosePts = sample(W, H, N, drawRose);
    const wordPts = words.map((t) => sample(W, H, N, (c, w, h) => {
      let fs = Math.min(h * 0.2, 150); c.font = `italic 700 ${fs}px ${font}`;
      while (c.measureText(t).width > w * 0.86 && fs > 20) { fs -= 4; c.font = `italic 700 ${fs}px ${font}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * 0.47);
    }));
    // scénario : [début en s, cible, légende]
    const WT = 1.6, R0 = 3.4, R1 = R0 + wordPts.length * WT;
    const steps = [[0.2, rosePts, ''], ...wordPts.map((p, i) => [R0 + i * WT, p, words[i]]), [R1, rosePts, ''], [R1 + 2.2, null, '']];
    const end = steps[steps.length - 1][0];
    let cur = -1, raf = 0, t0 = performance.now(), closing = false;
    const set = (i) => {
      cur = i; const [, pts, label] = steps[i];
      say.textContent = label;
      if (pts) P.forEach((p, j) => { p.tx = pts[j][0]; p.ty = pts[j][1]; p.vx += (Math.random() - 0.5) * 6; p.vy += (Math.random() - 0.5) * 6; });
      else P.forEach((p) => { p.tx = W / 2 + (Math.random() - 0.5) * W * 0.5; p.ty = H * 0.42 + (Math.random() - 0.5) * H * 0.3; p.k *= 0.25; });
    };
    const finish = () => {
      if (closing) return; closing = true;
      box.classList.add('out'); setTimeout(() => { cancelAnimationFrame(raf); box.remove(); removeEventListener('keydown', key, true); done(); }, 900);
    };
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); } };
    addEventListener('keydown', key, true);
    box.querySelector('.intro-skip').onclick = finish;
    box.querySelector('.intro-skip').focus();
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const t = (now - t0) / 1000, dt = Math.min(0.25, (now - last) / 1000); last = now;
      while (cur + 1 < steps.length && t >= steps[cur + 1][0]) set(cur + 1);
      if (t > end + 1.6) finish();
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(18,3,10,${Math.min(1, dt * 14)})`; g.fillRect(0, 0, W, H); // traînées douces, indépendantes du fps
      g.globalCompositeOperation = 'lighter';
      for (const p of P) {
        // ressort amorti calculé en temps réel : même rendu à 30 ou 120 images/s
        const f = 1 - Math.exp(-dt * p.k * 220);
        p.vx *= Math.exp(-dt * 5); p.vy *= Math.exp(-dt * 5);
        p.x += (p.tx - p.x) * f + p.vx * dt * 60 + Math.sin(t * 2 + p.h * 40) * 0.25;
        p.y += (p.ty - p.y) * f + p.vy * dt * 60 + Math.cos(t * 1.7 + p.h * 30) * 0.25;
        const tw = 0.6 + 0.4 * Math.sin(t * 4 + p.h * 60);
        g.fillStyle = p.h < 0.72 ? `rgba(255,${185 + (p.h * 70) | 0},105,${0.85 * tw})` : `rgba(255,${95 + (p.h * 60) | 0},145,${0.9 * tw})`;
        g.fillRect(p.x, p.y, p.s, p.s);
      }
    };
    g.fillStyle = '#12030a'; g.fillRect(0, 0, W, H);
    raf = requestAnimationFrame(frame);
  });
}

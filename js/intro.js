/* Moi aimer Toi · l'ouverture
   Des milliers de particules dorées dessinent un cœur, écrivent « je t'aime » dans quelques langues,
   puis tombent en pluie sur la rose. Canvas 2D, environ 9 secondes, « Passer » à tout moment. */
const HEART = 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z';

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
    const heartPts = sample(W, H, N, (c, w, h) => { const z = Math.min(w, h) * 0.6 / 24; c.translate(w / 2 - 12 * z, h * 0.48 - 13 * z); c.scale(z, z); c.fill(new Path2D(HEART)); });
    const wordPts = words.map((t) => sample(W, H, N, (c, w, h) => {
      let fs = Math.min(h * 0.2, 150); c.font = `italic 700 ${fs}px ${font}`;
      while (c.measureText(t).width > w * 0.86 && fs > 20) { fs -= 4; c.font = `italic 700 ${fs}px ${font}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * 0.47);
    }));
    // scénario : [début en s, cible, légende]
    const steps = [[0.2, heartPts, ''], ...wordPts.map((p, i) => [2.6 + i * 1.8, p, words[i]]), [2.6 + wordPts.length * 1.8, null, '']];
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

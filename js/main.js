/* Moi aimer Toi · v2
   Tout le site tient ici : connexion, accueil 3D, studio avatar, vision boards,
   lettres, souvenirs et la fête du 1er janvier. Les données passent par window.DB
   (Supabase, ou la démo locale avec ?demo). Aucun texte personnel dans le code :
   tout vient de la base. */
const DB = window.DB;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const pad = (n) => String(n).padStart(2, '0');
let disqT = 0; // minuterie de la disquette du jour
const rnd = (a, b) => a + Math.random() * (b - a);
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const parseDay = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const fmtDay = (d) => d ? `${d.getDate() === 1 ? '1er' : d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const SHORT_LANGS = ["je t'aime", 'I love you', 'te quiero', 'ti amo', 'ich liebe dich', 'eu te amo', '愛してる', '사랑해', '我爱你', 'ik hou van jou', 'jag älskar dig', 'kocham cię', 'seni seviyorum', "σ' αγαπώ", 'я тебя люблю', 'mahal kita', 'nakupenda', 'szeretlek', "t'estimo", 'te iubesc', 'volim te', 'rakastan sinua', 'anh yêu em', 'mi amas vin'];

const HEART = 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z';
const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4.5"/><path d="M4 21c1-4.5 4.4-6.5 8-6.5s7 2 8 6.5"/>',
  board: '<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
  pin: '<path d="M12 22v-7M8 3h8l-1 6 3 3H6l3-3z"/>',
  book: '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M9 8h7M9 12h7"/>',
  note: '<path d="M4 4h16v11l-5 5H4zM15 20v-5h5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  polaroid: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7" y="6" width="10" height="9"/>',
  star: '<path d="M12 3l2.5 6 6.5.5-5 4.2 1.6 6.3L12 16.6 6.4 20l1.6-6.3-5-4.2 6.5-.5z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  tap: '<path d="M9 11V5a2 2 0 0 1 4 0v5m0-1a2 2 0 0 1 4 0v2m0-1a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-3-5a2 2 0 0 1 3.4-2L9 15"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  images: '<rect x="7" y="3" width="14" height="14" rx="2"/><path d="M17 21H5a2 2 0 0 1-2-2V7"/><path d="M21 13l-4-4-7 7"/>',
  gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-5-6-2s4 2 6 2c2 0 6 1 6-2s-4-2-6 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  minus: '<path d="M5 12h14"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  send: '<path d="M4 12l16-8-6 16-2-7z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
};
const ic = (k, s = 20) => `<svg class="i" viewBox="0 0 24 24" style="width:${s}px;height:${s}px" aria-hidden="true">${I[k]}</svg>`;
// Le cadeau vidéo : un titre, une courte vidéo (ou une image), et un lien
function giftForm() {
  return new Promise((done) => {
    modal('Un cadeau vidéo', `<form class="form" id="gfF"><p class="muted">Il apparaît sur la surprise, caché jusqu'à son ouverture, avec la vidéo qu'elle peut lancer.</p>
      <label>Titre<input name="title" maxlength="80" required placeholder="Ex. : Ton site, rien que pour ta marque"></label>
      <label>Sous-titre <small>(facultatif)</small><input name="sub" maxlength="120" placeholder="Ex. : en ligne pour la Saint-Valentin"></label>
      <label>Vidéo <small>(mp4 ou mov, 50 Mo maximum)</small><input name="video" type="file" accept="video/mp4,video/webm,video/quicktime"></label>
      <label>Image d'affiche <small>(facultatif)</small><input name="poster" type="file" accept="image/*"></label>
      <label>Lien vers la maquette <small>(facultatif)</small><input name="url" type="url" inputmode="url" placeholder="https://…"></label>
      <button class="btn">Poser le cadeau</button></form>`, (root) => {
      $('#gfF', root).onsubmit = (e) => {
        e.preventDefault(); const f = e.currentTarget;
        const video = f.video.files[0] || null, poster = f.poster.files[0] || null, url = f.url.value.trim();
        if (!video && !poster && !url) { toast('Ajoute une vidéo, une image ou un lien'); return; }
        closeModal(); done({ title: f.title.value.trim(), sub: f.sub.value.trim(), url, video, poster });
      };
    });
    $('#modalX').addEventListener('click', () => done(null), { once: true });
  });
}
const EMO = ['💖', '😍', '🥰', '✨', '🌸', '🌷', '🌹', '🌻', '💐', '🦋', '🎀', '🎉', '🥂', '🎂', '👑', '💎', '🔥', '💜', '💙', '🐆', '✈️', '🏡', '💸', '📈', '📞', '💬', '🌍', '🫶', '😘', '🙏'];
// Peindre : un petit atelier, le dessin part sur le board en PNG transparent
function paintPad() {
  return new Promise((done) => {
    const cols = ['#1d1508', '#c99a2e', '#e8173f', '#ff8fb7', '#9d4dff', '#1c58d6', '#45c97f', '#ffffff'];
    modal('Peindre', `<div class="pad-tools"><div class="pad-cols">${cols.map((c, i) => `<button class="pc" data-c="${c}" style="background:${c}" aria-label="Couleur ${i + 1}" aria-pressed="${i === 1}"></button>`).join('')}</div>
      <label class="pad-size">Taille <input type="range" min="2" max="28" value="8" id="pSize"></label><button class="btn ghost sm" id="pClr">Effacer</button></div>
      <canvas class="pad-cv" id="pCv" width="900" height="600"></canvas>
      <div class="acts" style="margin-top:12px;justify-content:flex-end"><button class="btn" id="pOk">Poser sur le board</button></div>`, (root) => {
      const cv = $('#pCv', root), g = cv.getContext('2d'); let col = cols[1], drawn = false, last = null;
      g.lineCap = 'round'; g.lineJoin = 'round';
      const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); last = pt(e); g.beginPath(); g.fillStyle = col; g.arc(last[0], last[1], $('#pSize').value / 2 * 1.5, 0, 7); g.fill(); drawn = true; };
      cv.onpointermove = (e) => { if (!last) return; const p = pt(e); g.strokeStyle = col; g.lineWidth = $('#pSize').value * 1.5 * (e.pressure && e.pointerType === 'pen' ? e.pressure * 1.6 : 1); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; };
      cv.onpointerup = cv.onpointercancel = () => { last = null; };
      root.onclick = (e) => {
        const c = e.target.closest('[data-c]'); if (c) { col = c.dataset.c; root.querySelectorAll('.pc').forEach((x) => x.setAttribute('aria-pressed', x === c)); }
        if (e.target.closest('#pClr')) { g.clearRect(0, 0, cv.width, cv.height); drawn = false; }
        if (e.target.closest('#pOk')) {
          if (!drawn) { closeModal(); return done(null); }
          cv.toBlob((b) => { closeModal(); done(b ? new File([b], 'dessin.png', { type: 'image/png' }) : null); }, 'image/png');
        }
      };
    });
    const x = $('#modalX'), prev = x.onclick; x.addEventListener('click', () => done(null), { once: true });
  });
}
const STK = {
  heart: `<svg viewBox="0 0 24 24"><path fill="#ff3d71" d="${HEART}"/><path fill="#fff" opacity=".55" d="M6.5 7.5c1-1 2.6-.8 3.2.2-1.4-.2-2.4.4-3 1.6-.5-.6-.6-1.2-.2-1.8z"/></svg>`,
  star: '<svg viewBox="0 0 24 24"><path fill="#ffd23f" stroke="#e0a800" stroke-width=".8" d="M12 2.5l2.8 6.2 6.7.6-5.1 4.4 1.6 6.6L12 16.8l-6 3.5 1.6-6.6L2.5 9.3l6.7-.6z"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path fill="#7b5cff" d="M12 2c.8 5.3 4.7 9.2 10 10-5.3.8-9.2 4.7-10 10-.8-5.3-4.7-9.2-10-10 5.3-.8 9.2-4.7 10-10z"/></svg>',
  flower: '<svg viewBox="0 0 24 24"><g fill="#ff8fb7"><circle cx="12" cy="6" r="4"/><circle cx="18" cy="11" r="4"/><circle cx="15.5" cy="18" r="4"/><circle cx="8.5" cy="18" r="4"/><circle cx="6" cy="11" r="4"/></g><circle cx="12" cy="13" r="3.4" fill="#ffd23f"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><g stroke="#ff9f1c" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g><circle cx="12" cy="12" r="5.5" fill="#ffd23f"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#7cdcc0"/><circle cx="8.5" cy="10" r="1.4" fill="#0b3b2c"/><circle cx="15.5" cy="10" r="1.4" fill="#0b3b2c"/><path d="M7.5 14.5c2.5 3 6.5 3 9 0" stroke="#0b3b2c" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
  tulip: '<svg viewBox="0 0 24 24"><path d="M12 22V12" stroke="#3aa76d" stroke-width="1.8"/><path d="M12 17c-3 0-5-2-6-4 3 0 5 1 6 4zM12 19c3 0 5-2 6-4-3 0-5 1-6 4z" fill="#45c97f"/><path d="M7 4l2.5 3L12 3l2.5 4L17 4v5a5 5 0 0 1-10 0z" fill="#ff5c8a"/></svg>',
  rose: '<svg viewBox="0 0 24 24"><path d="M12 23v-9" stroke="#2f8f5b" stroke-width="1.8"/><path d="M12 18c-2.5-.5-4-2-4.5-3.5 2.5 0 4 1 4.5 3.5z" fill="#45c97f"/><circle cx="12" cy="8.5" r="6" fill="#d61f4f"/><path d="M12 5.5c2 0 3 1.4 2.6 3-.4 1.7-2.6 2.2-3.8 1.1-1-.9-.4-2.4.9-2.3" fill="none" stroke="#8f0d2f" stroke-width="1.2" stroke-linecap="round"/><path d="M6.5 9c.8 3 3 4.6 5.5 4.6S16.7 12 17.5 9" fill="none" stroke="#8f0d2f" stroke-width="1"/></svg>',
  daisy: '<svg viewBox="0 0 24 24"><g fill="#fff" stroke="#e8dcc0" stroke-width=".5">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="12" cy="5.5" rx="2.4" ry="4.2" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="3.2" fill="#ffc83d"/></svg>',
  butterfly: '<svg viewBox="0 0 24 24"><path d="M12 7c-2-4-9-5-9 0 0 3 3 5 8 5-4 1-6 3-5 6 1 2 5 1 6-4 1 5 5 6 6 4 1-3-1-5-5-6 5 0 8-2 8-5 0-5-7-4-9 0z" fill="#9d4dff"/><path d="M12 6v13" stroke="#2a1745" stroke-width="1.4" stroke-linecap="round"/><circle cx="7" cy="8" r="1.4" fill="#ffd6ff"/><circle cx="17" cy="8" r="1.4" fill="#ffd6ff"/></svg>',
  bow: '<svg viewBox="0 0 24 24"><path d="M12 11C9 6 3 5 3 9s6 4 9 2zM12 11c3-5 9-6 9-2s-6 4-9 2z" fill="#ff8fb7"/><path d="M11 12l-3 8 2.5-1 1 2 1.5-8zM13 12l3 8-2.5-1-1 2-1.5-8z" fill="#ff6a9a"/><circle cx="12" cy="11" r="2" fill="#e8467c"/></svg>',
  cake: '<svg viewBox="0 0 24 24"><rect x="4" y="12" width="16" height="8" rx="2" fill="#ffd9e4"/><path d="M4 15c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 4 0" fill="none" stroke="#ff6a9a" stroke-width="1.4"/><rect x="11" y="6" width="2" height="6" rx="1" fill="#7cb7ff"/><path d="M12 2.5c1.4 1.5 1.4 3 0 3.6-1.4-.6-1.4-2.1 0-3.6z" fill="#ffb020"/></svg>',
  plane: '<svg viewBox="0 0 24 24"><path d="M2 13l20-8-6 16-4-6z" fill="#1c58d6"/><path d="M12 15l10-10-14 8z" fill="#7fb2ff"/></svg>',
  leopard: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#e3b867"/><g fill="none" stroke="#3a2208" stroke-width="1.6" stroke-linecap="round"><path d="M6 7c1-1.5 3-1 3 .5"/><path d="M14 5.5c1.5-.6 3 .5 2.5 2"/><path d="M5.5 14c.5-1.5 2.5-1.5 3 0"/><path d="M13 12c1-1.2 3-.8 3 .8"/><path d="M9 18c1-1 2.6-.6 2.6.8"/><path d="M16 17c1-.8 2.4-.2 2 1"/></g></svg>'
};
const GRADS = ['linear-gradient(160deg,#ff9a8b,#ff6a88 45%,#ff99ac)', 'linear-gradient(170deg,#2b5876,#4e4376)', 'linear-gradient(180deg,#f6d365,#fda085)', 'linear-gradient(160deg,#84fab0,#8fd3f4)', 'linear-gradient(180deg,#0f2027,#2c5364)', 'linear-gradient(160deg,#a18cd1,#fbc2eb)', 'linear-gradient(180deg,#fccb90,#d57eeb)'];
const NOTE_COLORS = ['jaune', 'rose', 'lilas', 'menthe'];

/* ---------------------------------------------------------------- petits outils */
function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2200);
}
function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn._l = btn.innerHTML; btn.disabled = true; btn.textContent = label || '…'; } else { btn.disabled = false; if (btn._l) btn.innerHTML = btn._l; }
}
let modalBack = null;
function modal(title, inner, onMount) {
  const m = $('#modal');
  $('#modalBody').innerHTML = (title ? `<h2 id="modalTitle">${esc(title)}</h2>` : '<span id="modalTitle" hidden>Fenêtre</span>') + inner;
  m.hidden = false; modalBack = document.activeElement;
  onMount && onMount($('#modalBody'));
  setTimeout(() => ($('#modalBody input, #modalBody textarea, #modalBody button') || $('#modalX')).focus(), 30);
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; modalBack && modalBack.focus && modalBack.focus(); }
$('#modalX').innerHTML = ''; $('#modalX').addEventListener('click', closeModal);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#party').hidden) closeParty(); else if (!$('#modal').hidden) closeModal();
});
const filePick = (accept = 'image/*') => new Promise((res) => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
  i.onchange = () => res(i.files[0] || null); i.click();
});

/* ---------------------------------------------------------------- contexte */
const ctx = { me: null, users: [], settings: {}, other: null };
let S = null; // module 3D, chargé après la connexion
const nick = (u) => (u && (u.nickname || u.display_name || u.first_name)) || 'toi';
async function loadContext() {
  const r = await DB.me();
  ctx.me = r.user; ctx.users = r.users; ctx.settings = r.settings || {};
  ctx.other = ctx.users.find((u) => u.id !== ctx.me.id) || null;
}

/* ---------------------------------------------------------------- dates */
function together(now = new Date()) {
  const start = parseDay(ctx.settings.start_date);
  if (!start) return null;
  const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 864e5);
  let y = now.getFullYear() - start.getFullYear(), m = now.getMonth() - start.getMonth(), d = now.getDate() - start.getDate();
  if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { start, days, y, m, d };
}
function nextOn(month, day, now = new Date()) {
  let d = new Date(now.getFullYear(), month, day);
  if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d = new Date(now.getFullYear() + 1, month, day);
  return d;
}
function moments(now = new Date()) {
  const list = [];
  ctx.users.forEach((u) => { const b = parseDay(u.birthdate); if (b) list.push({ at: nextOn(b.getMonth(), b.getDate(), now), kind: 'bday', user: u }); });
  list.push({ at: nextOn(0, 1, now), kind: 'ny' });
  const s = parseDay(ctx.settings.start_date); if (s) list.push({ at: nextOn(s.getMonth(), s.getDate(), now), kind: 'us' });
  list.sort((a, b) => a.at - b.at);
  const first = list[0].at.getTime();
  return list.filter((x) => x.at.getTime() === first);
}
function momentLabel(ms) {
  const parts = ms.map((m) => m.kind === 'bday' ? (m.user.id === ctx.me.id ? 'Ton anniversaire' : `L'anniversaire de ${nick(m.user)}`) : m.kind === 'ny' ? 'La nouvelle année' : 'Notre anniversaire');
  return parts.join(' et ').replace(' et La', ' et la').replace(' et Notre', ' et notre');
}

/* ---------------------------------------------------------------- connexion */
let authTimer = 0;
async function showAuth(msg) {
  $('#app').hidden = true; $('#auth').hidden = false; hideBoot();
  $('#demoNote').hidden = !DB.demo;
  const hearts = $('.auth-hearts');
  if (!hearts.childElementCount) {
    hearts.innerHTML = Array.from({ length: 18 }, (_, i) => `<span style="left:${rnd(0, 96)}%;font-size:${rnd(16, 44)}px;animation-duration:${rnd(9, 18)}s;animation-delay:-${rnd(0, 18)}s">♥</span>`).join('');
  }
  let li = 0;
  $('.auth-mq').innerHTML = `Un site rien que pour nous deux. <em>${esc(SHORT_LANGS[0])}</em>`;
  clearInterval(authTimer);
  if (!RM.matches) authTimer = setInterval(() => {
    const em = $('.auth-mq em'); if (!em) return;
    em.style.opacity = 0; setTimeout(() => { li = (li + 1) % SHORT_LANGS.length; em.textContent = SHORT_LANGS[li]; em.style.opacity = 1; }, 380);
  }, 2000);
  const lf = $('#loginForm'), sf = $('#signupForm');
  $('.err', lf).textContent = msg || '';
  const invite = new URLSearchParams(location.search).get('invite') || '';
  const st = await DB.siteStatus().catch(() => ({ members: 0 }));
  const full = st.members >= 2;
  $('#authTabs').hidden = full; $('#signupFull').hidden = !full;
  $('#inviteField').hidden = st.members < 1 || !!invite;
  if (invite) sf.invite.value = invite;
  const showUp = (up) => {
    lf.hidden = up; sf.hidden = !up;
    $('#tabIn').setAttribute('aria-selected', !up); $('#tabUp').setAttribute('aria-selected', up);
  };
  $('#tabIn').onclick = () => showUp(false); $('#tabUp').onclick = () => showUp(true);
  if (invite && st.members === 1) { $('#inviteOk').hidden = false; showUp(true); } else showUp(false);
}
// Une date de naissance en trois listes (jour, mois, année) : plus clair qu'un champ date, partout pareil
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function dateSel(name, value) {
  const [y, m, d] = (value || '').split('-');
  const yr = new Date().getFullYear(), years = []; for (let k = yr - 12; k >= yr - 90; k--) years.push(k);
  const o = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`;
  return `<span class="dsel"><select data-p="d" aria-label="Jour"><option value="">Jour</option>${Array.from({ length: 31 }, (_, i) => o(pad(i + 1), i + 1, d)).join('')}</select>
    <select data-p="m" aria-label="Mois"><option value="">Mois</option>${MOIS.map((l, i) => o(pad(i + 1), l, m)).join('')}</select>
    <select data-p="y" aria-label="Année"><option value="">Année</option>${years.map((k) => o(k, k, y)).join('')}</select>
    <input type="hidden" name="${name}" value="${esc(value || '')}"></span>`;
}
document.addEventListener('change', (e) => {
  const w = e.target.closest('.dsel'); if (!w) return;
  const v = (p) => $(`[data-p=${p}]`, w).value, h = $('input[type=hidden]', w);
  h.value = v('d') && v('m') && v('y') ? `${v('y')}-${v('m')}-${v('d')}` : '';
});
function wireAuth() {
  const bd = $('#signupForm input[name=birthdate]'); if (bd) bd.outerHTML = dateSel('birthdate', '');
  const lf = $('#loginForm'), sf = $('#signupForm');
  lf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', lf), err = $('.err', lf);
    err.textContent = '';
    if (!lf.ident.value.trim() || !lf.password.value) { err.textContent = 'Il manque ton surnom ou ton mot de passe.'; return; }
    busy(btn, true, 'Un instant…');
    try { await DB.signIn(lf.ident.value, lf.password.value); lf.password.value = ''; await enter(); } catch (x) { err.textContent = x.message; } finally { busy(btn, false); }
  });
  let t = 0;
  sf.nickname.addEventListener('input', () => {
    clearTimeout(t); const v = sf.nickname.value.trim(), s = $('#nickStatus');
    s.textContent = ''; s.className = 'nick';
    if (v.length < 2) return;
    t = setTimeout(async () => {
      const ok = await DB.nicknameAvailable(v).catch(() => true);
      if (sf.nickname.value.trim() !== v) return;
      s.textContent = ok ? 'Joli surnom, il est libre' : 'Déjà pris, essaie un autre'; s.className = 'nick ' + (ok ? 'ok' : 'ko');
    }, 350);
  });
  sf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', sf), err = $('.err', sf);
    err.textContent = '';
    const f = Object.fromEntries(new FormData(sf));
    if (!f.first_name.trim() || !f.nickname.trim() || !f.email.trim() || !f.birthdate) { err.textContent = 'Remplis ton prénom, ton surnom, ta date de naissance et ton e-mail.'; return; }
    if ((f.password || '').length < 6) { err.textContent = 'Mot de passe : 6 caractères minimum.'; return; }
    busy(btn, true, 'Création…');
    try {
      const res = await DB.signUp({ ...f, first_name: f.first_name.trim(), last_name: (f.last_name || '').trim(), nickname: f.nickname.trim(), color: '#e8173f' });
      if (res.needsConfirm) {
        err.textContent = '';
        sf.innerHTML = '<p class="invite-ok">Ton compte est créé. Ouvre l\'e-mail qu\'on vient de t\'envoyer pour le confirmer, puis reviens te connecter.</p>';
        return;
      }
      await enter();
    } catch (x) { err.textContent = x.message; } finally { busy(btn, false); }
  });
}

/* ---------------------------------------------------------------- entrée */
function hideBoot() { $('#boot').classList.add('gone'); }
async function enter() {
  try {
    const [, mod, r3, g] = await Promise.all([loadContext(), S ? Promise.resolve(S) : import('./scene.js'), R3 ? R3 : import('./rose3d.js').catch(() => null), G ? G : import('./geo.js')]);
    S = mod; R3 = r3; G = g;
  } catch (e) {
    if (e.code === 'not_member') { await DB.signOut(); return showAuth(e.message); }
    return showAuth(e.message);
  }
  clearInterval(authTimer);
  if (location.search.includes('invite=')) history.replaceState(null, '', location.pathname + (DB.demo ? '?demo' : '') + location.hash);
  $('#auth').hidden = true; $('#app').hidden = false; hideBoot();
  paintMe();
  route();
  startHub();
  // l'ouverture en particules, une fois par jour, puis la fête si c'est le grand jour
  const ik = `mat-intro-${ctx.me.id}-${localISO(new Date())}`;
  let seen = false; try { seen = !!localStorage.getItem(ik); localStorage.setItem(ik, '1'); } catch (e) { /* rien */ }
  if (!seen || location.search.includes('intro')) { const { playIntro } = await import('./intro.js'); await playIntro({ words: ["je t'aime", 'un nyí wǎn nú we', 'I love you', 'te amo'] }); }
  maybeParty();
  setTimeout(checkDisq, 1500); clearInterval(disqT); disqT = setInterval(checkDisq, 30000);
}
function paintMe() {
  $('#meName').textContent = nick(ctx.me);
  const face = portrait(ctx.me);
  $('.me-dot').innerHTML = face ? `<img src="${face}" alt="">` : esc(nick(ctx.me).slice(0, 1).toUpperCase());
  paintBuddy();
  $('#nav').innerHTML = NAV.map(([h, k, l]) => `<a href="${h}" data-k="${k}">${ic(k === 'home' ? 'home' : k)}<span>${l}</span></a>`).join('');
}
const NAV = [['#/', 'home', 'Nous'], ['#/mots', 'chat', 'Mots'], ['#/lettres', 'mail', 'Lettres'], ['#/album', 'images', 'Album'], ['#/souvenirs', 'photo', 'Souvenirs'], ['#/vision', 'board', 'Vision'], ['#/avatar', 'user', 'Avatar']];

/* ---------------------------------------------------------------- vos avatars, partout */
function avOf(u) { const i = ctx.users.findIndex((x) => x.id === (u && u.id)); return S.cleanAvatar(u && u.avatar, i < 0 ? 0 : i); }
function portrait(u) { try { return u && S ? S.avatarPortrait(avOf(u)) : ''; } catch (e) { return ''; } }
let buddy = null, sayT = 0;
function paintBuddy() {
  if (!S) return;
  if (!buddy) buddy = S.createBuddy($('#buddy'));
  if (buddy) buddy.set([avOf(ctx.me), ...(ctx.other ? [avOf(ctx.other)] : [])]);
}
/* who : 0 = moi, 1 = l'autre */
function react(who, text) {
  buddy && buddy.react(who && ctx.other ? 1 : 0, true);
  const bd = $('#buddy'); bd.classList.add('on'); clearTimeout(bd._t); bd._t = setTimeout(() => bd.classList.remove('on'), 3800);
  const b = $('#buddySay'); if (!b || !text) return;
  b.textContent = text; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(sayT); sayT = setTimeout(() => b.classList.remove('on'), 3200);
}

/* ---------------------------------------------------------------- routeur */
const view = $('#view');
let tick = 0;
let homeEl = null, home3d = null, studioEl = null, studio3d = null;
function route() {
  if ($('#app').hidden) return;
  const path = location.hash.replace(/^#\/?/, '').split('/')[0] || '';
  const pages = { '': pageHome, avatar: pageAvatar, vision: pageVision, lettres: pageLetters, souvenirs: pageMemories, mots: pageWords, album: pageAlbum };
  const fn = pages[path] || pageHome;
  clearInterval(tick); if (globeStop) { globeStop(); globeStop = null; }
  home3d && home3d.setActive(false); studio3d && studio3d.setActive(false); setExplore(false);
  view.replaceChildren();
  view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
  $$('#nav a').forEach((a) => { if (a.getAttribute('href') === '#/' + path) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  fn();
  scrollTo({ top: 0 });
}
addEventListener('hashchange', route);

/* ---------------------------------------------------------------- accueil */
function avatarsCfg() { return ctx.users.map((u, i) => S.cleanAvatar(u.avatar, i)); }
let R3 = null, G = null, globe = null, wordT = 0;
function setExplore(on) {
  const e = homeEl && $('.ecrin', homeEl); if (!e) return;
  if (on === e.classList.contains('exploring')) return;
  e.classList.toggle('exploring', on); document.body.classList.toggle('noscroll', on);
  home3d && home3d.setExplore(on);
  if (on) $('#exClose', homeEl).focus(); else $('#explore', homeEl) && $('#explore', homeEl).focus({ preventScroll: true });
}
function showWord(w, lang) {
  const el = $('#wordPop', homeEl); if (!el) return;
  el.innerHTML = `<b>${esc(w)}</b><span>${esc(lang)}</span>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(wordT); wordT = setTimeout(() => el.classList.remove('on'), 2600);
}
/* les deux villes : la mienne (profil), la sienne (son profil, sinon le réglage partner_place) */
function places() {
  const P = (u) => (u && u.lat != null && u.lng != null ? { n: u.place || '', lat: +u.lat, lng: +u.lng, tz: (G.cityByName(u.place) || {}).tz } : null);
  let other = P(ctx.other);
  if (!other && ctx.settings.partner_place) { const c = G.cityByName(ctx.settings.partner_place); if (c) other = c; }
  return { mine: P(ctx.me), other };
}
function pageHome() {
  if (!homeEl) {
    homeEl = document.createElement('div');
    homeEl.innerHTML = `
    <section class="ecrin" aria-label="Notre rose">
      <div class="ecrin-stage" id="homeStage"></div>
      <div class="ecrin-top">
        <span class="eyebrow dark"><i class="dot"></i><span id="sinceTxt"></span></span>
        <p class="ecrin-title">Une rose faite de <em id="nWords">mille</em> <span class="nobreak">« je t'aime »</span>, en <em id="nLangs">quarante</em> langues.</p>
      </div>
      <div class="ecrin-foot">
        <div class="count"><div class="big" id="days"><span>…</span><small>jours à s'aimer</small></div><div class="units" id="units"></div></div>
        <div class="next"><div><p id="nextLbl"></p><div class="cd" id="nextCd">…</div></div><button class="btn" id="preview">${ic('gift', 18)}Aperçu de la surprise</button></div>
      </div>
      <button class="btn glass ecrin-go" id="explore">${ic('expand', 18)}Explorer la rose</button>
      <div class="explore-ui" role="toolbar" aria-label="Exploration de la rose">
        <p>Glisse pour tourner · molette ou pince pour zoomer · touche un mot</p>
        <div><button class="rb" id="exOut" aria-label="Dézoomer">${ic('minus', 20)}</button><button class="rb" id="exIn" aria-label="Zoomer">${ic('plus', 20)}</button><button class="rb" id="exClose" aria-label="Quitter l'exploration">${ic('x', 20)}</button></div>
      </div>
      <div class="word-pop" id="wordPop" aria-live="polite"></div>
    </section>
    <div class="marquee dark" aria-hidden="true"><div id="mq"></div></div>
    <section class="far" id="far">
      <div class="far-txt">
        <span class="eyebrow"><i class="dot"></i>Malgré les kilomètres</span>
        <h2 class="far-km"><b id="km">…</b> km<br><span>entre nous, et pas un de trop pour s'aimer.</span></h2>
        <div class="clocks" id="clocks"></div>
        <p class="muted" id="farFact"></p>
      </div>
      <div class="far-globe" id="globe"><canvas aria-label="Globe : la distance entre nos deux villes" role="img"></canvas><span class="gl-a"></span><span class="gl-b"></span></div>
    </section>
    <section class="wrap"><div class="bento" id="bento"></div></section>`;
    $('#preview', homeEl).addEventListener('click', () => party(moments(), true));
    $('#explore', homeEl).addEventListener('click', () => setExplore(true));
    $('#exClose', homeEl).addEventListener('click', () => setExplore(false));
    $('#exIn', homeEl).addEventListener('click', () => home3d && home3d.zoom(0.75));
    $('#exOut', homeEl).addEventListener('click', () => home3d && home3d.zoom(1.33));
    home3d = R3 && R3.createRoseHero($('#homeStage', homeEl), {
      onTap: (what, i) => { if (what === 'rose') return showWord(...R3.WORDS[Math.floor(Math.random() * R3.WORDS.length)]); toast(ctx.users[i] && ctx.users[i].id === ctx.me.id ? 'Coucou toi !' : `${nick(ctx.users[i])} te fait coucou`); },
      onWord: showWord,
    });
    if (home3d) {
      const langs = new Set(R3.WORDS.map((w) => w[1])).size;
      $('#nWords', homeEl).textContent = home3d.words.toLocaleString('fr-FR');
      $('#nLangs', homeEl).textContent = langs;
      const mq = R3.WORDS.map(([w, l]) => `<span>${esc(w)} <small>${esc(l)}</small></span><i>♥</i>`).join('');
      $('#mq', homeEl).innerHTML = mq + mq;
    } else {
      $('#homeStage', homeEl).innerHTML = `<div class="empty" style="position:absolute;inset:20px;display:grid;place-items:center">${STK.heart}</div>`;
      $('#explore', homeEl).hidden = true;
    }
    globe = G.createGlobe($('#globe', homeEl));
  }
  view.append(homeEl);
  if (home3d) { home3d.setAvatars(avatarsCfg()); home3d.setActive(true); }
  const tg = together();
  $('#sinceTxt', homeEl).textContent = tg ? `Ensemble depuis le ${fmtDay(tg.start)}` : 'Choisissez votre date dans les réglages';
  paintFar();
  const paintTick = () => {
    const now = new Date(), t = together(now);
    $('#days span', homeEl).textContent = t ? t.days.toLocaleString('fr-FR') : '?';
    $('#units', homeEl).innerHTML = t ? [[t.y, t.y > 1 ? 'ans' : 'an'], [t.m, 'mois'], [t.d, t.d > 1 ? 'jours' : 'jour'], [now.getHours(), 'h'], [now.getMinutes(), 'min'], [now.getSeconds(), 's']]
      .map(([v, l], i) => `<div><b>${i > 2 ? pad(v) : v}</b><span>${l}</span></div>`).join('') : '';
    const ms = moments(now), at = ms[0].at; let s = Math.max(0, Math.floor((at - now) / 1000));
    const D = Math.floor(s / 86400); s %= 86400;
    $('#nextLbl', homeEl).textContent = momentLabel(ms) + ' · ' + fmtDay(at);
    $('#nextCd', homeEl).textContent = D === 0 && at <= now ? "C'est aujourd'hui !" : `J-${D} · ${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
    if (now.getSeconds() === 0) paintClocks();
  };
  paintTick(); tick = setInterval(paintTick, 1000);
  paintBento();
}
function paintClocks() {
  const { mine, other } = places(), c = $('#clocks', homeEl); if (!c) return;
  const row = (p, who) => p ? `<div><span>${esc(who)} · ${esc(p.n)}</span><b>${p.tz ? G.localTime(p.tz) : '—'}</b></div>` : '';
  c.innerHTML = row(mine, 'Chez toi') + row(other, ctx.other ? `Chez ${nick(ctx.other)}` : 'Chez ton amour');
}
function paintFar() {
  const { mine, other } = places();
  globe.set(mine, other);
  $('.gl-a', homeEl).textContent = mine ? mine.n : ''; $('.gl-b', homeEl).textContent = other ? other.n : '';
  if (mine && other) {
    const d = G.km(mine, other), ms = d / 299792.458 * 1000;
    const el = $('#km', homeEl), target = Math.round(d);
    if (RM.matches) el.textContent = target.toLocaleString('fr-FR');
    else { const t0 = performance.now(); const step = (n) => { const k = Math.min(1, (n - t0) / 1600); el.textContent = Math.round(target * (1 - (1 - k) ** 3)).toLocaleString('fr-FR'); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    $('#farFact', homeEl).innerHTML = `À la vitesse de la lumière, un « je t'aime » met <b>${ms.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} millisecondes</b> pour aller de l'un à l'autre. Plus vite qu'un battement de cœur.`;
  } else {
    $('#km', homeEl).textContent = '…';
    $('#farFact', homeEl).innerHTML = `Choisissez vos deux villes dans les <a href="#" data-settings>réglages</a> pour voir le chemin de vos cœurs.`;
  }
  paintClocks();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-settings]')) { e.preventDefault(); openSettings(); } });
async function paintBento() {
  const b = $('#bento', homeEl);
  let sealed = 0, total = 0;
  try { const l = await DB.letters.list(); total = l.received.length; sealed = l.received.filter((x) => !x.is_open).length; } catch (e) { /* rien */ }
  const tile = (href, cls, icon, title, sub, count) => `<a class="tile ${cls}" href="${href}"><div class="ic">${ic(icon, 26)}</div>${count ? `<span class="count">${count}</span>` : ''}<div><h3>${title}</h3><p>${sub}</p></div></a>`;
  b.innerHTML =
    tile('#/lettres', 'hot', 'mail', total ? (sealed ? 'Une lettre t\'attend' : 'Tes lettres') : 'Lettres', total ? (sealed ? `${sealed} encore scellée${sealed > 1 ? 's' : ''}, patience…` : `${total} lettre${total > 1 ? 's' : ''} pour toi`) : 'Écris-lui quelque chose qui s\'ouvrira au bon moment.', total || '') +
    tile('#/vision', 'lilac', 'board', 'Vision boards', 'Nos rêves pour la suite, en photos, épingles et petits mots.') +
    tile('#/mots', '', 'chat', 'Mots doux', unreadWords ? `${unreadWords} nouveau${unreadWords > 1 ? 'x' : ''}, rien que pour toi.` : 'Un petit mot, et l\'autre le reçoit tout de suite.', unreadWords || '') +
    tile('#/souvenirs', 'w2', 'photo', 'Souvenirs', 'Je me souviens, tu te rappelles : à quatre mains.') +
    tile('#/album', 'lilac', 'images', 'Album', 'Toutes nos photos, rangées par albums.') +
    tile('#/avatar', '', 'user', 'Mon avatar', 'Habille ton petit toi en 3D.');
}

/* ---------------------------------------------------------------- avatar */
function pageAvatar() {
  const idx = ctx.users.findIndex((u) => u.id === ctx.me.id);
  let cfg = S.cleanAvatar(ctx.me.avatar, idx < 0 ? 0 : idx);
  if (!studioEl) {
    studioEl = document.createElement('section'); studioEl.className = 'wrap studio';
    studioEl.innerHTML = `<div class="stage" id="studioStage"><div class="hint">Glisse pour le faire tourner</div></div>
      <div><span class="eyebrow"><i class="dot"></i>Studio avatar</span>
      <h1 style="margin-top:10px">Ton petit toi en 3D</h1>
      <p class="muted" style="margin-top:8px">Il apparaît sur l'accueil, à côté de l'autre. Il te suit du regard et fait coucou quand on le touche.</p>
      <div id="opts"></div>
      <div style="display:flex;gap:10px;margin-top:24px;flex-wrap:wrap"><button class="btn" id="saveAv">Enregistrer mon avatar</button><button class="btn ghost" id="randAv">Surprends-moi</button><button class="btn ghost" data-look="0">Look afro, bouc et chaîne</button><button class="btn ghost" data-look="1">Look boucles et léopard</button></div></div>`;
    studio3d = S.createStudio($('#studioStage', studioEl));
  }
  view.append(studioEl);
  const paint = () => {
    $('#opts', studioEl).innerHTML = S.OPTS.map((o) => `<div class="opt"><h3>${o.l}</h3><div class="chips">${o.sw
      ? o.sw.map((v) => `<button class="sw" style="background:${v}" data-k="${o.k}" data-v="${v}" aria-label="${o.l} ${v}" aria-pressed="${cfg[o.k] === v}"></button>`).join('')
      : o.ch.map(([v, l]) => `<button data-k="${o.k}" data-v="${v}" aria-pressed="${cfg[o.k] === v}">${l}</button>`).join('')}</div></div>`).join('');
  };
  paint(); studio3d && studio3d.set(cfg); studio3d && studio3d.setActive(true);
  $('#opts', studioEl).onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; cfg = { ...cfg, [b.dataset.k]: b.dataset.v }; paint(); studio3d && studio3d.set(cfg, true); };
  studioEl.querySelectorAll('[data-look]').forEach((b) => { b.onclick = () => { cfg = { ...S.AV_DEFAULT[+b.dataset.look] }; paint(); studio3d && studio3d.set(cfg, true); }; });
  $('#randAv', studioEl).onclick = () => { const p = (a) => a[Math.floor(Math.random() * a.length)]; cfg = Object.fromEntries(S.OPTS.map((o) => [o.k, o.sw ? p(o.sw) : p(o.ch)[0]])); paint(); studio3d && studio3d.set(cfg, true); };
  $('#saveAv', studioEl).onclick = async (e) => {
    busy(e.currentTarget, true, 'Enregistrement…');
    try { await DB.saveProfile({ avatar: cfg }); ctx.me.avatar = cfg; const u = ctx.users.find((x) => x.id === ctx.me.id); if (u) u.avatar = cfg; studio3d && studio3d.cheer(); toast('Avatar enregistré'); paintMe(); react(0, 'Nouveau look !'); } catch (x) { toast(x.message); } finally { busy(e.currentTarget, false); }
  };
}

/* ---------------------------------------------------------------- vision boards */
const BW = 1200, BH = 800;
let curBoard = null;
const REVEAL_AT = '2027-01-01T00:00:00+01:00'; // minuit à Cotonou comme à Paris (UTC+1)
function fmtReveal() { return new Date(REVEAL_AT).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); }
// Le point de départ de la surprise : une mise en page « nous en 2027 » à compléter avec vos photos.
async function seedSurprise(id) {
  const d = await DB.boards.get(id); if (d.items.length) return;
  const it = [
    { kind: 'carnet', content: 'Ce que je nous souhaite\npour cette année.\nTouche ici pour l\'écrire.', data: { title: 'Nous, en 2027' }, x: 430, y: 36, w: 330, rot: -1 },
    { kind: 'polaroid', content: 'Nous', data: { grad: 2 }, x: 60, y: 60, w: 230, rot: -4 },
    { kind: 'polaroid', content: 'Toi, ta réussite', data: { grad: 5 }, x: 880, y: 70, w: 230, rot: 3 },
    { kind: 'goals', content: 'Nos objectifs 2027', data: { items: [['Ton business qui grandit', false], ['Un plus beau chiffre d\'affaires', false], ['Se parler plus, et mieux', false], ['Réduire la distance', false]] }, x: 470, y: 390, w: 300, rot: 1.5 },
    { kind: 'note', content: 'Ajoute ici le lien de sa boutique ou une photo de ses créations.', color: 'jaune', data: {}, x: 90, y: 460, w: 230, rot: -3 },
    { kind: 'pin', content: 'Une idée pour nous', data: { grad: 1 }, x: 880, y: 430, w: 210, rot: -2 },
    { kind: 'sticker', content: 'heart', data: {}, x: 360, y: 330, w: 90, rot: -12 },
    { kind: 'sticker', content: 'star', data: {}, x: 800, y: 330, w: 80, rot: 10 },
  ];
  for (const x of it) await DB.boards.addItem(id, x);
}
async function pageVision() {
  view.innerHTML = `<section class="wrap"><div class="head"><div><span class="eyebrow"><i class="dot"></i>Vision boards</span><h1 style="margin-top:8px">On dessine la suite</h1></div><div class="tabs" id="btabs"></div></div><div id="bzone"><div class="empty">Chargement…</div></div></section>`;
  let boards;
  try { boards = await DB.boards.list(); } catch (e) { $('#bzone').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const label = (b) => b.surprise ? (b.revealed ? 'Notre 2027 ✨' : b.mine ? 'Surprise de minuit' : 'Surprise') : b.owner_id == null ? 'Nous deux' : b.owner_id === ctx.me.id ? 'Le mien' : nick(ctx.users.find((u) => u.id === b.owner_id)) || 'Board';
  const order = (b) => b.surprise && b.revealed ? -1 : b.owner_id == null ? 0 : b.surprise ? 0.5 : b.owner_id === ctx.me.id ? 1 : 2;
  boards = boards.filter((b) => b.owner_id == null || ctx.users.some((u) => u.id === b.owner_id)).sort((a, b) => order(a) - order(b));
  if (!boards.some((b) => b.id === curBoard)) curBoard = boards[0] && boards[0].id;
  const canPrepare = Date.parse(REVEAL_AT) > Date.now() && !boards.some((b) => b.surprise && b.mine);
  const paintTabs = () => { $('#btabs').innerHTML = boards.map((b) => `<button data-b="${b.id}" aria-pressed="${b.id === curBoard}">${b.hidden || (b.locked && !b.revealed) ? ic('lock', 16) : ''}${esc(label(b))}</button>`).join('') + (canPrepare ? `<button data-mk class="mk">${ic('star', 16)}Préparer la surprise de minuit</button>` : ''); };
  paintTabs();
  $('#btabs').onclick = async (e) => {
    if (e.target.closest('[data-mk]')) {
      const btn = e.target.closest('[data-mk]'); btn.disabled = true;
      try { curBoard = await DB.boards.surprise('Notre 2027'); await seedSurprise(curBoard); pageVision(); } catch (x) { toast(x.message); btn.disabled = false; }
      return;
    }
    const t = e.target.closest('[data-b]'); if (!t) return; curBoard = +t.dataset.b; paintTabs(); openBoard(curBoard, boards, paintTabs);
  };
  if (curBoard) openBoard(curBoard, boards, paintTabs);
}
async function openBoard(id, boards, paintTabs) {
  const zone = $('#bzone');
  let data;
  try { data = await DB.boards.get(id); } catch (e) { zone.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (curBoard !== id) return;
  const { board, items } = data, mine = board.owner_id === ctx.me.id, edit = !!board.can_edit;
  const hidden = !!board.hidden;
  zone.innerHTML = `
    ${edit ? `<div class="tools" id="tools">
      <button data-add="image">${ic('photo')}<span>Photo</span></button>
      <button data-add="pin">${ic('pin')}<span>Pinterest</span></button>
      <button data-add="carnet">${ic('book')}<span>Carnet</span></button>
      <button data-add="note">${ic('note')}<span>Post-it</span></button>
      <button data-add="goals">${ic('list')}<span>Objectifs</span></button>
      <button data-add="polaroid">${ic('polaroid')}<span>Polaroid</span></button>
      <button data-add="sticker">${ic('star')}<span>Stickers & fleurs</span></button>
      <button data-add="emoji"><span aria-hidden="true" style="font-size:18px">😍</span><span>Emojis</span></button>
      <button data-add="paint">${ic('edit')}<span>Peindre</span></button>
      ${mine && board.surprise ? `<button data-add="gift"><span aria-hidden="true" style="font-size:18px">🎁</span><span>Cadeau vidéo</span></button>` : ''}
      <span class="sep"></span>
      ${mine && !board.surprise ? `<button class="lockbtn" id="lockBtn" aria-pressed="${board.locked}">${ic(board.locked ? 'lock' : 'unlock')}<span>${board.locked ? 'Verrouillé' : 'Verrouiller'}</span></button>` : ''}
      <form class="pinform" id="pinform" hidden><input name="url" type="url" inputmode="url" placeholder="Colle le lien d'une épingle (pinterest.fr/pin/… ou pin.it/…)" aria-label="Lien Pinterest"><button class="btn sm" type="submit">Ajouter</button></form>
      <div class="stickers emojis" id="emojis" hidden>${EMO.map((k) => `<button class="iconbtn" data-emo="${k}">${k}</button>`).join('')}</div>
      <div class="stickers" id="stickers" hidden>${Object.keys(STK).map((k) => `<button class="iconbtn" data-stk="${k}" aria-label="Sticker ${k}">${STK[k]}</button>`).join('')}</div>
    </div>` : ''}
    <div class="boardwrap" id="bwrap"><div class="boardsize" id="bsize"><div class="board" id="board"></div></div></div>
    <p class="muted small" style="margin:10px 4px 0">${hidden ? '' : board.surprise && mine && !board.revealed ? `Ta surprise est cachée : jusqu'à minuit, l'autre ne voit qu'un cadenas, même dans la base de données. Elle s'ouvre le ${fmtReveal()}.` : edit ? 'Déplace tout au doigt ou à la souris. Touche un texte pour l\'écrire.' : 'Tu regardes son board : lui seul peut le modifier.'}</p>`;
  const el = $('#board'), wrap = $('#bwrap'), size = $('#bsize');
  el.dataset.bg = board.background || 'paper';
  let scale = 1;
  const fit = () => {
    scale = Math.max(0.55, Math.min(1, wrap.clientWidth / BW));
    el.style.transform = `scale(${scale})`; size.style.width = BW * scale + 'px'; size.style.height = BH * scale + 'px';
  };
  fit(); new ResizeObserver(fit).observe(wrap);
  if (hidden && board.surprise) {
    el.insertAdjacentHTML('beforeend', `<div class="lockcover surprisecover"><div class="pad"><div class="ring">${ic('star', 36)}</div><h2>Une surprise t'attend</h2><p class="muted">Elle s'ouvre à minuit, pile pour ton anniversaire. Même la base de données la garde secrète jusque-là.</p><p class="cd" id="surCd"></p></div></div>`);
    const tick = () => { const n = $('#surCd'); if (!n) return clearInterval(cdT); const d = Date.parse(board.reveal_at) - Date.now(); if (d <= 0) { clearInterval(cdT); pageVision(); return; } const h = Math.floor(d / 3.6e6), m = Math.floor(d / 6e4) % 60, sec = Math.floor(d / 1e3) % 60; n.textContent = `${h ? h + ' h ' : ''}${String(m).padStart(2, '0')} min ${String(sec).padStart(2, '0')} s`; };
    const cdT = setInterval(tick, 1000); tick();
  } else if (hidden) {
    el.insertAdjacentHTML('beforeend', `<div class="lockcover"><div class="pad"><div class="ring">${ic('lock', 36)}</div><h2>Son board est verrouillé</h2><p class="muted">Rien à voir ici pour l'instant. Même la base de données te le cache.</p></div></div>`);
  }
  const list = items.slice();
  const render = () => { el.querySelectorAll('.it').forEach((n) => n.remove()); el.insertAdjacentHTML('afterbegin', list.map(itemHTML).join('')); };
  function itemHTML(it) {
    const d = it.data || {}, g = GRADS[(d.grad ?? it.id) % GRADS.length];
    const ed = edit ? ' data-edit' : '';
    let inner = '';
    const src = it.image_url || (/^https:\/\//.test(d.src || '') ? d.src : '');
    switch (it.kind) {
      case 'image': if (d.gift) {
        const link = /^https:\/\//.test(d.url || '') ? d.url : '';
        inner = `<div class="k-gift"><div class="gf-rib">🎁 Un cadeau pour toi</div><h4>${esc(d.title || 'Ton cadeau')}</h4>${d.sub ? `<p class="gf-sub">${esc(d.sub)}</p>` : ''}
          ${it.video_url ? `<video src="${esc(it.video_url)}" ${src ? `poster="${esc(src)}"` : ''} controls playsinline preload="metadata"></video>` : src ? `<img src="${esc(src)}" alt="" draggable="false">` : ''}
          ${link ? `<a class="btn sm" href="${esc(link)}" target="_blank" rel="noopener">Voir la maquette</a>` : ''}</div>`;
        break;
      }
      if (d.draw) { inner = `<div class="k-draw">${src ? `<img src="${esc(src)}" alt="Dessin" loading="lazy" draggable="false">` : ''}</div>`; break; }
        inner = `<div class="k-photo">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<div style="aspect-ratio:4/3;background:${g}"></div>`}${it.content || edit ? `<p data-f="content"${ed}>${esc(it.content)}</p>` : ''}</div>`; break;
      case 'pin': inner = `<div class="k-pin"><div class="img" style="--g:${g}">${src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<div style="height:200px"></div>'}</div><p data-f="content"${ed}>${esc(it.content)}</p>${/^https:\/\//.test(d.url || '') ? `<a href="${esc(d.url)}" target="_blank" rel="noopener">${ic('pin', 12)}Voir sur Pinterest</a>` : `<a>${ic('pin', 12)}Pinterest</a>`}</div>`; break;
      case 'polaroid': inner = `<div class="k-pol"><div class="img" style="--g:${g}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</div><p data-f="content"${ed}>${esc(it.content)}</p></div>`; break;
      case 'carnet': inner = `<div class="k-carnet"><h4 data-f="data.title"${ed}>${esc(d.title || 'Page')}</h4><div data-f="content"${ed}>${esc(it.content)}</div></div>`; break;
      case 'goals': case 'goal': {
        const goals = Array.isArray(d.items) ? d.items : [[it.content, !!it.done]];
        inner = `<div class="k-goals"><h4 data-f="${it.kind === 'goal' ? 'x' : 'content'}"${it.kind === 'goals' ? ed : ''}>${esc(it.kind === 'goal' ? 'Objectif' : it.content || 'Objectifs')}</h4>${goals.map(([t, c], gi) => `<label><input type="checkbox" data-g="${gi}" ${c ? 'checked' : ''} ${edit ? '' : 'disabled'}><span data-f="goal:${gi}"${ed}>${esc(t)}</span></label>`).join('')}${edit && it.kind === 'goals' ? '<button class="add" data-addgoal>+ ajouter</button>' : ''}</div>`;
        break;
      }
      case 'sticker': inner = `<div class="k-stk">${STK[it.content] || `<div class="emo">${esc(it.content)}</div>`}</div>`; break;
      default: inner = `<div class="k-note ${esc(it.color || '')}" data-f="content"${ed}>${esc(it.content)}</div>`;
    }
    return `<div class="it" data-id="${it.id}" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;transform:rotate(${it.rot || 0}deg);z-index:${it.z}">${inner}${edit ? `<button class="del" data-del aria-label="Retirer">${ic('x', 14)}</button>` : ''}</div>`;
  }
  render();
  if (!list.length && !hidden) el.insertAdjacentHTML('beforeend', `<div class="empty" id="bempty" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:440px">${edit ? 'Ton board est tout neuf. Ajoute une photo, une épingle Pinterest, une page de carnet…' : 'Rien ici pour l\'instant.'}</div>`);
  if (hidden || !edit) return;

  const find = (n) => list.find((x) => x.id === +n.closest('.it').dataset.id);
  let topZ = Math.max(1, ...list.map((x) => x.z || 1));
  // déplacer
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    const n = e.target.closest('.it'); if (!n) return;
    if (e.target.closest('input,button,a,video,[contenteditable=true]')) return;
    const it = find(n);
    drag = { n, it, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, moved: false, target: e.target };
    n.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / scale, dy = (e.clientY - drag.sy) / scale;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) { drag.moved = true; drag.n.classList.add('drag'); drag.it.z = ++topZ; drag.n.style.zIndex = topZ; }
    drag.it.x = Math.round(Math.max(-40, Math.min(BW - 60, drag.ox + dx))); drag.it.y = Math.round(Math.max(-40, Math.min(BH - 60, drag.oy + dy)));
    drag.n.style.left = drag.it.x + 'px'; drag.n.style.top = drag.it.y + 'px';
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null; d.n.classList.remove('drag');
    if (d.moved) { react(0, 'Bien placé !'); DB.boards.updateItem(d.it.id, { x: d.it.x, y: d.it.y, z: d.it.z }).catch((x) => toast(x.message)); return; }
    const f = d.target.closest('[data-edit]');
    $$('.it.sel', el).forEach((x) => x.classList.remove('sel')); d.n.classList.add('sel');
    if (f) {
      f.contentEditable = 'true'; f.focus();
      const r = document.createRange(); r.selectNodeContents(f); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', () => { if (drag) { drag.n.classList.remove('drag'); drag = null; } });
  // écrire
  el.addEventListener('focusout', (e) => {
    const f = e.target.closest('[data-f]'); if (!f || f.contentEditable !== 'true') return;
    f.contentEditable = 'false';
    const it = find(f), key = f.dataset.f, val = f.innerText.replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
    const data = { ...(it.data || {}) }; let fields;
    if (key === 'content') { if (val === (it.content || '')) return; it.content = val; fields = { content: val }; }
    else if (key === 'data.title') { data.title = val; it.data = data; fields = { data }; }
    else if (key.startsWith('goal:')) { const gi = +key.slice(5); data.items = (data.items || []).map((g, i) => i === gi ? [val, g[1]] : g).filter((g, i) => g[0] || i !== gi); it.data = data; fields = { data }; }
    if (fields) DB.boards.updateItem(it.id, fields).catch((x) => toast(x.message));
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.isContentEditable) e.target.blur(); });
  el.addEventListener('change', (e) => {
    const c = e.target.closest('[data-g]'); if (!c) return;
    const it = find(c);
    if (it.kind === 'goal') { it.done = c.checked; DB.boards.updateItem(it.id, { done: c.checked }).catch((x) => toast(x.message)); return; }
    const data = { ...(it.data || {}) }; data.items = (data.items || []).map((g, i) => i === +c.dataset.g ? [g[0], c.checked] : g); it.data = data;
    DB.boards.updateItem(it.id, { data }).catch((x) => toast(x.message));
    if (c.checked) toast('Bravo !');
  });
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-del]')) {
      const it = find(e.target);
      try { await DB.boards.deleteItem(it); list.splice(list.indexOf(it), 1); render(); } catch (x) { toast(x.message); }
    } else if (e.target.closest('[data-addgoal]')) {
      const it = find(e.target), data = { ...(it.data || {}) }; data.items = [...(data.items || []), ['', false]]; it.data = data;
      render();
      const spans = $$(`.it[data-id="${it.id}"] [data-f^="goal:"]`, el), last = spans[spans.length - 1];
      if (last) { last.contentEditable = 'true'; last.focus(); }
    }
  });
  // ajouter
  const spot = (w) => {
    const vx = wrap.scrollLeft / scale, vw = Math.min(BW, wrap.clientWidth / scale);
    return { x: Math.round(Math.max(10, Math.min(BW - w - 10, vx + rnd(0.15, 0.6) * vw))), y: Math.round(rnd(40, BH - 320)), rot: +rnd(-5, 5).toFixed(1) };
  };
  const add = async (fields, file, video) => {
    try {
      if (video) toast('Envoi de la vidéo…');
      const it = await DB.boards.addItem(id, { ...spot(fields.w), ...fields }, file, video);
      react(0, 'Ajouté au board ✨');
      list.push(it); topZ = Math.max(topZ, it.z || 0); render(); $('#bempty') && $('#bempty').remove(); toast('Ajouté au board');
      const n = $(`.it[data-id="${it.id}"]`, el); n && n.animate && !RM.matches && n.animate([{ transform: `rotate(${it.rot}deg) scale(.6)`, opacity: 0 }, { transform: `rotate(${it.rot}deg) scale(1)`, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } catch (x) { toast(x.message); }
  };
  $('#tools').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-add]'), s = e.target.closest('[data-stk]'), em = e.target.closest('[data-emo]');
    if (em) { $('#emojis').hidden = true; return add({ kind: 'sticker', content: em.dataset.emo, w: 80, rot: Math.round(rnd(-15, 15)) }); }
    if (s) { $('#stickers').hidden = true; return add({ kind: 'sticker', content: s.dataset.stk, w: 96, rot: Math.round(rnd(-15, 15)) }); }
    if (!b) return;
    const k = b.dataset.add, grad = Math.floor(rnd(0, GRADS.length));
    if (k === 'pin') { $('#pinform').hidden = !$('#pinform').hidden; $('#stickers').hidden = true; if (!$('#pinform').hidden) $('#pinform').url.focus(); return; }
    if (k === 'sticker') { $('#stickers').hidden = !$('#stickers').hidden; $('#pinform').hidden = true; $('#emojis').hidden = true; return; }
    if (k === 'emoji') { $('#emojis').hidden = !$('#emojis').hidden; $('#pinform').hidden = true; $('#stickers').hidden = true; return; }
    if (k === 'gift') { const g = await giftForm(); if (g) add({ kind: 'image', content: '', w: 420, rot: 0, data: { gift: true, title: g.title, sub: g.sub, url: g.url } }, g.poster, g.video); return; }
    if (k === 'paint') { const f = await paintPad(); if (f) add({ kind: 'image', content: '', w: 340, data: { draw: true } }, f); return; }
    if (k === 'image') { const f = await filePick(); if (f) add({ kind: 'image', content: '', w: 280 }, f); return; }
    if (k === 'polaroid') { const f = await filePick(); add({ kind: 'polaroid', content: 'Légende', w: 230, data: { grad } }, f || undefined); return; }
    if (k === 'carnet') return add({ kind: 'carnet', content: 'Écris ici…', w: 320, data: { title: 'Nouvelle page' } });
    if (k === 'note') return add({ kind: 'note', content: 'Une idée…', w: 210, color: NOTE_COLORS[Math.floor(rnd(0, 4))] });
    if (k === 'goals') return add({ kind: 'goals', content: 'Objectifs', w: 270, data: { items: [['Premier objectif', false]] } });
  });
  $('#pinform').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget, url = f.url.value.trim(), btn = $('button', f);
    if (!url) return;
    busy(btn, true, 'Lecture…');
    try {
      let r;
      if (/\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url) && /^https:\/\//.test(url)) r = { image: url, title: '', url: '' };
      else r = await DB.pinPreview(url);
      await add({ kind: 'pin', content: r.title || 'Épingle', w: 210, data: { src: r.image || '', url: r.url || url, grad: Math.floor(rnd(0, GRADS.length)) } });
      f.url.value = ''; f.hidden = true;
    } catch (x) { toast(x.message); } finally { busy(btn, false); }
  });
  const lb = $('#lockBtn');
  if (lb) lb.addEventListener('click', async () => {
    try {
      const b = await DB.boards.update(id, { locked: !board.locked });
      board.locked = b.locked; const bb = boards.find((x) => x.id === id); if (bb) bb.locked = b.locked;
      lb.setAttribute('aria-pressed', b.locked); lb.innerHTML = `${ic(b.locked ? 'lock' : 'unlock')}<span>${b.locked ? 'Verrouillé' : 'Verrouiller'}</span>`;
      paintTabs(); toast(b.locked ? 'Verrouillé : personne d\'autre ne le voit' : 'Board visible par vous deux');
    } catch (x) { toast(x.message); }
  });
}

/* ---------------------------------------------------------------- lettres */
function inviteCard() {
  const code = ctx.settings.invite_code;
  if (!code || ctx.users.length >= 2) return '';
  const link = location.origin + location.pathname + '?invite=' + encodeURIComponent(code);
  return `<div class="invite-card"><b>Sa place est réservée</b><p>Envoie-lui ce lien le jour J. Il ouvre directement la création de son compte, et tes lettres l'y attendront.</p>
    <div class="invite-row"><code>${esc(link)}</code><button class="btn ghost sm" data-copy="${esc(link)}">${ic('copy', 16)}Copier</button></div></div>`;
}
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  try { await navigator.clipboard.writeText(c.dataset.copy); toast('Lien copié'); } catch (x) { toast('Copie impossible : sélectionne le lien à la main'); }
});
const countdown = (d) => {
  let s = Math.max(0, Math.floor((d - Date.now()) / 1000)); const D = Math.floor(s / 86400); s %= 86400;
  return D > 0 ? `dans ${D} j ${Math.floor(s / 3600)} h` : `dans ${Math.floor(s / 3600)} h ${pad(Math.floor((s % 3600) / 60))} min`;
};
async function pageLetters() {
  view.innerHTML = `<section class="wrap"><div class="head"><div><span class="eyebrow"><i class="dot"></i>Lettres</span><h1 style="margin-top:8px">Des mots qui s'ouvrent au bon moment</h1></div><div class="head-acts"><button class="btn" id="write">${ic('edit', 18)}Écrire une lettre</button><button class="btn lilac" id="surp">${ic('gift', 18)}Préparer une surprise</button></div></div>
    <div id="recv" class="letters"><div class="empty">Chargement…</div></div>
    <div id="inv" style="margin-top:26px"></div>
    <h2 style="margin-top:34px">Celles que tu as écrites</h2><div class="sent" id="sent"></div></section>`;
  $('#inv').innerHTML = inviteCard();
  $('#write').onclick = () => editLetter(null);
  $('#surp').onclick = () => editSurprise(null);
  let data;
  try { data = await DB.letters.list(); } catch (e) { $('#recv').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const from = (id) => nick(ctx.users.find((u) => u.id === id));
  $('#recv').innerHTML = data.received.length ? data.received.map((l) => {
    const at = l.unlock_at ? new Date(l.unlock_at) : null;
    return `<button class="env ${l.is_open ? '' : 'sealed'} ${l.kind === 'surprise' ? 'gift' : ''}" data-l="${l.id}" aria-label="${esc(l.title)}"><span class="back"></span><span class="paper"></span><span class="front"></span><span class="flap"></span><span class="seal"><svg viewBox="0 0 24 24"><path d="${HEART}"/></svg></span>
      <span class="lbl">${esc(l.title)}<small>De ${esc(from(l.from_id))} · ${l.is_open ? (l.opened_at ? 'déjà ouverte' : 'à ouvrir') : 's\'ouvre ' + countdown(at)}</small></span></button>`;
  }).join('') : '<div class="empty">Pas encore de lettre pour toi… mais ça viendra.</div>';
  $('#recv').onclick = async (e) => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    const l = data.received.find((x) => x.id === +b.dataset.l);
    if (!l.is_open) return toast(`Pas encore… elle s'ouvre le ${fmtDay(new Date(l.unlock_at))}`);
    try {
      const full = await DB.letters.open(l);
      if (full.kind === 'surprise') return slideshow(full.title, full.body, full.photo_urls || [], from(full.from_id));
      modal('', `<div class="paperview"><h2>${esc(full.title)}</h2>${esc(full.body)}</div><p class="muted small" style="margin-top:10px">De ${esc(from(full.from_id))}</p>`);
    } catch (x) { toast(x.message); }
  };
  $('#sent').innerHTML = data.sent.length ? data.sent.map((l) => `<div class="row">${l.kind === 'surprise' ? `<span class="gi">${ic('gift', 18)}</span>` : ''}<b>${esc(l.title)}</b><span class="pill ${l.is_open ? '' : 'hot'}">${l.to_id ? 'Pour ' + esc(from(l.to_id)) : 'Remise à son inscription'} · ${l.unlock_at ? (l.is_open ? 'ouverte depuis le ' : 's\'ouvre le ') + fmtDay(new Date(l.unlock_at)) : 'lisible tout de suite'}</span>
    ${l.kind === 'surprise' ? `<button class="btn ghost sm" data-pv="${l.id}">Aperçu</button>` : ''}<button class="btn ghost sm" data-ed="${l.id}">${ic('edit', 16)}Modifier</button><button class="btn ghost sm" data-rm="${l.id}" aria-label="Supprimer">${ic('trash', 16)}</button></div>`).join('') : '<p class="muted">Aucune pour l\'instant.</p>';
  $('#sent').onclick = async (e) => {
    const ed = e.target.closest('[data-ed]'), rm = e.target.closest('[data-rm]'), pv = e.target.closest('[data-pv]');
    if (ed) { const l = data.sent.find((x) => x.id === +ed.dataset.ed); if (l.kind === 'surprise') editSurprise(l); else editLetter(l); }
    if (pv) { const l = data.sent.find((x) => x.id === +pv.dataset.pv); DB.signMany(l.photos || []).then((u) => slideshow(l.title, l.body, u)); }
    if (rm) {
      const l = data.sent.find((x) => x.id === +rm.dataset.rm);
      modal('Supprimer cette lettre ?', `<p>« ${esc(l.title)} » sera effacée pour de bon.</p><div style="display:flex;gap:10px;margin-top:18px"><button class="btn" id="yes">Supprimer</button><button class="btn ghost" id="no">Garder</button></div>`, (m) => {
        $('#no', m).onclick = closeModal;
        $('#yes', m).onclick = async () => { try { await DB.letters.remove(l); closeModal(); pageLetters(); } catch (x) { toast(x.message); } };
      });
    }
  };
}
function editLetter(l) {
  const o = ctx.other;
  const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${localISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const ny = new Date(new Date().getFullYear() + 1, 0, 1);
  modal(l ? 'Modifier la lettre' : (o ? `Une lettre pour ${nick(o)}` : 'Une lettre pour ton amour'), `
    <form class="form" id="lf">
      <label>Titre<input name="title" maxlength="120" value="${esc(l ? l.title : '')}" placeholder="Pour tes 1er janvier"></label>
      <label>Ta lettre<textarea name="body" rows="10" style="font:500 22px/1.35 var(--fh)">${esc(l ? l.body : '')}</textarea></label>
      <label>Scellée jusqu'au <small>(vide = lisible tout de suite)</small><input name="unlock" type="datetime-local" value="${esc(l ? toLocal(l.unlock_at) : `${localISO(ny)}T00:00`)}"></label>
      ${o ? '' : '<p class="muted small">Elle sera remise automatiquement dès que son compte sera créé.</p>'}
      <p class="err"></p>
      <button class="btn big" type="submit">${l ? 'Enregistrer' : 'Sceller la lettre'}</button>
    </form>`, (m) => {
    $('#lf', m).onsubmit = async (e) => {
      e.preventDefault();
      const f = e.currentTarget, btn = $('button[type=submit]', f);
      if (!f.title.value.trim() || !f.body.value.trim()) { $('.err', f).textContent = 'Donne-lui un titre et écris quelques mots.'; return; }
      const fields = { title: f.title.value.trim(), body: f.body.value, unlock_at: f.unlock.value ? new Date(f.unlock.value).toISOString() : null };
      busy(btn, true, 'Envoi…');
      try {
        if (l) await DB.letters.update(l, fields); else await DB.letters.create({ ...fields, to_id: o ? o.id : null });
        closeModal(); toast(l ? 'Lettre modifiée' : 'Lettre scellée'); react(0, l ? 'Lettre modifiée ✉' : 'Lettre scellée ✉'); if (location.hash.startsWith('#/lettres')) pageLetters(); else location.hash = '#/lettres';
      } catch (x) { $('.err', f).textContent = x.message; busy(btn, false); }
    };
  });
}

/* ---------------------------------------------------------------- hub : cloche + mots doux en direct */
let hubOff = null, notifs = [], bellOpen = false;
const ago = (iso) => {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return "à l'instant"; if (s < 3600) return `il y a ${Math.floor(s / 60)} min`; if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = new Date(iso); return `le ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
const NK = { message: 'chat', letter: 'mail', memory: 'photo', album: 'images', board: 'board' };
function paintBell() {
  const n = notifs.filter((x) => !x.read_at).length, b = $('#bellN');
  b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
  $('#bellBtn').setAttribute('aria-label', n ? `Notifications, ${n} nouvelle${n > 1 ? 's' : ''}` : 'Notifications');
  if (!bellOpen) return;
  const canAsk = 'Notification' in window && Notification.permission === 'default', face = portrait(ctx.other);
  $('#bellPanel').innerHTML = `<div class="bp-head"><b>Pour toi</b>${canAsk ? '<button class="btn ghost sm" id="askNotif">Activer sur cet appareil</button>' : ''}</div>` +
    (notifs.length ? notifs.slice(0, 30).map((x) => `<a class="bp-item ${x.read_at ? '' : 'new'}" href="${esc(x.link || '#/')}"><span class="gi">${face ? `<img src="${face}" alt="">` : ic(NK[x.kind] || 'spark', 18)}</span><span><b>${esc(x.title)}</b>${x.body ? `<em>${esc(x.body)}</em>` : ''}<small>${ago(x.created_at)}</small></span></a>`).join('')
      : '<p class="muted small" style="padding:14px">Rien de neuf. Les mots doux, lettres et souvenirs apparaîtront ici.</p>');
  const a = $('#askNotif'); if (a) a.onclick = async () => { await Notification.requestPermission(); paintBell(); };
}
function toggleBell(on = !bellOpen) {
  bellOpen = on; $('#bellPanel').hidden = !on; $('#bellBtn').setAttribute('aria-expanded', on);
  if (on) { paintBell(); if (notifs.some((x) => !x.read_at)) DB.notifs.markAllRead().then(() => { notifs.forEach((x) => { x.read_at = x.read_at || new Date().toISOString(); }); setTimeout(paintBell, 1500); }).catch(() => {}); }
}
$('#bellBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleBell(); });
/* thèmes : or (Nouvel An) par défaut, puis ses couleurs à elle, les siennes à lui, et le rose d'origine */
const THEMES = [
  ['or', 'Or · Nouvel An', 'Champagne et or, pour 2027', 'linear-gradient(135deg,#f7eedc,#c99a2e 60%,#1d1508)'],
  ['violet', 'Violet & noir', 'Ses couleurs préférées', 'linear-gradient(135deg,#9d4dff,#0f0a16 70%)'],
  ['imprime', 'Imprimé', 'Noir et violet, texture au choix', 'radial-gradient(circle at 30% 30%,#9d4dff 0 22%,#0f0a16 24%)'],
  ['lui', 'Bleu', 'Clair, bleu profond', 'linear-gradient(135deg,#e6efff,#1c58d6)'],
  ['bubble', 'Bubble', 'Le rose du début', 'linear-gradient(135deg,#ffe3ec,#e8173f)'],
];
const PRINTS = [['leopard', 'Léopard'], ['cobra', 'Cobra'], ['croco', 'Croco'], ['coccinelle', 'Coccinelle'], ['zebre', 'Zèbre']];
function setTheme(k, pr) {
  if (k === 'violet') { k = 'imprime'; pr = 'uni'; } else if (k === 'imprime' && !pr && document.documentElement.dataset.print === 'uni') pr = 'leopard';
  const r = document.documentElement; r.dataset.theme = k; if (pr) r.dataset.print = pr;
  try { localStorage.setItem('mat-theme', k); if (pr) localStorage.setItem('mat-print', pr); } catch (e) { /* rien */ }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).backgroundColor;
  paintThemes();
}
function paintThemes() {
  const pr = document.documentElement.dataset.print || 'leopard';
  let cur = document.documentElement.dataset.theme || 'or'; if (cur === 'imprime' && pr === 'uni') cur = 'violet';
  $('#themePanel').innerHTML = THEMES.map(([k, t, d, sw]) => `<button data-th="${k}" aria-pressed="${k === cur}"><span class="sw" style="background:${sw}"></span><span><b>${t}</b><small>${d}</small></span></button>` +
    (k === 'imprime' && cur === 'imprime' ? `<div class="prints">${PRINTS.map(([p, l]) => `<button data-th="imprime" data-pr="${p}" aria-pressed="${p === pr}">${l}</button>`).join('')}</div>` : '')).join('');
}
function toggleThemes(on) { $('#themePanel').hidden = !on; $('#themeBtn').setAttribute('aria-expanded', on); if (on) paintThemes(); }
$('#themeBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleThemes($('#themePanel').hidden); });
$('#themePanel').addEventListener('click', (e) => { const b = e.target.closest('[data-th]'); if (b) { e.stopPropagation(); setTheme(b.dataset.th, b.dataset.pr); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.themes')) toggleThemes(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#themePanel').hidden) { toggleThemes(false); $('#themeBtn').focus(); } });
document.addEventListener('click', (e) => { if (bellOpen && !e.target.closest('#bellPanel')) toggleBell(false); });
function ping(title, body, link) {
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try { const n = new Notification(title, { body: body || '', icon: 'img/icon-180.png', tag: 'mat' }); n.onclick = () => { focus(); location.hash = link || '#/'; n.close(); }; } catch (e) { /* rien */ }
  }
}
async function startHub() {
  stopHub();
  try { notifs = await DB.notifs.list(); } catch (e) { notifs = []; }
  paintBell(); paintWordsBadge();
  hubOff = DB.live((kind, row) => {
    if (kind === 'notif') {
      notifs.unshift(row); paintBell();
      if (row.kind !== 'message' || !location.hash.startsWith('#/mots')) react(1, row.title);
      ping(row.title, row.body, row.link);
    }
    if (kind === 'message') { onMessage(row); }
  });
}
function stopHub() { hubOff && hubOff(); hubOff = null; }

let words = [], unreadWords = 0;
function paintWordsBadge() {
  DB.messages.list().then((l) => { words = l; unreadWords = l.filter((m) => m.from_id !== ctx.me.id && !m.read_at).length; markNav(); }).catch(() => {});
}
function markNav() { const a = $('#nav a[data-k="chat"]'); if (a) a.dataset.badge = unreadWords ? unreadWords : ''; }
function onMessage(m) {
  if (words.some((x) => x.id === m.id)) return;
  words.push(m);
  react(m.from_id === ctx.me.id ? 0 : 1, m.from_id === ctx.me.id ? 'Envoyé ♥' : m.body.slice(0, 60));
  if (location.hash.startsWith('#/mots')) { paintWords(true); if (m.from_id !== ctx.me.id) DB.messages.markRead().catch(() => {}); }
  else if (m.from_id !== ctx.me.id) { unreadWords++; markNav(); }
}
const QUICK = ['Je pense à toi', 'Tu me manques', 'Bonne nuit mon cœur', 'Bien arrivé·e ?', 'Je t\'aime ♥'];
async function pageWords() {
  view.innerHTML = `<section class="wrap words"><div class="head"><div><span class="eyebrow"><i class="dot"></i>Mots doux</span><h1 style="margin-top:8px">Rien que nous deux</h1></div><button class="btn ghost" id="disqBtn">${FLOPPY}<span>Disquettes</span></button></div>
    <div class="chat" id="chat"><div class="empty">Chargement…</div></div>
    <div class="quick" id="quick">${QUICK.map((q) => `<button>${esc(q)}</button>`).join('')}</div>
    <form class="composer" id="cmp"><textarea name="b" rows="1" maxlength="2000" placeholder="Écris-lui un mot doux…" aria-label="Ton message"></textarea><button class="btn" aria-label="Envoyer">${ic('send', 20)}</button></form></section>`;
  try { words = await DB.messages.list(); } catch (e) { $('#chat').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  paintWords(false);
  unreadWords = 0; markNav(); DB.messages.markRead().catch(() => {});
  const f = $('#cmp'), ta = f.b;
  const send = async (body) => {
    body = body.trim(); if (!body) return;
    const btn = $('button', f); btn.disabled = true;
    try { const m = await DB.messages.send(body); ta.value = ''; ta.style.height = ''; onMessage(m); } catch (x) { toast(x.message); } finally { btn.disabled = false; ta.focus(); }
  };
  f.onsubmit = (e) => { e.preventDefault(); send(ta.value); };
  ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta.value); } };
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; };
  $('#quick').onclick = (e) => { const b = e.target.closest('button'); if (b) send(b.textContent); };
  $('#disqBtn').onclick = disqManager;
}
/* ------------------------------------------------ la disquette du jour */
const FLOPPY = '<svg class="floppy" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 8a2 2 0 0 1 2-2h28l6 6v28a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill="currentColor"/><rect x="14" y="6" width="18" height="12" rx="1.5" fill="#d9dde3"/><rect x="25" y="8.5" width="4" height="7" rx="1" fill="#4a4f57"/><rect x="11" y="24" width="26" height="15" rx="2" fill="#fffdf7"/><path d="M14 29h20M14 33h14" stroke="#c99a2e" stroke-width="1.6" stroke-linecap="round"/></svg>';
let disqShowing = false;
function toLocalInput(d) { return `${localISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
async function disqManager() {
  const to = ctx.other;
  const first = Date.parse(REVEAL_AT) > Date.now() ? new Date(REVEAL_AT) : new Date(Date.now() + 60000);
  let mine = [], got = [];
  try { [mine, got] = await Promise.all([DB.disquettes.mine(), DB.disquettes.received()]); } catch (e) { toast(e.message); }
  const when = (d) => new Date(d.show_at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  modal('Les disquettes', `<p class="muted" style="margin:-4px 0 14px">Une phrase drôle et tendre par jour. Elle apparaît chez ${esc(to ? nick(to) : 'l\'autre')} à l'heure choisie, avec ta tête d'avatar, et reste secrète jusque-là.</p>
    ${to ? `<form class="form" id="dqf"><label>Ta disquette<textarea name="b" maxlength="600" required placeholder="Une phrase qui la fait sourire…"></textarea></label>
      <label>Elle la reçoit le<input type="datetime-local" name="w" value="${toLocalInput(first)}" required></label>
      <button class="btn">${FLOPPY}Programmer la disquette</button></form>` : '<p class="muted">Dès que vous serez deux sur le site, tu pourras lui en programmer.</p>'}
    ${mine.length ? `<h3 style="margin:22px 0 8px">Programmées par toi</h3><div class="dqlist">${mine.map((d) => `<div class="dq"><span>${FLOPPY}</span><p>${esc(d.body)}<small>${when(d)}${d.seen_at ? ' · vue ♥' : Date.parse(d.show_at) > Date.now() ? ' · en attente' : ''}</small></p><button class="iconbtn" data-rm="${d.id}" aria-label="Supprimer">${ic('x', 16)}</button></div>`).join('')}</div>` : ''}
    ${got.length ? `<h3 style="margin:22px 0 8px">Reçues</h3><div class="dqlist">${got.map((d) => `<div class="dq"><span>${FLOPPY}</span><p>${esc(d.body)}<small>${when(d)}</small></p></div>`).join('')}</div>` : ''}`, (root) => {
    const f = $('#dqf', root);
    if (f) f.onsubmit = async (e) => {
      e.preventDefault(); const b = $('button', f); b.disabled = true;
      try { await DB.disquettes.add({ to_id: to.id, body: f.b.value.trim(), show_at: new Date(f.w.value).toISOString() }); toast('Disquette programmée 💾'); react(0, 'Disquette chargée 💾'); disqManager(); } catch (x) { toast(x.message); b.disabled = false; }
    };
    root.onclick = async (e) => { const r = e.target.closest('[data-rm]'); if (r) { try { await DB.disquettes.remove(+r.dataset.rm); disqManager(); } catch (x) { toast(x.message); } } };
  });
}
async function checkDisq() {
  if (disqShowing || !$('#party').hidden || document.querySelector('.intro')) return;
  let got; try { got = await DB.disquettes.received(); } catch (e) { return; }
  const d = got.filter((x) => !x.seen_at).sort((a, b) => a.show_at.localeCompare(b.show_at))[0];
  if (!d) return;
  disqShowing = true;
  const from = ctx.users.find((u) => u.id === d.from_id), face = portrait(from);
  const box = document.createElement('div'); box.className = 'disq'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Disquette du jour');
  box.innerHTML = `<div class="disq-card"><div class="disq-top">${face ? `<img class="disq-face" src="${face}" alt="">` : ''}<span class="disq-eye">La disquette du jour de ${esc(nick(from))}</span></div>
    <div class="disq-disk">${FLOPPY}<p>${esc(d.body)}</p></div><button class="btn" data-ok>Trop mignon ✨</button></div>`;
  document.body.append(box);
  ping('La disquette du jour 💾', d.body, '#/mots');
  react(1, 'Disquette 💾');
  const close = () => { box.classList.add('out'); setTimeout(() => box.remove(), 400); disqShowing = false; DB.disquettes.seen(d.id).catch(() => {}); };
  box.querySelector('[data-ok]').onclick = close; box.querySelector('[data-ok]').focus();
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
}
function paintWords(scrollSmooth) {
  const c = $('#chat'); if (!c) return;
  if (!words.length) { c.innerHTML = '<div class="empty">Le premier mot doux, c\'est toi qui l\'écris ?</div>'; return; }
  let last = '';
  c.innerHTML = words.map((m) => {
    const d = new Date(m.created_at), day = localISO(d), mine = m.from_id === ctx.me.id;
    const sep = day !== last ? `<p class="day">${day === localISO(new Date()) ? "Aujourd'hui" : fmtDay(d)}</p>` : ''; last = day;
    return `${sep}<div class="bub ${mine ? 'me' : ''}">${mine ? '' : `<img class="bface" src="${portrait(ctx.users.find((u) => u.id === m.from_id))}" alt="">`}<p>${esc(m.body)}</p><time>${pad(d.getHours())}:${pad(d.getMinutes())}${mine && m.read_at ? ' · lu ♥' : ''}</time></div>`;
  }).join('');
  c.scrollTo({ top: c.scrollHeight, behavior: scrollSmooth && !RM.matches ? 'smooth' : 'auto' });
}

/* ---------------------------------------------------------------- souvenirs */
const MOODS = ['Je me souviens…', 'Tu te rappelles…', 'Ce jour-là…', 'On avait tellement ri…', 'Mon moment préféré…'];
let memCache = [];
async function pageMemories() {
  view.innerHTML = `<section class="wrap"><div class="head"><div><span class="eyebrow"><i class="dot"></i>Souvenirs</span><h1 style="margin-top:8px">Nos moments, à quatre mains</h1><p class="muted" style="margin-top:6px">Chacun ajoute les siens : photos, lieu, et ce que ton cœur a retenu.</p></div><button class="btn" id="addMem">${ic('plus', 18)}Ajouter un souvenir</button></div><div class="mglobe" id="mglobe" hidden><div class="mg-sphere" id="mgs"></div><p class="mg-hint">Fais tourner notre monde, touche une photo</p></div><div class="mems" id="mems"><div class="empty">Chargement…</div></div></section>`;
  $('#addMem').onclick = () => editMemory(null);
  try { memCache = await DB.memories.list(); } catch (e) { $('#mems').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  if (!memCache.length) { $('#mems').outerHTML = '<div class="empty">Ajoutez votre premier souvenir : des photos, une date, et « je me souviens… ».</div>'; return; }
  const who = (id) => nick(ctx.users.find((u) => u.id === id));
  memGlobe(memCache);
  $('#mems').innerHTML = memCache.map((m, i) => {
    const ph = m.photo_urls || [], n = Math.min(ph.length, 4);
    return `<article class="mem" style="--r:${[-1.6, 1.2, -.8, 1.8][i % 4]}deg">
      <button class="collage n${n}" data-view="${m.id}" aria-label="Voir les photos de ${esc(m.title)}">${n ? ph.slice(0, 4).map((u, k) => `<img src="${esc(u)}" alt="" loading="lazy">${k === 3 && ph.length > 4 ? `<span class="more">+${ph.length - 4}</span>` : ''}`).join('') : `<span class="noimg">${STK.heart}</span>`}</button>
      <div class="mem-b"><h3>${esc(m.title)}</h3>
      <p class="meta">${[m.happened_on ? fmtDay(parseDay(m.happened_on)) : '', m.place].filter(Boolean).map(esc).join(' · ')}</p>
      ${m.body || m.mood ? `<p class="mem-txt">${m.mood ? `<span class="mood">${esc(m.mood)}</span> ` : ''}${esc(m.body || '')}</p>` : ''}
      <div class="acts"><span class="by">par ${esc(who(m.author_id))}</span><button class="btn ghost sm" data-ed="${m.id}">${ic('edit', 16)}Modifier</button></div></div></article>`;
  }).join('');
  $('#mems').onclick = (e) => {
    const b = e.target.closest('[data-ed]'), v = e.target.closest('[data-view]');
    if (b) editMemory(memCache.find((x) => x.id === +b.dataset.ed));
    if (v) { const m = memCache.find((x) => x.id === +v.dataset.view); if (m.photo_urls.length) lightbox(m.photo_urls.map((u) => ({ url: u, caption: m.title })), 0); }
  };
}
/* Le monde de nos souvenirs : les photos posées sur une sphère qui tourne doucement (CSS 3D, sans WebGL) */
let globeStop = null;
function memGlobe(list) {
  globeStop && globeStop(); globeStop = null;
  const box = $('#mglobe'), sph = $('#mgs'); if (!box) return;
  let cards = []; list.forEach((m) => { const ph = m.photo_urls || []; (ph.length ? ph : [null]).forEach((u) => cards.push({ m, u })); });
  if (!cards.length) return;
  const base = cards.slice(); while (cards.length < 26) cards = cards.concat(base); cards = cards.slice(0, 80);
  const n = cards.length, R = Math.max(170, Math.min(300, 60 + n * 5)), ga = Math.PI * (3 - Math.sqrt(5));
  sph.style.setProperty('--R', R + 'px');
  sph.innerHTML = cards.map((c, i) => {
    const y = 1 - (i + 0.5) / n * 2, lat = Math.asin(y) * 180 / Math.PI, lon = (i * ga * 180 / Math.PI) % 360;
    return `<button class="mg-card" data-m="${c.m.id}" style="transform:rotateY(${lon.toFixed(1)}deg) rotateX(${lat.toFixed(1)}deg) translateZ(${R}px)" aria-label="${esc(c.m.title)}">${c.u ? `<img src="${esc(c.u)}" alt="" loading="lazy" draggable="false">` : `<span>${esc(c.m.title)}</span>`}</button>`;
  }).join('');
  box.hidden = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rx = -12, ry = 0, vx = 0, vy = still ? 0 : 0.12, drag = null, raf = 0, on = true, moved = 0;
  const paint = () => { sph.style.transform = `translateZ(-${R}px) rotateX(${rx}deg) rotateY(${ry}deg)`; };
  const loop = () => { raf = requestAnimationFrame(loop); if (!drag) { ry += vy; rx += vx; vx *= 0.94; if (!still) vy += (0.12 - vy) * 0.02; rx = Math.max(-40, Math.min(40, rx)); } paint(); };
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) loop(); }); io.observe(box);
  box.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY }; moved = 0; box.setPointerCapture(e.pointerId); };
  box.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy); ry += dx * 0.35; rx -= dy * 0.25; vy = dx * 0.35; vx = -dy * 0.1; };
  box.onpointerup = (e) => {
    const was = drag; drag = null; if (!was || moved > 6) return;
    const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest('.mg-card'); if (c) openMemory(memCache.find((x) => x.id === +c.dataset.m));
  };
  box.onkeydown = (e) => { const c = e.target.closest('.mg-card'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openMemory(memCache.find((x) => x.id === +c.dataset.m)); } };
  paint();
  globeStop = () => { cancelAnimationFrame(raf); io.disconnect(); };
}
function openMemory(m) {
  if (!m) return;
  const ph = m.photo_urls || [];
  modal(m.title, `<div class="mo">${ph[0] ? `<button class="mo-ph" data-ph aria-label="Voir les photos"><img src="${esc(ph[0])}" alt="">${ph.length > 1 ? `<span>+${ph.length - 1}</span>` : ''}</button>` : ''}
    <p class="meta muted">${[m.happened_on ? fmtDay(parseDay(m.happened_on)) : '', m.place].filter(Boolean).map(esc).join(' · ')}</p>
    ${m.body || m.mood ? `<p class="mo-txt">${m.mood ? `<span class="mood">${esc(m.mood)}</span> ` : ''}${esc(m.body || '')}</p>` : ''}
    <div class="acts"><button class="btn ghost sm" data-ed>${ic('edit', 16)}Modifier, ajouter un mot</button></div></div>`, (root) => {
    root.onclick = (e) => {
      if (e.target.closest('[data-ph]')) { closeModal(); lightbox(ph.map((u) => ({ url: u, caption: m.title })), 0); }
      if (e.target.closest('[data-ed]')) { closeModal(); editMemory(m); }
    };
  });
}
const filesPick = (accept = 'image/*') => new Promise((res) => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = true;
  i.onchange = () => res([...i.files]); i.click();
});
function photoGrid(root, keep, keepUrls, added) {
  const g = $('.pgrid', root);
  const paint = () => {
    g.innerHTML = keep.map((p, i) => `<figure><img src="${esc(keepUrls[i])}" alt=""><button type="button" data-k="${i}" aria-label="Retirer">${ic('x', 14)}</button></figure>`).join('') +
      added.map((f, i) => `<figure><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-a="${i}" aria-label="Retirer">${ic('x', 14)}</button></figure>`).join('') +
      `<button type="button" class="padd">${ic('plus', 22)}<span>Photos</span></button>`;
  };
  g.onclick = async (e) => {
    const k = e.target.closest('[data-k]'), a = e.target.closest('[data-a]');
    if (k) { keep.splice(+k.dataset.k, 1); keepUrls.splice(+k.dataset.k, 1); paint(); }
    else if (a) { added.splice(+a.dataset.a, 1); paint(); }
    else if (e.target.closest('.padd')) { added.push(...(await filesPick()).slice(0, 20)); paint(); }
  };
  paint();
}
function editMemory(m) {
  const keep = m ? [...m.photos] : [], keepUrls = m ? [...m.photo_urls] : [], added = [];
  modal(m ? 'Modifier le souvenir' : 'Un nouveau souvenir', `
    <form class="form" id="mf">
      <div class="pgrid"></div>
      <label>Titre<input name="title" maxlength="200" value="${esc(m ? m.title : '')}" placeholder="Notre premier appel vidéo" required></label>
      <div class="row2"><label>Date<input name="date" type="date" value="${esc(m ? m.happened_on || '' : '')}"></label><label>Lieu<input name="place" maxlength="120" value="${esc(m ? m.place || '' : '')}" placeholder="Cotonou, Paris, au téléphone…"></label></div>
      <fieldset class="moods"><legend>Ça commence par…</legend>${MOODS.map((x) => `<label><input type="radio" name="mood" value="${esc(x)}" ${m && m.mood === x ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}</fieldset>
      <label>Raconte<textarea name="body" rows="5" style="font:500 22px/1.35 var(--fh)">${esc(m ? m.body : '')}</textarea></label>
      <p class="err"></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">Enregistrer</button>${m ? '<button class="btn ghost" type="button" id="del">Supprimer</button>' : ''}</div>
    </form>`, (root) => {
    photoGrid(root, keep, keepUrls, added);
    $$('.moods input', root).forEach((r) => { r.onclick = () => { if (r.dataset.was) { r.checked = false; } $$('.moods input', root).forEach((x) => { x.dataset.was = x.checked ? '1' : ''; }); }; r.dataset.was = r.checked ? '1' : ''; });
    const d = $('#del', root);
    if (d) d.onclick = async () => { if (d.dataset.sure) { try { await DB.memories.remove(m); closeModal(); pageMemories(); } catch (x) { toast(x.message); } } else { d.dataset.sure = 1; d.textContent = 'Vraiment ? Touche encore'; } };
    $('#mf', root).onsubmit = async (e) => {
      e.preventDefault();
      const f = e.currentTarget, btn = $('button[type=submit]', f);
      if (!f.title.value.trim()) { $('.err', f).textContent = 'Il faut au moins un titre.'; return; }
      const mood = (f.querySelector('input[name=mood]:checked') || {}).value || null;
      const fields = { title: f.title.value.trim(), happened_on: f.date.value || null, place: f.place.value.trim() || null, mood, body: f.body.value.trim() };
      busy(btn, true, added.length ? `Envoi de ${added.length} photo${added.length > 1 ? 's' : ''}…` : 'Envoi…');
      try { await DB.memories.save(m, fields, keep, added); closeModal(); pageMemories(); toast('Souvenir enregistré'); react(0, 'Souvenir gardé ♥'); }
      catch (x) { $('.err', f).textContent = x.message; busy(btn, false); }
    };
  });
}

/* ---------------------------------------------------------------- visionneuse */
function lightbox(items, i, onChange) {
  const box = document.createElement('div'); box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo');
  box.innerHTML = `<button class="x light" aria-label="Fermer"></button><button class="lb-nav l" aria-label="Précédente">${ic('left', 26)}</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-nav r" aria-label="Suivante">${ic('right', 26)}</button><div class="lb-acts"></div>`;
  document.body.append(box); document.body.classList.add('noscroll');
  const show = () => {
    const it = items[i]; $('img', box).src = it.url; $('figcaption', box).textContent = it.caption || '';
    $('.lb-nav.l', box).hidden = $('.lb-nav.r', box).hidden = items.length < 2;
    $('.lb-acts', box).innerHTML = onChange ? `<button class="btn glass sm" data-a="cap">${ic('edit', 16)}Légende</button><button class="btn glass sm" data-a="del">${ic('trash', 16)}Supprimer</button>` : '';
  };
  const go = (d) => { i = (i + d + items.length) % items.length; show(); };
  const close = () => { box.remove(); document.body.classList.remove('noscroll'); removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
  addEventListener('keydown', key, true);
  let sx = null;
  box.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  box.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 50) go(e.clientX < sx ? 1 : -1); sx = null; });
  box.addEventListener('click', async (e) => {
    if (e.target === box || e.target.closest('.x')) return close();
    if (e.target.closest('.lb-nav.l')) return go(-1);
    if (e.target.closest('.lb-nav.r')) return go(1);
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'cap') { const c = prompt('Légende', items[i].caption || ''); if (c != null) { await onChange('caption', items[i], c.trim()); items[i].caption = c.trim(); show(); } }
    if (a.dataset.a === 'del') { if (a.dataset.sure) { await onChange('delete', items[i]); items.splice(i, 1); if (!items.length) return close(); go(0); } else { a.dataset.sure = 1; a.textContent = 'Touche encore pour supprimer'; } }
  });
  show(); $('.x', box).focus();
}

/* ---------------------------------------------------------------- album */
let albumTab = 'Tout';
async function pageAlbum() {
  view.innerHTML = `<section class="wrap"><div class="head"><div><span class="eyebrow"><i class="dot"></i>Album</span><h1 style="margin-top:8px">Nos photos</h1></div><button class="btn" id="addPh">${ic('plus', 18)}Ajouter des photos</button></div>
    <div class="tabs" id="atabs"></div><div class="album" id="album"><div class="empty">Chargement…</div></div></section>`;
  let photos;
  try { photos = await DB.album.list(); } catch (e) { $('#album').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const names = ['Tout', ...new Set(photos.map((p) => p.album || 'Nous'))];
  if (!names.includes(albumTab)) albumTab = 'Tout';
  $('#atabs').innerHTML = names.map((n) => `<button aria-pressed="${n === albumTab}" data-t="${esc(n)}">${esc(n)}<small>${n === 'Tout' ? photos.length : photos.filter((p) => (p.album || 'Nous') === n).length}</small></button>`).join('');
  $('#atabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { albumTab = b.dataset.t; pageAlbum(); } };
  const list = albumTab === 'Tout' ? photos : photos.filter((p) => (p.album || 'Nous') === albumTab);
  $('#album').innerHTML = list.length ? list.map((p, i) => `<button class="ph" data-i="${i}" style="--d:${Math.min(i, 12) * 40}ms"><img src="${esc(p.url)}" alt="${esc(p.caption)}" loading="lazy">${p.caption ? `<span>${esc(p.caption)}</span>` : ''}</button>`).join('')
    : '<div class="empty">Pas encore de photo ici. Ajoutez-en quelques-unes, elles apparaîtront aussi dans la surprise.</div>';
  $('#album').onclick = (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    lightbox(list.map((p) => ({ ...p, url: p.url })), +b.dataset.i, async (what, it, val) => {
      try { if (what === 'caption') await DB.album.update(it, { caption: val }); else { await DB.album.remove(it); setTimeout(pageAlbum, 50); } } catch (x) { toast(x.message); }
    });
  };
  $('#addPh').onclick = async () => {
    const files = (await filesPick()).slice(0, 40); if (!files.length) return;
    modal(`${files.length} photo${files.length > 1 ? 's' : ''} à ajouter`, `<form class="form" id="af">
      <div class="pgrid static">${files.slice(0, 12).map((f) => `<figure><img src="${URL.createObjectURL(f)}" alt=""></figure>`).join('')}</div>
      <label>Dans l'album<input name="album" list="alist" maxlength="60" value="${esc(albumTab === 'Tout' ? 'Nous' : albumTab)}"><datalist id="alist">${names.slice(1).map((n) => `<option value="${esc(n)}">`).join('')}</datalist></label>
      <div class="row2"><label>Légende <small>(facultatif)</small><input name="caption" maxlength="500"></label><label>Date<input name="date" type="date"></label></div>
      <p class="err"></p><button class="btn big" type="submit">Ajouter</button></form>`, (root) => {
      $('#af', root).onsubmit = async (e) => {
        e.preventDefault(); const f = e.currentTarget, btn = $('button[type=submit]', f);
        busy(btn, true, `Envoi 0 / ${files.length}…`);
        try {
          await DB.album.add(files, { album: f.album.value.trim() || 'Nous', caption: f.caption.value.trim(), taken_on: f.date.value || null }, (n) => { btn.textContent = `Envoi ${n} / ${files.length}…`; });
          albumTab = f.album.value.trim() || 'Nous'; closeModal(); toast('Photos ajoutées'); react(0, 'Dans l\'album !'); pageAlbum();
        } catch (x) { $('.err', f).textContent = x.message; busy(btn, false); }
      };
    });
  };
}

/* ---------------------------------------------------------------- surprise : photos + message, en diaporama */
function slideshow(title, body, urls, from) {
  const box = document.createElement('div'); box.className = 'show'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Surprise');
  box.innerHTML = `<div class="show-imgs">${urls.map((u, i) => `<img src="${esc(u)}" alt="" style="--i:${i}">`).join('')}</div><div class="show-veil"></div>
    <button class="x light" aria-label="Fermer"></button>
    <div class="show-msg"><p class="show-k">${ic('gift', 18)}${esc(from ? 'De la part de ' + from : 'Ta surprise')}</p><h2>${letters(title || '')}</h2><div class="show-body">${esc(body || '')}</div></div>`;
  document.body.append(box); document.body.classList.add('noscroll');
  const imgs = $$('.show-imgs img', box); let k = 0, timer = 0;
  const next = () => { imgs.forEach((im, i) => im.classList.toggle('on', i === k)); k = (k + 1) % Math.max(1, imgs.length); };
  if (imgs.length) { next(); if (imgs.length > 1 && !RM.matches) timer = setInterval(next, 5200); }
  const close = () => { clearInterval(timer); box.remove(); document.body.classList.remove('noscroll'); removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', key, true);
  $('.x', box).onclick = close; $('.x', box).focus();
}
function editSurprise(l) {
  const o = ctx.other, ny = new Date(new Date().getFullYear() + 1, 0, 1);
  const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${localISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const keep = l ? [...(l.photos || [])] : [], added = [];
  modal(l ? 'Modifier la surprise' : 'Préparer une surprise', `
    <p class="muted small" style="margin:-4px 0 14px">Tes photos défilent en grand, ton message s'écrit par-dessus. Elle la découvre à l'heure choisie, avec le feu d'artifice.</p>
    <form class="form" id="sf2">
      <div class="pgrid"></div>
      <label>Titre<input name="title" maxlength="120" value="${esc(l ? l.title : '')}" placeholder="Joyeux anniversaire mon amour"></label>
      <label>Ton message<textarea name="body" rows="7" style="font:500 22px/1.35 var(--fh)">${esc(l ? l.body : '')}</textarea></label>
      <label>Elle s'ouvre le<input name="unlock" type="datetime-local" required value="${esc(l ? toLocal(l.unlock_at) : `${localISO(ny)}T00:00`)}"></label>
      <p class="err"></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">${l ? 'Enregistrer' : 'Emballer la surprise'}</button><button class="btn ghost" type="button" id="prev">Aperçu</button></div>
    </form>`, async (root) => {
    const keepUrls = l ? await DB.signMany(keep) : [];
    photoGrid(root, keep, keepUrls, added);
    $('#prev', root).onclick = () => { const f = $('#sf2', root); slideshow(f.title.value, f.body.value, [...keepUrls, ...added.map((x) => URL.createObjectURL(x))]); };
    $('#sf2', root).onsubmit = async (e) => {
      e.preventDefault();
      const f = e.currentTarget, btn = $('button[type=submit]', f);
      if (!f.title.value.trim() || !f.body.value.trim()) { $('.err', f).textContent = 'Un titre et un message, au moins.'; return; }
      if (!keep.length && !added.length) { $('.err', f).textContent = 'Ajoute au moins une photo de vous deux.'; return; }
      busy(btn, true, added.length ? `Envoi de ${added.length} photo${added.length > 1 ? 's' : ''}…` : 'Envoi…');
      try {
        const up = await DB.uploadMany(added);
        const fields = { kind: 'surprise', title: f.title.value.trim(), body: f.body.value, photos: [...keep, ...up], unlock_at: new Date(f.unlock.value).toISOString() };
        if (l) await DB.letters.update(l, fields); else await DB.letters.create({ ...fields, to_id: o ? o.id : null });
        closeModal(); toast(l ? 'Surprise modifiée' : 'Surprise emballée'); react(0, 'Chut… c\'est une surprise'); if (location.hash.startsWith('#/lettres')) pageLetters(); else location.hash = '#/lettres';
      } catch (x) { $('.err', f).textContent = x.message; busy(btn, false); }
    };
  });
}

/* ---------------------------------------------------------------- réglages */
$('#meBtn').addEventListener('click', () => openSettings());
function openSettings() {
  const opts = (sel) => '<option value="">—</option>' + [...new Set(G.CITIES.map((c) => c.c))].map((country) => `<optgroup label="${esc(country)}">${G.CITIES.filter((c) => c.c === country).map((c) => `<option ${c.n === sel ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</optgroup>`).join('');
  const otherHasPlace = ctx.other && ctx.other.lat != null;
  modal('Réglages', `
    <form class="form" id="sf">
      <label>Ta date de naissance${dateSel('birthdate', ctx.me.birthdate || '')}</label>
      <label>On est ensemble depuis le<input name="start" type="date" value="${esc(ctx.settings.start_date || '')}"></label>
      <label>Ta ville<select name="place">${opts(ctx.me.place)}</select></label>
      ${otherHasPlace ? '' : `<label>Sa ville <small>(en attendant qu'elle choisisse la sienne)</small><select name="partner">${opts(ctx.settings.partner_place)}</select></label>`}
      <p class="err"></p>
      <button class="btn" type="submit">Enregistrer</button>
    </form>
    <a class="btn ghost" href="#/avatar" data-close-modal style="margin-top:14px">${ic('user', 18)}Mon avatar 3D</a>
    <div style="margin-top:22px">${inviteCard()}</div>
    <form class="form" id="pf" style="margin-top:22px"><label>Nouveau mot de passe<input name="pw" type="password" minlength="6" autocomplete="new-password"></label><button class="btn ghost" type="submit">Changer le mot de passe</button></form>
    <div style="margin-top:22px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" id="logout">Se déconnecter</button></div>`, (root) => {
    $('[data-close-modal]', root).onclick = () => closeModal();
    $('#sf', root).onsubmit = async (e) => {
      e.preventDefault(); const f = e.currentTarget, btn = $('button', f);
      busy(btn, true, 'Enregistrement…');
      try {
        const prof = {};
        if (f.birthdate.value !== (ctx.me.birthdate || '')) prof.birthdate = f.birthdate.value || null;
        if (f.place.value !== (ctx.me.place || '')) { const c = G.cityByName(f.place.value); Object.assign(prof, c ? { place: c.n, lat: c.lat, lng: c.lng } : { place: null, lat: null, lng: null }); }
        if (Object.keys(prof).length) await DB.saveProfile(prof);
        const set = {};
        if (f.start.value && f.start.value !== ctx.settings.start_date) set.start_date = f.start.value;
        if (f.partner && f.partner.value !== (ctx.settings.partner_place || '')) set.partner_place = f.partner.value;
        if (Object.keys(set).length) await DB.saveSettings(set);
        await loadContext(); closeModal(); toast('Réglages enregistrés'); route();
      } catch (x) { $('.err', f).textContent = x.message; busy(btn, false); }
    };
    $('#pf', root).onsubmit = async (e) => {
      e.preventDefault(); const v = e.currentTarget.pw.value;
      if (v.length < 6) return toast('6 caractères minimum');
      try { await DB.updatePassword(v); closeModal(); toast('Mot de passe changé'); } catch (x) { toast(x.message); }
    };
    $('#logout', root).onclick = async () => { closeModal(); stopHub(); await DB.signOut(); home3d && home3d.setActive(false); showAuth(); };
  });
}

/* ---------------------------------------------------------------- la fête */
let fx = null;
function fireworks(cv) {
  const c = cv.getContext('2d'); let W = 0, H = 0, parts = [], run = false, raf = 0, last = 0;
  const cols = ['#ff4d8d', '#ffd23f', '#7cdcc0', '#b69cff', '#ffffff', '#ff8a5c'];
  const size = () => { const d = Math.min(devicePixelRatio, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  const burst = () => {
    const x = rnd(0.12, 0.88) * W, y = rnd(0.1, 0.5) * H, col = cols[Math.floor(rnd(0, cols.length))], n = 70;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, s = rnd(1.5, 4.3); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, col, h: Math.random() < 0.22 }); }
  };
  const loop = (t) => {
    if (!run) return; raf = requestAnimationFrame(loop);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(22,4,16,.22)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (t - last > 420) { burst(); last = t; }
    parts = parts.filter((p) => p.l > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.985; p.vy *= 0.985; p.l -= 0.012;
      c.globalAlpha = Math.max(p.l, 0); c.fillStyle = p.col;
      if (p.h) { c.font = '15px sans-serif'; c.fillText('♥', p.x, p.y); } else { c.beginPath(); c.arc(p.x, p.y, 1.8, 0, 6.283); c.fill(); }
    }
    c.globalAlpha = 1;
  };
  return {
    start() { size(); if (RM.matches) { for (let i = 0; i < 5; i++) burst(); c.fillStyle = '#160410'; c.fillRect(0, 0, W, H); for (const p of parts) { c.fillStyle = p.col; c.fillRect(p.x + p.vx * 18, p.y + p.vy * 18, 2.5, 2.5); } parts = []; return; } run = true; raf = requestAnimationFrame(loop); },
    stop() { run = false; cancelAnimationFrame(raf); parts = []; },
  };
}
function letters(text, start = 0) {
  let i = start;
  return text.split(' ').map((w) => `<span class="w">${[...w].map((ch) => `<span class="c" style="--i:${i++}">${esc(ch)}</span>`).join('')}</span>`).join(' ');
}
async function party(ms, preview) {
  const me = ctx.me, kinds = ms.map((m) => m.kind), year = ms[0].at.getFullYear();
  const myBday = ms.some((m) => m.kind === 'bday' && m.user.id === me.id);
  const other = ms.find((m) => m.kind === 'bday' && m.user.id !== me.id);
  let l1;
  if (myBday && kinds.includes('ny')) l1 = `Bonne année & joyeux anniversaire ${nick(me)}`;
  else if (myBday) l1 = `Joyeux anniversaire ${nick(me)}`;
  else if (other && kinds.includes('ny')) l1 = `Bonne année ${year} ! Et c'est l'anniversaire de ${nick(other.user)}`;
  else if (other) l1 = `C'est l'anniversaire de ${nick(other.user)}`;
  else if (kinds.includes('ny')) l1 = `Bonne année ${year}`;
  else l1 = 'Joyeux anniversaire à nous';
  const tg = together(ms[0].at), yrs = tg ? tg.y : 0;
  const l2 = yrs > 0 ? `${yrs} an${yrs > 1 ? 's' : ''} d'amour, et ce n'est que le début.` : 'Que cette année soit la plus belle.';
  $('#partyMsg').innerHTML = `${preview ? '<span class="pill" style="background:rgba(255,255,255,.12);color:#fff;box-shadow:none">Aperçu</span>' : ''}<div class="l1">${letters(l1)}</div><p class="l2">${esc(l2)}</p><button class="btn go" id="toGuide">Découvrir ${myBday || !preview ? 'ta surprise' : 'la surprise'}</button>`;
  $('#party').hidden = false;
  fx = fx || fireworks($('#fx')); fx.start();
  $('#partyX').focus();
  let sealed = 0, surprise = null;
  try {
    const l = await DB.letters.list(); sealed = l.received.length;
    surprise = preview ? l.sent.find((x) => x.kind === 'surprise') : l.received.find((x) => x.kind === 'surprise' && x.is_open);
  } catch (e) { /* rien */ }
  let board27 = null;
  try { board27 = (await DB.boards.list()).find((b) => b.surprise && (preview ? b.mine : b.revealed && !b.mine)); } catch (e) { /* rien */ }
  $('#toGuide').onclick = async () => {
    if (board27) { closeParty(); curBoard = board27.id; if (location.hash === '#/vision') pageVision(); else location.hash = '#/vision'; return; }
    if (surprise) {
      try {
        const full = preview ? { ...surprise, photo_urls: await DB.signMany(surprise.photos || []) } : await DB.letters.open(surprise);
        closeParty(); slideshow(full.title, full.body, full.photo_urls || [], preview ? '' : nick(ctx.users.find((u) => u.id === full.from_id)));
        return;
      } catch (x) { /* on passe au guide */ }
    }
    $('#partyMsg').innerHTML = `<div class="guide"><h2>Ton petit guide</h2>
      <a href="#/lettres" data-close><span class="gi">${ic('mail', 22)}</span><p><b>${sealed ? 'Une lettre t\'attend' : 'Les lettres'}</b><span>${sealed ? 'Elle vient de se desceller. Ouvre-la.' : 'Écris-en une qui s\'ouvrira au bon moment.'}</span></p></a>
      <a href="#/mots" data-close><span class="gi">${ic('chat', 22)}</span><p><b>Les mots doux</b><span>Un petit message, et l'autre reçoit une notification.</span></p></a>
      <a href="#/souvenirs" data-close><span class="gi">${ic('photo', 22)}</span><p><b>Nos souvenirs</b><span>Ajoute les tiens : photos, « je me souviens… », « tu te rappelles… ».</span></p></a>
      <a href="#/vision" data-close><span class="gi">${ic('board', 22)}</span><p><b>Ton vision board ${year}</b><span>Photos, épingles Pinterest, carnet. Et un cadenas rien que pour toi.</span></p></a>
      <button class="btn" data-close style="justify-self:start;margin-top:6px">C'est parti</button></div>`;
  };
}
function closeParty() { $('#party').hidden = true; fx && fx.stop(); }
$('#partyX').addEventListener('click', closeParty);
$('#partyMsg').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeParty(); });
function maybeParty() {
  const now = new Date(), ms = moments(now);
  if (ms[0].at.getTime() !== new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) return;
  const key = `mat-party-${ctx.me.id}-${localISO(now)}`;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { /* stockage indisponible */ }
  party(ms, false);
}
/* À minuit pile, si le site est ouvert, la fête démarre toute seule. */
setInterval(() => { const n = new Date(); if (!$('#app').hidden && n.getHours() === 0 && n.getMinutes() === 0 && n.getSeconds() < 2) maybeParty(); }, 1000);

/* ---------------------------------------------------------------- démarrage */
wireAuth();
(async () => {
  const user = await DB.session().catch(() => null);
  if (DB.onSignedOut) DB.onSignedOut(() => { if (!$('#app').hidden) showAuth('Ta session a expiré, reconnecte-toi.'); });
  if (user) enter(); else showAuth();
})();

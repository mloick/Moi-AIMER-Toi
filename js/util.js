/* Petits utilitaires partagés : DOM, dates, effets. */
(function () {
  'use strict';

  // Création d'éléments : h('div.card', {onclick}, [enfants])
  function h(tag, attrs, children) {
    const [name, ...classes] = tag.split('.');
    const el = document.createElement(name || 'div');
    if (classes.length) el.className = classes.join(' ');
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'text') el.textContent = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    (Array.isArray(children) ? children : children !== undefined ? [children] : []).forEach((c) => {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }

  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  function parseDay(s) { // "2023-11-10" -> Date locale à minuit
    if (!s) return null;
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }
  function fmtDay(s) {
    const d = parseDay(s);
    return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
  }
  function fmtAgo(iso) {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "à l'instant";
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    if (diff < 86400 * 7) return `il y a ${Math.floor(diff / 86400)} j`;
    return `le ${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
  }

  // Différence calendaire exacte entre deux dates (années, mois, jours, h, min, s)
  function calendarDiff(from, to) {
    let y = to.getFullYear() - from.getFullYear();
    let m = to.getMonth() - from.getMonth();
    let anchor = new Date(from);
    anchor.setFullYear(from.getFullYear() + y, from.getMonth() + m);
    if (anchor > to) {
      m -= 1;
      anchor = new Date(from);
      anchor.setFullYear(from.getFullYear() + y, from.getMonth() + m);
    }
    while (m < 0) { m += 12; y -= 1; }
    let rest = Math.max(0, to - anchor);
    const days = Math.floor(rest / 864e5); rest -= days * 864e5;
    const hours = Math.floor(rest / 36e5); rest -= hours * 36e5;
    const minutes = Math.floor(rest / 6e4); rest -= minutes * 6e4;
    return { years: y, months: m, days, hours, minutes, seconds: Math.floor(rest / 1000) };
  }

  function splitDuration(ms) {
    ms = Math.max(0, ms);
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const hh = Math.floor(ms / 36e5); ms -= hh * 36e5;
    const mm = Math.floor(ms / 6e4); ms -= mm * 6e4;
    return { d, h: hh, m: mm, s: Math.floor(ms / 1000) };
  }

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Pluie de cœurs (anniversaire, lettre ouverte, objectif atteint…)
  function hearts(count = 24, origin) {
    if (reduceMotion()) return;
    const fx = document.getElementById('fx');
    const glyphs = ['❤', '♥', '💖', '💗', '🌹', '✨'];
    for (let i = 0; i < count; i++) {
      const s = h('span.fx-heart', { text: glyphs[i % glyphs.length] });
      const x = origin ? origin.x : Math.random() * window.innerWidth;
      const y = origin ? origin.y : window.innerHeight + 20;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.random() * 2 - 1) * (origin ? 160 : 80) + 'px');
      s.style.setProperty('--dy', -(origin ? 120 + Math.random() * 200 : window.innerHeight * (0.6 + Math.random() * 0.5)) + 'px');
      s.style.setProperty('--r', (Math.random() * 60 - 30) + 'deg');
      s.style.fontSize = 14 + Math.random() * 22 + 'px';
      s.style.animationDelay = Math.random() * (origin ? 0.15 : 1.2) + 's';
      s.style.color = ['#ff6b8b', '#e85d75', '#ffb3c1', '#f7d08a'][i % 4];
      fx.appendChild(s);
      setTimeout(() => s.remove(), 4200);
    }
  }

  let toastTimer;
  function toast(msg, kind) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), 3200);
  }

  window.MAT = { h, fmtDay, fmtAgo, parseDay, calendarDiff, splitDuration, hearts, toast, reduceMotion, MONTHS };
})();

/* Moi AIMER Toi : navigation et pages du site. */
(function () {
  'use strict';
  const { h, toast, hearts, fmtDay, fmtAgo, parseDay, calendarDiff, splitDuration, MONTHS } = MAT;

  const ctx = { user: null, users: [], settings: {} };
  let cleanups = [];
  const view = document.getElementById('view');

  MAT.userName = (id) => (ctx.users.find((u) => u.id === id) || {}).display_name || '…';
  MAT.userColor = (id) => (ctx.users.find((u) => u.id === id) || {}).color || '#e85d75';
  const other = () => ctx.users.find((u) => u.id !== ctx.user.id);
  const pad = (n) => String(n).padStart(2, '0');
  const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

  // ------------------------------------------------------------ dates clés
  function nextBirthday(from = new Date()) {
    const [m, d] = (ctx.settings.birthday || '01-01').split('-').map(Number);
    let b = new Date(from.getFullYear(), m - 1, d);
    const endOfDay = new Date(b.getTime() + 864e5);
    if (endOfDay <= from) b = new Date(from.getFullYear() + 1, m - 1, d);
    return b;
  }
  function isBirthday(now = new Date()) {
    const [m, d] = (ctx.settings.birthday || '01-01').split('-').map(Number);
    return now.getMonth() === m - 1 && now.getDate() === d;
  }
  function nextAnniversary(now = new Date()) {
    const s = parseDay(ctx.settings.start_date);
    let a = new Date(now.getFullYear(), s.getMonth(), s.getDate());
    if (a < new Date(now.getFullYear(), now.getMonth(), now.getDate())) a = new Date(now.getFullYear() + 1, s.getMonth(), s.getDate());
    return { date: a, years: a.getFullYear() - s.getFullYear() };
  }

  // ------------------------------------------------------------ fenêtres
  function modal(title, body, opts = {}) {
    const root = document.getElementById('modalRoot');
    const close = () => {
      wrap.classList.remove('show');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => wrap.remove(), 200);
      if (opts.onClose) opts.onClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const box = h(`div.modal${opts.wide ? '.wide' : ''}${opts.className ? '.' + opts.className : ''}`, { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || 'Fenêtre' }, [
      h('button.modal-x', { type: 'button', 'aria-label': 'Fermer', text: '×', onclick: () => close() }),
      title ? h('h2.modal-title', { text: title }) : null,
      body,
    ]);
    const wrap = h('div.modal-wrap', { onclick: (e) => { if (e.target === wrap) close(); } }, box);
    root.appendChild(wrap);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => wrap.classList.add('show'));
    const first = box.querySelector('input, textarea, select');
    if (first && !opts.noFocus) setTimeout(() => first.focus(), 60);
    return close;
  }

  function field(label, input, hint) {
    return h('label.field', {}, [h('span', { text: label }), input, hint ? h('small.muted', { text: hint }) : null]);
  }

  function busy(btn, on, label) {
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || 'Un instant…'; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  function photoPicker(currentUrl) {
    const input = h('input', { type: 'file', accept: 'image/*', class: 'hidden' });
    const preview = h('div.photo-pick', { role: 'button', tabindex: 0 });
    let removed = false;
    const paint = (url) => {
      preview.innerHTML = '';
      if (url) preview.appendChild(h('img', { src: url, alt: '' }));
      else preview.appendChild(h('div.pick-empty', {}, [h('span', { text: '📷' }), h('span', { text: 'Ajouter une photo' })]));
    };
    paint(currentUrl);
    preview.addEventListener('click', () => input.click());
    preview.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', () => { if (input.files[0]) { removed = false; paint(URL.createObjectURL(input.files[0])); } });
    const removeBtn = h('button.link-btn', { type: 'button', text: 'Retirer la photo', onclick: () => { input.value = ''; removed = true; paint(null); } });
    return {
      el: h('div.photo-field', {}, [preview, input, currentUrl ? removeBtn : null]),
      file: () => input.files[0] || null,
      removed: () => removed,
    };
  }

  function lightbox(src, caption) {
    modal('', h('figure.lightbox', {}, [h('img', { src, alt: caption || '' }), caption ? h('figcaption', { text: caption }) : null]), { wide: true, className: 'bare', noFocus: true });
  }

  const authorChip = (id, extra) => h('span.chip', { style: { '--c': MAT.userColor(id) } }, [h('span.dot'), MAT.userName(id) + (extra ? ' · ' + extra : '')]);

  // ------------------------------------------------------------ pétales de fond
  function petals() {
    const box = document.getElementById('petals');
    if (MAT.reduceMotion() || box.childElementCount) return;
    for (let i = 0; i < 14; i++) {
      const p = h('i.petal');
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = 14 + Math.random() * 16 + 's';
      p.style.animationDelay = -Math.random() * 30 + 's';
      p.style.setProperty('--s', 0.5 + Math.random() * 0.9);
      p.style.setProperty('--sway', (Math.random() * 120 - 60) + 'px');
      box.appendChild(p);
    }
  }

  // ================================================================ ACCUEIL
  async function pageHome() {
    const s = ctx.settings;
    const me = ctx.user;
    const bday = isBirthday();
    const root = h('div.page.home');

    // --- Héros : texte + rose
    const roseBox = h('div.rose-box');
    const tick = h('div.ticker', { 'aria-live': 'off' });
    const bdayBox = h('div.bday-count');
    const heroText = h('div.hero-text', {}, [
      h('p.eyebrow', { text: `${me.display_name}, ` + (bday ? "aujourd'hui c'est ton jour" : 'bienvenue chez nous') }),
      h('h1.hero-title', { text: s.home_title || 'Moi AIMER Toi' }),
      bdayBox,
      h('p.hero-msg', { text: s.home_message || '' }),
      h('div.hero-actions', {}, [
        h('a.btn.primary', { href: '#/lettre', text: '💌 La lettre' }),
        h('a.btn', { href: '#/vision', text: '✨ Vision boards' }),
      ]),
    ]);
    root.appendChild(h('section.hero', {}, [heroText, h('div.hero-rose', {}, [roseBox, tick, h('p.rose-hint', { text: `Une rose écrite avec « je t'aime » en ${LoveRose.count} langues. Touche-la.` })])]));

    // --- Compteur « ensemble depuis »
    const units = [['years', 'ans', 'an'], ['months', 'mois', 'mois'], ['days', 'jours', 'jour'], ['hours', 'heures', 'heure'], ['minutes', 'minutes', 'minute'], ['seconds', 'secondes', 'seconde']];
    const cells = {};
    const grid = h('div.counter', {}, units.map(([k, many]) => {
      cells[k] = { n: h('span.num', { text: '0' }), l: h('span.lbl', { text: many }) };
      return h('div.cell', {}, [cells[k].n, cells[k].l]);
    }));
    const totalLine = h('p.total');
    const anniv = nextAnniversary();
    root.appendChild(h('section.card.together', {}, [
      h('p.eyebrow', { text: `Ensemble depuis le ${fmtDay(s.start_date)}` }),
      h('h2.title', { text: 'Notre temps à deux' }),
      grid,
      totalLine,
      h('p.muted.small', { text: anniv.date.getTime() === new Date(new Date().setHours(0, 0, 0, 0)).getTime()
        ? `Aujourd'hui : ${anniv.years} ans ensemble 🥂`
        : `Nos ${anniv.years} ans le ${anniv.date.getDate()} ${MONTHS[anniv.date.getMonth()]} ${anniv.date.getFullYear()}` }),
    ]));

    const start = parseDay(s.start_date);
    const tickCounter = () => {
      const now = new Date();
      const d = calendarDiff(start, now);
      units.forEach(([k, many, one]) => {
        const v = String(d[k]);
        if (cells[k].n.textContent !== v) {
          cells[k].n.textContent = v;
          cells[k].l.textContent = d[k] > 1 ? many : one;
          if (k !== 'seconds') cells[k].n.classList.remove('flip'), void cells[k].n.offsetWidth, cells[k].n.classList.add('flip');
        }
      });
      const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 864e5);
      totalLine.textContent = `${days.toLocaleString('fr-FR')} jours d'amour, et ce n'est que le début.`;
      // Compte à rebours d'anniversaire
      if (isBirthday(now)) {
        bdayBox.innerHTML = '';
        bdayBox.append(h('span.big', { text: '🎂 Joyeux anniversaire !' }));
      } else {
        const nb = nextBirthday(now);
        const left = splitDuration(nb - now);
        if (left.d <= 60) {
          bdayBox.innerHTML = '';
          bdayBox.append(h('span.lbl', { text: 'Ton anniversaire dans' }),
            h('span.big', { text: `${left.d ? left.d + ' j ' : ''}${pad(left.h)} h ${pad(left.m)} min ${pad(left.s)} s` }));
        } else bdayBox.innerHTML = '';
      }
    };
    tickCounter();
    const iv = setInterval(tickCounter, 1000);
    cleanups.push(() => clearInterval(iv));

    // --- Notre histoire
    const storyText = h('div.story-text');
    const paintStory = () => {
      storyText.innerHTML = '';
      if (ctx.settings.story) storyText.textContent = ctx.settings.story;
      else storyText.appendChild(h('p.muted', { text: "Notre histoire n'est pas encore écrite ici. Comment tout a commencé ? Raconte-la avec le bouton juste en dessous." }));
    };
    paintStory();
    root.appendChild(h('section.card.story', {}, [
      h('p.eyebrow', { text: 'Il était une fois' }),
      h('h2.title', { text: 'Notre histoire' }),
      storyText,
      h('div.center', {}, h('button.btn.ghost', { type: 'button', text: '✏️ Écrire notre histoire', onclick: () => {
        const ta = h('textarea', { rows: 14, text: ctx.settings.story || '' });
        ta.value = ctx.settings.story || '';
        const saveBtn = h('button.btn.primary', { type: 'submit', text: 'Enregistrer' });
        const close = modal('Notre histoire', h('form.form', { onsubmit: async (e) => {
          e.preventDefault(); busy(saveBtn, true);
          try { await DB.saveSettings({ story: ta.value.trim() }); ctx.settings.story = ta.value.trim(); paintStory(); close(); toast('Histoire enregistrée 💞'); }
          catch (err) { toast(err.message, 'error'); busy(saveBtn, false); }
        } }, [field('Raconte…', ta), h('div.actions', {}, saveBtn)]), { wide: true });
      } })),
    ]));

    // --- Raccourcis
    const quick = h('section.quick');
    root.appendChild(quick);
    view.replaceChildren(root);

    LoveRose.build(roseBox);
    const tk = LoveRose.ticker(tick);
    cleanups.push(() => clearInterval(tk));

    if (bday && !sessionStorage.getItem('bday-fx')) {
      sessionStorage.setItem('bday-fx', '1');
      setTimeout(() => hearts(60), 700);
    }

    // Contenu récent, chargé après l'affichage
    try {
      const [mems, notes, plans] = await Promise.all([DB.memories.list(), DB.notes.list(), DB.plans.list()]);
      const lastMem = mems.find((m) => m.photo_url) || mems[0];
      const cards = [
        h('a.qcard', { href: '#/souvenirs' }, [
          lastMem && lastMem.photo_url ? h('img', { src: lastMem.photo_url, alt: '' }) : h('div.qicon', { text: '📸' }),
          h('div', {}, [h('h3', { text: 'Nos souvenirs' }), h('p.muted', { text: mems.length ? `${plural(mems.length, 'souvenir', 'souvenirs')}${lastMem ? ' · dernier : ' + lastMem.title : ''}` : 'Ajoute le premier' })]),
        ]),
        h('a.qcard', { href: '#/mots' }, [
          h('div.qicon', { text: '💬' }),
          h('div', {}, [h('h3', { text: 'Petits mots' }), h('p.muted', { text: notes[0] ? `« ${notes[0].body.slice(0, 70)}${notes[0].body.length > 70 ? '…' : ''} » · ${MAT.userName(notes[0].author_id)}` : 'Laisse-lui un mot doux' })]),
        ]),
        h('a.qcard', { href: '#/avenir' }, [
          h('div.qicon', { text: '🌙' }),
          h('div', {}, [h('h3', { text: 'Notre avenir' }), h('p.muted', { text: plans.length ? `${plural(plans.filter((p) => !p.done).length, 'projet', 'projets')} à vivre, ${plural(plans.filter((p) => p.done).length, 'réalisé', 'réalisés')}` : 'Nos rêves et nos projets' })]),
        ]),
      ];
      quick.replaceChildren(...cards);
    } catch (e) { /* les raccourcis sont un bonus */ }
  }

  // ================================================================ SOUVENIRS
  async function pageMemories() {
    const root = h('div.page');
    const list = h('div.timeline');
    const filters = h('div.chips');
    let mems = [];
    let year = 'all';

    root.append(
      h('header.page-head', {}, [
        h('p.eyebrow', { text: 'Chaque photo raconte un bout de nous' }),
        h('h1.title', { text: 'Nos souvenirs' }),
        h('button.btn.primary', { type: 'button', text: '＋ Ajouter un souvenir', onclick: () => editMemory() }),
      ]),
      filters, list,
    );
    view.replaceChildren(root);
    list.appendChild(h('div.loading', { text: 'On rassemble les souvenirs…' }));

    async function load() {
      try { mems = await DB.memories.list(); } catch (e) { list.replaceChildren(h('p.empty', { text: e.message })); return; }
      paint();
    }
    function paint() {
      const years = [...new Set(mems.map((m) => (m.happened_on || m.created_at || '').slice(0, 4)).filter(Boolean))].sort().reverse();
      filters.replaceChildren(...(years.length > 1 ? ['all', ...years] : []).map((y) => h(`button.chip-btn${y === year ? '.on' : ''}`, {
        type: 'button', text: y === 'all' ? 'Tout' : y, onclick: () => { year = y; paint(); },
      })));
      const shown = mems.filter((m) => year === 'all' || (m.happened_on || m.created_at || '').startsWith(year));
      if (!shown.length) {
        list.replaceChildren(h('div.empty-state', {}, [
          h('div.big', { text: '📸' }),
          h('p', { text: "Pas encore de souvenir ici. Ajoute votre première photo : un voyage, un fou rire, un dîner, n'importe quel moment à vous." }),
          h('button.btn.primary', { type: 'button', text: 'Ajouter un souvenir', onclick: () => editMemory() }),
        ]));
        return;
      }
      list.replaceChildren(...shown.map((m, i) => {
        const card = h('article.memory', { style: { '--i': i } }, [
          m.photo_url ? h('button.mem-photo', { type: 'button', 'aria-label': 'Voir la photo en grand', onclick: () => lightbox(m.photo_url, m.title) }, h('img', { src: m.photo_url, alt: m.title, loading: 'lazy' })) : null,
          h('div.mem-body', {}, [
            h('p.mem-date', { text: m.happened_on ? fmtDay(m.happened_on) : 'Date inconnue' }),
            h('h3', { text: m.title }),
            m.body ? h('p.mem-text', { text: m.body }) : null,
            h('div.mem-foot', {}, [
              authorChip(m.author_id),
              h('span.spacer'),
              h('button.icon-btn', { type: 'button', title: 'Modifier', 'aria-label': 'Modifier', text: '✏️', onclick: () => editMemory(m) }),
              h('button.icon-btn', { type: 'button', title: 'Supprimer', 'aria-label': 'Supprimer', text: '🗑️', onclick: async () => {
                if (!confirm(`Supprimer le souvenir « ${m.title} » ?`)) return;
                try { await DB.memories.remove(m); mems = mems.filter((x) => x !== m); paint(); toast('Souvenir supprimé'); } catch (e) { toast(e.message, 'error'); }
              } }),
            ]),
          ]),
        ]);
        return h('div.tl-row', {}, [h('span.tl-dot'), card]);
      }));
    }

    function editMemory(m) {
      const title = h('input', { required: true, maxlength: 200, value: m ? m.title : '', placeholder: 'Notre premier week-end à…' });
      const date = h('input', { type: 'date', value: m && m.happened_on ? m.happened_on : '' });
      const body = h('textarea', { rows: 5, placeholder: 'Ce dont on se souviendra…' });
      body.value = m ? m.body || '' : '';
      const pick = photoPicker(m && m.photo_url);
      const btn = h('button.btn.primary', { type: 'submit', text: m ? 'Enregistrer' : 'Ajouter le souvenir' });
      const close = modal(m ? 'Modifier le souvenir' : 'Nouveau souvenir', h('form.form', { onsubmit: async (e) => {
        e.preventDefault();
        busy(btn, true, pick.file() ? 'Envoi de la photo…' : 'Un instant…');
        const fields = { title: title.value.trim(), body: body.value.trim(), happened_on: date.value || null };
        try {
          if (m) {
            const upd = await DB.memories.update(m, fields, pick.file(), pick.removed());
            mems[mems.indexOf(m)] = upd;
          } else {
            mems.unshift(await DB.memories.create(fields, pick.file()));
            hearts(16, { x: window.innerWidth / 2, y: window.innerHeight / 2 });
          }
          mems.sort((a, b) => (b.happened_on || '').localeCompare(a.happened_on || ''));
          close(); paint(); toast(m ? 'Souvenir mis à jour' : 'Souvenir ajouté 💖');
        } catch (err) { toast(err.message, 'error'); busy(btn, false); }
      } }, [pick.el, field('Titre', title), field('Date', date), field('Le souvenir', body), h('div.actions', {}, btn)]));
    }

    load();
  }

  // ================================================================ VISION BOARDS
  async function pageBoards() {
    const root = h('div.page');
    root.append(h('header.page-head', {}, [
      h('p.eyebrow', { text: 'Rêver grand, ensemble et chacun de son côté' }),
      h('h1.title', { text: 'Vision boards' }),
      h('p.muted.lead', { text: 'Un tableau pour nous deux, et un tableau perso chacun. Le tien peut se verrouiller : personne d’autre ne le voit.' }),
    ]));
    const grid = h('div.boards', {}, h('div.loading', { text: 'Chargement…' }));
    root.append(grid);
    view.replaceChildren(root);
    let boards;
    try { boards = await DB.boards.list(); } catch (e) { grid.replaceChildren(h('p.empty', { text: e.message })); return; }
    grid.replaceChildren(...boards.map((b) => {
      const label = b.owner_id == null ? 'À nous deux' : b.mine ? 'Le mien' : `Celui de ${MAT.userName(b.owner_id)}`;
      const cover = h(`div.board-cover.bg-${b.background}`, {}, b.can_view
        ? (b.preview.length ? b.preview.map((src) => h('img', { src, alt: '' })) : [h('span.cover-empty', { text: b.owner_id == null ? '💞' : '✨' })])
        : [h('span.cover-lock', { text: '🔒' })]);
      return h(b.can_view ? 'a.board-card' : 'div.board-card.is-locked', b.can_view ? { href: `#/vision/${b.id}` } : {}, [
        cover,
        h('div.board-info', {}, [
          h('p.eyebrow', { text: label }),
          h('h3', { text: b.title }),
          h('p.muted', { text: !b.can_view ? `${MAT.userName(b.owner_id)} garde ce tableau secret pour l'instant.`
            : `${plural(b.count, 'élément', 'éléments')}${b.mine && b.locked ? ' · 🔒 verrouillé' : b.mine ? ' · 🔓 visible' : ''}` }),
        ]),
      ]);
    }));
  }

  function pageBoard(id) {
    const root = h('div.page.board-page');
    view.replaceChildren(root);
    VisionBoard.render(root, Number(id));
  }

  // ================================================================ LETTRE
  async function pageLetter() {
    const root = h('div.page.letters');
    root.append(h('header.page-head', {}, [
      h('p.eyebrow', { text: 'Des mots à ouvrir au bon moment' }),
      h('h1.title', { text: 'Lettres' }),
    ]));
    const recv = h('div.envelopes', {}, h('div.loading', { text: 'Le facteur arrive…' }));
    const sentBox = h('div.sent');
    root.append(recv, sentBox);
    view.replaceChildren(root);

    let data;
    try { data = await DB.letters.list(); } catch (e) { recv.replaceChildren(h('p.empty', { text: e.message })); return; }

    if (!data.received.length) {
      recv.replaceChildren(h('div.empty-state', {}, [h('div.big', { text: '💌' }), h('p', { text: 'Aucune lettre pour toi pour le moment… mais ça pourrait bien changer.' })]));
    } else {
      recv.replaceChildren(...data.received.map(envelope));
    }

    const o = other();
    sentBox.append(
      h('div.sent-head', {}, [
        h('h2.title.small', { text: 'Les lettres que tu as écrites' }),
        h('button.btn.primary', { type: 'button', text: o ? `✍️ Écrire à ${o.display_name}` : '✍️ Écrire une lettre', onclick: () => editLetter() }),
      ]),
      o ? null : inviteCard(),
      data.sent.length ? h('div.sent-list', {}, data.sent.map((l) => h('div.sent-item', {}, [
        h('div', {}, [
          h('h3', { text: l.title }),
          h('p.muted.small', { text: (l.to_id ? `Pour ${MAT.userName(l.to_id)} · ` : 'Pour ton amour, remise dès son inscription · ') + (l.opened_at ? `ouverte ${fmtAgo(l.opened_at)} 💖`
            : l.is_open ? 'pas encore ouverte' : `scellée jusqu'au ${fmtDateTime(l.unlock_at)}`) }),
        ]),
        h('span.spacer'),
        h('button.btn.small', { type: 'button', text: 'Aperçu', onclick: () => showLetter(l, true) }),
        h('button.btn.small', { type: 'button', text: 'Modifier', onclick: () => editLetter(l) }),
        h('button.icon-btn', { type: 'button', 'aria-label': 'Supprimer', text: '🗑️', onclick: async () => {
          if (!confirm('Supprimer cette lettre ? Elle sera perdue.')) return;
          await DB.letters.remove(l); route();
        } }),
      ]))) : h('p.muted', { text: 'Tu n’as encore écrit aucune lettre.' }),
    );

    function envelope(l) {
      const status = h('p.env-status');
      const env = h('button.envelope', { type: 'button', 'aria-label': `Lettre de ${MAT.userName(l.from_id)} : ${l.title}` }, [
        h('div.env-back'),
        h('div.env-paper', {}, h('span', { text: l.title })),
        h('div.env-front'),
        h('div.env-flap'),
        h('div.env-seal', { text: '♥' }),
      ]);
      const wrap = h('div.env-wrap', {}, [env, h('p.env-from', { text: `De ${MAT.userName(l.from_id)}, pour toi` }), status]);
      const upd = () => {
        if (l.is_open || !l.unlock_at) { status.textContent = l.opened_at ? 'Déjà ouverte. Relis-la quand tu veux.' : 'Elle est prête. Ouvre-la ♥'; wrap.classList.add('ready'); return true; }
        const left = new Date(l.unlock_at) - new Date();
        if (left <= 0) { l.is_open = true; return upd(); }
        const t = splitDuration(left);
        status.textContent = `S'ouvre dans ${t.d ? t.d + ' j ' : ''}${pad(t.h)} h ${pad(t.m)} min ${pad(t.s)} s`;
        return false;
      };
      upd();
      const iv = setInterval(upd, 1000);
      cleanups.push(() => clearInterval(iv));
      env.addEventListener('click', async () => {
        if (!upd()) {
          env.classList.remove('shake'); void env.offsetWidth; env.classList.add('shake');
          toast('Pas encore… patience 💌');
          return;
        }
        try {
          const full = await DB.letters.open(l);
          env.classList.add('opening');
          setTimeout(() => { showLetter(full); env.classList.remove('opening'); }, MAT.reduceMotion() ? 0 : 1100);
        } catch (e) {
          toast(e.message, 'error');
        }
      });
      return wrap;
    }
  }

  function fmtDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} à ${pad(d.getHours())}h${pad(d.getMinutes())}`;
  }

  function showLetter(l, preview) {
    const paper = h('article.letter-paper', {}, [
      h('p.letter-date', { text: l.unlock_at ? fmtDay(l.unlock_at.slice(0, 10)) : fmtDay((l.created_at || '').slice(0, 10)) }),
      h('h2.letter-title', { text: l.title }),
      h('div.letter-body', { text: l.body || '' }),
      h('p.letter-sign', { text: MAT.userName(l.from_id) }),
    ]);
    modal('', h('div.letter-view', {}, [preview ? h('p.preview-tag', { text: 'Aperçu : voilà ce qu’elle verra' }) : null, paper]), { wide: true, className: 'letter-modal', noFocus: true });
    if (!preview) setTimeout(() => hearts(40), 300);
  }

  function editLetter(l) {
    const o = other();
    const title = h('input', { required: true, maxlength: 200, value: l ? l.title : 'Joyeux anniversaire, mon amour' });
    const body = h('textarea.letter-input', { rows: 16, placeholder: 'Mon amour,\n\n…' });
    body.value = l ? l.body : '';
    const toLocalInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const defUnlock = isBirthday() ? new Date() : nextBirthday();
    const unlock = h('input', { type: 'datetime-local', value: l ? (l.unlock_at ? toLocalInput(new Date(l.unlock_at)) : '') : toLocalInput(defUnlock) });
    const btn = h('button.btn.primary', { type: 'submit', text: l ? 'Enregistrer' : 'Sceller la lettre 💌' });
    const close = modal(l ? 'Modifier la lettre' : (o ? `Une lettre pour ${o.display_name}` : 'Une lettre pour ton amour'), h('form.form', { onsubmit: async (e) => {
      e.preventDefault(); busy(btn, true);
      const fields = { title: title.value.trim(), body: body.value, unlock_at: unlock.value ? new Date(unlock.value).toISOString() : null };
      try {
        if (l) await DB.letters.update(l, fields);
        else await DB.letters.create({ ...fields, to_id: o ? o.id : null });
        close(); toast(l ? 'Lettre mise à jour' : 'Lettre scellée 💌'); route();
      } catch (err) { toast(err.message, 'error'); busy(btn, false); }
    } }, [
      field('Titre', title),
      field('Ta lettre', body, 'Tu peux la modifier autant que tu veux, même après l’avoir scellée.'),
      field('Elle pourra l’ouvrir à partir du', unlock, 'Laisse vide pour qu’elle puisse l’ouvrir tout de suite.'),
      h('div.actions', {}, btn),
    ]), { wide: true });
  }

  // ================================================================ PETITS MOTS
  const NOTE_COLORS = ['rose', 'peach', 'butter', 'mint', 'sky', 'lilac'];
  async function pageNotes() {
    const root = h('div.page');
    let color = NOTE_COLORS[0];
    const ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: `Un petit mot pour ${other() ? other().display_name : 'toi'}…`, 'aria-label': 'Ton petit mot' });
    const dots = h('div.color-dots', {}, NOTE_COLORS.map((c) => h(`button.cdot.c-${c}${c === color ? '.on' : ''}`, { type: 'button', 'aria-label': 'Couleur ' + c, onclick: (e) => {
      color = c; dots.querySelectorAll('.cdot').forEach((d) => d.classList.remove('on')); e.currentTarget.classList.add('on');
    } })));
    const send = h('button.btn.primary', { type: 'submit', text: 'Envoyer 💌' });
    const wall = h('div.wall', {}, h('div.loading', { text: 'Chargement…' }));
    root.append(
      h('header.page-head', {}, [h('p.eyebrow', { text: 'Des mots doux, des rappels, des je t’aime' }), h('h1.title', { text: 'Petits mots' })]),
      h('form.composer', { onsubmit: async (e) => {
        e.preventDefault();
        if (!ta.value.trim()) return;
        busy(send, true);
        try {
          const n = await DB.notes.create({ body: ta.value.trim(), color });
          notes.unshift(n); ta.value = ''; paint();
          const r = send.getBoundingClientRect(); hearts(12, { x: r.left + r.width / 2, y: r.top });
        } catch (err) { toast(err.message, 'error'); }
        busy(send, false);
      } }, [ta, h('div.composer-foot', {}, [dots, send])]),
      wall,
    );
    view.replaceChildren(root);
    let notes = [];
    try { notes = await DB.notes.list(); } catch (e) { wall.replaceChildren(h('p.empty', { text: e.message })); return; }
    function paint() {
      if (!notes.length) { wall.replaceChildren(h('p.empty', { text: 'Le mur est vide. Écris le premier mot doux ♥' })); return; }
      wall.replaceChildren(...notes.map((n, i) => {
        const count = h('span', { text: n.hearts || '' });
        return h(`div.note.c-${n.color}`, { style: { '--r': ((i * 37) % 7 - 3) + 'deg' } }, [
          h('p.note-body', { text: n.body }),
          h('div.note-foot', {}, [
            h('span.note-meta', { text: `${MAT.userName(n.author_id)} · ${fmtAgo(n.created_at)}` }),
            h('span.spacer'),
            h('button.heart-btn', { type: 'button', 'aria-label': 'Envoyer un cœur', onclick: async (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              hearts(6, { x: r.left + 10, y: r.top });
              try { n.hearts = await DB.notes.heart(n); count.textContent = n.hearts; } catch (err) { toast(err.message, 'error'); }
            } }, ['♥ ', count]),
            n.author_id === ctx.user.id ? h('button.icon-btn', { type: 'button', 'aria-label': 'Supprimer', text: '×', onclick: async () => {
              if (!confirm('Supprimer ce petit mot ?')) return;
              await DB.notes.remove(n); notes = notes.filter((x) => x !== n); paint();
            } }) : null,
          ]),
        ]);
      }));
    }
    paint();
  }

  // ================================================================ AVENIR
  async function pagePlans() {
    const root = h('div.page');
    const title = h('input', { required: true, maxlength: 200, placeholder: 'Voyager au Japon, adopter un chat…', 'aria-label': 'Le projet' });
    const target = h('input', { maxlength: 40, placeholder: 'Quand ? (été 2027…)', 'aria-label': 'Quand' });
    const add = h('button.btn.primary', { type: 'submit', text: 'Ajouter' });
    const listTodo = h('div.plans');
    const listDone = h('div.plans.done');
    root.append(
      h('header.page-head', {}, [
        h('p.eyebrow', { text: 'Ce qu’on se promet, ce qu’on prévoit' }),
        h('h1.title', { text: 'Notre avenir' }),
        h('p.muted.lead', { text: 'Nos projets, nos rêves, nos prévisions. On coche quand c’est fait.' }),
      ]),
      h('form.plan-form', { onsubmit: async (e) => {
        e.preventDefault(); busy(add, true);
        try { plans.push(await DB.plans.create({ title: title.value.trim(), target: target.value.trim() || null })); title.value = ''; target.value = ''; paint(); }
        catch (err) { toast(err.message, 'error'); }
        busy(add, false);
      } }, [title, target, add]),
      h('h2.title.small', { text: 'À vivre' }), listTodo,
      h('h2.title.small', { text: 'Déjà vécu ✓' }), listDone,
    );
    view.replaceChildren(root);
    let plans = [];
    try { plans = await DB.plans.list(); } catch (e) { listTodo.replaceChildren(h('p.empty', { text: e.message })); return; }
    function row(p) {
      const check = h('button.check', { type: 'button', 'aria-label': p.done ? 'Marquer comme pas encore fait' : 'Marquer comme réalisé', 'aria-pressed': p.done ? 'true' : 'false', text: p.done ? '✓' : '', onclick: async (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        try {
          Object.assign(p, await DB.plans.update(p, { done: !p.done }));
          if (p.done) hearts(18, { x: r.left + 10, y: r.top });
          paint();
        } catch (err) { toast(err.message, 'error'); }
      } });
      return h('div.plan', {}, [
        check,
        h('div.plan-main', {}, [h('h3', { text: p.title }), h('p.muted.small', {}, [p.target ? '🗓 ' + p.target + ' · ' : '', 'ajouté par ' + MAT.userName(p.author_id)])]),
        h('button.icon-btn', { type: 'button', 'aria-label': 'Supprimer', text: '×', onclick: async () => {
          if (!confirm(`Supprimer « ${p.title} » ?`)) return;
          await DB.plans.remove(p); plans = plans.filter((x) => x !== p); paint();
        } }),
      ]);
    }
    function paint() {
      const todo = plans.filter((p) => !p.done), done = plans.filter((p) => p.done);
      listTodo.replaceChildren(...(todo.length ? todo.map(row) : [h('p.empty', { text: 'Ajoute votre premier projet au-dessus 🌙' })]));
      listDone.replaceChildren(...(done.length ? done.map(row) : [h('p.empty', { text: 'Rien de coché pour l’instant. Ça viendra.' })]));
    }
    paint();
  }

  // Lien d'invitation, tant que la 2e place n'est pas prise
  function inviteCard() {
    const code = ctx.settings.invite_code;
    if (!code || ctx.users.length >= 2) return null;
    const link = location.origin + location.pathname + '?invite=' + encodeURIComponent(code);
    const btn = h('button.btn.small', { type: 'button', text: 'Copier le lien', onclick: async () => {
      try { await navigator.clipboard.writeText(link); toast('Lien copié 💌'); } catch (e) { prompt('Copie ce lien :', link); }
    } });
    return h('div.invite-card', {}, [
      h('p', { text: "Elle n'a pas encore de compte. Tes lettres l'attendront et lui seront remises à son inscription." }),
      h('p.muted.small', { text: 'Sa place est réservée : elle ne peut s’inscrire qu’avec ce lien. Envoie-le-lui le jour J.' }),
      h('div.invite-row', {}, [h('code', { text: link }), btn]),
    ]);
  }

  // ================================================================ RÉGLAGES
  function openSettings() {
    const s = ctx.settings;
    const name = h('input', { required: true, maxlength: 40, value: ctx.user.display_name });
    const color = h('input', { type: 'color', value: ctx.user.color });
    const start = h('input', { type: 'date', required: true, value: s.start_date });
    const bd = h('input', { maxlength: 5, value: s.birthday || '01-01', pattern: '\\d{2}-\\d{2}' });
    const ttl = h('input', { maxlength: 120, value: s.home_title || '' });
    const msg = h('textarea', { rows: 4 });
    msg.value = s.home_message || '';
    const btn = h('button.btn.primary', { type: 'submit', text: 'Enregistrer' });
    const close = modal('Réglages du site', h('form.form', { onsubmit: async (e) => {
      e.preventDefault(); busy(btn, true);
      try {
        await DB.saveProfile({ display_name: name.value.trim(), color: color.value });
        await DB.saveSettings({ start_date: start.value, birthday: bd.value, home_title: ttl.value.trim(), home_message: msg.value.trim() });
        await loadContext(); paintMe(); close(); toast('Réglages enregistrés'); route();
      } catch (err) { toast(err.message, 'error'); busy(btn, false); }
    } }, [
      h('div.row2', {}, [field('Ton surnom affiché', name), field('Ta couleur', color)]),
      h('div.row2', {}, [field('Ensemble depuis le', start), field('Anniversaire (MM-JJ)', bd)]),
      field("Titre de l'accueil", ttl),
      field("Message de l'accueil", msg),
      inviteCard(),
      h('div.actions', {}, btn),
    ]));
  }

  function openPassword() {
    const p1 = h('input', { type: 'password', required: true, minlength: 6, autocomplete: 'new-password' });
    const p2 = h('input', { type: 'password', required: true, minlength: 6, autocomplete: 'new-password' });
    const btn = h('button.btn.primary', { type: 'submit', text: 'Changer' });
    const close = modal('Nouveau mot de passe', h('form.form', { onsubmit: async (e) => {
      e.preventDefault();
      if (p1.value !== p2.value) { toast('Les deux mots de passe ne correspondent pas', 'error'); return; }
      busy(btn, true);
      try { await DB.updatePassword(p1.value); close(); toast('Mot de passe changé 🔐'); } catch (err) { toast(err.message, 'error'); busy(btn, false); }
    } }, [field('Nouveau mot de passe', p1, '6 caractères minimum'), field('Encore une fois', p2), h('div.actions', {}, btn)]));
  }

  // ================================================================ NAVIGATION
  const routes = { '': pageHome, souvenirs: pageMemories, vision: pageBoards, lettre: pageLetter, mots: pageNotes, avenir: pagePlans };

  function route() {
    cleanups.forEach((f) => f()); cleanups = [];
    document.getElementById('modalRoot').innerHTML = '';
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const key = parts[0] || '';
    document.querySelectorAll('[data-route]').forEach((a) => {
      const on = a.dataset.route === (key || 'home');
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
    if (key === 'vision' && parts[1]) return pageBoard(parts[1]);
    (routes[key] || pageHome)();
    view.focus({ preventScroll: true });
  }

  async function loadContext() {
    const me = await DB.me();
    Object.assign(ctx, me);
  }

  function paintMe() {
    document.getElementById('meName').textContent = ctx.user.display_name;
    const av = document.getElementById('meAvatar');
    av.textContent = ctx.user.display_name.slice(0, 1).toUpperCase();
    av.style.background = ctx.user.color;
    document.getElementById('bdayBanner').classList.toggle('hidden', !isBirthday());
  }

  function showLogin(msg) {
    document.getElementById('shell').classList.add('hidden');
    const login = document.getElementById('login');
    login.classList.remove('hidden');
    document.getElementById('loginError').textContent = msg || '';
    document.getElementById('demoHint').classList.toggle('hidden', !DB.demo);
    const rb = document.getElementById('loginRose');
    if (!rb.childElementCount) LoveRose.build(rb, { interactive: false });
    DB.siteStatus().then((st) => {
      const full = st.members >= 2;
      const inv = document.getElementById('inviteField');
      const fromUrl = new URLSearchParams(location.search).get('invite') || '';
      const sf = document.getElementById('signupForm');
      if (sf.invite && fromUrl && !sf.invite.value) sf.invite.value = fromUrl;
      if (inv) {
        inv.classList.toggle('hidden', st.members < 1 || !!fromUrl);
        if (sf.invite) sf.invite.required = st.members >= 1 && !fromUrl;
      }
      document.getElementById('inviteOk').classList.toggle('hidden', !(fromUrl && st.members === 1));
      if (fromUrl && st.members === 1) switchTab('signup');
      document.getElementById('authTabs').classList.toggle('hidden', full);
      document.getElementById('signupFull').classList.toggle('hidden', !full);
      if (full) switchTab('login');
    }).catch(() => {});
  }

  function switchTab(tab) {
    document.querySelectorAll('#authTabs button').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
    document.getElementById('signupForm').classList.toggle('hidden', tab !== 'signup');
  }

  const HEART_COLORS = ['#e85d75', '#ff8fa3', '#c43a5a', '#b06ee8', '#5b8def', '#3fb89a', '#f2a541'];
  function wireSignup() {
    const form = document.getElementById('signupForm');
    const dots = document.getElementById('heartDots');
    let color = HEART_COLORS[0];
    HEART_COLORS.forEach((c, i) => {
      const b = h('button.heart-dot' + (i === 0 ? '.on' : ''), { type: 'button', text: '♥', 'aria-label': 'Couleur ' + c, style: { color: c } });
      b.addEventListener('click', () => { color = c; dots.querySelectorAll('.heart-dot').forEach((d) => d.classList.remove('on')); b.classList.add('on'); });
      dots.appendChild(b);
    });
    const nickStatus = document.getElementById('nickStatus');
    let nickTimer;
    form.nickname.addEventListener('input', () => {
      clearTimeout(nickTimer);
      const v = form.nickname.value.trim();
      nickStatus.textContent = '';
      nickStatus.className = 'nick-status';
      if (v.length < 2) return;
      nickTimer = setTimeout(async () => {
        const ok = await DB.nicknameAvailable(v).catch(() => true);
        if (form.nickname.value.trim() !== v) return;
        nickStatus.textContent = ok ? `« ${v} », trop mignon ✨` : 'Ce surnom est déjà pris';
        nickStatus.classList.add(ok ? 'ok' : 'taken');
      }, 350);
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type=submit]');
      const err = document.getElementById('signupError');
      err.textContent = '';
      const nick = form.nickname.value.trim();
      if (nick.includes('@') || nick.length < 2) { err.textContent = 'Choisis un surnom de 2 lettres minimum, sans @'; return; }
      busy(btn, true, 'Création…');
      try {
        const res = await DB.signUp({
          first_name: form.first_name.value.trim(), last_name: form.last_name.value.trim(),
          nickname: nick, email: form.email.value, password: form.password.value, color,
          invite: form.invite ? form.invite.value.trim() : '',
        });
        if (res.needsConfirm) {
          err.textContent = '';
          form.replaceChildren(h('div.signup-done', {}, [
            h('div.big', { text: '💌' }),
            h('p', { text: `Presque fini, ${nick} ! Ouvre l’e-mail qu’on vient de t’envoyer et clique sur le lien pour activer ton compte.` }),
          ]));
        } else {
          await enter();
          hearts(50);
          toast(`Bienvenue ${nick} ♥`);
        }
      } catch (ex) {
        err.textContent = ex.message;
      }
      busy(btn, false);
    });
    document.querySelectorAll('#authTabs button').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  }

  async function enter() {
    try {
      await loadContext();
    } catch (e) {
      if (e.code === 'not_member') { await DB.signOut(); showLogin(e.message); return; }
      showLogin(e.message);
      return;
    }
    document.getElementById('login').classList.add('hidden');
    document.getElementById('shell').classList.remove('hidden');
    document.getElementById('demoBanner').classList.toggle('hidden', !DB.demo);
    paintMe();
    route();
  }

  MAT.onLoggedOut = () => showLogin('Ta session a expiré, reconnecte-toi.');

  function wire() {
    wireSignup();
    window.addEventListener('hashchange', route);
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const btn = f.querySelector('button');
      busy(btn, true, 'Connexion…');
      try {
        await DB.signIn(f.ident.value, f.password.value);
        f.password.value = '';
        await enter();
        hearts(20);
      } catch (err) {
        document.getElementById('loginError').textContent = err.message;
      }
      busy(btn, false);
    });
    const chip = document.getElementById('meChip'), menu = document.getElementById('meMenu');
    chip.addEventListener('click', (e) => { e.stopPropagation(); const open = menu.classList.toggle('hidden'); chip.setAttribute('aria-expanded', String(!open)); });
    document.addEventListener('click', () => { menu.classList.add('hidden'); chip.setAttribute('aria-expanded', 'false'); });
    menu.addEventListener('click', async (e) => {
      const a = e.target.dataset.action;
      if (a === 'settings') openSettings();
      if (a === 'password') openPassword();
      if (a === 'logout') { await DB.signOut(); showLogin(); }
    });
    document.getElementById('demoReset').addEventListener('click', () => {
      if (confirm('Effacer toutes les données de démo de ce navigateur ?')) { DB.reset(); location.reload(); }
    });
    DB.onSignedOut(() => showLogin());
  }

  async function boot() {
    petals();
    wire();
    const user = await DB.session().catch(() => null);
    if (user) enter(); else showLogin();
  }

  boot();
})();

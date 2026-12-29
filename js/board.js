/* Éditeur de vision board : une toile libre où l'on pose photos, notes,
   citations, objectifs et stickers, qu'on déplace, tourne et redimensionne. */
(function () {
  'use strict';
  const { h, toast, hearts } = MAT;

  const W = 1000, H = 1000; // taille logique de la toile (identique sur tous les écrans)
  const COLORS = ['rose', 'peach', 'butter', 'mint', 'sky', 'lilac', 'cream'];
  const STICKERS = ['❤️', '💖', '🌹', '✨', '🌙', '☀️', '🌸', '🦋', '🏡', '✈️', '💍', '👶', '🐶', '🎓', '💰', '🏝️', '📚', '🧘‍♀️', '💪', '🎨', '🎂', '🍀', '⭐', '🕊️'];
  const BACKGROUNDS = [['paper', 'Papier'], ['rose', 'Rose poudré'], ['cork', 'Liège'], ['night', 'Nuit étoilée'], ['sky', 'Ciel']];

  function render(root, boardId) {
    let board, items = [], selected = null, scale = 1, zoomed = window.innerWidth < 600;
    const canvas = h('div.vb-canvas');
    const stage = h('div.vb-stage', {}, canvas);

    root.appendChild(h('div.loading', { text: 'Ouverture du tableau…' }));

    DB.boards.get(boardId).then((data) => {
      board = data.board;
      items = data.items;
      root.innerHTML = '';
      build();
    }).catch((err) => {
      root.innerHTML = '';
      if (err.locked) {
        root.appendChild(h('div.locked-board', {}, [
          h('div.big-lock', { text: '🔒' }),
          h('h2.title', { text: err.board.title }),
          h('p.muted', { text: `${MAT.userName(err.board.owner_id)} a verrouillé son tableau. Ce qui est dedans reste son petit secret… pour l'instant.` }),
          h('a.btn', { href: '#/vision', text: '← Retour aux tableaux' }),
        ]));
      } else {
        root.appendChild(h('p.empty', { text: err.message }));
      }
    });

    function build() {
      const editable = board.can_edit;
      canvas.className = `vb-canvas bg-${board.background}`;

      const title = h('h1.title.vb-title', { text: board.title });
      if (editable) {
        title.title = 'Clique pour renommer';
        title.classList.add('editable');
        title.addEventListener('click', async () => {
          const t = prompt('Nom du tableau', board.title);
          if (t && t.trim()) {
            board = Object.assign(board, await DB.boards.update(board.id, { title: t.trim().slice(0, 120) }));
            title.textContent = board.title;
          }
        });
      }

      const head = h('div.vb-head', {}, [
        h('a.back', { href: '#/vision', text: '← Tableaux' }),
        title,
        h('p.muted.vb-sub', {
          text: board.owner_id == null ? 'Notre tableau à deux : on le remplit ensemble.'
            : board.mine ? (board.locked ? 'Verrouillé : toi seule… ou seul… peut le voir.' : 'Ton tableau perso. Verrouille-le si tu veux le garder secret.')
              : `Le tableau de ${MAT.userName(board.owner_id)}. Tu peux regarder, pas toucher 😉`,
        }),
      ]);
      root.appendChild(head);

      if (editable) root.appendChild(toolbar());
      root.appendChild(stage);
      if (editable) root.appendChild(h('p.vb-hint.muted', { text: 'Glisse pour déplacer · coin ↘ pour agrandir · poignée ↻ pour tourner · double-clic pour modifier le texte' }));

      items.forEach((it) => canvas.appendChild(itemEl(it)));
      if (!items.length) {
        canvas.appendChild(h('div.vb-empty', {}, [
          h('div', { text: '✨' }),
          h('p', { text: editable ? 'Ton tableau est vide. Ajoute une photo, une note ou un objectif avec les boutons au-dessus.' : 'Rien ici pour le moment.' }),
        ]));
      }
      canvas.addEventListener('pointerdown', (e) => { if (e.target === canvas) select(null); });
      fit();
      window.addEventListener('resize', fit);
      const obs = new MutationObserver(() => { if (!document.body.contains(stage)) { window.removeEventListener('resize', fit); obs.disconnect(); } });
      obs.observe(document.getElementById('view'), { childList: true });
    }

    function fit() {
      const avail = stage.clientWidth;
      scale = zoomed ? Math.max(avail / W, 0.7) : avail / W;
      canvas.style.transform = `scale(${scale})`;
      stage.style.height = H * scale + 'px';
      stage.classList.toggle('zoomed', zoomed && scale * W > avail + 1);
    }

    function toolbar() {
      const file = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'hidden' });
      file.addEventListener('change', async () => {
        const files = [...file.files];
        file.value = '';
        for (const [i, f] of files.entries()) {
          const pos = freeSpot(i);
          toast('Envoi de la photo…');
          try {
            addItem(await DB.boards.addItem(board.id, { kind: 'image', x: pos.x, y: pos.y, w: 280, rot: Number((Math.random() * 8 - 4).toFixed(1)) }, f));
            toast('Photo ajoutée ✨');
          }
          catch (e) { toast(e.message, 'error'); }
        }
      });

      const stickerMenu = h('div.sticker-menu.hidden', {}, STICKERS.map((s) => h('button', {
        type: 'button', text: s, 'aria-label': 'Sticker ' + s,
        onclick: () => { stickerMenu.classList.add('hidden'); create({ kind: 'sticker', content: s, w: 100 }); },
      })));

      const bgSelect = h('select', { 'aria-label': 'Fond du tableau', onchange: async (e) => {
        board = Object.assign(board, await DB.boards.update(board.id, { background: e.target.value }));
        canvas.className = `vb-canvas bg-${board.background}`;
      } }, BACKGROUNDS.map(([v, l]) => h('option', { value: v, text: 'Fond : ' + l, selected: v === board.background })));

      const tools = [
        h('button.tool', { type: 'button', onclick: () => file.click() }, [h('span', { text: '🖼️' }), 'Photo']),
        h('button.tool', { type: 'button', onclick: () => create({ kind: 'note', content: 'Écris ici…', color: COLORS[Math.floor(Math.random() * 5)], w: 220 }) }, [h('span', { text: '📝' }), 'Note']),
        h('button.tool', { type: 'button', onclick: () => create({ kind: 'quote', content: 'Une phrase qui t\'inspire', w: 380, color: 'wine' }) }, [h('span', { text: '❝' }), 'Citation']),
        h('button.tool', { type: 'button', onclick: () => create({ kind: 'goal', content: 'Mon objectif', w: 260 }) }, [h('span', { text: '🎯' }), 'Objectif']),
        h('div.tool-wrap', {}, [h('button.tool', { type: 'button', onclick: (e) => { e.stopPropagation(); stickerMenu.classList.toggle('hidden'); } }, [h('span', { text: '🌸' }), 'Sticker']), stickerMenu]),
        bgSelect,
        h(`button.tool${zoomed ? '.on' : ''}`, { type: 'button', title: 'Zoom', onclick: (e) => { zoomed = !zoomed; e.currentTarget.classList.toggle('on', zoomed); fit(); } }, [h('span', { text: '🔍' }), 'Zoom']),
      ];
      if (board.mine && board.owner_id != null) {
        const lockBtn = h('button.tool.lock', { type: 'button' });
        const paint = () => {
          lockBtn.innerHTML = '';
          lockBtn.append(h('span', { text: board.locked ? '🔒' : '🔓' }), board.locked ? 'Verrouillé' : 'Visible');
          lockBtn.classList.toggle('on', !!board.locked);
          lockBtn.title = board.locked ? "L'autre ne peut pas voir ce tableau. Clique pour le rendre visible." : "L'autre peut regarder ce tableau. Clique pour le verrouiller.";
        };
        lockBtn.addEventListener('click', async () => {
          board = Object.assign(board, await DB.boards.update(board.id, { locked: !board.locked }));
          paint();
          toast(board.locked ? 'Tableau verrouillé 🔒 Toi seul·e peux le voir.' : 'Tableau visible 🔓');
        });
        paint();
        tools.push(lockBtn);
      }
      document.addEventListener('click', () => stickerMenu.classList.add('hidden'));
      return h('div.vb-toolbar', {}, [...tools, file]);
    }

    function freeSpot(i = 0) {
      // Range les nouveaux éléments en grille dans la partie visible, avec un léger désordre
      const rect = stage.getBoundingClientRect();
      const visibleTop = Math.max(0, -rect.top + 140) / scale;
      const n = items.length + i;
      const col = n % 3, row = Math.floor(n / 3) % 3;
      const jitter = () => Math.round(Math.random() * 40 - 20);
      return {
        x: Math.max(10, Math.min(W - 300, stage.scrollLeft / scale + 50 + col * (zoomed ? 220 : 320) + jitter())),
        y: Math.round(Math.min(H - 260, visibleTop + 40 + row * 290 + jitter())),
      };
    }

    async function create(data) {
      const pos = freeSpot();
      try {
        const it = await DB.boards.addItem(board.id, Object.assign({ x: pos.x, y: pos.y, rot: Number((Math.random() * 6 - 3).toFixed(1)) }, data));
        addItem(it);
        if (it.kind === 'note' || it.kind === 'quote' || it.kind === 'goal') {
          const el = canvas.querySelector(`[data-id="${it.id}"] .vb-text`);
          if (el) startEdit(it, el, true);
        }
      } catch (e) { toast(e.message, 'error'); }
    }

    function addItem(it) {
      items.push(it);
      const empty = canvas.querySelector('.vb-empty');
      if (empty) empty.remove();
      const el = itemEl(it);
      el.classList.add('pop');
      canvas.appendChild(el);
      select(it.id);
    }

    function save(it, fields) {
      Object.assign(it, fields);
      return DB.boards.updateItem(it.id, fields).catch((e) => toast(e.message, 'error'));
    }

    function place(el, it) {
      el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.rot}deg)`;
      el.style.width = it.w + 'px';
      el.style.zIndex = it.z;
      if (it.kind === 'sticker') el.style.fontSize = it.w * 0.72 + 'px';
    }

    function itemEl(it) {
      const el = h(`div.vb-item.k-${it.kind}.c-${it.color}`, { dataset: { id: it.id }, tabindex: 0 });
      if (it.kind === 'image') {
        el.appendChild(h('div.tape'));
        el.appendChild(h('img', { src: it.image_url, alt: it.content || 'Photo du vision board', draggable: 'false', loading: 'lazy' }));
        el.appendChild(h('div.vb-text.caption', { text: it.content || '' }));
      } else if (it.kind === 'sticker') {
        el.appendChild(h('span', { text: it.content }));
      } else if (it.kind === 'goal') {
        const box = h('button.check', { type: 'button', 'aria-label': 'Objectif atteint', 'aria-pressed': it.done ? 'true' : 'false', text: it.done ? '✓' : '' });
        box.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (!board.can_edit) return;
          await save(it, { done: !it.done });
          box.textContent = it.done ? '✓' : '';
          box.setAttribute('aria-pressed', it.done ? 'true' : 'false');
          el.classList.toggle('done', !!it.done);
          if (it.done) { const r = box.getBoundingClientRect(); hearts(14, { x: r.left + r.width / 2, y: r.top }); }
        });
        box.addEventListener('pointerdown', (e) => e.stopPropagation());
        el.appendChild(box);
        el.appendChild(h('div.vb-text', { text: it.content }));
        el.classList.toggle('done', !!it.done);
      } else {
        el.appendChild(h('div.vb-text', { text: it.content }));
      }
      place(el, it);

      if (!board.can_edit) return el;

      // Poignées
      const del = h('button.handle.h-del', { type: 'button', 'aria-label': 'Supprimer', text: '×' });
      const rot = h('div.handle.h-rot', { 'aria-hidden': 'true', text: '↻' });
      const size = h('div.handle.h-size', { 'aria-hidden': 'true' });
      const tools = h('div.item-tools', {}, [
        it.kind !== 'image' && it.kind !== 'sticker' ? h('button', { type: 'button', title: 'Couleur', text: '🎨', onclick: (e) => { e.stopPropagation(); cycleColor(it, el); } }) : null,
        it.kind !== 'sticker' ? h('button', { type: 'button', title: it.kind === 'image' ? 'Légende' : 'Modifier le texte', text: '✏️', onclick: (e) => { e.stopPropagation(); startEdit(it, el.querySelector('.vb-text')); } }) : null,
        h('button', { type: 'button', title: 'Mettre devant', text: '⬆', onclick: (e) => { e.stopPropagation(); toFront(it, el); } }),
      ]);
      el.append(del, rot, size, tools);

      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm('Retirer cet élément du tableau ?')) return;
        await DB.boards.deleteItem(it);
        items = items.filter((x) => x.id !== it.id);
        el.classList.add('bye');
        setTimeout(() => el.remove(), 250);
      });
      [del, ...tools.querySelectorAll('button')].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));

      drag(el, it, 'move');
      drag(rot, it, 'rotate', el);
      drag(size, it, 'size', el);
      el.addEventListener('dblclick', () => { const t = el.querySelector('.vb-text'); if (t && it.kind !== 'sticker') startEdit(it, t); });
      el.addEventListener('keydown', (e) => {
        if (e.target !== el) return;
        const step = e.shiftKey ? 20 : 4;
        const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        if (moves[e.key]) {
          e.preventDefault();
          it.x += moves[e.key][0]; it.y += moves[e.key][1];
          place(el, it);
          clearTimeout(el._t);
          el._t = setTimeout(() => save(it, { x: it.x, y: it.y }), 400);
        }
      });
      return el;
    }

    function select(id) {
      selected = id;
      canvas.querySelectorAll('.vb-item').forEach((n) => n.classList.toggle('selected', Number(n.dataset.id) === id));
    }

    function toFront(it, el) {
      const z = Math.max(0, ...items.map((x) => x.z)) + 1;
      if (it.z === z - 1 && items.filter((x) => x.z === it.z).length === 1) return;
      it.z = z;
      place(el, it);
      save(it, { z });
    }

    function cycleColor(it, el) {
      const palette = it.kind === 'quote' ? ['wine', 'rose', 'gold', 'ink', 'cream'] : COLORS;
      const next = palette[(palette.indexOf(it.color) + 1) % palette.length];
      el.classList.remove('c-' + it.color);
      el.classList.add('c-' + next);
      save(it, { color: next });
    }

    function startEdit(it, textEl, selectAll) {
      if (!textEl) return;
      const el = textEl.closest('.vb-item');
      el.classList.add('editing');
      textEl.contentEditable = 'plaintext-only';
      if (textEl.contentEditable !== 'plaintext-only') textEl.contentEditable = 'true';
      textEl.focus();
      const range = document.createRange();
      range.selectNodeContents(textEl);
      if (!selectAll) range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      const done = () => {
        textEl.contentEditable = 'false';
        el.classList.remove('editing');
        const val = textEl.innerText.trim();
        if (val !== it.content) save(it, { content: val });
        textEl.removeEventListener('blur', done);
      };
      textEl.addEventListener('blur', done);
      textEl.addEventListener('keydown', (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) textEl.blur(); });
      textEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    }

    // Déplacer / tourner / redimensionner au doigt ou à la souris
    function drag(handle, it, mode, itemNode) {
      const el = itemNode || handle;
      handle.addEventListener('pointerdown', (e) => {
        if (el.classList.contains('editing')) return;
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        select(it.id);
        handle.setPointerCapture(e.pointerId);
        const start = { px: e.clientX, py: e.clientY, x: it.x, y: it.y, w: it.w, rot: it.rot };
        const rect = el.getBoundingClientRect();
        const center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const startAngle = Math.atan2(e.clientY - center.y, e.clientX - center.x);
        let moved = false;
        el.classList.add('dragging');
        const onMove = (ev) => {
          const dx = (ev.clientX - start.px) / scale, dy = (ev.clientY - start.py) / scale;
          if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
          if (mode === 'move') {
            it.x = Math.round(Math.min(W - 40, Math.max(-it.w + 60, start.x + dx)));
            it.y = Math.round(Math.min(H - 40, Math.max(-20, start.y + dy)));
          } else if (mode === 'size') {
            const min = it.kind === 'sticker' ? 40 : 120;
            it.w = Math.round(Math.min(900, Math.max(min, start.w + dx)));
          } else if (mode === 'rotate') {
            const a = Math.atan2(ev.clientY - center.y, ev.clientX - center.x);
            let r = start.rot + ((a - startAngle) * 180) / Math.PI;
            if (Math.abs(r) < 2) r = 0; // aimante à l'horizontale
            it.rot = Math.round(r * 10) / 10;
          }
          place(el, it);
        };
        const onUp = () => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          el.classList.remove('dragging');
          if (moved) save(it, { x: it.x, y: it.y, w: it.w, rot: it.rot });
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
    }
  }

  window.VisionBoard = { render };
})();

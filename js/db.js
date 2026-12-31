/* Couche de données : Supabase en vrai, ou une démo locale (localStorage)
   tant que le projet Supabase n'est pas configuré. Les deux exposent
   exactement les mêmes fonctions, utilisées par le reste du site. */

// Un tableau surprise reste caché pour l'autre jusqu'à reveal_at, puis devient commun.
const REVEAL = '2027-01-01T00:00:00+01:00';
function boardView(b, me) {
  const mine = b.owner_id === me, revealed = !!b.reveal_at && Date.parse(b.reveal_at) <= Date.now();
  const hidden = !mine && b.owner_id != null && (b.reveal_at ? !revealed : b.locked);
  return { ...b, mine, revealed, hidden, surprise: !!b.reveal_at, can_view: !hidden, can_edit: b.owner_id == null || mine || revealed };
}
(function () {
  'use strict';

  // ------------------------------------------------------------ photos
  // Réduit et redresse la photo dans le navigateur avant l'envoi (plus rapide, moins lourd).
  async function compressImage(file, maxSide = 1800) {
    if (!file) return null;
    if (file.type === 'image/gif') return file;
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const ratio = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * ratio);
      c.height = Math.round(bmp.height * ratio);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const keepPng = file.type === 'image/png' && file.size < 1.5e6;
      const blob = await new Promise((res) => c.toBlob(res, keepPng ? 'image/png' : 'image/jpeg', 0.86));
      if (blob) return blob;
    } catch (e) { /* format non décodable par le navigateur : on envoie tel quel */ }
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      throw new Error("Ce format de photo n'est pas pris en charge. Essaie en JPEG ou PNG.");
    }
    return file;
  }

  const rand = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

  // ================================================================ SUPABASE
  function supabaseBackend(cfg) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    });
    let uid = null;

    function check({ data, error }) {
      if (error) {
        const msg = /JWT|not authenticated|401/i.test(error.message || '') ? 'Ta session a expiré, reconnecte-toi.' : (error.message || 'Erreur');
        const err = new Error(msg);
        err.code = error.code;
        throw err;
      }
      return data;
    }

    async function upload(file, maxSide) {
      const blob = await compressImage(file, maxSide);
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/gif' ? 'gif' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${uid}/${rand()}.${ext}`;
      check(await sb.storage.from('media').upload(path, blob, { contentType: blob.type || 'image/jpeg', cacheControl: '31536000' }));
      return path;
    }
    async function uploadVideo(file) {
      if (file.size > 50 * 1024 * 1024) throw new Error('Vidéo trop lourde (50 Mo maximum)');
      const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
      const path = `${uid}/${rand()}.${ext}`;
      check(await sb.storage.from('media').upload(path, file, { contentType: file.type || 'video/mp4', cacheControl: '31536000' }));
      return path;
    }
    async function removeFile(path) {
      if (path) await sb.storage.from('media').remove([path]);
    }
    const urlCache = new Map();
    async function sign(paths) {
      const need = [...new Set(paths.filter((p) => p && !urlCache.has(p)))];
      if (need.length) {
        const { data } = await sb.storage.from('media').createSignedUrls(need, 60 * 60 * 6);
        (data || []).forEach((d) => { if (d.signedUrl) urlCache.set(d.path, d.signedUrl); });
      }
      return (p) => (p ? urlCache.get(p) || '' : '');
    }
    async function withUrls(list, field, out) {
      const get = await sign(list.map((x) => x[field]));
      list.forEach((x) => { x[out] = get(x[field]); });
      return list;
    }

    return {
      demo: false,
      async session() {
        const { data } = await sb.auth.getSession();
        uid = data.session ? data.session.user.id : null;
        return data.session ? data.session.user : null;
      },
      async signIn(ident, password) {
        let email = ident.trim();
        if (!email.includes('@')) {
          const { data } = await sb.rpc('login_email', { nick: email });
          if (!data) throw new Error('Je ne connais pas ce surnom… vérifie l’orthographe');
          email = data;
        }
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          if (/confirm/i.test(error.message)) throw new Error('Confirme d’abord ton e-mail (regarde ta boîte mail) 💌');
          throw new Error(/invalid/i.test(error.message) ? 'Surnom ou mot de passe incorrect' : error.message);
        }
        uid = data.user.id;
        return data.user;
      },
      async signUp(f) {
        const { data: free } = await sb.rpc('nickname_available', { nick: f.nickname });
        if (free === false) throw new Error('Ce surnom est déjà pris, choisis-en un autre ♥');
        const { data: okInvite } = await sb.rpc('invite_valid', { code: f.invite || '' });
        if (okInvite === false) throw new Error('Ce code d’invitation n’est pas le bon. Utilise le lien qu’on t’a envoyé ♥');
        const { data, error } = await sb.auth.signUp({
          email: f.email.trim(), password: f.password,
          options: { data: { first_name: f.first_name, last_name: f.last_name, nickname: f.nickname, color: f.color, invite: f.invite || '', birthdate: f.birthdate || '' },
            emailRedirectTo: location.origin + location.pathname },
        });
        if (error) {
          if (/already/i.test(error.message)) throw new Error('Un compte existe déjà avec cet e-mail');
          if (/password/i.test(error.message)) throw new Error('Mot de passe trop faible : 6 caractères minimum');
          if (/surnom/i.test(error.message)) throw new Error('Ce surnom est déjà pris, choisis-en un autre ♥');
          if (/invitation/i.test(error.message) || /Database error/i.test(error.message)) throw new Error('Inscription refusée : vérifie ton code d’invitation et ton surnom');
          throw new Error(error.message);
        }
        if (!data.session) return { needsConfirm: true };
        uid = data.user.id;
        return { needsConfirm: false };
      },
      async siteStatus() {
        const { data } = await sb.rpc('site_status');
        return data || { members: 0 };
      },
      async nicknameAvailable(n) {
        const { data } = await sb.rpc('nickname_available', { nick: n });
        return data !== false;
      },
      async signOut() { await sb.auth.signOut(); uid = null; },
      async updatePassword(pw) { check(await sb.auth.updateUser({ password: pw })); },
      onSignedOut(cb) { sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') cb(); }); },

      async me() {
        const users = check(await sb.from('profiles').select('id, display_name, nickname, first_name, color, approved, avatar, birthdate, place, lat, lng').order('created_at'));
        const me = users.find((u) => u.id === uid);
        if (!me || !me.approved) throw Object.assign(new Error("Ce compte n'a pas accès à ce site."), { code: 'not_member' });
        const settings = {};
        check(await sb.from('settings').select('key, value')).forEach((r) => { settings[r.key] = r.value; });
        return { user: me, users: users.filter((u) => u.approved), settings };
      },
      async saveSettings(obj) {
        const rows = Object.entries(obj).map(([key, value]) => ({ key, value: String(value) }));
        check(await sb.from('settings').upsert(rows));
      },
      async saveProfile(fields) {
        check(await sb.from('profiles').update(fields).eq('id', uid));
      },

      memories: {
        async list() {
          const rows = check(await sb.from('memories').select('*').order('happened_on', { ascending: false, nullsFirst: false }).order('id', { ascending: false }));
          const all = rows.map((m) => [...(m.photos || []), ...(m.photo && !(m.photos || []).includes(m.photo) ? [m.photo] : [])]);
          const get = await sign(all.flat());
          return rows.map((m, i) => ({ ...m, photos: all[i], photo_urls: all[i].map(get) }));
        },
        async save(m, fields, keep, files) {
          const added = [];
          for (const f of files || []) added.push(await upload(f));
          const photos = [...(keep || []), ...added];
          const patch = { ...fields, photos, photo: null };
          const row = m ? check(await sb.from('memories').update(patch).eq('id', m.id).select().single())
            : check(await sb.from('memories').insert(patch).select().single());
          if (m) (m.photos || []).filter((x) => !photos.includes(x)).forEach(removeFile);
          return row;
        },
        async remove(m) {
          check(await sb.from('memories').delete().eq('id', m.id));
          (m.photos || []).forEach(removeFile);
        },
      },
      album: {
        async list() {
          const rows = check(await sb.from('album_photos').select('*').order('taken_on', { ascending: false, nullsFirst: false }).order('id', { ascending: false }));
          return withUrls(rows, 'path', 'url');
        },
        async add(files, meta, onStep) {
          const out = [];
          for (const f of files) {
            const path = await upload(f, 2200);
            out.push(check(await sb.from('album_photos').insert({ ...meta, path }).select().single()));
            onStep && onStep(out.length);
          }
          return out;
        },
        async update(p, fields) { check(await sb.from('album_photos').update(fields).eq('id', p.id)); },
        async remove(p) { check(await sb.from('album_photos').delete().eq('id', p.id)); removeFile(p.path); },
      },
      async uploadMany(files) { const out = []; for (const f of files) out.push(await upload(f, 2200)); return out; },
      async signMany(paths) { const get = await sign(paths || []); return (paths || []).map(get); },
      messages: {
        async list() { return check(await sb.from('messages').select('*').order('id', { ascending: false }).limit(300)).reverse(); },
        async send(body) { return check(await sb.from('messages').insert({ body }).select().single()); },
        async markRead() { await sb.from('messages').update({ read_at: new Date().toISOString() }).is('read_at', null).neq('from_id', uid); },
      },
      disquettes: {
        async mine() { return check(await sb.from('disquettes').select('*').eq('from_id', uid).order('show_at', { ascending: false }).limit(60)); },
        async received() { return check(await sb.from('disquettes').select('*').eq('to_id', uid).lte('show_at', new Date().toISOString()).order('show_at', { ascending: false }).limit(60)); },
        async add(d) { return check(await sb.from('disquettes').insert({ to_id: d.to_id, body: d.body, show_at: d.show_at }).select().single()); },
        async seen(id) { await sb.from('disquettes').update({ seen_at: new Date().toISOString() }).eq('id', id).is('seen_at', null); },
        async remove(id) { check(await sb.from('disquettes').delete().eq('id', id)); },
      },
      notifs: {
        async list() { return check(await sb.from('notifications').select('*').order('id', { ascending: false }).limit(40)); },
        async markAllRead() { await sb.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null); },
      },
      live(onEvent) {
        const ch = sb.channel('hub-' + uid)
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => onEvent('message', p.new))
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + uid }, (p) => onEvent('notif', p.new))
          .subscribe();
        return () => sb.removeChannel(ch);
      },

      async pinPreview(url) {
        const { data, error } = await sb.functions.invoke('pin-preview', { body: { url } });
        if (error || !data || data.error) throw new Error((data && data.error) || 'Impossible de lire cette épingle pour le moment');
        return data;
      },
      boards: {
        async list() {
          const boards = check(await sb.from('boards').select('*').order('id'));
          const items = check(await sb.from('board_items').select('board_id, image, z').order('z', { ascending: false }));
          const get = await sign(items.map((i) => i.image));
          return boards.map((b) => {
            const v = boardView(b, uid), its = items.filter((i) => i.board_id === b.id);
            return { ...v, count: v.can_view ? its.length : null,
              preview: v.can_view ? its.filter((i) => i.image).slice(0, 4).map((i) => get(i.image)) : [] };
          }).sort((a, b) => (a.owner_id == null ? -1 : b.owner_id == null ? 1 : a.mine ? -1 : b.mine ? 1 : 0));
        },
        async get(id) {
          const b = check(await sb.from('boards').select('*').eq('id', id).maybeSingle());
          if (!b) throw new Error('Tableau introuvable');
          const v = boardView(b, uid);
          if (v.hidden) return { board: v, items: [] };
          const items = check(await sb.from('board_items').select('*').eq('board_id', id).order('z').order('id'));
          await withUrls(items, 'image', 'image_url');
          const vids = items.filter((i) => i.data && i.data.video);
          if (vids.length) { const get = await sign(vids.map((i) => i.data.video)); vids.forEach((i) => { i.video_url = get(i.data.video); }); }
          return { board: v, items };
        },
        async surprise(title) {
          const { data, error } = await sb.rpc('surprise_board', { p_title: title });
          if (error) throw new Error(error.message);
          return Number(data);
        },
        async update(id, fields) {
          return check(await sb.from('boards').update(fields).eq('id', id).select().single());
        },
        async addItem(boardId, data, file, video) {
          if (video) data = { ...data, data: { ...(data.data || {}), video: await uploadVideo(video) } };
          const image = file ? await upload(file, 1400) : null;
          const { data: top } = await sb.from('board_items').select('z').eq('board_id', boardId).order('z', { ascending: false }).limit(1);
          const z = ((top && top[0] && top[0].z) || 0) + 1;
          const row = check(await sb.from('board_items').insert({ ...data, board_id: boardId, image, z }).select().single());
          if (row.data && row.data.video) { const get = await sign([row.data.video]); row.video_url = get(row.data.video); }
          return (await withUrls([row], 'image', 'image_url'))[0];
        },
        async updateItem(id, fields) {
          check(await sb.from('board_items').update(fields).eq('id', id));
        },
        async deleteItem(item) {
          check(await sb.from('board_items').delete().eq('id', item.id));
          removeFile(item.image);
        },
      },

      notes: {
        async list() { return check(await sb.from('notes').select('*').order('id', { ascending: false })); },
        async create(fields) { return check(await sb.from('notes').insert(fields).select().single()); },
        async heart(n) { return check(await sb.rpc('heart_note', { note_id: n.id })); },
        async remove(n) { check(await sb.from('notes').delete().eq('id', n.id)); },
      },

      plans: {
        async list() { return check(await sb.from('plans').select('*').order('done').order('created_at')); },
        async create(fields) { return check(await sb.from('plans').insert(fields).select().single()); },
        async update(p, fields) { return check(await sb.from('plans').update(fields).eq('id', p.id).select().single()); },
        async remove(p) { check(await sb.from('plans').delete().eq('id', p.id)); },
      },

      letters: {
        async list() {
          const visible = check(await sb.from('letters').select('*').order('created_at', { ascending: false }));
          const sealed = check(await sb.rpc('sealed_letters'));
          const now = Date.now();
          const mark = (l) => ({ ...l, mine: l.from_id === uid, is_open: !l.unlock_at || new Date(l.unlock_at).getTime() <= now });
          return {
            received: [...visible.filter((l) => l.to_id === uid).map(mark), ...sealed.map((l) => ({ ...mark(l), body: null, photos: [], is_open: false }))],
            sent: visible.filter((l) => l.from_id === uid).map(mark),
          };
        },
        async create(fields) { return check(await sb.from('letters').insert(fields).select().single()); },
        async update(l, fields) { return check(await sb.from('letters').update(fields).eq('id', l.id).select().single()); },
        async open(l) {
          check(await sb.rpc('open_letter', { letter_id: l.id }));
          const row = check(await sb.from('letters').select('*').eq('id', l.id).maybeSingle());
          if (!row) throw new Error('Pas encore… patience');
          const get = await sign(row.photos || []);
          return { ...row, photo_urls: (row.photos || []).map(get), is_open: true, mine: false };
        },
        async remove(l) { check(await sb.from('letters').delete().eq('id', l.id)); },
      },
    };
  }

  // ================================================================ DÉMO
  // Même interface, données gardées dans ce navigateur. Sert à essayer le site
  // avant d'avoir branché Supabase. Deux comptes : lui@demo / elle@demo (mot de passe : demo).
  function demoBackend() {
    const KEY = 'mat-demo-v2';
    const fresh = () => ({
      seq: 100,
      session: null,
      users: [
        { id: 'u-lui', email: 'lui@demo', nickname: 'Lui', display_name: 'Lui', color: '#5b8def', approved: true, birthdate: '2001-06-15', avatar: null },
        { id: 'u-elle', email: 'elle@demo', nickname: 'Elle', display_name: 'Elle', color: '#e85d75', approved: true, birthdate: '2002-01-01', avatar: null },
      ],
      settings: {
        start_date: '2023-11-10', birthday: '01-01', home_title: 'Joyeux anniversaire, mon amour',
        home_message: "Ce site, c'est notre petit coin à nous. Un endroit pour garder nos souvenirs, rêver à ce qui nous attend et se dire, tous les jours, à quel point on s'aime.",
        story: '', invite_code: 'DEMO2026',
      },
      memories: [], notes: [], plans: [], letters: [],
      items: [
        { id: 11, board_id: 1, kind: 'carnet', content: 'Un dîner fait maison par mois.\nPlus de photos de nous.\nZéro téléphone au lit.', data: { title: 'Nos promesses' }, x: 330, y: 40, w: 300, rot: 1.5, z: 2 },
        { id: 12, board_id: 1, kind: 'goals', content: 'Nos objectifs', data: { items: [['Économiser pour un voyage', true], ['Apprendre une danse', false], ['Un pique-nique au printemps', false]] }, x: 900, y: 60, w: 260, rot: -1.5, z: 3 },
        { id: 13, board_id: 1, kind: 'note', content: 'Réserver le resto pour notre anniversaire !', color: 'jaune', data: {}, x: 90, y: 420, w: 200, rot: -4, z: 4 },
        { id: 14, board_id: 1, kind: 'sticker', content: 'heart', data: {}, x: 700, y: 480, w: 90, rot: -10, z: 5 },
        { id: 15, board_id: 1, kind: 'pin', content: 'Idée déco', data: { grad: 5 }, x: 680, y: 50, w: 190, rot: 2, z: 6 },
        { id: 16, board_id: 1, kind: 'polaroid', content: 'Nous, plus tard', data: { grad: 2 }, x: 60, y: 60, w: 210, rot: -3, z: 7 },
      ],
      boards: [
        { id: 1, title: 'Notre vision board', owner_id: null, locked: false, background: 'rose' },
        { id: 2, title: 'Le vision board de Lui', owner_id: 'u-lui', locked: false, background: 'paper' },
        { id: 3, title: "Le vision board d'Elle", owner_id: 'u-elle', locked: false, background: 'paper' },
      ],
      files: {},
    });
    let st;
    try { st = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { st = fresh(); }
    const save = () => {
      try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* stockage plein : on garde en mémoire */ }
    };
    const uid = () => st.session;
    const now = () => new Date().toISOString();
    const nextId = () => ++st.seq;
    const wait = (v) => new Promise((r) => setTimeout(() => r(JSON.parse(JSON.stringify(v === undefined ? null : v))), 60));
    async function store(file, maxSide) {
      const blob = await compressImage(file, maxSide);
      const url = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      const key = 'f' + nextId();
      st.files[key] = url;
      return key;
    }
    const url = (k) => (k ? st.files[k] || '' : '');
    const need = () => { if (!uid()) throw new Error('Connecte-toi d’abord'); };

    return {
      demo: true,
      reset() { localStorage.removeItem(KEY); },
      async session() { return uid() ? wait(st.users.find((u) => u.id === uid())) : null; },
      async signIn(ident, password) {
        const id = ident.trim().toLowerCase();
        const u = st.users.find((x) => x.email === id || (x.nickname || '').toLowerCase() === id);
        if (!u || password !== (u.password || 'demo')) throw new Error('Démo : utilise lui@demo ou elle@demo, mot de passe « demo »');
        st.session = u.id; save();
        return wait(u);
      },
      async signUp(f) {
        if (st.users.some((x) => (x.nickname || '').toLowerCase() === f.nickname.toLowerCase())) throw new Error('Ce surnom est déjà pris, choisis-en un autre ♥');
        const u = { id: 'u-' + nextId(), email: f.email.toLowerCase(), password: f.password, display_name: f.nickname, nickname: f.nickname,
          first_name: f.first_name, last_name: f.last_name, color: f.color, birthdate: f.birthdate || null, avatar: null, approved: st.users.filter((x) => x.approved).length < 2 };
        st.users.push(u);
        st.boards.push({ id: nextId(), title: 'Le vision board de ' + f.nickname, owner_id: u.id, locked: false, background: 'paper' });
        if (u.approved) st.letters.forEach((l) => { if (!l.to_id && l.from_id !== u.id) l.to_id = u.id; });
        st.session = u.id; save();
        return wait({ needsConfirm: false });
      },
      async siteStatus() { return wait({ members: st.users.filter((x) => x.approved).length }); },
      async nicknameAvailable(n) { return wait(!st.users.some((x) => (x.nickname || '').toLowerCase() === n.trim().toLowerCase())); },
      async signOut() { st.session = null; save(); },
      async updatePassword() { return wait(); },
      onSignedOut() {},
      async me() {
        need();
        const me = st.users.find((u) => u.id === uid());
        if (!me || !me.approved) throw Object.assign(new Error("Ce compte n'a pas accès à ce site."), { code: 'not_member' });
        return wait({ user: me, users: st.users.filter((u) => u.approved), settings: st.settings });
      },
      async saveSettings(obj) { Object.assign(st.settings, obj); save(); return wait(); },
      async saveProfile(fields) { Object.assign(st.users.find((u) => u.id === uid()), fields); save(); return wait(); },
      async pinPreview() { return wait({ image: null, title: 'Épingle Pinterest (démo)' }); },

      memories: {
        async list() {
          const l = [...st.memories].sort((a, b) => (b.happened_on || '').localeCompare(a.happened_on || '') || b.id - a.id);
          return wait(l.map((m) => ({ ...m, photos: m.photos || [], photo_urls: (m.photos || []).map(url) })));
        },
        async save(m, fields, keep, files) {
          const added = []; for (const f of files || []) added.push(await store(f));
          const photos = [...(keep || []), ...added];
          if (m) Object.assign(st.memories.find((x) => x.id === m.id), fields, { photos });
          else st.memories.push({ id: nextId(), ...fields, photos, author_id: uid(), created_at: now() });
          save(); return wait();
        },
        async remove(m) { st.memories = st.memories.filter((x) => x.id !== m.id); save(); return wait(); },
      },
      album: {
        async list() { return wait([...(st.album || [])].reverse().map((p) => ({ ...p, url: url(p.path) }))); },
        async add(files, meta, onStep) {
          st.album = st.album || []; let n = 0;
          for (const f of files) { st.album.push({ id: nextId(), ...meta, path: await store(f, 1600), author_id: uid(), created_at: now() }); onStep && onStep(++n); }
          save(); return wait();
        },
        async update(p, fields) { Object.assign(st.album.find((x) => x.id === p.id), fields); save(); return wait(); },
        async remove(p) { st.album = st.album.filter((x) => x.id !== p.id); save(); return wait(); },
      },
      async uploadMany(files) { const out = []; for (const f of files) out.push(await store(f, 1600)); save(); return out; },
      async signMany(paths) { return (paths || []).map(url); },
      messages: {
        async list() { return wait(st.messages || []); },
        async send(body) { st.messages = st.messages || []; const m = { id: nextId(), from_id: uid(), body, read_at: null, created_at: now() }; st.messages.push(m); save(); return wait(m); },
        async markRead() { (st.messages || []).forEach((m) => { if (m.from_id !== uid()) m.read_at = m.read_at || now(); }); save(); return wait(); },
      },
      disquettes: {
        async mine() { return wait((st.disq || []).filter((d) => d.from_id === uid()).sort((a, b) => b.show_at.localeCompare(a.show_at))); },
        async received() { const n = Date.now(); return wait((st.disq || []).filter((d) => d.to_id === uid() && Date.parse(d.show_at) <= n).sort((a, b) => b.show_at.localeCompare(a.show_at))); },
        async add(d) { st.disq = st.disq || []; const r = { id: nextId(), from_id: uid(), to_id: d.to_id, body: d.body, show_at: d.show_at, seen_at: null, created_at: now() }; st.disq.push(r); save(); return wait(r); },
        async seen(id) { const d = (st.disq || []).find((x) => x.id === id); if (d && !d.seen_at) { d.seen_at = now(); save(); } return wait(); },
        async remove(id) { st.disq = (st.disq || []).filter((x) => x.id !== id); save(); return wait(); },
      },
      notifs: { async list() { return wait([]); }, async markAllRead() { return wait(); } },
      live() { return () => {}; },

      boards: {
        async list() {
          return wait(st.boards.map((b) => {
            const v = boardView(b, uid()), its = st.items.filter((i) => i.board_id === b.id).sort((a, c) => c.z - a.z);
            return { ...v, count: v.can_view ? its.length : null,
              preview: v.can_view ? its.filter((i) => i.image).slice(0, 4).map((i) => url(i.image)) : [] };
          }).sort((a, b) => (a.owner_id == null ? -1 : b.owner_id == null ? 1 : a.mine ? -1 : b.mine ? 1 : 0)));
        },
        async get(id) {
          const b = st.boards.find((x) => x.id === Number(id));
          if (!b) throw new Error('Tableau introuvable');
          const v = boardView(b, uid());
          if (v.hidden) return wait({ board: v, items: [] });
          const items = st.items.filter((i) => i.board_id === b.id).sort((a, c) => a.z - c.z || a.id - c.id).map((i) => ({ ...i, image_url: url(i.image), video_url: i._v }));
          return wait({ board: v, items });
        },
        async surprise(title) {
          let b = st.boards.find((x) => x.owner_id === uid() && x.reveal_at);
          if (!b) { b = { id: nextId(), title: title || 'Notre 2027', owner_id: uid(), locked: true, background: 'or', reveal_at: REVEAL }; st.boards.push(b); save(); }
          return wait(b.id);
        },
        async update(id, fields) {
          const b = st.boards.find((x) => x.id === Number(id));
          if (b.owner_id != null && b.owner_id !== uid()) throw new Error("Ce n'est pas ton tableau");
          if (b.reveal_at && Date.parse(b.reveal_at) > Date.now()) fields = { ...fields, locked: true };
          Object.assign(b, fields);
          if (b.owner_id == null) b.locked = false;
          save();
          return wait(b);
        },
        async addItem(boardId, data, file, video) {
          if (video) data = { ...data, data: { ...(data.data || {}), video: 'demo' }, _v: URL.createObjectURL(video) };
          const z = Math.max(0, ...st.items.filter((i) => i.board_id === boardId).map((i) => i.z)) + 1;
          const it = { id: nextId(), board_id: boardId, content: '', data: {}, x: 100, y: 100, w: 240, rot: 0, color: 'rose', done: false,
            ...data, image: file ? await store(file, 1400) : null, z, author_id: uid(), created_at: now() };
          st.items.push(it); save();
          return wait({ ...it, image_url: url(it.image), video_url: it._v });
        },
        async updateItem(id, fields) { Object.assign(st.items.find((i) => i.id === id), fields); save(); return wait(); },
        async deleteItem(item) { st.items = st.items.filter((i) => i.id !== item.id); save(); return wait(); },
      },

      notes: {
        async list() { return wait([...st.notes].reverse()); },
        async create(fields) { const n = { id: nextId(), hearts: 0, color: 'rose', ...fields, author_id: uid(), created_at: now() }; st.notes.push(n); save(); return wait(n); },
        async heart(n) { const r = st.notes.find((x) => x.id === n.id); r.hearts += 1; save(); return wait(r.hearts); },
        async remove(n) { st.notes = st.notes.filter((x) => x.id !== n.id); save(); return wait(); },
      },

      plans: {
        async list() { return wait([...st.plans].sort((a, b) => a.done - b.done || a.id - b.id)); },
        async create(fields) { const p = { id: nextId(), done: false, body: '', ...fields, author_id: uid(), created_at: now() }; st.plans.push(p); save(); return wait(p); },
        async update(p, fields) { const r = st.plans.find((x) => x.id === p.id); Object.assign(r, fields); save(); return wait(r); },
        async remove(p) { st.plans = st.plans.filter((x) => x.id !== p.id); save(); return wait(); },
      },

      letters: {
        async list() {
          const t = Date.now();
          const mark = (l) => ({ ...l, mine: l.from_id === uid(), is_open: !l.unlock_at || new Date(l.unlock_at).getTime() <= t });
          return wait({
            received: st.letters.filter((l) => l.to_id === uid()).map(mark).map((l) => (l.is_open ? l : { ...l, body: null, photos: [], title: l.kind === 'surprise' ? 'Une surprise' : l.title })),
            sent: st.letters.filter((l) => l.from_id === uid()).map(mark).reverse(),
          });
        },
        async create(fields) { const l = { id: nextId(), ...fields, from_id: uid(), opened_at: null, created_at: now() }; st.letters.push(l); save(); return wait(l); },
        async update(l, fields) { Object.assign(st.letters.find((x) => x.id === l.id), fields); save(); return wait(); },
        async open(l) {
          const r = st.letters.find((x) => x.id === l.id);
          if (r.unlock_at && new Date(r.unlock_at).getTime() > Date.now()) throw new Error('Pas encore… patience 💌');
          r.opened_at = r.opened_at || now(); save();
          return wait({ ...r, photo_urls: (r.photos || []).map(url), is_open: true, mine: false });
        },
        async remove(l) { st.letters = st.letters.filter((x) => x.id !== l.id); save(); return wait(); },
      },
    };
  }

  const cfg = window.MAT_CONFIG || {};
  const forceDemo = /[?&]demo\b/.test(location.search);
  const ready = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase && !forceDemo;
  window.DB = ready ? supabaseBackend(cfg) : demoBackend();
})();

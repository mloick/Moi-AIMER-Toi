-- =====================================================================
--  Moi AIMER Toi — base Supabase
--  À coller UNE fois dans Supabase : SQL Editor → New query → Run.
--  Le script peut être relancé sans casser les données existantes.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Profils : un par compte. Seuls les 2 premiers comptes sont « membres ».
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  color text not null default '#e85d75',
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Est-ce que la personne connectée fait partie du couple ?
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved);
$$;

create table if not exists public.settings (
  key text primary key,
  value text
);

create table if not exists public.memories (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) <= 200),
  body text not null default '',
  happened_on date,
  photo text,                                   -- chemin dans le stockage « media »
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.boards (
  id bigint generated always as identity primary key,
  title text not null,
  owner_id uuid references public.profiles(id) on delete cascade,   -- null = tableau commun
  locked boolean not null default false,
  background text not null default 'paper',
  created_at timestamptz not null default now()
);

create table if not exists public.board_items (
  id bigint generated always as identity primary key,
  board_id bigint not null references public.boards(id) on delete cascade,
  kind text not null check (kind in ('image','note','quote','goal','sticker')),
  content text not null default '',
  image text,
  x real not null default 100,
  y real not null default 100,
  w real not null default 240,
  rot real not null default 0,
  z int not null default 1,
  color text not null default 'rose',
  done boolean not null default false,
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id bigint generated always as identity primary key,
  body text not null check (char_length(body) between 1 and 2000),
  color text not null default 'rose',
  hearts int not null default 0,
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) <= 200),
  body text not null default '',
  target text,
  done boolean not null default false,
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.letters (
  id bigint generated always as identity primary key,
  from_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  to_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Pour toi',
  body text not null default '',
  unlock_at timestamptz,                         -- null = lisible tout de suite
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Nouveau compte → profil (+ son vision board perso).
-- Les deux premiers comptes sont approuvés automatiquement, les suivants non.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  n int;
  name text;
begin
  select count(*) into n from public.profiles where approved;
  name := coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), initcap(split_part(new.email, '@', 1)));
  insert into public.profiles (id, display_name, color, approved)
  values (new.id, name, case when n = 0 then '#5b8def' else '#e85d75' end, n < 2)
  on conflict (id) do nothing;
  insert into public.boards (title, owner_id) values ('Le vision board de ' || name, new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Comptes créés AVANT ce script : on rattrape.
insert into public.profiles (id, display_name, approved)
select u.id, initcap(split_part(u.email, '@', 1)), true
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
order by u.created_at
limit 2;
insert into public.boards (title, owner_id)
select 'Le vision board de ' || p.display_name, p.id from public.profiles p
where not exists (select 1 from public.boards b where b.owner_id = p.id);

-- Le tableau commun et les réglages par défaut
insert into public.boards (title, owner_id, background)
select 'Notre vision board', null, 'rose'
where not exists (select 1 from public.boards where owner_id is null);

insert into public.settings (key, value) values
  ('start_date', '2023-11-10'),
  ('birthday', '01-01'),
  ('home_title', 'Joyeux anniversaire, mon amour'),
  ('home_message', 'Ce site, c''est notre petit coin à nous. Un endroit pour garder nos souvenirs, rêver à ce qui nous attend et se dire, tous les jours, à quel point on s''aime.'),
  ('story', '')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- Sécurité (Row Level Security) : rien n'est lisible sans être membre.
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.settings    enable row level security;
alter table public.memories    enable row level security;
alter table public.boards      enable row level security;
alter table public.board_items enable row level security;
alter table public.notes       enable row level security;
alter table public.plans       enable row level security;
alter table public.letters     enable row level security;

do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profils : tout le monde (membre) voit les deux profils, chacun modifie le sien
create policy profiles_read on public.profiles for select to authenticated using (public.is_member() or id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() and public.is_member()) with check (id = auth.uid());

-- réglages, souvenirs, projets : partagés à deux
create policy settings_all on public.settings for all to authenticated using (public.is_member()) with check (public.is_member());
create policy memories_all on public.memories for all to authenticated using (public.is_member()) with check (public.is_member());
create policy plans_all on public.plans for all to authenticated using (public.is_member()) with check (public.is_member());

-- petits mots : les deux lisent et écrivent, chacun supprime les siens
create policy notes_read on public.notes for select to authenticated using (public.is_member());
create policy notes_insert on public.notes for insert to authenticated with check (public.is_member() and author_id = auth.uid());
create policy notes_update on public.notes for update to authenticated using (public.is_member() and author_id = auth.uid());
create policy notes_delete on public.notes for delete to authenticated using (public.is_member() and author_id = auth.uid());

-- tableaux : on voit la « couverture » de tous (titre, cadenas) ; seul·e le/la propriétaire modifie le sien
create policy boards_read on public.boards for select to authenticated using (public.is_member());
create policy boards_update on public.boards for update to authenticated
  using (public.is_member() and (owner_id is null or owner_id = auth.uid()))
  with check (owner_id is null or owner_id = auth.uid());

-- Peut-on voir / modifier le contenu d'un tableau ?
create or replace function public.can_view_board(b bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (
    select 1 from public.boards
    where id = b and (owner_id is null or owner_id = auth.uid() or not locked));
$$;
create or replace function public.can_edit_board(b bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (
    select 1 from public.boards where id = b and (owner_id is null or owner_id = auth.uid()));
$$;

-- Seul·e le/la propriétaire peut (dé)verrouiller ; le tableau commun ne se verrouille pas
create or replace function public.guard_board_update()
returns trigger language plpgsql as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'On ne change pas le propriétaire d''un tableau';
  end if;
  if new.owner_id is null then new.locked := false; end if;
  return new;
end;
$$;
drop trigger if exists boards_guard on public.boards;
create trigger boards_guard before update on public.boards for each row execute function public.guard_board_update();

create policy items_read on public.board_items for select to authenticated using (public.can_view_board(board_id));
create policy items_insert on public.board_items for insert to authenticated with check (public.can_edit_board(board_id));
create policy items_update on public.board_items for update to authenticated
  using (public.can_edit_board(board_id)) with check (public.can_edit_board(board_id));
create policy items_delete on public.board_items for delete to authenticated using (public.can_edit_board(board_id));

-- lettres : l'auteur voit tout ; le/la destinataire seulement une fois l'heure venue
create policy letters_read on public.letters for select to authenticated using (
  public.is_member() and (from_id = auth.uid() or (to_id = auth.uid() and (unlock_at is null or unlock_at <= now()))));
create policy letters_insert on public.letters for insert to authenticated
  with check (public.is_member() and from_id = auth.uid() and to_id <> auth.uid());
create policy letters_update on public.letters for update to authenticated
  using (public.is_member() and from_id = auth.uid()) with check (from_id = auth.uid());
create policy letters_delete on public.letters for delete to authenticated using (public.is_member() and from_id = auth.uid());

-- Enveloppes encore scellées : on sait qu'elles existent, pas ce qu'elles contiennent
create or replace function public.sealed_letters()
returns table (id bigint, from_id uuid, to_id uuid, title text, unlock_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.from_id, l.to_id, l.title, l.unlock_at, l.created_at
  from public.letters l
  where public.is_member() and l.to_id = auth.uid() and l.unlock_at is not null and l.unlock_at > now()
  order by l.unlock_at;
$$;

-- Ouvrir une lettre (marque la date d'ouverture)
create or replace function public.open_letter(letter_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.letters set opened_at = coalesce(opened_at, now())
  where id = letter_id and to_id = auth.uid() and (unlock_at is null or unlock_at <= now())
    and public.is_member();
end;
$$;

-- Un cœur de plus sur un petit mot
create or replace function public.heart_note(note_id bigint)
returns int language sql security definer set search_path = public as $$
  update public.notes set hearts = hearts + 1 where id = note_id and public.is_member() returning hearts;
$$;

revoke all on function public.sealed_letters() from public, anon;
revoke all on function public.open_letter(bigint) from public, anon;
revoke all on function public.heart_note(bigint) from public, anon;
grant execute on function public.sealed_letters() to authenticated;
grant execute on function public.open_letter(bigint) to authenticated;
grant execute on function public.heart_note(bigint) to authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------
-- Photos : stockage privé « media », accessible seulement aux membres
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_read on storage.objects;
drop policy if exists media_insert on storage.objects;
drop policy if exists media_delete on storage.objects;
create policy media_read on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_member());
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_member());
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_member());

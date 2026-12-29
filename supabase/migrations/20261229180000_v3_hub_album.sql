-- =====================================================================
--  Version 3 :
--  - souvenirs : plusieurs photos, un lieu, une humeur (« je me souviens… »)
--  - album photo partagé
--  - lettres : photos jointes, et la « surprise » du jour J
--  - mots doux (messages) et notifications, en direct
--  - où chacun se trouve, pour afficher la distance qui vous sépare
-- =====================================================================

-- Où l'on vit (ville choisie dans les réglages)
alter table public.profiles add column if not exists place text;
alter table public.profiles add column if not exists lat double precision;
alter table public.profiles add column if not exists lng double precision;

-- Souvenirs plus riches
alter table public.memories add column if not exists photos text[] not null default '{}';
alter table public.memories add column if not exists place text;
alter table public.memories add column if not exists mood text;

-- Lettres : photos jointes et type (lettre ou surprise)
alter table public.letters add column if not exists photos text[] not null default '{}';
alter table public.letters add column if not exists kind text not null default 'lettre';
alter table public.letters drop constraint if exists letters_kind_check;
alter table public.letters add constraint letters_kind_check check (kind in ('lettre', 'surprise'));

create or replace function public.sealed_letters()
returns table (id bigint, from_id uuid, to_id uuid, title text, unlock_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.from_id, l.to_id, case when l.kind = 'surprise' then 'Une surprise' else l.title end, l.unlock_at, l.created_at
  from public.letters l
  where public.is_member() and l.to_id = auth.uid() and l.unlock_at is not null and l.unlock_at > now()
  order by l.unlock_at;
$$;

-- Album photo
create table if not exists public.album_photos (
  id bigint generated always as identity primary key,
  path text not null,
  caption text not null default '' check (char_length(caption) <= 500),
  album text not null default 'Nous' check (char_length(album) <= 60),
  taken_on date,
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
alter table public.album_photos enable row level security;
drop policy if exists album_read on public.album_photos;
drop policy if exists album_insert on public.album_photos;
drop policy if exists album_update on public.album_photos;
drop policy if exists album_delete on public.album_photos;
create policy album_read on public.album_photos for select to authenticated using (public.is_member());
create policy album_insert on public.album_photos for insert to authenticated with check (public.is_member() and author_id = auth.uid());
create policy album_update on public.album_photos for update to authenticated using (public.is_member()) with check (public.is_member());
create policy album_delete on public.album_photos for delete to authenticated using (public.is_member());

-- Mots doux
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  from_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
drop policy if exists messages_read on public.messages;
drop policy if exists messages_insert on public.messages;
drop policy if exists messages_update on public.messages;
drop policy if exists messages_delete on public.messages;
create policy messages_read on public.messages for select to authenticated using (public.is_member());
create policy messages_insert on public.messages for insert to authenticated with check (public.is_member() and from_id = auth.uid());
create policy messages_update on public.messages for update to authenticated using (public.is_member() and from_id <> auth.uid()) with check (public.is_member());
create policy messages_delete on public.messages for delete to authenticated using (public.is_member() and from_id = auth.uid());

-- Notifications
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  link text not null default '#/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notif_read on public.notifications;
drop policy if exists notif_update on public.notifications;
drop policy if exists notif_delete on public.notifications;
create policy notif_read on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notif_update on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.album_photos, public.messages, public.notifications to authenticated;

-- Prévenir l'autre (jamais le contenu d'une lettre ni d'une surprise)
create or replace function public.notify_other(author uuid, k text, t text, b text, l text, dedupe interval default null)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.profiles where approved and id <> coalesce(author, '00000000-0000-0000-0000-000000000000'::uuid) loop
    if dedupe is not null and exists (select 1 from public.notifications n where n.user_id = r.id and n.kind = k and n.read_at is null and n.created_at > now() - dedupe) then
      continue;
    end if;
    insert into public.notifications (user_id, kind, title, body, link) values (r.id, k, t, left(coalesce(b, ''), 140), l);
  end loop;
end;
$$;
revoke all on function public.notify_other(uuid, text, text, text, text, interval) from public, anon, authenticated;

create or replace function public.on_message() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.notify_other(new.from_id, 'message', 'Nouveau mot doux', new.body, '#/mots'); return new; end; $$;
create or replace function public.on_memory() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.notify_other(new.author_id, 'souvenir', 'Nouveau souvenir', new.title, '#/souvenirs'); return new; end; $$;
create or replace function public.on_album() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.notify_other(new.author_id, 'album', 'De nouvelles photos dans l''album', new.album, '#/album', interval '30 minutes'); return new; end; $$;
create or replace function public.on_letter() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.to_id is null or new.kind = 'surprise' then return new; end if;
  if tg_op = 'INSERT' or old.to_id is null then
    insert into public.notifications (user_id, kind, title, body, link)
    values (new.to_id, 'lettre', case when new.unlock_at > now() then 'Une lettre scellée t''attend' else 'Tu as reçu une lettre' end, '', '#/lettres');
  elsif new.body is distinct from old.body or new.title is distinct from old.title then
    insert into public.notifications (user_id, kind, title, body, link)
    values (new.to_id, 'lettre', 'Une lettre a été modifiée', '', '#/lettres');
  end if;
  return new;
end; $$;

drop trigger if exists messages_notify on public.messages;
create trigger messages_notify after insert on public.messages for each row execute function public.on_message();
drop trigger if exists memories_notify on public.memories;
create trigger memories_notify after insert on public.memories for each row execute function public.on_memory();
drop trigger if exists album_notify on public.album_photos;
create trigger album_notify after insert on public.album_photos for each row execute function public.on_album();
drop trigger if exists letters_notify on public.letters;
create trigger letters_notify after insert or update on public.letters for each row execute function public.on_letter();

-- Les souvenirs gardent leur auteur
alter table public.memories alter column author_id set default auth.uid();

-- En direct : messages et notifications
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages') then
      alter publication supabase_realtime add table public.messages;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications') then
      alter publication supabase_realtime add table public.notifications;
    end if;
  end if;
end $$;

-- =====================================================================
--  Inscription directement sur le site : prénom, nom et petit surnom.
--  Le surnom sert d'identifiant de connexion.
-- =====================================================================

alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists nickname text;
create unique index if not exists profiles_nickname_key on public.profiles (lower(nickname));

-- Nouveau compte → profil avec le surnom choisi (+ son vision board perso).
-- Les deux premiers comptes sont les seuls à avoir accès au site.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  n int;
  nick text;
  name text;
  col text;
begin
  select count(*) into n from public.profiles where approved;
  nick := nullif(trim(new.raw_user_meta_data->>'nickname'), '');
  if nick is not null and exists (select 1 from public.profiles where lower(nickname) = lower(nick)) then
    raise exception 'Ce surnom est déjà pris';
  end if;
  name := coalesce(nick, nullif(trim(new.raw_user_meta_data->>'first_name'), ''), initcap(split_part(new.email, '@', 1)));
  col := coalesce(nullif(new.raw_user_meta_data->>'color', ''), case when n = 0 then '#5b8def' else '#e85d75' end);
  if col !~ '^#[0-9a-fA-F]{6}$' then col := '#e85d75'; end if;
  insert into public.profiles (id, display_name, first_name, last_name, nickname, color, approved)
  values (new.id, left(name, 40),
          left(nullif(trim(new.raw_user_meta_data->>'first_name'), ''), 60),
          left(nullif(trim(new.raw_user_meta_data->>'last_name'), ''), 60),
          left(nick, 40), col, n < 2)
  on conflict (id) do nothing;
  insert into public.boards (title, owner_id) values ('Le vision board de ' || left(name, 40), new.id);
  return new;
end;
$$;

-- Le surnom reste unique même quand on le change dans les réglages
create or replace function public.guard_profile_update()
returns trigger language plpgsql as $$
begin
  new.approved := old.approved;               -- personne ne s'auto-approuve
  if new.nickname is not null then new.nickname := left(trim(new.nickname), 40); end if;
  return new;
end;
$$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile_update();

-- Pour l'écran de connexion (accessible sans être connecté) :
-- combien de places restent, et si un surnom est libre.
create or replace function public.site_status()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('members', (select count(*) from public.profiles where approved));
$$;

create or replace function public.nickname_available(nick text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(nickname) = lower(trim(nick)));
$$;

-- Connexion avec le surnom : retrouve l'e-mail du compte correspondant.
create or replace function public.login_email(nick text)
returns text language sql stable security definer set search_path = public, auth as $$
  select u.email from public.profiles p join auth.users u on u.id = p.id
  where lower(p.nickname) = lower(trim(nick)) and p.approved
  limit 1;
$$;

revoke all on function public.site_status() from public;
revoke all on function public.nickname_available(text) from public;
revoke all on function public.login_email(text) from public;
grant execute on function public.site_status() to anon, authenticated;
grant execute on function public.nickname_available(text) to anon, authenticated;
grant execute on function public.login_email(text) to anon, authenticated;

-- =====================================================================
--  Version 2 du site :
--  - chaque profil a son avatar 3D (réglages en JSON) et sa date de naissance
--  - le vision board accepte de nouveaux modes (épingles Pinterest,
--    pages de carnet, polaroids, listes d'objectifs) avec des données libres
-- =====================================================================

alter table public.profiles add column if not exists avatar jsonb;
alter table public.profiles add column if not exists birthdate date;

alter table public.board_items add column if not exists data jsonb not null default '{}'::jsonb;
alter table public.board_items drop constraint if exists board_items_kind_check;
alter table public.board_items add constraint board_items_kind_check
  check (kind in ('image','note','quote','goal','sticker','pin','carnet','polaroid','goals'));

-- Inscription : on garde aussi la date de naissance donnée dans le formulaire
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  n int;
  nick text;
  name text;
  col text;
  code text;
  bd text;
begin
  select count(*) into n from public.profiles where approved;
  if n >= 1 then
    select value into code from public.settings where key = 'invite_code';
    if code is not null and upper(coalesce(trim(new.raw_user_meta_data->>'invite'), '')) <> upper(code) then
      raise exception 'Code d''invitation incorrect';
    end if;
  end if;
  nick := nullif(trim(new.raw_user_meta_data->>'nickname'), '');
  if nick is not null and exists (select 1 from public.profiles where lower(nickname) = lower(nick)) then
    raise exception 'Ce surnom est déjà pris';
  end if;
  name := coalesce(nick, nullif(trim(new.raw_user_meta_data->>'first_name'), ''), initcap(split_part(new.email, '@', 1)));
  col := coalesce(nullif(new.raw_user_meta_data->>'color', ''), case when n = 0 then '#5b8def' else '#e85d75' end);
  if col !~ '^#[0-9a-fA-F]{6}$' then col := '#e85d75'; end if;
  bd := new.raw_user_meta_data->>'birthdate';
  insert into public.profiles (id, display_name, first_name, last_name, nickname, color, approved, birthdate)
  values (new.id, left(name, 40),
          left(nullif(trim(new.raw_user_meta_data->>'first_name'), ''), 60),
          left(nullif(trim(new.raw_user_meta_data->>'last_name'), ''), 60),
          left(nick, 40), col, n < 2,
          case when bd ~ '^\d{4}-\d{2}-\d{2}$' then bd::date end)
  on conflict (id) do nothing;
  insert into public.boards (title, owner_id) values ('Le vision board de ' || left(name, 40), new.id);
  if n < 2 then
    update public.letters set to_id = new.id where to_id is null and from_id <> new.id;
  end if;
  return new;
end;
$$;

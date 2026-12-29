-- =====================================================================
--  1. La 2e place est réservée : il faut le code d'invitation pour s'inscrire.
--  2. Une lettre peut être écrite avant que l'autre ait son compte :
--     elle lui est remise automatiquement à son inscription.
-- =====================================================================

-- Code d'invitation (créé une fois, modifiable dans les réglages du site)
insert into public.settings (key, value)
values ('invite_code', upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)))
on conflict (key) do nothing;

-- Lettres sans destinataire = « pour l'autre », en attente de son compte
alter table public.letters alter column to_id drop not null;

drop policy if exists letters_insert on public.letters;
create policy letters_insert on public.letters for insert to authenticated
  with check (public.is_member() and from_id = auth.uid() and (to_id is null or to_id <> auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  n int;
  nick text;
  name text;
  col text;
  code text;
begin
  select count(*) into n from public.profiles where approved;
  -- Dès qu'il y a un premier compte, il faut le code d'invitation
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
  insert into public.profiles (id, display_name, first_name, last_name, nickname, color, approved)
  values (new.id, left(name, 40),
          left(nullif(trim(new.raw_user_meta_data->>'first_name'), ''), 60),
          left(nullif(trim(new.raw_user_meta_data->>'last_name'), ''), 60),
          left(nick, 40), col, n < 2)
  on conflict (id) do nothing;
  insert into public.boards (title, owner_id) values ('Le vision board de ' || left(name, 40), new.id);
  -- Les lettres qui l'attendaient sont maintenant à elle (ou à lui)
  if n < 2 then
    update public.letters set to_id = new.id where to_id is null and from_id <> new.id;
  end if;
  return new;
end;
$$;

-- Pour le formulaire d'inscription : le code est-il bon ? (sans le révéler)
create or replace function public.invite_valid(code text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select upper(value) = upper(trim(code)) from public.settings where key = 'invite_code'), true);
$$;
revoke all on function public.invite_valid(text) from public;
grant execute on function public.invite_valid(text) to anon, authenticated;

-- Moi aimer Toi · le vision board surprise
-- Un tableau préparé en secret par l'un des deux. Il reste invisible pour l'autre jusqu'à reveal_at
-- (minuit le 1er janvier, heure de Cotonou et de Paris, UTC+1), puis devient un tableau commun.
-- Le verrou tient dans la base : avant l'heure, l'autre ne peut lire aucun élément du tableau.

alter table public.boards add column if not exists reveal_at timestamptz;

create or replace function public.can_view_board(b bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (
    select 1 from public.boards
    where id = b and (
      owner_id is null or owner_id = auth.uid()
      or (reveal_at is null and not locked)
      or (reveal_at is not null and reveal_at <= now())));
$$;

create or replace function public.can_edit_board(b bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (
    select 1 from public.boards
    where id = b and (owner_id is null or owner_id = auth.uid() or (reveal_at is not null and reveal_at <= now())));
$$;

-- On ne déplace pas l'heure d'une surprise une fois qu'elle est révélée, et elle reste verrouillée avant.
create or replace function public.guard_board_update()
returns trigger language plpgsql as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'On ne change pas le propriétaire d''un tableau';
  end if;
  if new.owner_id is null then new.locked := false; end if;
  if old.reveal_at is not null and old.reveal_at <= now() and new.reveal_at is distinct from old.reveal_at then
    raise exception 'Cette surprise est déjà ouverte';
  end if;
  if new.reveal_at is not null and new.reveal_at > now() then new.locked := true; end if;
  return new;
end;
$$;

-- Préparer (ou retrouver) sa surprise : un seul tableau surprise par personne.
create or replace function public.surprise_board(p_title text default 'Notre 2027')
returns bigint language plpgsql security definer set search_path = public as $$
declare bid bigint;
begin
  if not public.is_member() then raise exception 'Réservé aux membres'; end if;
  select id into bid from public.boards where owner_id = auth.uid() and reveal_at is not null order by id limit 1;
  if bid is null then
    insert into public.boards (title, owner_id, locked, background, reveal_at)
    values (left(coalesce(nullif(trim(p_title), ''), 'Notre 2027'), 60), auth.uid(), true, 'or', timestamptz '2027-01-01 00:00:00+01')
    returning id into bid;
  end if;
  return bid;
end;
$$;
revoke all on function public.surprise_board(text) from public, anon;
grant execute on function public.surprise_board(text) to authenticated;

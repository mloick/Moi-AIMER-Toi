-- Moi aimer Toi · la disquette du jour
-- Une petite phrase drôle et tendre, écrite à l'avance, qui apparaît chez l'autre à l'heure choisie.
-- Avant cette heure, la base ne la montre qu'à son auteur.

create table if not exists public.disquettes (
  id bigint generated always as identity primary key,
  from_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  to_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  show_at timestamptz not null default now(),
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists disquettes_to_idx on public.disquettes (to_id, show_at desc);
alter table public.disquettes enable row level security;

drop policy if exists disq_read on public.disquettes;
drop policy if exists disq_insert on public.disquettes;
drop policy if exists disq_update on public.disquettes;
drop policy if exists disq_delete on public.disquettes;
create policy disq_read on public.disquettes for select to authenticated using (
  public.is_member() and (from_id = auth.uid() or (to_id = auth.uid() and show_at <= now())));
create policy disq_insert on public.disquettes for insert to authenticated with check (
  public.is_member() and from_id = auth.uid() and to_id <> auth.uid());
create policy disq_update on public.disquettes for update to authenticated using (
  public.is_member() and (from_id = auth.uid() or (to_id = auth.uid() and show_at <= now())));
create policy disq_delete on public.disquettes for delete to authenticated using (public.is_member() and from_id = auth.uid());

-- La personne qui reçoit ne peut que marquer « vue » ; l'auteur ne peut pas réécrire une disquette déjà vue.
create or replace function public.guard_disquette()
returns trigger language plpgsql as $$
begin
  if auth.uid() = old.to_id and auth.uid() <> old.from_id then
    new.body := old.body; new.show_at := old.show_at; new.from_id := old.from_id; new.to_id := old.to_id;
  elsif old.seen_at is not null then
    new.body := old.body; new.show_at := old.show_at;
  end if;
  new.from_id := old.from_id; new.to_id := old.to_id;
  return new;
end;
$$;
drop trigger if exists disquettes_guard on public.disquettes;
create trigger disquettes_guard before update on public.disquettes for each row execute function public.guard_disquette();

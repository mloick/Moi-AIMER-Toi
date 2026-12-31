-- Moi aimer Toi · le cadeau vidéo du vision board surprise
-- 1. Le stockage privé accepte aussi de courtes vidéos (50 Mo max).
-- 2. Un fichier posé sur un tableau surprise reste illisible pour l'autre tant que la surprise n'est pas ouverte,
--    même en listant le dossier : seul son auteur le voit avant l'heure.

update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
where id = 'media';

create or replace function public.media_visible(obj text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    split_part(obj, '/', 1) = auth.uid()::text
    or not exists (
      select 1 from public.board_items i join public.boards b on b.id = i.board_id
      where (i.image = obj or i.data->>'video' = obj)
        and b.reveal_at is not null and b.reveal_at > now()
        and b.owner_id is distinct from auth.uid()));
$$;
grant execute on function public.media_visible(text) to authenticated;

drop policy if exists media_read on storage.objects;
create policy media_read on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.media_visible(name));

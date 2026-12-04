-- Private progress photos. Each member has a folder named after their user id in the
-- 'progress-photos' bucket and can only see, add and delete files in their own folder.
-- Nobody else can see them: not other members, not the public (the bucket is private;
-- the app shows photos through short-lived signed links).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "progress photos: members read their own" on storage.objects;
create policy "progress photos: members read their own" on storage.objects
  for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "progress photos: members add their own" on storage.objects;
create policy "progress photos: members add their own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "progress photos: members delete their own" on storage.objects;
create policy "progress photos: members delete their own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

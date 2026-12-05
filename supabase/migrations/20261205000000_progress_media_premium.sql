-- Progress photos become Premium, and short progress videos are allowed.
-- * The bucket also takes videos (MP4, MOV, WebM) up to 40 MB. Photos are still made small in the app.
-- * Only members with Premium right now (or admins) can ADD files. Anyone can still see and delete
--   their own files, so nothing is lost if Premium runs out.
update storage.buckets
   set file_size_limit = 41943040,
       allowed_mime_types = array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm']
 where id = 'progress-photos';

drop policy if exists "progress photos: members add their own" on storage.objects;
create policy "progress photos: members add their own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and ((select public.is_premium()) or (select public.is_admin()))
  );

-- Optional hardening, safe to run more than once. Run it in the Supabase SQL editor, then open the dashboard and upload one test picture.

-- 1. Faster spam checks when many people send enquiries at once (the checks look up the last minute/10 minutes/hour per visitor and per source).
create index if not exists enquiries_sender_idx on public.enquiries (sender, source, created_at desc);
create index if not exists enquiries_source_idx on public.enquiries (source, created_at desc);

-- 2. Stop strangers from LISTING every file name in the storage buckets. Public links to pictures and content.json keep working
--    (the buckets are public); only the owner can list or look files up through the API.
drop policy if exists "owner reads media" on storage.objects;
create policy "owner reads media" on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner reads site content" on storage.objects;
create policy "owner reads site content" on storage.objects for select to authenticated using (bucket_id = 'site' and public.is_owner());
drop policy if exists "anyone views media" on storage.objects;
drop policy if exists "anyone reads site content" on storage.objects;

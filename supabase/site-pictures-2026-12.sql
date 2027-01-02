-- Pictures Kavya can swap from the dashboard (home background, footer, About photos, process stages).
-- One row per picture slot. Visitors never read this table: the dashboard copies it into the cached content.json.
create table if not exists public.site_images (
  slot text primary key,
  url text not null,
  updated_at timestamptz not null default now()
);
alter table public.site_images enable row level security;
drop policy if exists "owner site images" on public.site_images;
create policy "owner site images" on public.site_images for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- belt and braces: visitors have no rights on this table at all (RLS already blocks them)
revoke all on public.site_images from anon;
grant select, insert, update, delete on public.site_images to authenticated;

-- every change is written to the activity log (run schema.sql first)
drop trigger if exists audit_site_images on public.site_images;
create trigger audit_site_images after insert or update or delete on public.site_images for each row execute function public.audit();

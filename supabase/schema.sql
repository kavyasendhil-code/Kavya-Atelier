-- Kavya Atelier dashboard: run this once in Supabase > SQL Editor > New query > Run. (Safe to run again.)
-- Security model: visitors can ONLY add an enquiry. Everything else needs Kavya's login AND her user being listed in `owners`.

create table if not exists public.owners (user_id uuid primary key references auth.users on delete cascade);
alter table public.owners enable row level security;   -- no policies: nobody can read or edit it through the API

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.owners where user_id = auth.uid()) $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null default 'form' check (source in ('form','whatsapp','manual')),
  kind text not null default 'client' check (kind in ('client','vendor','whatsapp')),
  name text check (char_length(name) <= 120),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 200),
  message text check (char_length(message) <= 3000),
  type text check (char_length(type) <= 200), budget text check (char_length(budget) <= 200), timeline text check (char_length(timeline) <= 200),
  location text check (char_length(location) <= 200), area text check (char_length(area) <= 200), company text check (char_length(company) <= 200),
  supply text check (char_length(supply) <= 200), page text check (char_length(page) <= 300), project text check (char_length(project) <= 200),
  status text not null default 'new' check (status in ('new','contacted','followup','closed')),
  notes text check (char_length(notes) <= 5000)
);
-- follow-up plan: after Kavya contacts someone, a reminder every 3 days for a month (the dashboard sets these)
alter table public.enquiries add column if not exists contacted_at timestamptz;
alter table public.enquiries add column if not exists follow_up_at timestamptz;
alter table public.enquiries add column if not exists follow_up_until timestamptz;
alter table public.enquiries add column if not exists follow_ups_done int not null default 0;
create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{1,80}$'),
  title text not null check (char_length(title) <= 200),
  published boolean not null default true,
  sort_order int not null default 0,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000)   -- same shape as content/projects/*.json
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) <= 200), role text check (char_length(role) <= 200),
  quote text not null check (char_length(quote) <= 3000), photo text check (char_length(photo) <= 600), project text check (char_length(project) <= 200),
  published boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users on delete cascade default auth.uid(),
  endpoint text unique not null check (char_length(endpoint) <= 1000),
  subscription jsonb not null check (pg_column_size(subscription) < 4000),
  label text check (char_length(label) <= 200)
);

alter table public.enquiries enable row level security;
alter table public.projects enable row level security;
alter table public.reviews enable row level security;
alter table public.push_subscriptions enable row level security;

-- Table permissions: start from nothing for the public (anon) role, then give back only what is needed.
revoke all on public.enquiries, public.projects, public.reviews, public.push_subscriptions from anon;
revoke all on public.owners from anon, authenticated;
grant insert (source, kind, name, phone, email, message, type, budget, timeline, location, area, company, supply, page, project) on public.enquiries to anon;
grant select on public.projects, public.reviews to anon;
grant select, insert, update, delete on public.enquiries, public.projects, public.reviews, public.push_subscriptions to authenticated;

-- visitors on the website may only ADD an enquiry: never read, change or delete one, and never set the id, time, status or notes
drop policy if exists "visitors add enquiries" on public.enquiries;
create policy "visitors add enquiries" on public.enquiries for insert to anon
  with check (source in ('form','whatsapp') and kind in ('client','vendor','whatsapp') and status = 'new' and notes is null
    -- a WhatsApp tap carries only the page and project, so it cannot be used to store long texts
    and (source <> 'whatsapp' or (coalesce(name, phone, email, type, budget, timeline, location, area, company, supply) is null and char_length(coalesce(message, '')) <= 100)));

-- spam brake: limits per visitor and for the whole site, and no identical repeat within 10 minutes (numbers are in the function below).
-- (If the limit is ever hit, the website still saves the enquiry in Netlify Forms.)
-- who is sending: a hashed copy of the visitor's address (set by this trigger; visitors cannot write it)
alter table public.enquiries add column if not exists sender text;

-- Spam guard. Limits are PER VISITOR (one address) so a busy day with many real people is never blocked;
-- the site-wide ceilings are only a flood guard for the free database. Tune the numbers here.
create or replace function public.enquiries_throttle() returns trigger language plpgsql security definer set search_path = '' as $$
declare h json; ip text; wa boolean := (new.source = 'whatsapp'); contact text := coalesce(nullif(new.email, ''), nullif(new.phone, ''));
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then h := null; end;
  ip := coalesce(nullif(h->>'cf-connecting-ip', ''), split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1), '');
  -- one home or phone owns a whole block of IPv6 addresses: count the block as one visitor
  begin if position(':' in ip) > 0 then ip := network(set_masklen(ip::inet, 64))::text; end if; exception when others then null; end;
  new.sender := case when ip <> '' then md5(ip) else null end;
  perform pg_advisory_xact_lock(hashtext('enquiries_throttle'));   -- one at a time, so a burst sent together is counted too

  -- one visitor: forms 5 per 10 min and 20 per hour; WhatsApp taps 6 per 10 min
  if new.sender is not null and (
       (select count(*) from public.enquiries where sender = new.sender and source = new.source and created_at > now() - interval '10 minutes') >= (case when wa then 6 else 5 end)
    or (select count(*) from public.enquiries where sender = new.sender and source = new.source and created_at > now() - interval '1 hour') >= 20) then
    raise exception 'too many enquiries from you right now' using errcode = '54000';
  end if;
  -- same phone / email from the same visitor: 5 per hour (never counted against another visitor, who may be the real person)
  if not wa and contact is not null and
     (select count(*) from public.enquiries where source = new.source and created_at > now() - interval '1 hour' and sender is not distinct from new.sender
        and coalesce(nullif(email, ''), nullif(phone, '')) = contact) >= 5 then
    raise exception 'too many enquiries from this contact' using errcode = '54000';
  end if;
  -- whole site: flood guard only
  if (select count(*) from public.enquiries where source = new.source and created_at > now() - interval '1 minute') >= (case when wa then 90 else 40 end)
     or (select count(*) from public.enquiries where source = new.source and created_at > now() - interval '1 hour') >= (case when wa then 1200 else 500 end) then
    raise exception 'too many enquiries right now' using errcode = '54000';
  end if;
  if exists (select 1 from public.enquiries where source = new.source and kind = new.kind and created_at > now() - interval '10 minutes' and sender is not distinct from new.sender
             and coalesce(nullif(email, ''), nullif(phone, '')) is not distinct from contact and name is not distinct from new.name
             and message is not distinct from new.message and coalesce(project,'') = coalesce(new.project,'')
             and type is not distinct from new.type and supply is not distinct from new.supply and company is not distinct from new.company) then
    raise exception 'duplicate enquiry' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists enquiries_throttle on public.enquiries;
create trigger enquiries_throttle before insert on public.enquiries for each row execute function public.enquiries_throttle();

-- only the signed-in owner can see and manage everything
drop policy if exists "owner enquiries" on public.enquiries;
create policy "owner enquiries" on public.enquiries for all to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists "public reads published projects" on public.projects;
create policy "public reads published projects" on public.projects for select to anon using (published);
drop policy if exists "owner projects" on public.projects;
create policy "owner projects" on public.projects for all to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists "public reads published reviews" on public.reviews;
create policy "public reads published reviews" on public.reviews for select to anon using (published);
drop policy if exists "owner reviews" on public.reviews;
create policy "owner reviews" on public.reviews for all to authenticated using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner push" on public.push_subscriptions;
create policy "owner push" on public.push_subscriptions for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- live updates: new enquiries appear in the open dashboard without a refresh (Realtime respects the rules above)
do $$ begin alter publication supabase_realtime add table public.enquiries; exception when duplicate_object then null; end $$;

-- photos and videos: public to view, only the owner can add or change; images and mp4/webm only (no SVG, no scripts), 50 MB each
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 52428800,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'];
drop policy if exists "anyone views media" on storage.objects;
-- (public links keep working because the bucket is public; only the owner can LIST file names)
drop policy if exists "owner reads media" on storage.objects;
create policy "owner reads media" on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner uploads media" on storage.objects;
create policy "owner uploads media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner changes media" on storage.objects;
create policy "owner changes media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner deletes media" on storage.objects;
create policy "owner deletes media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_owner());

-- activity log: every change Kavya makes is recorded and cannot be edited or deleted through the API (she can only read it)
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid, action text not null, table_name text not null, row_id text, detail jsonb
);
alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
drop policy if exists "owner reads audit" on public.audit_log;
create policy "owner reads audit" on public.audit_log for select to authenticated using (public.is_owner());

create or replace function public.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when TG_OP = 'INSERT' then null else to_jsonb(old) end; n jsonb := case when TG_OP = 'DELETE' then null else to_jsonb(new) end;
begin
  if auth.uid() is null then return null; end if;   -- visitors adding enquiries are not logged here
  insert into public.audit_log (actor, action, table_name, row_id, detail) values (auth.uid(), TG_OP, TG_TABLE_NAME, coalesce(n->>'id', n->>'slot', o->>'id', o->>'slot'),
    jsonb_build_object('title', coalesce(n->>'title', n->>'name', n->>'slot', left(n->>'label', 120), o->>'title', o->>'name', o->>'slot', left(o->>'label', 120), ''),
      'changed', case when TG_OP = 'UPDATE' then (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(n) k where o->k is distinct from n->k) else null end));
  return null;
end $$;
drop trigger if exists audit_enquiries on public.enquiries;
create trigger audit_enquiries after update or delete on public.enquiries for each row execute function public.audit();
drop trigger if exists audit_projects on public.projects;
create trigger audit_projects after insert or update or delete on public.projects for each row execute function public.audit();
drop trigger if exists audit_reviews on public.reviews;
create trigger audit_reviews after insert or update or delete on public.reviews for each row execute function public.audit();
drop trigger if exists audit_push on public.push_subscriptions;
create trigger audit_push after insert or update or delete on public.push_subscriptions for each row execute function public.audit();

-- someone removed from `owners` stops getting notifications
create or replace function public.owner_removed() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.push_subscriptions where user_id = old.user_id; return null; end $$;
drop trigger if exists owner_removed on public.owners;
create trigger owner_removed after delete on public.owners for each row execute function public.owner_removed();

-- ============ LAST STEP (do it after creating Kavya's login under Authentication > Users) ============
-- Without this line nobody can open the dashboard. Replace the email with hers, then run just this line:
--   insert into public.owners (user_id) select id from auth.users where email = 'kavya@example.com';

-- the website reads ONE cached file instead of querying the database: public storage bucket "site" holding content.json
-- (only the owner can write it; visitors can only read it; JSON only, 1 MB max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 1048576, array['application/json'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['application/json'];
drop policy if exists "anyone reads site content" on storage.objects;
-- (public links keep working because the bucket is public; only the owner can LIST file names)
drop policy if exists "owner reads site content" on storage.objects;
create policy "owner reads site content" on storage.objects for select to authenticated using (bucket_id = 'site' and public.is_owner());
drop policy if exists "owner writes site content" on storage.objects;
create policy "owner writes site content" on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.is_owner());
drop policy if exists "owner updates site content" on storage.objects;
create policy "owner updates site content" on storage.objects for update to authenticated using (bucket_id = 'site' and public.is_owner());
drop policy if exists "owner deletes site content" on storage.objects;
create policy "owner deletes site content" on storage.objects for delete to authenticated using (bucket_id = 'site' and public.is_owner());


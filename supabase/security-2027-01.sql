-- Security update, January 2027. Run once in Supabase > SQL Editor > New query > Run. Safe to run more than once.
-- It changes rules only: no enquiry, project, review or picture is touched. All of it is in one step: it works completely or not at all.
begin;

-- 1. Spam guard: a stranger can no longer block somebody else's email or hide other visitors' WhatsApp taps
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

-- 2. A WhatsApp tap cannot carry long texts
drop policy if exists "visitors add enquiries" on public.enquiries;
create policy "visitors add enquiries" on public.enquiries for insert to anon
  with check (source in ('form','whatsapp') and kind in ('client','vendor','whatsapp') and status = 'new' and notes is null
    -- a WhatsApp tap carries only the page and project, so it cannot be used to store long texts
    and (source <> 'whatsapp' or (coalesce(name, phone, email, type, budget, timeline, location, area, company, supply) is null and char_length(coalesce(message, '')) <= 100)));

-- 3. The activity log also records notification devices and site pictures
create or replace function public.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when TG_OP = 'INSERT' then null else to_jsonb(old) end; n jsonb := case when TG_OP = 'DELETE' then null else to_jsonb(new) end;
begin
  if auth.uid() is null then return null; end if;   -- visitors adding enquiries are not logged here
  insert into public.audit_log (actor, action, table_name, row_id, detail) values (auth.uid(), TG_OP, TG_TABLE_NAME, coalesce(n->>'id', n->>'slot', o->>'id', o->>'slot'),
    jsonb_build_object('title', coalesce(n->>'title', n->>'name', n->>'slot', left(n->>'label', 120), o->>'title', o->>'name', o->>'slot', left(o->>'label', 120), ''),
      'changed', case when TG_OP = 'UPDATE' then (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(n) k where o->k is distinct from n->k) else null end));
  return null;
end $$;
drop trigger if exists audit_push on public.push_subscriptions;
create trigger audit_push after insert or update or delete on public.push_subscriptions for each row execute function public.audit();

-- someone removed from `owners` stops getting notifications
create or replace function public.owner_removed() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.push_subscriptions where user_id = old.user_id; return null; end $$;
drop trigger if exists owner_removed on public.owners;
create trigger owner_removed after delete on public.owners for each row execute function public.owner_removed();
do $$ begin if to_regclass('public.site_images') is not null then
  drop trigger if exists audit_site_images on public.site_images;
  create trigger audit_site_images after insert or update or delete on public.site_images for each row execute function public.audit();
end if; end $$;

-- 4. Nobody but the owner can list the names of uploaded files (links to pictures keep working)
drop policy if exists "anyone views media" on storage.objects;
drop policy if exists "anyone reads site content" on storage.objects;
drop policy if exists "owner reads media" on storage.objects;
create policy "owner reads media" on storage.objects for select to authenticated using (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner reads site content" on storage.objects;
create policy "owner reads site content" on storage.objects for select to authenticated using (bucket_id = 'site' and public.is_owner());

commit;

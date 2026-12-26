-- Speed pass: indexes for the columns the dashboard filters and sorts by. Safe to run more than once.
-- Projects and reviews: "published rows in order" (this is what publishing the website reads).
create index if not exists projects_published_order_idx on public.projects (sort_order) where published;
create index if not exists reviews_published_order_idx on public.reviews (sort_order) where published;
-- Enquiries: the dashboard filters by status and sorts newest first.
create index if not exists enquiries_status_idx on public.enquiries (status, created_at desc);
-- Activity log: the dashboard shows the latest 25.
create index if not exists audit_log_at_idx on public.audit_log (at desc);

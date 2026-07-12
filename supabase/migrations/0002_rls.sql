-- Row-level security: a logged-in owner can only ever touch their own
-- business and its tickets. demo_tickets stays RLS-enabled but is only
-- written by the backend's service role (which bypasses RLS), so the
-- public demo path never exposes or touches tenant data.

alter table businesses enable row level security;
alter table tickets enable row level security;
alter table demo_tickets enable row level security;

create policy "owners see their own business"
  on businesses for select
  using (owner_id = auth.uid());

create policy "owners create their own business"
  on businesses for insert
  with check (owner_id = auth.uid());

create policy "owners see their own tickets"
  on tickets for select
  using (business_id in (select id from businesses where owner_id = auth.uid()));

create policy "owners insert their own tickets"
  on tickets for insert
  with check (business_id in (select id from businesses where owner_id = auth.uid()));

create policy "owners update their own tickets"
  on tickets for update
  using (business_id in (select id from businesses where owner_id = auth.uid()))
  with check (business_id in (select id from businesses where owner_id = auth.uid()));

-- No policies on demo_tickets: anon/authenticated clients get nothing.
-- The FastAPI backend writes demo rows with the service-role key.

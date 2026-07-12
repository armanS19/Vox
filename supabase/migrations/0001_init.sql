-- Vox initial schema: businesses, tickets, and the isolated public-demo table.
-- Run in the Supabase SQL editor (or via supabase db push).

-- One row per business account. Single owner per business for MVP.
create table businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) not null,
  name text not null,
  created_at timestamptz default now()
);

-- One row per processed voicemail.
create table tickets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references businesses(id) not null,
  transcript text not null,
  intent text,               -- 'booking' | 'complaint' | 'billing' | 'sales_lead' | 'question' | 'other'
  urgency int check (urgency between 1 and 5),
  caller_name text,
  caller_number text,
  summary text,
  audio_url text,            -- original voicemail
  callback_audio_url text,   -- generated ElevenLabs confirmation
  status text not null default 'new' check (status in ('new', 'acknowledged', 'resolved')),
  created_at timestamptz default now()
);

create index tickets_business_id_idx on tickets (business_id);
create index tickets_urgency_idx on tickets (business_id, urgency desc, created_at desc);

-- Public /demo traffic is fully isolated from tenant data: separate table,
-- no business_id, no RLS-protected joins. Rows are throwaway.
create table demo_tickets (
  id uuid primary key default gen_random_uuid(),
  transcript text not null,
  intent text,
  urgency int check (urgency between 1 and 5),
  caller_name text,
  caller_number text,
  summary text,
  audio_url text,
  callback_audio_url text,
  created_at timestamptz default now()
);

-- HomeLife Realty database setup
-- Run this whole file in Supabase Dashboard -> SQL Editor -> New query.

create extension if not exists pgcrypto;

create table if not exists public.rental_applications (
  id uuid primary key default gen_random_uuid(),
  application_id text not null unique,
  applicant_name text not null,
  applicant_email text not null,
  applicant_phone text not null,
  property_address text not null,
  status text not null default 'Awaiting payment',
  amount_paid_cents integer not null default 0,
  application_data jsonb not null default '{}'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rental_applications_created_at_idx
  on public.rental_applications (created_at desc);
create index if not exists rental_applications_status_idx
  on public.rental_applications (status);

-- No public or applicant access. The server uses the service_role key privately.
alter table public.rental_applications enable row level security;
revoke all on public.rental_applications from anon, authenticated;
grant all on public.rental_applications to service_role;

-- Private bucket for optional ID / proof-of-income files (never public URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rental-application-documents',
  'rental-application-documents',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

-- Do not add storage policies for anon/authenticated users.
-- The backend service_role key can upload privately and bypasses RLS.

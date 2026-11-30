-- Phase 4 quote requests.
--
-- A row is written by the server action with the service role after the
-- visitor consents. The public anon key never gets direct access: RLS is on and
-- there are no anon or authenticated policies. /admin reads through the
-- server-side service role after its own Supabase Auth check, so a leaked anon
-- key cannot enumerate or alter leads.

create extension if not exists pgcrypto;

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'quoted', 'won', 'lost', 'archived')),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (phone is null or char_length(phone) <= 40),
  county text not null check (char_length(county) between 2 and 64),
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  config_version text not null,
  consent boolean not null default false check (consent),
  consent_text text not null,
  consent_at timestamptz not null default now(),
  source text not null default 'result',
  notes text,
  contacted_at timestamptz
);

comment on table public.leads is
  'Quote requests captured on the result page. Server-side service role only.';
comment on column public.leads.answers is
  'The questionnaire answers exactly as the household submitted them.';
comment on column public.leads.plan is
  'A snapshot of the plan and checked figures at the time of the request.';
comment on column public.leads.consent_text is
  'The consent wording shown on the form when the request was submitted.';

alter table public.leads enable row level security;

-- Deliberately no policies. The anon and authenticated roles cannot read,
-- insert, update or delete a lead. The service role bypasses RLS and is only
-- used inside server-only modules.
revoke all on table public.leads from anon, authenticated;
grant select, insert, update on table public.leads to service_role;

create index leads_created_at_idx on public.leads (created_at desc);
create index leads_status_idx on public.leads (status, created_at desc);

create or replace function public.touch_leads_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger leads_touch_updated_at
before update on public.leads
for each row
execute function public.touch_leads_updated_at();

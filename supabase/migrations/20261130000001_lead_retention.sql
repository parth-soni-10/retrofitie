-- Lead retention.
--
-- Deletes quote requests older than the retention window and records how many
-- rows each run removed. The schedule lives in Supabase because Freebuff Sites
-- does not expose a cron trigger for the Worker.
--
-- Keep the 12 below in step with retentionMonths in config/meta.json. Changing
-- the config alone does not change this job; re-run this migration or call
-- cron.alter_job after a retention decision.
--
-- If `create extension` is refused, enable pg_cron under Database > Extensions
-- in the Supabase dashboard first, then run the rest of this file.

create extension if not exists pg_cron;

create table if not exists public.lead_purge_log (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  retention_months integer not null check (retention_months > 0),
  deleted_count integer not null check (deleted_count >= 0)
);

comment on table public.lead_purge_log is
  'One row per retention run. Counts only, never lead data.';

alter table public.lead_purge_log enable row level security;

-- Deliberately no policies. The job runs as postgres; the service role may read
-- the log for diagnostics, but anon and authenticated cannot.
revoke all on table public.lead_purge_log from anon, authenticated;
grant select on table public.lead_purge_log to service_role;

create or replace function public.purge_expired_leads(
  retention_months integer default 12
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  deleted integer;
begin
  if retention_months is null or retention_months < 1 then
    raise exception 'retention_months must be a positive integer';
  end if;

  delete from public.leads
  where created_at < now() - make_interval(months => retention_months);

  get diagnostics deleted = row_count;

  insert into public.lead_purge_log (retention_months, deleted_count)
  values (retention_months, deleted);

  return deleted;
end;
$$;

comment on function public.purge_expired_leads(integer) is
  'Deletes leads older than the retention window and logs the count.';

revoke all on function public.purge_expired_leads(integer)
  from public, anon, authenticated;
grant execute on function public.purge_expired_leads(integer) to service_role;

-- Re-running the migration should replace the schedule, not fail on the name.
do $do$
begin
  if exists (select 1 from cron.job where jobname = 'purge-expired-leads') then
    perform cron.unschedule('purge-expired-leads');
  end if;

  perform cron.schedule(
    'purge-expired-leads',
    '15 3 * * *',
    $command$select public.purge_expired_leads(12)$command$
  );
end;
$do$;

-- Check it after applying:
--   select * from cron.job where jobname = 'purge-expired-leads';
--   select public.purge_expired_leads(12);  -- returns a count and logs a row

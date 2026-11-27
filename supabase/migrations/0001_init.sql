-- Prestamed — tunnel webinaires : schéma minimal
-- Projet Supabase à créer en région Paris (eu-west-3), séparé test / production.
-- Accès exclusivement serveur via la clé service_role ; RLS activée, aucune politique publique.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id          text primary key,
  created_at  timestamptz not null default now()
);

create table if not exists public.registrations (
  id                uuid primary key default gen_random_uuid(),
  event_id          text not null references public.events(id) on delete cascade,
  email             text not null check (email = lower(email) and length(email) <= 254),
  first_name        text not null check (length(first_name) between 1 and 80),
  last_name         text not null check (length(last_name) between 1 and 80),
  company           text not null check (length(company) between 1 and 120),
  job_function      text check (job_function is null or length(job_function) <= 80),
  marketing_opt_in  boolean not null default false,
  utm               jsonb,
  attended          boolean,
  created_at        timestamptz not null default now(),
  constraint registrations_event_email_unique unique (event_id, email)
);

create table if not exists public.consents (
  id               uuid primary key default gen_random_uuid(),
  registration_id  uuid not null references public.registrations(id) on delete cascade,
  kind             text not null check (kind in ('privacy_notice', 'marketing')),
  granted          boolean not null,
  version          text not null,
  created_at       timestamptz not null default now()
);

create table if not exists public.outbox (
  id               uuid primary key default gen_random_uuid(),
  dedupe_key       text not null unique,
  type             text not null check (type in ('brevo.upsert_contact', 'email.confirmation', 'email.reminder_j1', 'email.reminder_h1', 'email.replay')),
  event_id         text not null references public.events(id) on delete cascade,
  registration_id  uuid not null references public.registrations(id) on delete cascade,
  run_at           timestamptz not null,
  status           text not null default 'pending' check (status in ('pending', 'processing', 'sending', 'sent', 'failed', 'needs_review', 'cancelled')),
  attempts         integer not null default 0,
  last_error       text,
  locked_until     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists outbox_due_idx on public.outbox (status, run_at);

-- Compteurs agrégés anonymes (aucun identifiant, aucune IP, aucun cookie).
create table if not exists public.metric_counters (
  event_id  text not null,
  name      text not null,
  day       date not null,
  count     bigint not null default 0,
  primary key (event_id, name, day)
);

alter table public.events          enable row level security;
alter table public.registrations   enable row level security;
alter table public.consents        enable row level security;
alter table public.outbox          enable row level security;
alter table public.metric_counters enable row level security;

revoke all on public.events, public.registrations, public.consents, public.outbox, public.metric_counters from anon, authenticated;

-- Inscription atomique et idempotente : registration + consentements + jobs outbox.
create or replace function public.register_for_event(
  p_event_id text, p_email text, p_first_name text, p_last_name text, p_company text,
  p_job_function text, p_marketing_opt_in boolean, p_utm jsonb,
  p_consents jsonb, p_jobs jsonb, p_id_token uuid
) returns table (registration jsonb, created boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_reg public.registrations;
  v_created boolean := false;
  c jsonb;
  j jsonb;
begin
  insert into public.events (id) values (p_event_id) on conflict do nothing;

  insert into public.registrations (event_id, email, first_name, last_name, company, job_function, marketing_opt_in, utm)
  values (p_event_id, lower(p_email), p_first_name, p_last_name, p_company, p_job_function, p_marketing_opt_in, p_utm)
  on conflict on constraint registrations_event_email_unique do nothing
  returning * into v_reg;

  if v_reg.id is null then
    select * into v_reg from public.registrations where event_id = p_event_id and email = lower(p_email);
  else
    v_created := true;
    for c in select * from jsonb_array_elements(coalesce(p_consents, '[]'::jsonb)) loop
      insert into public.consents (registration_id, kind, granted, version)
      values (v_reg.id, c->>'kind', (c->>'granted')::boolean, c->>'version');
    end loop;
    for j in select * from jsonb_array_elements(coalesce(p_jobs, '[]'::jsonb)) loop
      insert into public.outbox (dedupe_key, type, event_id, registration_id, run_at)
      values (replace(j->>'dedupe_key', p_id_token::text, v_reg.id::text), j->>'type', j->>'event_id', v_reg.id, (j->>'run_at')::timestamptz)
      on conflict (dedupe_key) do nothing;
    end loop;
  end if;

  return query select to_jsonb(v_reg), v_created;
end $$;

-- Réservation des jobs dus (SKIP LOCKED) ; un envoi interrompu n'est jamais rejoué automatiquement.
create or replace function public.claim_outbox_jobs(p_now timestamptz, p_limit integer, p_lock_ms integer)
returns setof public.outbox
language plpgsql security definer set search_path = public as $$
begin
  update public.outbox
     set status = 'needs_review',
         last_error = 'Envoi interrompu : issue incertaine, vérifier dans Brevo avant toute relance.',
         locked_until = null, updated_at = p_now
   where status = 'sending' and locked_until < p_now;

  update public.outbox
     set status = 'pending', locked_until = null, updated_at = p_now
   where status = 'processing' and locked_until < p_now;

  return query
  update public.outbox o
     set status = 'processing',
         locked_until = p_now + make_interval(secs => p_lock_ms / 1000.0),
         updated_at = p_now
   where o.id in (
     select id from public.outbox
      where status = 'pending' and run_at <= p_now
      order by run_at
      limit p_limit
      for update skip locked
   )
  returning o.*;
end $$;

create or replace function public.increment_counter(p_event_id text, p_name text, p_day date)
returns void
language sql security definer set search_path = public as $$
  insert into public.metric_counters (event_id, name, day, count) values (p_event_id, p_name, p_day, 1)
  on conflict (event_id, name, day) do update set count = public.metric_counters.count + 1;
$$;

revoke all on function public.register_for_event(text, text, text, text, text, text, boolean, jsonb, jsonb, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.claim_outbox_jobs(timestamptz, integer, integer) from public, anon, authenticated;
revoke all on function public.increment_counter(text, text, date) from public, anon, authenticated;
grant execute on function public.register_for_event(text, text, text, text, text, text, boolean, jsonb, jsonb, jsonb, uuid) to service_role;
grant execute on function public.claim_outbox_jobs(timestamptz, integer, integer) to service_role;
grant execute on function public.increment_counter(text, text, date) to service_role;

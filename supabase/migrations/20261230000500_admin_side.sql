-- Step 3: workers, notes and what admins may do.

create table public.workers (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  trade text not null check (char_length(trade) between 2 and 40),
  phone text not null check (phone ~ '^\+?[0-9 ]{7,20}$'),
  -- Workers are switched off instead of deleted, so old requests keep their names.
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.requests add column worker_id bigint references public.workers (id);
create index requests_worker_idx on public.requests (worker_id);
create index requests_status_idx on public.requests (status, created_at);

-- The history can now hold three kinds of entry.
create type public.event_kind as enum ('status', 'worker', 'note');
alter table public.request_events
  add column kind public.event_kind not null default 'status',
  add column worker_id bigint references public.workers (id),
  add column note text check (char_length(note) between 1 and 500),
  add constraint note_has_text check ((kind = 'note') = (note is not null));
create index request_events_worker_idx on public.request_events (worker_id);

-- Functions ------------------------------------------------------------------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke execute on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Replaces the step 2 version: it now records a change of worker too.
create or replace function private.record_request_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.request_events (request_id, actor_id, kind, status)
    values (new.id, (select auth.uid()), 'status', new.status);
  end if;
  if tg_op = 'UPDATE' and new.worker_id is distinct from old.worker_id then
    insert into public.request_events (request_id, actor_id, kind, status, worker_id)
    values (new.id, (select auth.uid()), 'worker', new.status, new.worker_id);
  end if;
  return null;
end;
$$;

-- The only way an admin changes a request. One function means the status, the
-- worker and the note are saved together or not at all, and residents never
-- need permission to update those columns.
create function public.admin_update_request(
  p_request_id bigint,
  p_status public.request_status,
  p_worker_id bigint default null,
  p_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_request public.requests;
  v_note text := nullif(btrim(p_note), '');
begin
  if not private.is_admin() then
    raise exception 'Only admins can do this' using errcode = '42501';
  end if;
  if p_status = 'cancelled' then
    raise exception 'Only residents cancel requests' using errcode = '22023';
  end if;

  -- "for update" makes a second change wait until this one has finished.
  select * into v_request from public.requests where id = p_request_id for update;
  if not found or v_request.status = 'cancelled' then
    raise exception 'This request is missing or cancelled' using errcode = 'P0002';
  end if;

  if p_worker_id is distinct from v_request.worker_id and p_worker_id is not null
    and not exists (select 1 from public.workers where id = p_worker_id and active)
  then
    raise exception 'This worker is not active' using errcode = '22023';
  end if;

  if (p_status, p_worker_id) is distinct from (v_request.status, v_request.worker_id) then
    update public.requests set status = p_status, worker_id = p_worker_id where id = p_request_id;
  end if;
  if v_note is not null then
    insert into public.request_events (request_id, actor_id, kind, status, note)
    values (p_request_id, (select auth.uid()), 'note', p_status, v_note);
  end if;
end;
$$;
revoke execute on function public.admin_update_request from public, anon;
grant execute on function public.admin_update_request to authenticated;

-- Access rules ---------------------------------------------------------------

alter table public.workers enable row level security;
revoke all on public.workers from anon, authenticated;
grant select on public.workers to authenticated;
grant insert (name, trade, phone), update (name, trade, phone, active)
  on public.workers to authenticated;
grant update (approval) on public.profiles to authenticated;

create policy "Admins read workers" on public.workers
  for select to authenticated using ((select private.is_admin()));
create policy "Admins add workers" on public.workers
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit workers" on public.workers
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Admins read profiles" on public.profiles
  for select to authenticated using ((select private.is_admin()));
create policy "Admins approve or reject residents" on public.profiles
  for update to authenticated
  using ((select private.is_admin()) and role = 'resident')
  with check ((select private.is_admin()) and role = 'resident');

-- History follows automatically: it shows the events of any visible request.
create policy "Admins read requests" on public.requests
  for select to authenticated using ((select private.is_admin()));

create policy "Admins read photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'request-photos' and (select private.is_admin()));

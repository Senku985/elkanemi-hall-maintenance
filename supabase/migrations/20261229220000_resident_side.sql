-- Step 2: accounts, requests, history and photos for residents.
--
-- Every table has Row Level Security on. Postgres checks these rules on every
-- query, so they hold even if someone skips the website and calls the API.

create type public.user_role as enum ('resident', 'admin');
create type public.approval_status as enum ('pending', 'approved', 'rejected');
create type public.request_category as enum
  ('plumbing', 'electrical', 'furniture', 'doors_windows', 'cleaning_pests', 'other');
create type public.request_status as enum ('open', 'in_progress', 'fixed', 'cancelled');

-- Tables ---------------------------------------------------------------------

-- One row per account. Supabase Auth keeps the email and password in its own
-- auth.users table; this table holds what the hall needs to know.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  room_number text not null check (char_length(room_number) between 1 and 12),
  email text not null,
  role public.user_role not null default 'resident',
  approval public.approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.requests (
  id bigint generated always as identity primary key,
  resident_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category public.request_category not null,
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 10 and 1000),
  location text not null check (char_length(location) between 2 and 80),
  photo_path text unique,
  status public.request_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index requests_resident_idx on public.requests (resident_id, created_at desc);

-- The history of a request. Rows are written by a trigger, never by the app.
create table public.request_events (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.requests (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  status public.request_status not null,
  created_at timestamptz not null default now()
);
create index request_events_request_idx on public.request_events (request_id, created_at);
create index request_events_actor_idx on public.request_events (actor_id);

-- Functions and triggers -----------------------------------------------------

-- Helpers live in a schema that the public API does not expose.
create schema private;
grant usage on schema private to authenticated;

-- "security definer" lets this read profiles without triggering that table's
-- own access rules.
create function private.is_approved_resident() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'resident' and approval = 'approved'
  );
$$;
revoke execute on function private.is_approved_resident() from public;
grant execute on function private.is_approved_resident() to authenticated;

-- Create the profile when someone registers. The role and approval are left to
-- their defaults on purpose: sign-up data comes from the user and is not trusted.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, room_number, email)
  values (
    new.id,
    btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')),
    upper(btrim(coalesce(new.raw_user_meta_data ->> 'room_number', ''))),
    new.email
  );
  return new;
end;
$$;
create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

create function private.touch_request() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger touch_request before update on public.requests
  for each row execute function private.touch_request();

create function private.record_request_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.request_events (request_id, actor_id, status)
    values (new.id, (select auth.uid()), new.status);
  end if;
  return null;
end;
$$;
create trigger record_request_event after insert or update on public.requests
  for each row execute function private.record_request_event();

revoke execute on all functions in schema private from public;
grant execute on function private.is_approved_resident() to authenticated;

-- Access rules ---------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.request_events enable row level security;

-- Start from nothing, then grant only what residents need. Granting columns
-- means the API refuses attempts to set, say, a request's status on creation.
revoke all on public.profiles, public.requests, public.request_events from anon, authenticated;
grant select on public.profiles, public.requests, public.request_events to authenticated;
grant insert (category, title, description, location, photo_path) on public.requests to authenticated;
grant update (status) on public.requests to authenticated;

create policy "Read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Residents read own requests" on public.requests
  for select to authenticated
  using (resident_id = (select auth.uid()) and (select private.is_approved_resident()));

create policy "Residents create requests" on public.requests
  for insert to authenticated
  with check (
    resident_id = (select auth.uid())
    and (select private.is_approved_resident())
    and (photo_path is null or split_part(photo_path, '/', 1) = (select auth.uid())::text)
  );

-- "using" picks the rows that may change; "with check" limits the result.
-- Together: an open request of your own can only become cancelled.
create policy "Residents cancel own open requests" on public.requests
  for update to authenticated
  using (
    resident_id = (select auth.uid()) and status = 'open'
    and (select private.is_approved_resident())
  )
  with check (resident_id = (select auth.uid()) and status = 'cancelled');

-- The inner query obeys the rules on requests, so this follows them.
create policy "Read history of visible requests" on public.request_events
  for select to authenticated
  using (exists (select 1 from public.requests r where r.id = request_id));

-- Photos ---------------------------------------------------------------------

-- Private bucket. Files are stored as <user id>/<random id>.<ext>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 2097152,
        array['image/jpeg', 'image/png', 'image/webp']);

create policy "Residents upload own photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'request-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_approved_resident())
  );

create policy "Residents read own photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'request-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_approved_resident())
  );

-- Lets the app clean up a photo whose request failed to save. A photo that
-- belongs to a request stays.
create policy "Residents delete own unused photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'request-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.requests r where r.photo_path = name)
  );

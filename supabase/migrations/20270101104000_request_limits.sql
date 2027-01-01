-- Stops one resident from flooding the admins: at most 3 unfinished requests at
-- a time, and 5 new ones in 24 hours. The second limit counts cancelled requests
-- too, so sending and cancelling over and over doesn't get around the first.
-- The same numbers are in src/lib/request-limits.ts, for the messages.

create function private.check_request_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Locking the resident's profile makes two requests sent at the same moment
  -- wait for each other, so they can't both slip under the limit.
  perform 1 from public.profiles where id = new.resident_id for update;

  if (
    select count(*) from public.requests
    where resident_id = new.resident_id and status in ('open', 'in_progress')
  ) >= 3 then
    raise exception 'Too many unfinished requests' using errcode = 'RL001';
  end if;

  if (
    select count(*) from public.requests
    where resident_id = new.resident_id and created_at > now() - interval '24 hours'
  ) >= 5 then
    raise exception 'Too many requests in 24 hours' using errcode = 'RL002';
  end if;

  return new;
end;
$$;
revoke execute on function private.check_request_limits() from public;

create trigger check_request_limits before insert on public.requests
  for each row execute function private.check_request_limits();

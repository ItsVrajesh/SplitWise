-- Only the server may enumerate destinations. App clients can manage their own phone.
create extension if not exists pg_net with schema extensions;

create table private.split_alert_devices (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  registered_at timestamptz not null default now()
);
create index split_alert_devices_user_idx on private.split_alert_devices(user_id);
revoke all on private.split_alert_devices from public, anon, authenticated;
alter table private.split_alert_devices enable row level security;

create function public.set_split_alert_device(p_token text,p_enabled boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare owner_id uuid := auth.uid();
begin
  if owner_id is null or p_token is null or length(p_token)>200
    or p_token !~ '^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$' then
    raise exception 'Invalid notification registration';
  end if;
  if p_enabled then
    insert into private.split_alert_devices(token,user_id) values(p_token,owner_id)
    on conflict(token) do update set user_id=excluded.user_id,registered_at=now();
    delete from private.split_alert_devices where token in (
      select d.token from private.split_alert_devices d where d.user_id=owner_id
      order by d.registered_at desc,d.token offset 10
    );
  else
    delete from private.split_alert_devices where token=p_token and user_id=owner_id;
  end if;
end $$;
revoke all on function public.set_split_alert_device(text,boolean) from public,anon;
grant execute on function public.set_split_alert_device(text,boolean) to authenticated;

create function private.notify_split_share() returns trigger
language plpgsql security definer set search_path = '' as $$
declare messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to',d.token,'title','Orbit Split','body','A new expense includes you. Open Activity to see your share.',
    'sound','orbit_ripple.wav','channelId','split-updates-v1','priority','high','ttl',3600
  )) into messages
  from private.split_alert_devices d join public.expenses e on e.id=new.expense_id
  where d.user_id=new.user_id and e.created_by<>new.user_id and e.voided_at is null;
  if messages is not null then
    perform net.http_post(url:='https://exp.host/--/api/v2/push/send',body:=messages,
      headers:='{"Content-Type":"application/json"}'::jsonb);
  end if;
  return new;
exception when others then
  -- Notification availability must never prevent an expense from being recorded.
  raise warning 'Could not enqueue split notification (%)',SQLSTATE;
  return new;
end $$;
revoke all on function private.notify_split_share() from public,anon,authenticated;
create trigger split_share_alert after insert on public.expense_shares
for each row when (new.amount_cents>0) execute function private.notify_split_share();

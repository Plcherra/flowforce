-- Additive: denormalized latest message time per channel (unread roster + sort).
-- Owner must apply on linked project before deploy-readiness drift clears.

alter table public.message_channels
  add column if not exists last_message_at timestamptz;

comment on column public.message_channels.last_message_at is
  'Latest message created_at in this channel; maintained by trigger on messages.';

update public.message_channels mc
set last_message_at = stats.max_created
from (
  select channel_id, max(created_at) as max_created
  from public.messages
  group by channel_id
) stats
where mc.id = stats.channel_id
  and mc.last_message_at is null;

create or replace function public.tg_message_channels_touch_last_message_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.message_channels
  set
    last_message_at = new.created_at,
    updated_at = greatest(coalesce(updated_at, new.created_at), new.created_at)
  where id = new.channel_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_channel_last_message_at on public.messages;
create trigger messages_touch_channel_last_message_at
after insert on public.messages
for each row
execute function public.tg_message_channels_touch_last_message_at();

create or replace function public.message_channel_latest_times(p_channel_ids uuid[])
returns table(channel_id uuid, last_message_at timestamptz)
language sql
stable
security invoker
set search_path = public
as $$
  select
    mc.id as channel_id,
    coalesce(
      mc.last_message_at,
      (
        select max(m.created_at)
        from public.messages m
        where m.channel_id = mc.id
      )
    ) as last_message_at
  from public.message_channels mc
  where mc.id = any (p_channel_ids);
$$;

revoke all on function public.message_channel_latest_times(uuid[]) from public;
grant execute on function public.message_channel_latest_times(uuid[]) to authenticated, service_role;
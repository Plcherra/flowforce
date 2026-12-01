-- Messages: structured mentions, per-chat mute, and push fan-out outbox (additive only).

alter table public.messages
  add column if not exists mentions jsonb not null default '[]'::jsonb;

alter table public.channel_members
  add column if not exists notifications_muted boolean not null default false;

comment on column public.messages.mentions is
  'Array of {"user_id":"<uuid>"} for @mentions; content keeps human-readable mention tokens.';

comment on column public.channel_members.notifications_muted is
  'When true, routine message pushes are suppressed for this member unless they are @mentioned.';

create table if not exists public.message_push_outbox (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id uuid not null references public.mobile_push_devices (id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  attempt_count integer not null default 0,
  dispatch_status text not null default 'pending',
  last_error text,
  unique (message_id, device_id)
);

drop index if exists public.message_push_outbox_pending_idx;
create index if not exists message_push_outbox_pending_idx
  on public.message_push_outbox (created_at)
  where delivered_at is null and dispatch_status = 'pending';

alter table public.message_push_outbox enable row level security;

revoke all on public.message_push_outbox from authenticated;

create or replace function public.message_mentions_user(
  p_mentions jsonb,
  p_user_id uuid
)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from jsonb_array_elements(coalesce(p_mentions, '[]'::jsonb)) elem
    where lower(coalesce(elem ->> 'user_id', '')) = lower(p_user_id::text)
  );
$$;

create or replace function public.message_push_preview(
  p_content text,
  p_message_type text,
  p_attachments jsonb
)
returns text
language plpgsql
stable
as $$
declare
  trimmed text := nullif(trim(coalesce(p_content, '')), '');
  attachment_count integer := coalesce(jsonb_array_length(p_attachments), 0);
begin
  if trimmed is not null then
    return left(trimmed, 100);
  end if;

  if lower(coalesce(p_message_type, '')) = 'image'
     or (
       attachment_count > 0
       and not exists (
         select 1
         from jsonb_array_elements(coalesce(p_attachments, '[]'::jsonb)) att
         where coalesce(att ->> 'type', '') not like 'image/%'
       )
     ) then
    return 'Sent a photo';
  end if;

  if attachment_count > 0 then
    return 'Sent an attachment';
  end if;

  return '';
end;
$$;

create or replace function public.mobile_push_in_quiet_hours(
  p_quiet_enabled boolean,
  p_start time,
  p_end time,
  p_timezone text
)
returns boolean
language plpgsql
stable
as $$
declare
  tz text := coalesce(nullif(trim(p_timezone), ''), 'UTC');
  local_now time;
begin
  if not coalesce(p_quiet_enabled, false) then
    return false;
  end if;

  if p_start is null or p_end is null then
    return false;
  end if;

  begin
    local_now := (timezone(tz, now()))::time;
  exception when others then
  local_now := (now() at time zone 'UTC')::time;
  end;

  if p_start = p_end then
    return false;
  end if;

  if p_start < p_end then
    return local_now >= p_start and local_now < p_end;
  end if;

  return local_now >= p_start or local_now < p_end;
end;
$$;

create or replace function public.enqueue_message_push_fanout()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_channel record;
  v_sender record;
  v_preview text;
  v_member record;
  v_device record;
  v_prefs record;
  v_mentioned boolean;
  v_is_mention_event boolean;
  v_title text;
  v_body text;
  v_route text;
  v_event_type text;
  v_push_allowed boolean;
begin
  if new.sender_id is null or new.channel_id is null then
    return new;
  end if;

  select id, company_id, name, type
  into v_channel
  from public.message_channels
  where id = new.channel_id;

  if v_channel.id is null or v_channel.company_id is null then
    return new;
  end if;

  select first_name, last_name
  into v_sender
  from public.profiles
  where id = new.sender_id;

  v_preview := public.message_push_preview(
    new.content,
    new.message_type,
    coalesce(new.attachments, '[]'::jsonb)
  );

  v_title := coalesce(nullif(trim(v_channel.name), ''), 'Chat');
  v_route := '/app/messages?channel=' || new.channel_id::text;

  for v_member in
    select cm.user_id, cm.notifications_muted
    from public.channel_members cm
    where cm.channel_id = new.channel_id
      and cm.user_id is not null
      and cm.user_id <> new.sender_id
  loop
    v_mentioned := public.message_mentions_user(new.mentions, v_member.user_id);
    v_is_mention_event := v_mentioned;

    if coalesce(v_member.notifications_muted, false) and not v_mentioned then
      continue;
    end if;

    select *
    into v_prefs
    from public.mobile_push_preferences prefs
    where prefs.company_id = v_channel.company_id
      and prefs.user_id = v_member.user_id;

    v_push_allowed := coalesce(v_prefs.messages, true);

    if not v_push_allowed and not v_mentioned then
      continue;
    end if;

    if public.mobile_push_in_quiet_hours(
      v_prefs.quiet_hours_enabled,
      v_prefs.quiet_hours_start,
      v_prefs.quiet_hours_end,
      v_prefs.timezone
    ) and not v_mentioned then
      continue;
    end if;

    v_event_type := case when v_mentioned then 'message_mention' else 'message_received' end;

    v_body := case
      when v_mentioned then
        coalesce(nullif(trim(v_sender.first_name || ' ' || coalesce(v_sender.last_name, '')), ''), 'Someone')
        || ' mentioned you'
        || case when length(v_preview) > 0 then ': ' || v_preview else '' end
      else
        coalesce(nullif(trim(v_sender.first_name || ' ' || coalesce(v_sender.last_name, '')), ''), 'Someone')
        || case when length(v_preview) > 0 then ': ' || v_preview else ': New message' end
    end;

    for v_device in
      select d.id, d.platform
      from public.mobile_push_devices d
      where d.company_id = v_channel.company_id
        and d.user_id = v_member.user_id
        and d.enabled = true
        and d.revoked_at is null
    loop
      insert into public.message_push_outbox (
        company_id,
        message_id,
        user_id,
        device_id,
        payload
      )
      values (
        v_channel.company_id,
        new.id,
        v_member.user_id,
        v_device.id,
        jsonb_build_object(
          'event_type', v_event_type,
          'type', v_event_type,
          'title', v_title,
          'body', v_body,
          'route', v_route,
          'channel_id', new.channel_id,
          'message_id', new.id,
          'mention', v_mentioned,
          'sender_name',
            coalesce(nullif(trim(v_sender.first_name || ' ' || coalesce(v_sender.last_name, '')), ''), 'Team member')
        )
      )
      on conflict (message_id, device_id) do nothing;
    end loop;
  end loop;

  return new;
end;
$$;

drop trigger if exists enqueue_message_push_fanout on public.messages;
create trigger enqueue_message_push_fanout
after insert on public.messages
for each row
execute function public.enqueue_message_push_fanout();

alter table public.message_push_outbox
  drop constraint if exists message_push_outbox_dispatch_status_check;
alter table public.message_push_outbox
  add constraint message_push_outbox_dispatch_status_check
  check (dispatch_status in ('pending', 'processing', 'sent', 'failed')) not valid;

do $$
begin
  alter table public.message_push_outbox validate constraint message_push_outbox_dispatch_status_check;
exception when others then null;
end
$$;

revoke all on function public.message_mentions_user(jsonb, uuid) from public, anon, authenticated;
revoke all on function public.message_push_preview(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.mobile_push_in_quiet_hours(boolean, time, time, text) from public, anon, authenticated;
revoke all on function public.enqueue_message_push_fanout() from public, anon, authenticated;

grant execute on function public.message_mentions_user(jsonb, uuid) to service_role;
grant execute on function public.message_push_preview(text, text, jsonb) to service_role;
grant execute on function public.mobile_push_in_quiet_hours(boolean, time, time, text) to service_role;
grant execute on function public.enqueue_message_push_fanout() to service_role;


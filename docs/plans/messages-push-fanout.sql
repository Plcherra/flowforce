-- Implemented in migration 20261201143000_messages_push_fanout_and_mentions.sql
-- (not applied on production until the owner runs supabase db push).
-- Fan-out native push when a message is inserted and the recipient opted in.

-- create table public.message_push_outbox (
--   id uuid primary key default gen_random_uuid(),
--   message_id uuid not null references public.messages (id) on delete cascade,
--   user_id uuid not null references auth.users (id) on delete cascade,
--   device_id uuid references public.mobile_push_devices (id) on delete cascade,
--   payload jsonb not null,
--   created_at timestamptz not null default now(),
--   delivered_at timestamptz
-- );

-- Edge worker or cron: read mobile_push_preferences.messages = true, join device
-- registry, send FCM/APNs, deep-link /app/messages?channel=<channel_id>.
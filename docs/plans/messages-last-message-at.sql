-- Proposed only (not applied in messages P1/P2 PR).
-- Maintain per-channel latest activity without global message scans (M-P0-3).

-- alter table public.message_channels
--   add column if not exists last_message_at timestamptz;

-- create or replace function public.tg_message_channels_touch_last_message()
-- returns trigger
-- language plpgsql
-- as $$
-- begin
--   update public.message_channels
--   set last_message_at = new.created_at
--   where id = new.channel_id;
--   return new;
-- end;
-- $$;

-- drop trigger if exists messages_touch_channel_last on public.messages;
-- create trigger messages_touch_channel_last
--   after insert on public.messages
--   for each row
--   execute function public.tg_message_channels_touch_last_message();
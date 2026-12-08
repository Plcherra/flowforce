-- Fix org_prefs join (company row id is org_prefs.id, not company_id).

create or replace function private.evaluate_schedule_assignment(
  p_user_id uuid,
  p_shift_start timestamptz,
  p_shift_end timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private
as $$
declare
  v_shift_date date;
  v_week_start date;
  v_day_index integer;
  v_windows jsonb := '[]'::jsonb;
  v_shift_start_minutes integer;
  v_shift_end_minutes integer;
  v_has_pending_pto boolean := false;
  v_company_id uuid;
  v_availability_choice text;
  pref record;
  pto record;
  unavail record;
  v_block_start integer;
  v_block_end integer;
  v_schedule_day_start constant integer := 360;
  v_schedule_day_end constant integer := 1260;
begin
  v_shift_date := p_shift_start::date;
  v_week_start := private.iso_week_start(v_shift_date);
  v_day_index := private.day_of_week_index(v_shift_date);
  v_shift_start_minutes := private.timestamptz_to_minutes(p_shift_start);
  v_shift_end_minutes := private.timestamptz_to_minutes(p_shift_end);

  select p.company_id
  into v_company_id
  from public.profiles p
  where p.id = p_user_id;

  if v_company_id is not null then
    select op.availability_choice
    into v_availability_choice
    from public.org_prefs op
    where op.id = v_company_id;
  end if;

  for pref in
    select
      private.timestamptz_to_minutes(sa.start_time) as start_minutes,
      private.timestamptz_to_minutes(sa.end_time) as end_minutes
    from public.staff_availability sa
    where sa.user_id = p_user_id
      and sa.week_start_date = v_week_start
      and sa.day_of_week = v_day_index
    order by private.timestamptz_to_minutes(sa.start_time)
  loop
    if pref.end_minutes > pref.start_minutes then
      v_windows := v_windows || jsonb_build_object(
        'start', pref.start_minutes,
        'end', pref.end_minutes
      );
    end if;
  end loop;

  if jsonb_array_length(v_windows) = 0 then
    if v_availability_choice is null or v_availability_choice = 'open' then
      v_windows := jsonb_build_array(
        jsonb_build_object('start', v_schedule_day_start, 'end', v_schedule_day_end)
      );
    else
      return jsonb_build_object(
        'allowed', false,
        'severity', 'blocking',
        'reasons', jsonb_build_array('Employee is unavailable (Off).')
      );
    end if;
  end if;

  for pto in
    select lower(coalesce(tor.status, '')) as status
    from public.time_off_requests tor
    where tor.user_id = p_user_id
      and lower(coalesce(tor.status, '')) not in ('rejected', 'denied', 'cancelled')
      and tor.start_date <= v_shift_date
      and coalesce(tor.end_date, tor.start_date) >= v_shift_date
  loop
    if pto.status = 'approved' then
      return jsonb_build_object(
        'allowed', false,
        'severity', 'blocking',
        'reasons', jsonb_build_array('Employee is unavailable (PTO).')
      );
    end if;

    v_has_pending_pto := true;
  end loop;

  for unavail in
    select
      uu.start_time,
      uu.end_time
    from public.user_unavailability uu
    where uu.user_id = p_user_id
      and uu.start_time is not null
      and uu.end_time is not null
      and uu.start_time < (v_shift_date + interval '1 day')
      and uu.end_time > v_shift_date::timestamptz
  loop
    v_block_start := greatest(
      private.timestamptz_to_minutes(unavail.start_time),
      v_schedule_day_start
    );
    v_block_end := least(
      private.timestamptz_to_minutes(unavail.end_time),
      v_schedule_day_end
    );
    v_windows := private.subtract_interval_from_windows(
      v_windows,
      v_block_start,
      v_block_end
    );
  end loop;

  if not private.shift_fits_windows(
    v_shift_start_minutes,
    v_shift_end_minutes,
    v_windows
  ) then
    return jsonb_build_object(
      'allowed', false,
      'severity', 'blocking',
      'reasons', jsonb_build_array('Employee is unavailable for this day.')
    );
  end if;

  if v_has_pending_pto then
    return jsonb_build_object(
      'allowed', true, -- pragma: allowlist secret
      'severity', 'warning',
      'reasons', jsonb_build_array('Employee has pending PTO on this day.')
    );
  end if;

  return jsonb_build_object(
    'allowed', true,
    'severity', 'ok',
    'reasons', '[]'::jsonb
  );
end;
$$;

do $$
begin
  alter table public.time_off_requests
    add constraint time_off_requests_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete set null not valid;
exception
  when duplicate_object then null;
end
$$;

alter table public.time_off_requests validate constraint time_off_requests_user_id_fkey;

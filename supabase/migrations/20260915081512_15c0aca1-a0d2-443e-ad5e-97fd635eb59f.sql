CREATE OR REPLACE FUNCTION public.validate_booking_schedule()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  settings_row public.booking_settings%ROWTYPE;
  allowed_start time without time zone;
  allowed_end time without time zone;
  minute_offset integer;
BEGIN
  IF NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO settings_row
  FROM public.booking_settings
  WHERE trainer_id = NEW.trainer_id;

  IF NOT FOUND THEN
    settings_row.weekday_start := '17:30';
    settings_row.weekday_end := '20:30';
    settings_row.weekend_start := '09:30';
    settings_row.weekend_end := '13:00';
    settings_row.step_minutes := 60;
  END IF;

  IF EXTRACT(ISODOW FROM NEW.date) BETWEEN 1 AND 5 THEN
    allowed_start := settings_row.weekday_start;
    allowed_end := settings_row.weekday_end;
  ELSE
    allowed_start := settings_row.weekend_start;
    allowed_end := settings_row.weekend_end;
  END IF;

  minute_offset := FLOOR(EXTRACT(EPOCH FROM (NEW.start_time - allowed_start)) / 60)::integer;

  IF NEW.start_time < allowed_start
     OR NEW.end_time > allowed_end
     OR minute_offset < 0
     OR minute_offset % settings_row.step_minutes <> 0
     OR NEW.end_time <> NEW.start_time + make_interval(mins => settings_row.step_minutes) THEN
    RAISE EXCEPTION 'Booking time is outside trainer availability';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.trainer_id = NEW.trainer_id
      AND b.date = NEW.date
      AND b.status <> 'cancelled'
      AND b.id <> NEW.id
      AND (NEW.group_id IS NULL OR b.group_id IS DISTINCT FROM NEW.group_id)
      AND NEW.start_time < b.end_time
      AND NEW.end_time > b.start_time
  ) THEN
    RAISE EXCEPTION 'Booking time is already occupied';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_booking_schedule() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_booking_schedule() TO service_role;
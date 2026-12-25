CREATE TABLE public.booking_settings (
  trainer_id uuid PRIMARY KEY,
  weekday_start time without time zone NOT NULL DEFAULT '17:30',
  weekday_end time without time zone NOT NULL DEFAULT '20:30',
  weekend_start time without time zone NOT NULL DEFAULT '09:30',
  weekend_end time without time zone NOT NULL DEFAULT '13:00',
  step_minutes integer NOT NULL DEFAULT 60 CHECK (step_minutes BETWEEN 15 AND 180 AND step_minutes % 5 = 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (weekday_end >= weekday_start),
  CHECK (weekend_end >= weekend_start)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_settings TO authenticated;
GRANT ALL ON public.booking_settings TO service_role;
ALTER TABLE public.booking_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "authenticated read booking settings"
ON public.booking_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "trainer manages own booking settings"
ON public.booking_settings FOR ALL TO authenticated
USING (trainer_id = auth.uid() AND public.has_role(auth.uid(), 'trainer'::public.app_role))
WITH CHECK (trainer_id = auth.uid() AND public.has_role(auth.uid(), 'trainer'::public.app_role));
CREATE TRIGGER update_booking_settings_updated_at
BEFORE UPDATE ON public.booking_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.validate_canonical_phone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  candidate text;
BEGIN
  IF TG_TABLE_NAME = 'profiles' THEN
    candidate := NEW.phone;
  ELSIF TG_TABLE_NAME = 'managed_clients' THEN
    candidate := NEW.phone;
  ELSE
    candidate := NEW.client_phone;
  END IF;

  IF candidate IS NOT NULL AND candidate <> '' AND candidate !~ '^\+380[0-9]{9}$' THEN
    RAISE EXCEPTION 'Invalid phone format';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_profiles_phone ON public.profiles;
CREATE TRIGGER validate_profiles_phone
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_canonical_phone();
CREATE TRIGGER validate_managed_clients_phone
BEFORE INSERT OR UPDATE ON public.managed_clients
FOR EACH ROW EXECUTE FUNCTION public.validate_canonical_phone();
CREATE TRIGGER validate_bookings_phone
BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.validate_canonical_phone();

CREATE OR REPLACE FUNCTION public.search_clients(_query text)
RETURNS TABLE(id uuid, full_name text, phone text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_query text := regexp_replace(COALESCE(_query, ''), '[^0-9]', '', 'g');
BEGIN
  IF NOT public.has_role(auth.uid(), 'trainer'::public.app_role) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT p.id, p.full_name, COALESCE(p.phone, '')
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id AND ur.role = 'client'::public.app_role
  WHERE btrim(COALESCE(_query, '')) = ''
     OR p.full_name ILIKE '%' || btrim(_query) || '%'
     OR (clean_query <> '' AND regexp_replace(COALESCE(p.phone, ''), '[^0-9]', '', 'g') LIKE '%' || clean_query || '%')
  ORDER BY p.full_name
  LIMIT 30;
END;
$$;
REVOKE ALL ON FUNCTION public.search_clients(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_clients(text) TO authenticated;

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
     OR NEW.start_time > allowed_end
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
CREATE TRIGGER validate_booking_schedule
BEFORE INSERT OR UPDATE OF trainer_id, date, start_time, end_time, status, group_id
ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.validate_booking_schedule();
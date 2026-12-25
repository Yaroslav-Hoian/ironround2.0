-- 1. managed clients (trainer-created contacts without an account)
CREATE TABLE IF NOT EXISTS public.managed_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.managed_clients TO authenticated;
GRANT ALL ON public.managed_clients TO service_role;

ALTER TABLE public.managed_clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "trainer manages own clients" ON public.managed_clients;
CREATE POLICY "trainer manages own clients" ON public.managed_clients
  FOR ALL TO authenticated
  USING (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid() AND public.has_role(auth.uid(), 'trainer'::public.app_role));

DROP TRIGGER IF EXISTS update_managed_clients_updated_at ON public.managed_clients;
CREATE TRIGGER update_managed_clients_updated_at
  BEFORE UPDATE ON public.managed_clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. bookings extensions
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS managed_client_id uuid REFERENCES public.managed_clients(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS group_id uuid,
  ADD COLUMN IF NOT EXISTS comment text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS client_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS boxing_level integer,
  ADD COLUMN IF NOT EXISTS fitness_level integer;

ALTER TABLE public.bookings ALTER COLUMN client_id DROP NOT NULL;

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_levels_range;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_levels_range CHECK (
  (boxing_level IS NULL OR (boxing_level BETWEEN 1 AND 10))
  AND (fitness_level IS NULL OR (fitness_level BETWEEN 1 AND 10))
);

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_one_participant;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_one_participant CHECK (
  (client_id IS NOT NULL AND managed_client_id IS NULL)
  OR (client_id IS NULL AND managed_client_id IS NOT NULL)
);

-- booking policies: trainer may schedule for anyone of theirs; clients only for themselves
DROP POLICY IF EXISTS "client creates own booking" ON public.bookings;
CREATE POLICY "booking insert" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (
    (client_id = auth.uid() AND managed_client_id IS NULL)
    OR (trainer_id = auth.uid() AND public.has_role(auth.uid(), 'trainer'::public.app_role))
  );

-- 3. signup always creates a client role and stores the phone
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name',''),
    COALESCE(NEW.email,''),
    NULLIF(NEW.raw_user_meta_data->>'phone','')
  )
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'client'::public.app_role)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

-- 4. phone format validation
CREATE OR REPLACE FUNCTION public.validate_profile_phone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.phone IS NOT NULL AND NEW.phone <> '' AND NEW.phone !~ '^\+380 \(\d{2}\) \d{3} \d{2} \d{2}$' THEN
    RAISE EXCEPTION 'Invalid phone format';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS validate_profiles_phone ON public.profiles;
CREATE TRIGGER validate_profiles_phone
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_profile_phone();

-- 5. trainer-only client search
CREATE OR REPLACE FUNCTION public.search_clients(_query text)
RETURNS TABLE(id uuid, full_name text, phone text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'trainer'::public.app_role) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT p.id, p.full_name, COALESCE(p.phone,'')
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id AND ur.role = 'client'::public.app_role
  WHERE _query = '' OR p.full_name ILIKE '%' || _query || '%' OR COALESCE(p.phone,'') ILIKE '%' || _query || '%'
  ORDER BY p.full_name
  LIMIT 30;
END; $$;

REVOKE ALL ON FUNCTION public.search_clients(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_clients(text) TO authenticated;

-- 6. trainer removes a client relationship (own bookings only)
CREATE OR REPLACE FUNCTION public.trainer_remove_client(_client_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'trainer'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  DELETE FROM public.bookings
   WHERE trainer_id = auth.uid() AND client_id = _client_id;
  DELETE FROM public.managed_clients
   WHERE trainer_id = auth.uid() AND (id = _client_id OR user_id = _client_id);
END; $$;

REVOKE ALL ON FUNCTION public.trainer_remove_client(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.trainer_remove_client(uuid) TO authenticated;
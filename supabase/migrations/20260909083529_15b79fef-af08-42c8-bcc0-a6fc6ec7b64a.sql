DROP POLICY "own profile read" ON public.profiles;
CREATE POLICY "profile read" ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_role(auth.uid(),'trainer') OR public.has_role(id,'trainer'));

CREATE OR REPLACE FUNCTION public.primary_trainer()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ur.user_id FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.role = 'trainer'
  ORDER BY p.created_at
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.primary_trainer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.primary_trainer() TO authenticated;
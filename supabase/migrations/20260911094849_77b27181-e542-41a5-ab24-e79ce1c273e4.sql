REVOKE EXECUTE ON FUNCTION public.primary_trainer() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.primary_trainer() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.booked_slots(uuid, date) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.booked_slots(uuid, date) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
-- Client questionnaire: the client fills it in, the trainer reads it before a session.
CREATE TABLE IF NOT EXISTS public.client_questionnaires (
  client_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(answers) = 'object' AND pg_column_size(answers) < 8192),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_questionnaires TO authenticated;
GRANT ALL ON public.client_questionnaires TO service_role;
ALTER TABLE public.client_questionnaires ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "questionnaire read" ON public.client_questionnaires;
CREATE POLICY "questionnaire read" ON public.client_questionnaires FOR SELECT TO authenticated
USING (client_id = auth.uid() OR public.has_role(auth.uid(), 'trainer'));

DROP POLICY IF EXISTS "questionnaire insert" ON public.client_questionnaires;
CREATE POLICY "questionnaire insert" ON public.client_questionnaires FOR INSERT TO authenticated
WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS "questionnaire update" ON public.client_questionnaires;
CREATE POLICY "questionnaire update" ON public.client_questionnaires FOR UPDATE TO authenticated
USING (client_id = auth.uid()) WITH CHECK (client_id = auth.uid());

DROP POLICY IF EXISTS "questionnaire delete" ON public.client_questionnaires;
CREATE POLICY "questionnaire delete" ON public.client_questionnaires FOR DELETE TO authenticated
USING (client_id = auth.uid());

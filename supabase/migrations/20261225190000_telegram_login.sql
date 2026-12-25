-- Sign-in from the Telegram Mini App.
-- A Telegram link now opens the cabinet, so nobody may create one for another person.
-- The bot and the site's server use the service role, which these rules do not limit.

ALTER TABLE public.telegram_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_link_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "telegram link own read" ON public.telegram_links;
CREATE POLICY "telegram link own read" ON public.telegram_links
  FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "telegram link own delete" ON public.telegram_links;
CREATE POLICY "telegram link own delete" ON public.telegram_links
  FOR DELETE TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "telegram token own insert" ON public.telegram_link_tokens;
CREATE POLICY "telegram token own insert" ON public.telegram_link_tokens
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "telegram token own read" ON public.telegram_link_tokens;
CREATE POLICY "telegram token own read" ON public.telegram_link_tokens
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Restrictive rules hold even if an older, wider policy exists on these tables.
DROP POLICY IF EXISTS "telegram link only own" ON public.telegram_links;
CREATE POLICY "telegram link only own" ON public.telegram_links AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "telegram link no insert" ON public.telegram_links;
CREATE POLICY "telegram link no insert" ON public.telegram_links AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "telegram link no update" ON public.telegram_links;
CREATE POLICY "telegram link no update" ON public.telegram_links AS RESTRICTIVE
  FOR UPDATE TO anon, authenticated USING (false);
DROP POLICY IF EXISTS "telegram token only own" ON public.telegram_link_tokens;
CREATE POLICY "telegram token only own" ON public.telegram_link_tokens AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- In a private chat with the bot, the chat number is the person's Telegram number.
CREATE OR REPLACE FUNCTION public.telegram_login_user(_telegram_id bigint)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT user_id FROM public.telegram_links
  WHERE chat_id::text = _telegram_id::text
  ORDER BY linked_at DESC NULLS LAST LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.telegram_link_user(
  _telegram_id bigint, _user_id uuid, _username text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.telegram_links
  WHERE user_id = _user_id OR chat_id::text = _telegram_id::text;
  INSERT INTO public.telegram_links (user_id, chat_id, telegram_username, linked_at)
  VALUES (_user_id, _telegram_id, _username, now());
END $$;

-- Only the site's server may call them.
REVOKE ALL ON FUNCTION public.telegram_login_user(bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.telegram_link_user(bigint, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.telegram_login_user(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.telegram_link_user(bigint, uuid, text) TO service_role;

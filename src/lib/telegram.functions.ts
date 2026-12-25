import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkInitData } from "@/lib/telegram-check";

const input = z.object({ initData: z.string().min(1).max(4096) });

type SignIn =
  | { status: "ok"; tokenHash: string }
  /** off: keys are not set up; stale: reopen from the bot; unlinked: no account yet */
  | { status: "off" | "stale" | "unlinked" };

/** Only for code that runs inside the handlers below. Null while the keys are missing. */
async function backstage() {
  const botToken = process.env["TELEGRAM_BOT_TOKEN"]?.trim();
  if (!botToken || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // The Telegram functions are newer than the generated database types.
  return { botToken, admin: supabaseAdmin as unknown as SupabaseClient };
}

/** Exchanges Telegram's signature for a one-time sign-in code of the linked account. */
export const telegramSignIn = createServerFn({ method: "POST" })
  .validator(input)
  .handler(async ({ data }): Promise<SignIn> => {
    const tools = await backstage();
    if (!tools) return { status: "off" };
    const person = await checkInitData(data.initData, tools.botToken);
    if (!person) return { status: "stale" };

    const found = await tools.admin.rpc("telegram_login_user", { _telegram_id: person.id });
    if (found.error) {
      console.error("telegram_login_user", found.error.message);
      return { status: "off" };
    }
    if (typeof found.data !== "string") return { status: "unlinked" };

    const { data: account } = await tools.admin.auth.admin.getUserById(found.data);
    const email = account.user?.email;
    // Signing in must not confirm an address that its owner never confirmed.
    if (!email || !account.user?.email_confirmed_at) return { status: "unlinked" };
    const link = await tools.admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) {
      console.error("generateLink", link.error.message);
      return { status: "off" };
    }
    return { status: "ok", tokenHash: link.data.properties.hashed_token };
  });

/** Ties the Telegram that opened the app to the account that is signed in. */
export const telegramLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(input)
  .handler(async ({ data, context }): Promise<{ status: "ok" | "off" | "stale" }> => {
    const tools = await backstage();
    if (!tools) return { status: "off" };
    const person = await checkInitData(data.initData, tools.botToken);
    if (!person) return { status: "stale" };
    const { error } = await tools.admin.rpc("telegram_link_user", {
      _telegram_id: person.id,
      _user_id: context.userId,
      _username: person.username,
    });
    if (error) console.error("telegram_link_user", error.message);
    return { status: error ? "off" : "ok" };
  });

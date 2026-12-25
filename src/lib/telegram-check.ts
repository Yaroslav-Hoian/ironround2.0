/**
 * Telegram signs the data it gives to a Mini App with the bot's token.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */

/** The signature must be fresh, so a copied one is soon useless. */
const MAX_AGE_SECONDS = 60 * 60;

export interface TelegramPerson {
  id: number;
  username: string | null;
}

const text = new TextEncoder();
const hmacKey = (secret: BufferSource, use: "sign" | "verify") =>
  crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, [use]);

/** Returns who opened the app, or null if the data was not signed by Telegram for this bot. */
export async function checkInitData(
  initData: string,
  botToken: string,
  now = Date.now() / 1000,
): Promise<TelegramPerson | null> {
  const fields = new URLSearchParams(initData);
  const hash = fields.get("hash") ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hash)) return null;
  fields.delete("hash");
  const signed = [...fields]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");

  const secret = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(text.encode("WebAppData"), "sign"),
    text.encode(botToken),
  );
  const signature = Uint8Array.from(hash.match(/../g) ?? [], (byte) => parseInt(byte, 16));
  const genuine = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret, "verify"),
    signature,
    text.encode(signed),
  );
  if (!genuine) return null;

  const age = now - Number(fields.get("auth_date"));
  if (!(age > -60 && age < MAX_AGE_SECONDS)) return null;
  try {
    const user = JSON.parse(fields.get("user") ?? "null") as {
      id?: unknown;
      username?: unknown;
    } | null;
    if (!user || !Number.isSafeInteger(user.id) || Number(user.id) <= 0) return null;
    return {
      id: Number(user.id),
      username: typeof user.username === "string" ? user.username : null,
    };
  } catch {
    return null;
  }
}

import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { telegramLink, telegramSignIn } from "@/lib/telegram.functions";

export const TELEGRAM_BOT_USERNAME = "IRONROUND_bot";

/** The part of Telegram's own script that the site uses. */
interface WebApp {
  initData: string;
  initDataUnsafe: { user?: { id: number; username?: string; first_name?: string } };
  isVersionAtLeast: (version: string) => boolean;
  ready: () => void;
  expand: () => void;
  disableVerticalSwipes: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setBottomBarColor: (color: string) => void;
  openLink: (url: string) => void;
  openTelegramLink: (url: string) => void;
  requestWriteAccess: () => void;
  BackButton: { show: () => void; hide: () => void; onClick: (run: () => void) => void };
}

const SCRIPT = "https://telegram.org/js/telegram-web-app.js";
/** Telegram's script keeps the launch data under this name for page reloads. */
const LAUNCH_KEY = "__telegram__initParams";
const BACKGROUND = "#0d0d0f";

/**
 * Anyone can put launch data into a link, so the window itself must be Telegram's:
 * its apps add TelegramWebviewProxy, its web version shows the site in a frame.
 */
function isTelegramWindow() {
  if ("TelegramWebviewProxy" in window) return true;
  if (window.parent === window) return false;
  try {
    const parent = new URL(location.ancestorOrigins?.[0] ?? document.referrer);
    return parent.origin === location.origin || /(^|\.)telegram\.org$/.test(parent.hostname);
  } catch {
    return false;
  }
}

/** Telegram passes the launch data after # in the address; save it before the router moves on. */
function readLaunch() {
  if (typeof window === "undefined" || !isTelegramWindow()) return false;
  try {
    const params = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
    if (params["tgWebAppData"]) {
      sessionStorage.setItem(LAUNCH_KEY, JSON.stringify(params));
      return true;
    }
    return (sessionStorage.getItem(LAUNCH_KEY) ?? "").includes("tgWebAppData");
  } catch {
    return location.hash.includes("tgWebAppData=");
  }
}
const inside = readLaunch();

/** Whether the site is open inside Telegram. False on the server and in ordinary browsers. */
export const useInTelegram = () =>
  useSyncExternalStore(
    () => () => {},
    () => inside,
    () => false,
  );

let app: Promise<WebApp | null> | undefined;

export function telegramApp(): Promise<WebApp | null> {
  if (!inside) return Promise.resolve(null);
  app ??= new Promise((resolve) => {
    const script = document.createElement("script");
    const done = () =>
      resolve((window as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp ?? null);
    script.src = SCRIPT;
    script.onload = done;
    script.onerror = done;
    document.head.append(script);
  });
  return app;
}

export type TelegramResult = "ok" | "off" | "stale" | "unlinked";

/** Signs in without a password if this Telegram is linked to an account. */
export async function signInWithTelegram(): Promise<TelegramResult> {
  const initData = (await telegramApp())?.initData;
  if (!initData) return "stale";
  try {
    const answer = await telegramSignIn({ data: { initData } });
    if (answer.status !== "ok") return answer.status;
    const { error } = await supabase.auth.verifyOtp({
      token_hash: answer.tokenHash,
      type: "email",
    });
    return error ? "off" : "ok";
  } catch {
    return "off";
  }
}

export async function linkThisTelegram(): Promise<TelegramResult> {
  const telegram = await telegramApp();
  if (!telegram?.initData) return "stale";
  try {
    const { status } = await telegramLink({ data: { initData: telegram.initData } });
    // The bot may write reminders only after the person allows it.
    if (status === "ok" && telegram.isVersionAtLeast("6.9")) telegram.requestWriteAccess();
    return status;
  } catch {
    return "off";
  }
}

/** Whose Telegram this is, so nobody links a stranger's by mistake. */
export async function telegramName() {
  const user = (await telegramApp())?.initDataUnsafe.user;
  return user?.username ? `@${user.username}` : (user?.first_name ?? null);
}

export const telegramProblem = (result: TelegramResult) =>
  result === "stale"
    ? "Закрий це вікно і відкрий сайт із бота ще раз."
    : result === "unlinked"
      ? "Цей Telegram ще не підв'язаний. Увійди поштою, а тоді підв'яжи його в кабінеті."
      : "Вхід через Telegram зараз недоступний. Увійди поштою і паролем.";

interface Navigation {
  path: () => string;
  back: () => void;
  onChange: (run: () => void) => void;
}

let started = false;

/** Fits the site into Telegram's window. Does nothing in an ordinary browser. */
export async function startTelegram(navigation: Navigation, onSignIn: () => void) {
  if (!inside || started) return;
  started = true;
  const telegram = await telegramApp();
  if (!telegram) return;
  document.documentElement.dataset["telegram"] = "";
  telegram.ready();
  telegram.expand();
  if (telegram.isVersionAtLeast("6.9")) {
    telegram.setHeaderColor(BACKGROUND);
    telegram.setBackgroundColor(BACKGROUND);
  }
  if (telegram.isVersionAtLeast("7.10")) telegram.setBottomBarColor(BACKGROUND);
  // Otherwise scrolling up inside the page would close the window.
  if (telegram.isVersionAtLeast("7.7")) telegram.disableVerticalSwipes();

  if (telegram.isVersionAtLeast("6.1")) {
    const arrow = () =>
      navigation.path() === "/" ? telegram.BackButton.hide() : telegram.BackButton.show();
    telegram.BackButton.onClick(navigation.back);
    navigation.onChange(arrow);
    arrow();
  }

  // Outside links: chats open in Telegram itself, the rest in the phone's browser.
  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || !link.protocol.startsWith("http") || link.origin === location.origin) return;
    event.preventDefault();
    if (link.hostname === "t.me") telegram.openTelegramLink(link.href);
    else telegram.openLink(link.href);
  });

  const { data } = await supabase.auth.getSession();
  // One try per launch, so "Вийти" really signs out.
  if (data.session || sessionStorage.getItem("ironround-tg-tried")) return;
  sessionStorage.setItem("ironround-tg-tried", "1");
  if ((await signInWithTelegram()) === "ok") onSignIn();
}

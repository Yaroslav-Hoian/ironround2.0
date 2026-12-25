import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTelegramLink } from "@/hooks/useData";
import { createTelegramLinkToken, disconnectTelegram } from "@/services/api";
import {
  linkThisTelegram,
  TELEGRAM_BOT_USERNAME,
  telegramName,
  telegramProblem,
  useInTelegram,
} from "@/lib/telegram";

/** Links the Telegram the site is open in. */
function useLinkHere(userId: string) {
  const queryClient = useQueryClient();
  const [linking, setLinking] = useState(false);
  const linkHere = async () => {
    setLinking(true);
    const result = await linkThisTelegram();
    setLinking(false);
    if (result !== "ok") {
      toast.error(
        result === "stale" ? telegramProblem(result) : "Не вдалося підв'язати. Спробуй пізніше.",
      );
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["telegram-link", userId] });
    toast.success("Готово. Наступного разу кабінет відкриється без пароля.");
  };
  return { linking, linkHere };
}

export function TelegramConnect({ userId }: { userId: string }) {
  const link = useTelegramLink(userId);
  const queryClient = useQueryClient();
  const inTelegram = useInTelegram();
  const { linking, linkHere } = useLinkHere(userId);
  const [busy, setBusy] = useState(false);
  const pending = busy || linking;

  const connect = async () => {
    if (inTelegram) return linkHere();
    setBusy(true);
    try {
      const token = await createTelegramLinkToken(userId);
      window.open(`https://t.me/${TELEGRAM_BOT_USERNAME}?start=${token}`, "_blank");
      toast.info("Натисніть Start у Telegram, щоб завершити підключення");
    } catch {
      toast.error("Не вдалося згенерувати посилання");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await disconnectTelegram(userId);
      await queryClient.invalidateQueries({ queryKey: ["telegram-link", userId] });
      toast.success("Telegram відключено");
    } catch {
      toast.error("Не вдалося відключити");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="surface max-w-xl p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Telegram</h2>
        {link.data && (
          <span className="flex items-center gap-1 text-xs text-success">
            <CheckCircle2 className="size-4" /> Підключено
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Підтвердження бронювання й нагадування приходять у бот, а сайт із бота відкривається одразу
        з твоїм кабінетом.
      </p>

      {link.data ? (
        <Button variant="secondary" className="mt-4" onClick={disconnect} disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Відключити {link.data.telegram_username ? `@${link.data.telegram_username}` : ""}
        </Button>
      ) : (
        <>
          <Button className="mt-4" onClick={connect} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Send />} Підключити Telegram
          </Button>
          <p className="mt-2 text-xs text-warning">
            Без підключення сповіщення в Telegram не надходитимуть — бронювання все одно
            збережеться.
          </p>
        </>
      )}
    </div>
  );
}

const LATER = "ironround-tg-later";

/** Offered in the cabinet once the site is open in a Telegram that is not linked yet. */
export function TelegramPrompt({ userId }: { userId: string }) {
  const inTelegram = useInTelegram();
  const link = useTelegramLink(userId);
  const { linking, linkHere } = useLinkHere(userId);
  const [hidden, setHidden] = useState(false);
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    void telegramName().then(setName);
  }, []);
  if (!inTelegram || hidden || !link.isSuccess || link.data) return null;
  if (sessionStorage.getItem(LATER)) return null;

  return (
    <div className="surface mb-5 flex flex-wrap items-center gap-4 border-primary/50 p-5">
      <div className="min-w-52 flex-1">
        <p className="text-lg font-bold">Входити без пароля?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Підв'яжи Telegram{name && <b className="text-foreground"> {name}</b>} до свого акаунта.
          Роби це, тільки якщо це твій Telegram.
        </p>
      </div>
      <Button onClick={linkHere} disabled={linking}>
        {linking ? <Loader2 className="animate-spin" /> : <Send />} Підв'язати
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Не зараз"
        onClick={() => {
          sessionStorage.setItem(LATER, "1");
          setHidden(true);
        }}
      >
        <X />
      </Button>
    </div>
  );
}

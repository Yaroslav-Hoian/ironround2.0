import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTelegramLink } from "@/hooks/useData";
import { createTelegramLinkToken, disconnectTelegram } from "@/services/api";
import { TELEGRAM_BOT_USERNAME } from "@/lib/telegram";

export function TelegramConnect({ userId }: { userId: string }) {
  const link = useTelegramLink(userId);
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const connect = async () => {
    setPending(true);
    try {
      const token = await createTelegramLinkToken(userId);
      window.open(`https://t.me/${TELEGRAM_BOT_USERNAME}?start=${token}`, "_blank");
      toast.info("Натисніть Start у Telegram, щоб завершити підключення");
    } catch {
      toast.error("Не вдалося згенерувати посилання");
    } finally {
      setPending(false);
    }
  };

  const disconnect = async () => {
    setPending(true);
    try {
      await disconnectTelegram(userId);
      await queryClient.invalidateQueries({ queryKey: ["telegram-link", userId] });
      toast.success("Telegram відключено");
    } catch {
      toast.error("Не вдалося відключити");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="surface max-w-xl p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">Telegram-сповіщення</h2>
        {link.data && (
          <span className="flex items-center gap-1 text-xs text-success">
            <CheckCircle2 className="size-4" /> Підключено
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Отримуй підтвердження бронювання та нагадування про тренування прямо в Telegram.
      </p>

      {link.data ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={disconnect}
          disabled={pending}
        >
          {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
          Відключити {link.data.telegram_username ? `@${link.data.telegram_username}` : ""}
        </Button>
      ) : (
        <>
          <Button size="sm" className="mt-4" onClick={connect} disabled={pending}>
            {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
            <Send className="mr-2 size-4" /> Підключити Telegram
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

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useBookings } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { setBookingStatus } from "@/services/api";
import type { BookingStatus } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/dashboard/bookings")({
  head: () => ({ meta: [{ title: "Мої записи — IRON ROUND" }] }),
  component: BookingsPage,
});

const labels: Record<BookingStatus, string> = {
  scheduled: "Заплановано",
  completed: "Проведено",
  cancelled: "Скасовано",
  "no-show": "Пропущено",
};

function BookingsPage() {
  const { userId } = useCurrentUser();
  const bookings = useBookings();
  const queryClient = useQueryClient();

  const mine = (bookings.data ?? [])
    .filter((b) => b.client_id === userId)
    .sort((a, b) => (b.date + b.start_time).localeCompare(a.date + a.start_time));

  const upcoming = mine.filter((b) => b.status === "scheduled");
  const past = mine.filter((b) => b.status !== "scheduled");

  const cancel = async (id: string) => {
    try {
      await setBookingStatus(id, "cancelled");
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      await queryClient.invalidateQueries({ queryKey: ["slots"] });
      toast.success("Запис скасовано");
    } catch {
      toast.error("Не вдалося скасувати запис");
    }
  };

  return (
    <AppShell
      nav={clientNav}
      title="Мої записи"
      action={
        <Button size="sm" asChild>
          <Link to="/dashboard/book">+ Новий запис</Link>
        </Button>
      }
    >
      {bookings.isLoading ? (
        <div className="surface h-48 animate-pulse" />
      ) : mine.length === 0 ? (
        <EmptyState
          title="Записів ще немає"
          description="Оберіть вільний час у календарі тренера."
          action={
            <Button asChild>
              <Link to="/dashboard/book">Забронювати</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="text-sm font-medium">Найближчі</h2>
            {upcoming.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Немає запланованих занять.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {upcoming.map((b) => (
                  <li
                    key={b.id}
                    className="surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="text-base">
                        {b.date} · {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)}
                      </div>
                      <Badge variant="secondary" className="mt-1.5">
                        {b.type === "individual" ? "Індивідуальне" : "Групове"}
                      </Badge>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="secondary" size="sm">
                          Скасувати
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Скасувати тренування?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Час {b.date} о {b.start_time.slice(0, 5)} звільниться для інших клієнтів.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Залишити</AlertDialogCancel>
                          <AlertDialogAction onClick={() => cancel(b.id)}>Скасувати запис</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="text-sm font-medium">Історія</h2>
            {past.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Історія поки порожня.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {past.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 text-sm"
                  >
                    <span>
                      {b.date} · {b.start_time.slice(0, 5)}
                    </span>
                    <span className="text-xs text-muted-foreground">{labels[b.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

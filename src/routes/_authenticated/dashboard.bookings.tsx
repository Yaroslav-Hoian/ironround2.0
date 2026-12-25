import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { MonthCalendar } from "@/components/app/MonthCalendar";
import { clientNav } from "@/components/app/navigation";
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
import { dayKey, formatDay } from "@/lib/date";
import { byTime } from "@/lib/stats";
import type { Booking, BookingStatus } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/dashboard/bookings")({
  head: () => ({ meta: [{ title: "Мій календар — IRON ROUND" }] }),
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

  const today = dayKey(new Date());
  const [day, setDay] = useState(today);

  const mine = (bookings.data ?? []).filter((b) => b.client_id === userId).sort(byTime);
  const upcoming = mine.filter((b) => b.status === "scheduled" && b.date >= today);
  const chosen = mine.filter((b) => b.date === day);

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

  const row = (b: Booking, withDate: boolean) => (
    <li key={b.id} className="pop-in flex items-center justify-between gap-3 py-4">
      <div>
        <div className="score text-4xl">
          {b.start_time.slice(0, 5)}
          <span className="text-muted-foreground">–{b.end_time.slice(0, 5)}</span>
        </div>
        <div className="mt-1.5 text-sm text-muted-foreground">
          {withDate && `${formatDay(b.date)}, `}
          {b.type === "individual" ? "індивідуальне" : "групове"}
          {b.status !== "scheduled" && `, ${labels[b.status].toLowerCase()}`}
        </div>
      </div>
      {b.status === "scheduled" && b.date >= today && (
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
                {formatDay(b.date)} о {b.start_time.slice(0, 5)}. Цей час звільниться для інших
                клієнтів.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Залишити</AlertDialogCancel>
              <AlertDialogAction onClick={() => cancel(b.id)}>Скасувати запис</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </li>
  );

  return (
    <AppShell
      nav={clientNav}
      title="Календар"
      action={
        <Button className="hidden sm:inline-flex" asChild>
          <Link to="/dashboard/book">Записатись</Link>
        </Button>
      }
    >
      {bookings.isLoading ? (
        <div className="surface h-96 animate-pulse" />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr] lg:gap-5">
          <section className="surface p-4 sm:p-6">
            <MonthCalendar marks={mine} selected={day} onSelect={setDay} />
          </section>
          <div className="space-y-4 lg:space-y-5">
            <section className="surface p-4 sm:p-6">
              <h2 className="text-lg font-bold">{formatDay(day)}</h2>
              {chosen.length ? (
                <ul key={day} className="divide-y divide-border">
                  {chosen.map((b) => row(b, false))}
                </ul>
              ) : (
                <p className="mt-2 text-muted-foreground">Цього дня занять немає.</p>
              )}
              {day >= today && (
                <Button className="mt-4 w-full" size="lg" asChild>
                  <Link to="/dashboard/book" search={{ date: day }}>
                    Записатись на цей день
                  </Link>
                </Button>
              )}
            </section>
            <section className="surface p-4 sm:p-6">
              <h2 className="text-lg font-bold">Найближчі</h2>
              {upcoming.length ? (
                <ul className="divide-y divide-border">{upcoming.map((b) => row(b, true))}</ul>
              ) : (
                <p className="mt-2 text-muted-foreground">Запланованих занять немає.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}

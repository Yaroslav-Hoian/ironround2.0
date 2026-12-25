import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Dumbbell, Flame, Timer } from "lucide-react";
import { AppShell, EmptyState, LoadingBlock, StatCard } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBookings, useSessions } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Мій кабінет — IRON ROUND" }] }),
  component: ClientDashboard,
});

const today = () => new Date().toISOString().slice(0, 10);

function ClientDashboard() {
  const { userId, profile } = useCurrentUser();
  const bookings = useBookings();
  const sessions = useSessions();

  const mine = (bookings.data ?? []).filter((b) => b.client_id === userId);
  const upcoming = mine
    .filter((b) => b.date >= today() && b.status === "scheduled")
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
  const done = (sessions.data ?? []).filter((s) => s.client_id === userId);
  const hours = Math.round(done.reduce((s, x) => s + x.actual_duration, 0) / 3600);

  const streak = (() => {
    const dates = new Set(mine.filter((b) => b.status === "completed").map((b) => b.date));
    let count = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      if (dates.has(d.toISOString().slice(0, 10))) count++;
      else if (count > 0) break;
      d.setDate(d.getDate() - 1);
    }
    return count;
  })();

  return (
    <AppShell
      nav={clientNav}
      title={`Привіт, ${profile?.full_name?.split(" ")[0] || "боєць"}!`}
      action={
        <Button size="sm" asChild>
          <Link to="/dashboard/book">Забронювати</Link>
        </Button>
      }
    >
      {bookings.isLoading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Заплановано" value={upcoming.length} icon={CalendarDays} hint="майбутні заняття" />
            <StatCard label="Проведено" value={done.length} icon={Dumbbell} hint="завершені тренування" />
            <StatCard label="Час тренувань" value={`${hours} год`} icon={Timer} hint="загальний час занять" />
            <StatCard label="Серія тренувань" value={streak} icon={Flame} hint="днів активності поспіль" />
          </div>

          {upcoming[0] ? (
            <div className="surface border-primary/40 p-6">
              <span className="text-xs tracking-wide text-primary uppercase">Наступне тренування</span>
              <div className="text-display mt-3 text-3xl">
                {upcoming[0].date} · {upcoming[0].start_time.slice(0, 5)}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="secondary">
                  {upcoming[0].type === "individual" ? "Індивідуальне" : "Групове"}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  до {upcoming[0].end_time.slice(0, 5)}
                </span>
              </div>
              <Button className="mt-5" asChild>
                <Link to="/dashboard/bookings">Керувати записом</Link>
              </Button>
            </div>
          ) : (
            <EmptyState
              title="Немає запланованих тренувань"
              description="Оберіть зручний час — тренер підтвердить заняття у розкладі."
              action={
                <Button asChild>
                  <Link to="/dashboard/book">Обрати час</Link>
                </Button>
              }
            />
          )}

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">Останні тренування</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/dashboard/progress">Прогрес</Link>
              </Button>
            </div>
            {done.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Історія з'явиться після першого заняття.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {done.slice(0, 5).map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 text-sm"
                  >
                    <span>{s.workout_name}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(s.started_at).toLocaleDateString("uk-UA")} ·{" "}
                      {Math.round(s.actual_duration / 60)} хв
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

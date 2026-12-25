import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, Clock, Dumbbell, Users } from "lucide-react";
import { AppShell, EmptyState, LoadingBlock, StatCard } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBookings, useClients, useManagedClients, useSessions, useWorkouts } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/trainer/")({
  head: () => ({ meta: [{ title: "Кабінет тренера — IRON ROUND" }] }),
  component: TrainerDashboard,
});

const dayNames = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const today = () => new Date().toISOString().slice(0, 10);

function TrainerDashboard() {
  const { userId } = useCurrentUser();
  const bookings = useBookings();
  const clients = useClients();
  const managedClients = useManagedClients(userId ?? undefined);
  const sessions = useSessions();
  const workouts = useWorkouts(userId ?? undefined);

  const loading = bookings.isLoading || clients.isLoading || managedClients.isLoading || sessions.isLoading;
  const all = bookings.data ?? [];
  const todays = all.filter((b) => b.date === today() && b.status !== "cancelled");
  const upcoming = all
    .filter((b) => b.date >= today() && b.status === "scheduled")
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));
  const done = sessions.data ?? [];

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const perDay = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return {
      day: dayNames[d.getDay()],
      count: all.filter((b) => b.date === key && b.status !== "cancelled").length,
    };
  });

  const individual = all.filter((b) => b.type === "individual").length;
  const group = all.filter((b) => b.type === "group").length;
  const typeData = [
    { name: "Індивідуальні", value: individual },
    { name: "Групові", value: group },
  ];

  const avgDuration = done.length
    ? Math.round(done.reduce((s, x) => s + x.actual_duration, 0) / done.length / 60)
    : 0;

  const clientName = (id: string) =>
    clients.data?.find((c) => c.id === id)?.full_name || "Клієнт";

  return (
    <AppShell
      nav={trainerNav}
      title="Огляд"
      action={
        <Button asChild size="sm">
          <Link to="/trainer/workouts/create">+ Тренування</Link>
        </Button>
      }
    >
      {loading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Тренувань сьогодні" value={todays.length} icon={CalendarDays} hint="усі заняття на сьогодні" />
            <StatCard label="Кількість клієнтів" value={(clients.data?.length ?? 0) + (managedClients.data?.length ?? 0)} icon={Users} hint="зареєстровані та додані вручну" />
            <StatCard label="Проведено тренувань" value={done.length} icon={Dumbbell} hint="усі завершені тренування" />
            <StatCard
              label="Середня тривалість"
              value={`${avgDuration} хв`}
              icon={Clock}
              hint="середній час завершеного тренування"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="surface p-5 lg:col-span-2">
              <h2 className="text-sm font-medium">Тренування за останні 7 днів</h2>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                      }}
                    />
                    <Bar dataKey="count" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface p-5">
              <h2 className="text-sm font-medium">Індивідуальні vs групові</h2>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={typeData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>
                      {typeData.map((_, i) => (
                        <Cell key={i} fill={`var(--color-chart-${i + 1})`} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                <span>Індивідуальні: {individual}</span>
                <span>Групові: {group}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Найближчі тренування</h2>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/trainer/schedule">Розклад</Link>
                </Button>
              </div>
              {upcoming.length === 0 ? (
                <p className="mt-6 text-sm text-muted-foreground">Поки що немає запланованих занять.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {upcoming.slice(0, 5).map((b) => (
                    <li
                      key={b.id}
                      className="flex items-center justify-between rounded-lg bg-secondary/60 px-4 py-3"
                    >
                      <div>
                        <div className="text-sm">{clientName(b.client_id ?? "")}</div>
                        <div className="text-xs text-muted-foreground">
                          {b.date} · {b.start_time.slice(0, 5)}
                        </div>
                      </div>
                      <Badge variant="secondary">
                        {b.type === "individual" ? "Індивідуальне" : "Групове"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Динаміка проведених тренувань</h2>
              </div>
              <div className="mt-4 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={perDay.map((d, i) => ({
                      day: d.day,
                      total: perDay.slice(0, i + 1).reduce((s, x) => s + x.count, 0),
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="var(--color-chart-1)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {(workouts.data?.length ?? 0) === 0 && (
            <EmptyState
              title="Ще немає жодного тренування"
              description="Створіть перше тренування з вправами — після цього його можна запускати в один клік."
              action={
                <Button asChild>
                  <Link to="/trainer/workouts/create">Створити тренування</Link>
                </Button>
              }
            />
          )}
        </div>
      )}
    </AppShell>
  );
}

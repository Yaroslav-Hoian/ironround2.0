import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, EmptyState, StatCard } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { useBookings, useSessions } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/dashboard/progress")({
  head: () => ({ meta: [{ title: "Мій прогрес — IRON ROUND" }] }),
  component: ProgressPage,
});

const monthNames = ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер", "Лип", "Сер", "Вер", "Жов", "Лис", "Гру"];

function ProgressPage() {
  const { userId } = useCurrentUser();
  const sessions = useSessions();
  const bookings = useBookings();

  const mine = (sessions.data ?? []).filter((s) => s.client_id === userId);
  const myBookings = (bookings.data ?? []).filter((b) => b.client_id === userId);

  const hours = Math.round(mine.reduce((s, x) => s + x.actual_duration, 0) / 3600);
  const avg = mine.length
    ? Math.round(mine.reduce((s, x) => s + x.actual_duration, 0) / mine.length / 60)
    : 0;
  const attendance = myBookings.length
    ? Math.round((myBookings.filter((b) => b.status === "completed").length / myBookings.length) * 100)
    : 0;

  const perMonth = monthNames.map((m, i) => ({
    month: m,
    minutes: Math.round(
      mine
        .filter((s) => new Date(s.started_at).getMonth() === i)
        .reduce((sum, s) => sum + s.actual_duration, 0) / 60,
    ),
  }));

  return (
    <AppShell nav={clientNav} title="Мій прогрес">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Тренувань" value={mine.length} hint="загальна кількість проведених" />
          <StatCard label="Час тренувань" value={`${hours} год`} hint="загальний час занять" />
          <StatCard label="Середня тривалість" value={`${avg} хв`} hint="середній час одного заняття" />
          <StatCard label="Відвідуваність" value={`${attendance}%`} hint="частка відвіданих записів" />
        </div>

        {mine.length === 0 ? (
          <EmptyState
            title="Даних поки немає"
            description="Після першого проведеного тренування тут з'явиться графік навантаження."
          />
        ) : (
          <>
            <div className="surface p-5">
              <h2 className="text-sm font-medium">Хвилини тренувань по місяцях</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={perMonth}>
                    <defs>
                      <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      stroke="var(--color-chart-1)"
                      strokeWidth={2}
                      fill="url(#progressGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface p-5">
              <h2 className="text-sm font-medium">Історія тренувань</h2>
              <ul className="mt-4 space-y-2">
                {mine.map((s) => (
                  <li key={s.id} className="rounded-lg bg-secondary/50 px-4 py-3">
                    <div className="flex items-center justify-between text-sm">
                      <span>{s.workout_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(s.started_at).toLocaleDateString("uk-UA")} ·{" "}
                        {Math.round(s.actual_duration / 60)} хв
                      </span>
                    </div>
                    {s.notes && <p className="mt-1 text-xs text-muted-foreground">{s.notes}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

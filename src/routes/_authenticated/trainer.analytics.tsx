import { createFileRoute } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, LoadingBlock, StatCard } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { useBookings, useClients, useSessions } from "@/hooks/useData";

export const Route = createFileRoute("/_authenticated/trainer/analytics")({
  head: () => ({ meta: [{ title: "Аналітика — IRON ROUND" }] }),
  component: AnalyticsPage,
});

const monthNames = ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер", "Лип", "Сер", "Вер", "Жов", "Лис", "Гру"];

function AnalyticsPage() {
  const bookings = useBookings();
  const sessions = useSessions();
  const clients = useClients();

  if (bookings.isLoading || sessions.isLoading) {
    return (
      <AppShell nav={trainerNav} title="Аналітика">
        <LoadingBlock />
      </AppShell>
    );
  }

  const all = bookings.data ?? [];
  const done = sessions.data ?? [];

  const perMonth = monthNames.map((m, i) => ({
    month: m,
    total: all.filter((b) => new Date(b.date).getMonth() === i && b.status !== "cancelled").length,
    completed: all.filter((b) => new Date(b.date).getMonth() === i && b.status === "completed").length,
  }));

  const cancelled = all.filter((b) => b.status === "cancelled").length;
  const noShow = all.filter((b) => b.status === "no-show").length;
  const completed = all.filter((b) => b.status === "completed").length;
  const attendance = all.length ? Math.round((completed / all.length) * 100) : 0;

  const totalHours = Math.round(done.reduce((s, x) => s + x.actual_duration, 0) / 3600);

  const statusData = [
    { name: "Проведено", value: completed },
    { name: "Заплановано", value: all.filter((b) => b.status === "scheduled").length },
    { name: "Скасовано", value: cancelled },
    { name: "Неявка", value: noShow },
  ];

  const topClients = (clients.data ?? [])
    .map((c) => ({
      name: (c.full_name || c.email || "Клієнт").split(" ")[0],
      count: all.filter((b) => b.client_id === c.id && b.status === "completed").length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <AppShell nav={trainerNav} title="Аналітика">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Відвідуваність" value={`${attendance}%`} hint="частка проведених записів" />
          <StatCard label="Час тренувань" value={`${totalHours} год`} hint="загальний час завершених занять" />
          <StatCard label="Скасувань" value={cancelled} hint="записи зі статусом «Скасовано»" />
          <StatCard label="Неявок" value={noShow} hint="клієнти, які не прийшли" />
        </div>

        <div className="surface p-5">
          <h2 className="text-sm font-medium">Тренування по місяцях</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={perMonth}>
                <defs>
                  <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis allowDecimals={false} stroke="var(--color-muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  fill="url(#grad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="surface p-5">
            <h2 className="text-sm font-medium">Статуси записів</h2>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={`var(--color-chart-${(i % 5) + 1})`} />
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
          </div>

          <div className="surface p-5">
            <h2 className="text-sm font-medium">Найактивніші клієнти</h2>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topClients} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="var(--color-muted-foreground)" fontSize={12} />
                  <YAxis type="category" dataKey="name" width={80} stroke="var(--color-muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="var(--color-chart-2)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

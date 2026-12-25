import { createFileRoute } from "@tanstack/react-router";
import { AppShell, LoadingBlock, StatStrip } from "@/components/app/AppShell";
import { Panel, RingGauge, RisingBars, useSeen } from "@/components/app/motion";
import { trainerNav } from "@/components/app/navigation";
import { useBookings, useClients, useSessions } from "@/hooks/useData";
import { attendance, bookingsPerMonth, totalMinutes } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/trainer/analytics")({
  head: () => ({ meta: [{ title: "Аналітика — IRON ROUND" }] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const bookings = useBookings();
  const sessions = useSessions();
  const clients = useClients();
  const all = bookings.data ?? [];
  const count = (status: string) => all.filter((b) => b.status === status).length;

  const topClients = (clients.data ?? [])
    .map((c) => ({
      name: c.full_name || c.email || "Клієнт",
      count: all.filter((b) => b.client_id === c.id && b.status === "completed").length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <AppShell nav={trainerNav} title="Аналітика">
      {bookings.isLoading || sessions.isLoading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-4 lg:space-y-5">
          <StatStrip
            stats={[
              { label: "проведено", value: count("completed") },
              {
                label: "у залі загалом",
                value: Math.round(totalMinutes(sessions.data ?? []) / 60),
                unit: "год",
              },
              { label: "скасовано", value: count("cancelled") },
              { label: "не прийшли", value: count("no-show") },
            ]}
          />
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-5">
            <Panel title="Проведені тренування">
              <RisingBars items={bookingsPerMonth(all)} unit="тренувань" />
            </Panel>
            <Panel title="Відвідуваність">
              <div className="mt-5">
                <RingGauge percent={attendance(all)} label="записів відвідано" />
              </div>
            </Panel>
          </div>
          <Panel title="Найактивніші клієнти">
            {topClients.length ? (
              <TopClients list={topClients} />
            ) : (
              <p className="mt-2 text-muted-foreground">
                Список з'явиться після перших проведених занять.
              </p>
            )}
          </Panel>
        </div>
      )}
    </AppShell>
  );
}

function TopClients({ list }: { list: { name: string; count: number }[] }) {
  const [ref, seen] = useSeen<HTMLOListElement>();
  const max = list[0]?.count ?? 1;
  return (
    <ol ref={ref} className="mt-4 space-y-4">
      {list.map((c, i) => (
        <li key={i}>
          <div className="flex justify-between gap-4 font-semibold">
            <span className="truncate">{c.name}</span>
            <span className="tabular-nums">{c.count}</span>
          </div>
          <div className="mt-1.5 h-2 bg-secondary">
            <div
              className="h-full origin-left bg-primary transition-transform duration-700 ease-out motion-reduce:transition-none"
              style={{
                width: `${(c.count / max) * 100}%`,
                transform: seen ? "none" : "scaleX(0)",
                transitionDelay: `${i * 80}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

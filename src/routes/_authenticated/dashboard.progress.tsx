import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, EmptyState, LoadingBlock, StatStrip } from "@/components/app/AppShell";
import { Panel, RingGauge, RisingBars } from "@/components/app/motion";
import { clientNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { useBookings, useSessions } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { attendance, lastMonths, totalMinutes } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/dashboard/progress")({
  head: () => ({ meta: [{ title: "Мій прогрес — IRON ROUND" }] }),
  component: ProgressPage,
});

const MILESTONES = [1, 5, 10, 25, 50, 100];

function ProgressPage() {
  const { userId } = useCurrentUser();
  const sessions = useSessions();
  const bookings = useBookings();

  const mine = (sessions.data ?? []).filter((s) => s.client_id === userId);
  const myBookings = (bookings.data ?? []).filter((b) => b.client_id === userId);
  const minutes = totalMinutes(mine);
  const goal = MILESTONES.find((m) => m > mine.length);

  const perMonth = lastMonths(6).map(({ key, label, current }) => ({
    label,
    value: totalMinutes(mine.filter((s) => s.started_at.startsWith(key))),
    strong: current,
  }));

  return (
    <AppShell nav={clientNav} title="Мій прогрес">
      {sessions.isLoading || bookings.isLoading ? (
        <LoadingBlock />
      ) : mine.length === 0 ? (
        <EmptyState
          title="Перший раунд попереду"
          description="Після першого проведеного тренування тут оживуть графіки."
          action={
            <Button size="lg" asChild>
              <Link to="/dashboard/book">Записатись</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4 lg:space-y-5">
          <StatStrip
            stats={[
              { label: "тренувань проведено", value: mine.length },
              { label: "у залі загалом", value: Math.round(minutes / 60), unit: "год" },
              { label: "середнє заняття", value: Math.round(minutes / mine.length), unit: "хв" },
              goal
                ? { label: `до позначки ${goal}`, value: goal - mine.length }
                : { label: "ти серед ветеранів залу", value: 100, unit: "+" },
            ]}
          />
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-5">
            <Panel title="Хвилини в залі">
              <RisingBars items={perMonth} unit="хвилин" />
            </Panel>
            <Panel title="Відвідуваність">
              <div className="mt-5">
                <RingGauge percent={attendance(myBookings)} label="записів відвідано" />
              </div>
            </Panel>
          </div>
          <Panel title="Історія тренувань">
            <ul className="mt-3 divide-y divide-border">
              {mine.map((s) => (
                <li key={s.id} className="py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-semibold">{s.workout_name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                      {new Date(s.started_at).toLocaleDateString("uk-UA")},{" "}
                      {Math.round(s.actual_duration / 60)} хв
                    </span>
                  </div>
                  {s.notes && <p className="mt-1 text-sm text-muted-foreground">{s.notes}</p>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </AppShell>
  );
}

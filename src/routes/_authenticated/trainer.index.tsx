import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";
import { AppShell, LoadingBlock, StatStrip } from "@/components/app/AppShell";
import { Panel, RisingBars } from "@/components/app/motion";
import { trainerNav } from "@/components/app/navigation";
import { ScheduleDialog } from "@/components/app/ScheduleDialog";
import { SessionCard } from "@/components/app/SessionCard";
import { Button } from "@/components/ui/button";
import { useBookings, useClients, useManagedClients } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { dayKey, formatDay } from "@/lib/date";
import { byTime } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/trainer/")({
  head: () => ({ meta: [{ title: "Кабінет тренера — IRON ROUND" }] }),
  component: TrainerDashboard,
});

function TrainerDashboard() {
  const { userId } = useCurrentUser();
  const bookings = useBookings();
  const clients = useClients();
  const managed = useManagedClients(userId ?? undefined);
  const [planOpen, setPlanOpen] = useState(false);

  const today = dayKey(new Date());
  const active = (bookings.data ?? []).filter((b) => b.status !== "cancelled");
  const todays = active.filter((b) => b.date === today).sort(byTime);
  const later = active.filter((b) => b.date > today && b.status === "scheduled").sort(byTime);
  const nextDay = later[0]?.date;

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const key = dayKey(d);
    return {
      label: i === 0 ? "сьог." : d.toLocaleDateString("uk-UA", { weekday: "short" }),
      value: active.filter((b) => b.date === key).length,
      strong: i === 0,
    };
  });

  return (
    <AppShell
      nav={trainerNav}
      title="Сьогодні"
      action={
        <Button onClick={() => setPlanOpen(true)} disabled={!userId}>
          <Plus /> Заняття
        </Button>
      }
    >
      {bookings.isLoading || clients.isLoading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-4 lg:space-y-5">
          <Panel title={formatDay(today)}>
            {todays.length ? (
              <ul className="mt-1 divide-y divide-border">
                {todays.map((b, i) => (
                  <SessionCard key={b.id} booking={b} delay={i * 70} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">
                Сьогодні занять немає.
                {nextDay && ` Найближче: ${formatDay(nextDay)}.`}
              </p>
            )}
          </Panel>

          <StatStrip
            stats={[
              {
                label: "ще сьогодні",
                value: todays.filter((b) => b.status === "scheduled").length,
              },
              { label: "попереду", value: later.length },
              {
                label: "клієнтів",
                value: (clients.data?.length ?? 0) + (managed.data?.length ?? 0),
              },
              {
                label: "проведено за весь час",
                value: active.filter((b) => b.status === "completed").length,
              },
            ]}
          />

          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
            <Panel title="Завантаження на тиждень">
              <RisingBars items={week} unit="занять" />
            </Panel>
            <Panel
              title={nextDay ? `Далі: ${formatDay(nextDay)}` : "Далі"}
              action={
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/trainer/schedule">
                    Розклад <ArrowRight />
                  </Link>
                </Button>
              }
            >
              {nextDay ? (
                <ul className="mt-1 divide-y divide-border">
                  {later
                    .filter((b) => b.date === nextDay)
                    .map((b) => (
                      <SessionCard key={b.id} booking={b} />
                    ))}
                </ul>
              ) : (
                <p className="mt-2 text-muted-foreground">Нових записів поки немає.</p>
              )}
            </Panel>
          </div>
        </div>
      )}
      {userId && <ScheduleDialog trainerId={userId} open={planOpen} onOpenChange={setPlanOpen} />}
    </AppShell>
  );
}

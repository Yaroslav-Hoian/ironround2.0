import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { MonthCalendar } from "@/components/app/MonthCalendar";
import { Panel } from "@/components/app/motion";
import { trainerNav } from "@/components/app/navigation";
import { ScheduleDialog } from "@/components/app/ScheduleDialog";
import { SessionCard } from "@/components/app/SessionCard";
import { Button } from "@/components/ui/button";
import { useBookings } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { dayKey, formatDay } from "@/lib/date";
import { byTime } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/trainer/schedule")({
  head: () => ({ meta: [{ title: "Розклад — IRON ROUND" }] }),
  component: SchedulePage,
});

function SchedulePage() {
  const [day, setDay] = useState(() => dayKey(new Date()));
  const [planOpen, setPlanOpen] = useState(false);
  const { userId } = useCurrentUser();
  const bookings = useBookings();
  const all = bookings.data ?? [];
  const list = all.filter((b) => b.date === day).sort(byTime);

  return (
    <AppShell
      nav={trainerNav}
      title="Розклад"
      action={
        <Button onClick={() => setPlanOpen(true)} disabled={!userId}>
          <Plus /> Заняття
        </Button>
      }
    >
      {bookings.isLoading ? (
        <div className="surface h-96 animate-pulse" />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2 xl:gap-5">
          <section className="surface p-4 sm:p-6">
            <MonthCalendar marks={all} selected={day} onSelect={setDay} />
          </section>
          <Panel title={formatDay(day)}>
            {list.length ? (
              <ul key={day} className="mt-1 divide-y divide-border">
                {list.map((b, i) => (
                  <SessionCard key={b.id} booking={b} delay={i * 60} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">
                Цього дня занять немає. Обери інший день у календарі або додай заняття.
              </p>
            )}
          </Panel>
        </div>
      )}
      {userId && <ScheduleDialog trainerId={userId} open={planOpen} onOpenChange={setPlanOpen} />}
    </AppShell>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ClipboardList } from "lucide-react";
import { AppShell, LoadingBlock, StatStrip } from "@/components/app/AppShell";
import { DailyFact } from "@/components/app/DailyFact";
import { Panel, RisingBars } from "@/components/app/motion";
import { clientNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { useBookings, useSessions } from "@/hooks/useData";
import { useMyQuestionnaire } from "@/hooks/useQuestionnaire";
import { useCurrentUser } from "@/hooks/useAuth";
import { dayKey, daysUntil, formatDay } from "@/lib/date";
import { isReady } from "@/lib/questionnaire";
import { attendance, bookingsPerMonth, byTime, totalMinutes } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Мій кабінет — IRON ROUND" }] }),
  component: ClientDashboard,
});

function ClientDashboard() {
  const { userId, profile } = useCurrentUser();
  const bookings = useBookings();
  const sessions = useSessions();
  const form = useMyQuestionnaire(userId);

  const mine = (bookings.data ?? []).filter((b) => b.client_id === userId);
  const next = mine
    .filter((b) => b.date >= dayKey(new Date()) && b.status === "scheduled")
    .sort(byTime)[0];
  const done = (sessions.data ?? []).filter((s) => s.client_id === userId);
  const name = profile?.full_name?.split(" ")[0] || "боєць";

  return (
    <AppShell nav={clientNav} title={`Привіт, ${name}!`}>
      {bookings.isLoading || sessions.isLoading ? (
        <LoadingBlock />
      ) : (
        <div className="space-y-4 lg:space-y-5">
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
            <section className="surface flex min-h-64 flex-col justify-between p-5 sm:p-7">
              {next ? (
                <>
                  <div>
                    <h2 className="text-muted-foreground">
                      Наступне тренування {daysUntil(next.date)}
                    </h2>
                    <p className="score pop-in mt-3 text-6xl text-primary sm:text-7xl">
                      {next.start_time.slice(0, 5)}
                    </p>
                    <p className="mt-3 text-lg font-semibold">
                      {formatDay(next.date)},{" "}
                      {next.type === "individual" ? "індивідуальне" : "групове"}
                    </p>
                  </div>
                  <Button variant="secondary" className="mt-6 self-start" asChild>
                    <Link to="/dashboard/bookings">
                      <CalendarDays /> Мої записи
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="text-display text-3xl sm:text-4xl">Ринг чекає</h2>
                    <p className="mt-3 max-w-xs text-muted-foreground">
                      Запланованих тренувань немає. Обери зручний день і час.
                    </p>
                  </div>
                  <Button size="lg" className="mt-6 self-start" asChild>
                    <Link to="/dashboard/book">
                      Записатись <ArrowRight />
                    </Link>
                  </Button>
                </>
              )}
            </section>
            <DailyFact />
          </div>

          {form.isSuccess && !isReady(form.mine?.answers ?? {}) && (
            <Link
              to="/dashboard/questionnaire"
              className="surface flex items-center gap-4 p-5 transition-colors hover:border-primary/60"
            >
              <ClipboardList className="size-7 shrink-0 text-primary" />
              <span className="flex-1">
                <span className="block text-lg font-bold">
                  {form.mine ? "Доповни анкету" : "Заповни анкету"}
                </span>
                <span className="text-sm text-muted-foreground">
                  Дві хвилини, і тренер підготує заняття саме під тебе.
                </span>
              </span>
              <ArrowRight className="size-5 shrink-0" />
            </Link>
          )}

          <StatStrip
            stats={[
              { label: "тренувань проведено", value: done.length },
              { label: "у залі загалом", value: Math.round(totalMinutes(done) / 60), unit: "год" },
              { label: "відвідуваність", value: attendance(mine), unit: "%" },
              {
                label: "попереду",
                value: mine.filter((b) => b.status === "scheduled" && b.date >= dayKey(new Date()))
                  .length,
              },
            ]}
          />

          <Panel
            title="Тренування по місяцях"
            action={
              <Button variant="ghost" size="sm" asChild>
                <Link to="/dashboard/progress">
                  Увесь прогрес <ArrowRight />
                </Link>
              </Button>
            }
          >
            <RisingBars items={bookingsPerMonth(mine)} unit="тренувань" />
          </Panel>
        </div>
      )}
    </AppShell>
  );
}

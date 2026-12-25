import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBookings, useClients, useManagedClients, useWorkouts } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { ScheduleDialog } from "@/components/app/ScheduleDialog";
import { telHref } from "@/lib/phone";
import { setBookingStatus, setBookingWorkout } from "@/services/api";
import { workoutTypeLabels, type Booking, type BookingStatus } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/trainer/schedule")({
  head: () => ({ meta: [{ title: "Розклад — IRON ROUND" }] }),
  component: SchedulePage,
});

type View = "day" | "week" | "month";

const statusLabels: Record<BookingStatus, string> = {
  scheduled: "Заплановано",
  completed: "Проведено",
  cancelled: "Скасовано",
  "no-show": "Не прийшов",
};

const statusStyle: Record<BookingStatus, string> = {
  scheduled: "bg-primary/15 text-primary",
  completed: "bg-[oklch(0.7_0.15_155/0.15)] text-[oklch(0.75_0.15_155)]",
  cancelled: "bg-destructive/15 text-destructive",
  "no-show": "bg-secondary text-muted-foreground",
};

function SchedulePage() {
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(new Date());
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [planOpen, setPlanOpen] = useState(false);
  const { userId } = useCurrentUser();
  const bookings = useBookings();
  const clients = useClients();
  const managed = useManagedClients(userId ?? undefined);
  const workouts = useWorkouts();
  const queryClient = useQueryClient();

  const range = useMemo(() => {
    const start = new Date(anchor);
    const end = new Date(anchor);
    if (view === "day") {
      // same day
    } else if (view === "week") {
      const diff = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - diff);
      end.setTime(start.getTime());
      end.setDate(start.getDate() + 6);
    } else {
      start.setDate(1);
      end.setMonth(start.getMonth() + 1, 0);
    }
    return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
  }, [anchor, view]);

  const items = (bookings.data ?? [])
    .filter((b) => b.date >= range.start && b.date <= range.end)
    .filter((b) => statusFilter === "all" || b.status === statusFilter)
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time));

  const grouped = items.reduce<Record<string, Booking[]>>((acc, b) => {
    (acc[b.date] ??= []).push(b);
    return acc;
  }, {});

  const participant = (b: Booking) => {
    if (b.managed_client_id) {
      const m = managed.data?.find((c) => c.id === b.managed_client_id);
      return { name: m?.full_name || "Клієнт", phone: b.client_phone || m?.phone || "" };
    }
    const c = clients.data?.find((x) => x.id === b.client_id);
    return { name: c?.full_name || c?.email || "Клієнт", phone: b.client_phone || c?.phone || "" };
  };

  const changeStatus = async (id: string, status: BookingStatus) => {
    try {
      await setBookingStatus(id, status);
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Статус оновлено");
    } catch {
      toast.error("Не вдалося оновити статус");
    }
  };

  const changeWorkout = async (id: string, workoutId: string) => {
    try {
      await setBookingWorkout(id, workoutId === "none" ? null : workoutId);
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Тренування призначено");
    } catch {
      toast.error("Не вдалося призначити тренування");
    }
  };

  const shift = (dir: number) => {
    const next = new Date(anchor);
    if (view === "day") next.setDate(next.getDate() + dir);
    else if (view === "week") next.setDate(next.getDate() + 7 * dir);
    else next.setMonth(next.getMonth() + dir);
    setAnchor(next);
  };

  return (
    <AppShell nav={trainerNav} title="Розклад">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="day">День</TabsTrigger>
            <TabsTrigger value="week">Тиждень</TabsTrigger>
            <TabsTrigger value="month">Місяць</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => shift(-1)}>
            Назад
          </Button>
          <span className="text-sm text-muted-foreground">
            {range.start} — {range.end}
          </span>
          <Button variant="secondary" size="sm" onClick={() => shift(1)}>
            Вперед
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as BookingStatus | "all")}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Статус" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Усі статуси</SelectItem>
            {(Object.keys(statusLabels) as BookingStatus[]).map((s) => (
              <SelectItem key={s} value={s}>
                {statusLabels[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setPlanOpen(true)} disabled={!userId}>
          Запланувати тренування
        </Button>
      </div>

      {userId && (
        <ScheduleDialog trainerId={userId} open={planOpen} onOpenChange={setPlanOpen} />
      )}

      <div className="mt-6 space-y-5">
        {bookings.isLoading ? (
          <div className="surface h-48 animate-pulse" />
        ) : items.length === 0 ? (
          <EmptyState
            title="У цьому періоді немає занять"
            description="Щойно клієнт забронює тренування, воно з'явиться тут."
          />
        ) : (
          Object.entries(grouped).map(([date, list]) => (
            <div key={date} className="surface p-5">
              <h2 className="text-sm font-medium">{date}</h2>
              <ul className="mt-3 space-y-2">
                {list.map((b) => (
                  <li
                    key={b.id}
                    className="flex flex-col gap-3 rounded-lg bg-secondary/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="text-sm">
                        {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)} · {participant(b).name}
                      </div>
                      {participant(b).phone && (
                        <a
                          href={telHref(participant(b).phone)}
                          className="mt-1 inline-block text-xs text-primary hover:underline"
                        >
                          {participant(b).phone}
                        </a>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{workoutTypeLabels[b.type]}</Badge>
                        {b.group_id && <Badge variant="secondary">Група</Badge>}
                        <span className={`rounded-full px-2 py-0.5 text-xs ${statusStyle[b.status]}`}>
                          {statusLabels[b.status]}
                        </span>
                      </div>
                      {(b.boxing_level || b.fitness_level) && (
                        <div className="mt-1 text-xs text-muted-foreground">
                          Бокс: {b.boxing_level ?? "—"}/10 · Фізична форма: {b.fitness_level ?? "—"}/10
                        </div>
                      )}
                      {b.comment && (
                        <div className="mt-1 text-xs text-muted-foreground">{b.comment}</div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Select
                        value={b.workout_id ?? "none"}
                        onValueChange={(v) => changeWorkout(b.id, v)}
                      >
                        <SelectTrigger className="w-full sm:w-56">
                          <SelectValue placeholder="Обрати тренування" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Без тренування</SelectItem>
                          {(workouts.data ?? []).map((w) => (
                            <SelectItem key={w.id} value={w.id}>
                              {w.name} · {w.duration_min} хв
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={b.status} onValueChange={(v) => changeStatus(b.id, v as BookingStatus)}>
                        <SelectTrigger className="w-full sm:w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(statusLabels) as BookingStatus[]).map((s) => (
                            <SelectItem key={s} value={s}>
                              {statusLabels[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {b.workout_id && (
                        <Button asChild size="sm">
                          <Link
                            to="/workout/$id/active"
                            params={{ id: b.workout_id }}
                            search={{ booking: b.id, ...(b.client_id ? { client: b.client_id } : {}) }}
                          >
                            Почати
                          </Link>
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}

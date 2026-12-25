import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell, EmptyState, StatCard } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useBookings, useClients, useSessions } from "@/hooks/useData";
import { removeClientFromTrainer } from "@/services/api";
import { telHref } from "@/lib/phone";

export const Route = createFileRoute("/_authenticated/trainer/clients/$id")({
  head: () => ({ meta: [{ title: "Профіль клієнта — IRON ROUND" }] }),
  component: ClientPage,
});

const monthNames = ["Січ", "Лют", "Бер", "Кві", "Тра", "Чер", "Лип", "Сер", "Вер", "Жов", "Лис", "Гру"];

function ClientPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const clients = useClients();
  const bookings = useBookings();
  const sessions = useSessions();

  const client = clients.data?.find((c) => c.id === id);
  const list = (bookings.data ?? [])
    .filter((b) => b.client_id === id)
    .sort((a, b) => (b.date + b.start_time).localeCompare(a.date + a.start_time));
  const clientSessions = (sessions.data ?? []).filter((s) => s.client_id === id);

  const completed = list.filter((b) => b.status === "completed");
  const next = list
    .filter((b) => b.status === "scheduled")
    .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time))[0];
  const avg = clientSessions.length
    ? Math.round(clientSessions.reduce((s, x) => s + x.actual_duration, 0) / clientSessions.length / 60)
    : 0;

  const perMonth = monthNames.map((m, i) => ({
    month: m,
    count: list.filter((b) => new Date(b.date).getMonth() === i && b.status !== "cancelled").length,
  }));

  if (clients.isLoading) return <AppShell nav={trainerNav} title="Клієнт"><div className="surface h-64 animate-pulse" /></AppShell>;

  if (!client)
    return (
      <AppShell nav={trainerNav} title="Клієнт">
        <EmptyState
          title="Клієнта не знайдено"
          description="Можливо, обліковий запис було видалено."
          action={
            <Button asChild>
              <Link to="/trainer/clients">До списку клієнтів</Link>
            </Button>
          }
        />
      </AppShell>
    );

  const remove = async () => {
    try {
      await removeClientFromTrainer(id);
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Клієнта видалено з вашого списку");
      navigate({ to: "/trainer/clients" });
    } catch {
      toast.error("Не вдалося видалити клієнта");
    } finally {
      setConfirmOpen(false);
    }
  };

  return (
    <AppShell
      nav={trainerNav}
      title={client.full_name || client.email}
      action={
        <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(true)}>
          Видалити клієнта
        </Button>
      }
    >
      <div className="space-y-6">
        {client.phone && (
          <a href={telHref(client.phone)} className="text-sm text-primary hover:underline">
            {client.phone}
          </a>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Усього записів" value={list.length} />
          <StatCard label="Проведено" value={completed.length} />
          <StatCard label="Середня тривалість" value={`${avg} хв`} />
          <StatCard
            label="Наступне тренування"
            value={next ? next.date : "—"}
            hint={next ? next.start_time.slice(0, 5) : "не заплановано"}
          />
        </div>

        <div className="surface p-5">
          <h2 className="text-sm font-medium">Активність по місяцях</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perMonth}>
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
                <Bar dataKey="count" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface p-5">
          <h2 className="text-sm font-medium">Історія тренувань</h2>
          {list.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Записів поки немає.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {list.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 text-sm"
                >
                  <span>
                    {b.date} · {b.start_time.slice(0, 5)}
                  </span>
                  <Badge variant="secondary">
                    {b.type === "individual" ? "Індивідуальне" : "Групове"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface p-5">
          <h2 className="text-sm font-medium">Нотатки після тренувань</h2>
          {clientSessions.filter((s) => s.notes).length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Нотаток ще немає.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {clientSessions
                .filter((s) => s.notes)
                .map((s) => (
                  <li key={s.id} className="rounded-lg bg-secondary/50 px-4 py-3 text-sm">
                    <div className="text-xs text-muted-foreground">
                      {new Date(s.started_at).toLocaleDateString("uk-UA")} · {s.workout_name}
                    </div>
                    <p className="mt-1">{s.notes}</p>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Видалити клієнта?</AlertDialogTitle>
          <AlertDialogHeader>
            <AlertDialogDescription>
              Буде видалено лише записи цього клієнта у вашому розкладі. Його обліковий запис і дані
              інших клієнтів залишаться недоторканими.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={remove}>Видалити</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

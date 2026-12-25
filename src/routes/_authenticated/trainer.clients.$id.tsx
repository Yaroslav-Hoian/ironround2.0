import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import { AppShell, EmptyState, StatStrip } from "@/components/app/AppShell";
import { Panel, RisingBars } from "@/components/app/motion";
import { QuestionnaireView } from "@/components/app/QuestionnaireView";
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
import { useQuestionnaires } from "@/hooks/useQuestionnaire";
import { removeClientFromTrainer } from "@/services/api";
import { formatDay } from "@/lib/date";
import { formatPhone, telHref } from "@/lib/phone";
import { attendance, bookingsPerMonth, byTime } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/trainer/clients/$id")({
  head: () => ({ meta: [{ title: "Профіль клієнта — IRON ROUND" }] }),
  component: ClientPage,
});

function ClientPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const clients = useClients();
  const bookings = useBookings();
  const sessions = useSessions();
  const questionnaires = useQuestionnaires();

  const client = clients.data?.find((c) => c.id === id);
  const list = (bookings.data ?? [])
    .filter((b) => b.client_id === id)
    .sort((a, b) => (b.date + b.start_time).localeCompare(a.date + a.start_time));
  const clientSessions = (sessions.data ?? []).filter((s) => s.client_id === id);

  const completed = list.filter((b) => b.status === "completed");
  const next = list.filter((b) => b.status === "scheduled").sort(byTime)[0];
  const avg = clientSessions.length
    ? Math.round(
        clientSessions.reduce((s, x) => s + x.actual_duration, 0) / clientSessions.length / 60,
      )
    : 0;

  if (clients.isLoading)
    return (
      <AppShell nav={trainerNav} title="Клієнт">
        <div className="surface h-64 animate-pulse" />
      </AppShell>
    );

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
        <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
          Видалити
        </Button>
      }
    >
      <div className="space-y-4 lg:space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          {client.phone && (
            <Button asChild>
              <a href={telHref(client.phone)}>
                <Phone /> {formatPhone(client.phone)}
              </a>
            </Button>
          )}
          <span className="text-muted-foreground">
            {next
              ? `Наступне: ${formatDay(next.date)}, ${next.start_time.slice(0, 5)}`
              : "Нових занять не заплановано"}
          </span>
        </div>
        {questionnaires.isSuccess && (
          <QuestionnaireView data={questionnaires.data.find((row) => row.client_id === id)} />
        )}
        <StatStrip
          stats={[
            { label: "проведено", value: completed.length },
            { label: "усього записів", value: list.length },
            { label: "відвідуваність", value: attendance(list), unit: "%" },
            { label: "середнє заняття", value: avg, unit: "хв" },
          ]}
        />
        <Panel title="Тренування по місяцях">
          <RisingBars items={bookingsPerMonth(list)} unit="тренувань" />
        </Panel>

        <div className="surface p-5">
          <h2 className="text-lg font-bold">Історія тренувань</h2>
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
                    {formatDay(b.date)}, {b.start_time.slice(0, 5)}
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
          <h2 className="text-lg font-bold">Нотатки після тренувань</h2>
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
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={remove}
            >
              Видалити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

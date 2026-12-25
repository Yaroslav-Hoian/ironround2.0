import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ClipboardList,
  Ellipsis,
  Phone,
  Play,
  RotateCcw,
  TriangleAlert,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentUser } from "@/hooks/useAuth";
import { useClients, useManagedClients, useWorkouts } from "@/hooks/useData";
import { useQuestionnaires } from "@/hooks/useQuestionnaire";
import { healthWarning } from "@/lib/questionnaire";
import { telHref } from "@/lib/phone";
import type { Booking, BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { setBookingStatus, setBookingWorkout } from "@/services/api";

const statusText: Record<BookingStatus, string> = {
  scheduled: "Заплановано",
  completed: "Проведено",
  cancelled: "Скасовано",
  "no-show": "Не прийшов",
};

/** One booking for the trainer: who, when, and the one or two things to do about it. */
export function SessionCard({ booking: b, delay = 0 }: { booking: Booking; delay?: number }) {
  const { userId } = useCurrentUser();
  const clients = useClients();
  const managed = useManagedClients(userId ?? undefined);
  const workouts = useWorkouts();
  const questionnaires = useQuestionnaires();
  const queryClient = useQueryClient();

  const person = b.managed_client_id
    ? managed.data?.find((c) => c.id === b.managed_client_id)
    : clients.data?.find((c) => c.id === b.client_id);
  const phone = b.client_phone || person?.phone || "";
  const workout = workouts.data?.find((w) => w.id === b.workout_id);
  const warning = healthWarning(
    questionnaires.data?.find((row) => row.client_id === b.client_id)?.answers,
  );
  const planned = b.status === "scheduled";

  const run = async (work: () => Promise<void>, done: string) => {
    try {
      await work();
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success(done);
    } catch {
      toast.error("Не вдалося зберегти зміну");
    }
  };
  const mark = (status: BookingStatus) =>
    run(() => setBookingStatus(b.id, status), `Статус: ${statusText[status].toLowerCase()}`);

  return (
    <li
      className="pop-in grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 py-4 sm:gap-x-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={cn("score text-2xl sm:text-3xl", !planned && "text-muted-foreground")}>
        {b.start_time.slice(0, 5)}
      </div>
      <div className="min-w-0">
        <div className="truncate text-lg font-bold">{person?.full_name || "Клієнт"}</div>
        <div className="text-sm text-muted-foreground">
          {b.type === "individual" ? "Індивідуальне" : "Групове"}
          {workout && `, ${workout.name}`}
          {(b.boxing_level || b.fitness_level) &&
            `, бокс ${b.boxing_level ?? "?"}/10, форма ${b.fitness_level ?? "?"}/10`}
        </div>
        {b.comment && <div className="mt-0.5 text-sm">{b.comment}</div>}
        {planned && warning && (
          <div className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-warning">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {warning}
          </div>
        )}
        {!planned && (
          <div
            className={cn(
              "mt-1 text-sm font-semibold",
              b.status === "completed" ? "text-success" : "text-destructive",
            )}
          >
            {statusText[b.status]}
          </div>
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Інші дії">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-96 w-60 overflow-y-auto">
          {phone && (
            <DropdownMenuItem className="h-10" asChild>
              <a href={telHref(phone)}>
                <Phone /> {phone}
              </a>
            </DropdownMenuItem>
          )}
          {b.client_id && (
            <DropdownMenuItem className="h-10" asChild>
              <Link to="/trainer/clients/$id" params={{ id: b.client_id }}>
                <ClipboardList /> Анкета й історія
              </Link>
            </DropdownMenuItem>
          )}
          {planned ? (
            <DropdownMenuItem className="h-10" onClick={() => mark("cancelled")}>
              <X /> Скасувати заняття
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem className="h-10" onClick={() => mark("scheduled")}>
              <RotateCcw /> Повернути в розклад
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Програма заняття</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={b.workout_id ?? "none"}
            onValueChange={(id) =>
              run(
                () => setBookingWorkout(b.id, id === "none" ? null : id),
                id === "none" ? "Програму знято" : "Програму призначено",
              )
            }
          >
            <DropdownMenuRadioItem value="none">Без програми</DropdownMenuRadioItem>
            {(workouts.data ?? []).map((w) => (
              <DropdownMenuRadioItem key={w.id} value={w.id}>
                {w.name}, {w.duration_min} хв
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {planned && (
        <div className="col-span-3 flex flex-wrap gap-2">
          {b.workout_id && (
            <Button className="flex-1 sm:flex-none" asChild>
              <Link
                to="/workout/$id/active"
                params={{ id: b.workout_id }}
                search={{ booking: b.id, ...(b.client_id ? { client: b.client_id } : {}) }}
              >
                <Play /> Почати
              </Link>
            </Button>
          )}
          <Button
            variant="secondary"
            className="flex-1 sm:flex-none"
            onClick={() => mark("completed")}
          >
            <Check /> Проведено
          </Button>
          <Button
            variant="secondary"
            className="flex-1 sm:flex-none"
            onClick={() => mark("no-show")}
          >
            <UserX /> Не прийшов
          </Button>
        </div>
      )}
    </li>
  );
}

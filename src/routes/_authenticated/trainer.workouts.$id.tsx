import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Play } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { WorkoutForm } from "@/components/app/WorkoutForm";
import { Button } from "@/components/ui/button";
import { useWorkout } from "@/hooks/useData";
import { updateWorkout, type WorkoutInput } from "@/services/api";

export const Route = createFileRoute("/_authenticated/trainer/workouts/$id")({
  head: () => ({ meta: [{ title: "Редагування тренування — IRON ROUND" }] }),
  component: EditWorkoutPage,
});

function EditWorkoutPage() {
  const { id } = Route.useParams();
  const { data, isLoading } = useWorkout(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  const submit = async (input: WorkoutInput) => {
    setPending(true);
    try {
      await updateWorkout(id, input);
      await queryClient.invalidateQueries({ queryKey: ["workouts"] });
      await queryClient.invalidateQueries({ queryKey: ["workout", id] });
      toast.success("Зміни збережено");
      navigate({ to: "/trainer/workouts" });
    } catch {
      toast.error("Не вдалося зберегти зміни");
    } finally {
      setPending(false);
    }
  };

  return (
    <AppShell
      nav={trainerNav}
      title={data?.name ?? "Тренування"}
      action={
        data && (
          <Button size="sm" asChild>
            <Link to="/workout/$id/active" params={{ id }}>
              <Play className="mr-1 size-3.5" /> Почати
            </Link>
          </Button>
        )
      }
    >
      {isLoading ? (
        <div className="surface h-64 animate-pulse" />
      ) : !data ? (
        <EmptyState
          title="Тренування не знайдено"
          description="Можливо, його було видалено."
          action={
            <Button asChild>
              <Link to="/trainer/workouts">До списку тренувань</Link>
            </Button>
          }
        />
      ) : (
        <WorkoutForm
          workout={data}
          onSubmit={submit}
          pending={pending}
          submitLabel="Зберегти зміни"
        />
      )}
    </AppShell>
  );
}

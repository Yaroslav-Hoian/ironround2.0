import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { WorkoutForm } from "@/components/app/WorkoutForm";
import { createWorkout, type WorkoutInput } from "@/services/api";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/trainer/workouts/create")({
  head: () => ({ meta: [{ title: "Нове тренування — IRON ROUND" }] }),
  component: CreateWorkoutPage,
});

function CreateWorkoutPage() {
  const { userId } = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const submit = async (input: WorkoutInput) => {
    if (!userId) return;
    setPending(true);
    try {
      await createWorkout(userId, input);
      await queryClient.invalidateQueries({ queryKey: ["workouts"] });
      toast.success("Тренування створено");
      navigate({ to: "/trainer/workouts" });
    } catch {
      toast.error("Не вдалося зберегти тренування");
    } finally {
      setPending(false);
    }
  };

  return (
    <AppShell nav={trainerNav} title="Нове тренування">
      <WorkoutForm onSubmit={submit} pending={pending} submitLabel="Створити тренування" />
    </AppShell>
  );
}

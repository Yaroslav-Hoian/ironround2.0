import { createFileRoute, Link } from "@tanstack/react-router";
import { ActiveWorkout } from "@/components/app/ActiveWorkout";
import { Button } from "@/components/ui/button";
import { useWorkout } from "@/hooks/useData";

export const Route = createFileRoute("/_authenticated/workout/$id/active")({
  head: () => ({ meta: [{ title: "Тренування в процесі — IRON ROUND" }] }),
  validateSearch: (
    search: Record<string, unknown>,
  ): { booking?: string; client?: string } => ({
    ...(typeof search['booking'] === "string" ? { booking: search['booking'] } : {}),
    ...(typeof search['client'] === "string" ? { client: search['client'] } : {}),
  }),
  component: ActiveWorkoutPage,
});

function ActiveWorkoutPage() {
  const { id } = Route.useParams();
  const { booking, client } = Route.useSearch();
  const { data, isLoading } = useWorkout(id);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-40 animate-pulse rounded-full bg-secondary" />
      </div>
    );
  }

  if (!data || data.exercises.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
        <h1 className="text-xl font-semibold">Тренування недоступне</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Його або видалено, або в ньому ще немає вправ.
        </p>
        <Button asChild>
          <Link to="/trainer/workouts">До списку тренувань</Link>
        </Button>
      </div>
    );
  }

  return <ActiveWorkout workout={data} bookingId={booking} clientId={client} />;
}

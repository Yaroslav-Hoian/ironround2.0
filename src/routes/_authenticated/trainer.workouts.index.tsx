import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Clock, ListOrdered, Play, Trash2 } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { LibraryTabs } from "@/components/app/LibraryTabs";
import { trainerNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useWorkouts } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { deleteWorkout } from "@/services/api";

export const Route = createFileRoute("/_authenticated/trainer/workouts/")({
  head: () => ({ meta: [{ title: "Тренування — IRON ROUND" }] }),
  component: WorkoutsPage,
});

function WorkoutsPage() {
  const { userId } = useCurrentUser();
  const { data, isLoading } = useWorkouts(userId ?? undefined);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const remove = async (id: string) => {
    try {
      await deleteWorkout(id);
      await queryClient.invalidateQueries({ queryKey: ["workouts"] });
      toast.success("Тренування видалено");
    } catch {
      toast.error("Не вдалося видалити тренування");
    }
  };

  return (
    <AppShell
      nav={trainerNav}
      title="Програми"
      action={
        <Button size="sm" asChild>
          <Link to="/trainer/workouts/create">Створити</Link>
        </Button>
      }
    >
      <LibraryTabs />
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="surface h-40 animate-pulse" />
          ))}
        </div>
      ) : (data?.length ?? 0) === 0 ? (
        <EmptyState
          title="Список тренувань порожній"
          description="Створіть тренування, додайте вправи й тривалість — далі його можна запускати з таймером."
          action={
            <Button asChild>
              <Link to="/trainer/workouts/create">Створити тренування</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data!.map((w) => (
            <div
              key={w.id}
              className="surface flex flex-col p-5 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl leading-tight font-bold">{w.name}</h2>
                <Badge variant={w.type === "individual" ? "default" : "secondary"}>
                  {w.type === "individual" ? "Індивідуальне" : "Групове"}
                </Badge>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {w.description || "Без опису"}
              </p>
              <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="size-3.5" /> {w.duration_min} хв
                </span>
                <span className="flex items-center gap-1">
                  <ListOrdered className="size-3.5" /> {w.exercises.length} вправ
                </span>
              </div>
              <div className="mt-5 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate({ to: "/workout/$id/active", params: { id: w.id } })}
                >
                  <Play className="mr-1 size-3.5" /> Почати
                </Button>
                <Button size="sm" variant="secondary" asChild>
                  <Link to="/trainer/workouts/$id" params={{ id: w.id }}>
                    Редагувати
                  </Link>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label="Видалити">
                      <Trash2 className="size-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Видалити тренування?</AlertDialogTitle>
                      <AlertDialogDescription>
                        «{w.name}» буде видалено назавжди. Проведені сесії залишаться в історії.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Скасувати</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => remove(w.id)}
                      >
                        Видалити
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

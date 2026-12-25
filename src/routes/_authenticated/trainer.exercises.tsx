import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { LibraryTabs } from "@/components/app/LibraryTabs";
import { trainerNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLibraryExercises } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { createLibraryExercise, deleteLibraryExercise } from "@/services/api";
import {
  formatClock,
  sectionLabels,
  workoutTypeLabels,
  type ExerciseSection,
  type WorkoutType,
} from "@/lib/types";

export const Route = createFileRoute("/_authenticated/trainer/exercises")({
  head: () => ({ meta: [{ title: "Створити вправу — IRON ROUND" }] }),
  component: ExercisesPage,
});

function ExercisesPage() {
  const { userId } = useCurrentUser();
  const queryClient = useQueryClient();
  const { data, isLoading } = useLibraryExercises(userId ?? undefined);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [minutes, setMinutes] = useState(3);
  const [seconds, setSeconds] = useState(0);
  const [type, setType] = useState<WorkoutType>("individual");
  const [section, setSection] = useState<ExerciseSection>("warmup");
  const [pending, setPending] = useState(false);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (name.trim().length < 2) {
      toast.error("Вкажіть назву вправи");
      return;
    }
    const duration = minutes * 60 + seconds;
    if (duration <= 0) {
      toast.error("Вкажіть час виконання вправи");
      return;
    }
    setPending(true);
    try {
      await createLibraryExercise(userId, {
        name: name.trim(),
        description,
        duration,
        type,
        section,
      });
      await queryClient.invalidateQueries({ queryKey: ["library-exercises"] });
      toast.success("Вправу створено");
      setName("");
      setDescription("");
      setMinutes(3);
      setSeconds(0);
    } catch {
      toast.error("Не вдалося зберегти вправу");
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await deleteLibraryExercise(toDelete.id);
      await queryClient.invalidateQueries({ queryKey: ["library-exercises"] });
      toast.success("Вправу видалено");
    } catch {
      toast.error("Не вдалося видалити вправу");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <AppShell nav={trainerNav} title="Програми">
      <LibraryTabs />
      <form onSubmit={submit} className="surface grid gap-4 p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Label htmlFor="ex-name">Назва вправи</Label>
          <Input
            id="ex-name"
            className="mt-1.5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Робота на лапах"
          />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="ex-desc">Опис вправи</Label>
          <Textarea
            id="ex-desc"
            rows={3}
            className="mt-1.5"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Що робимо, на що звертаємо увагу"
          />
        </div>
        <div>
          <Label>Час виконання</Label>
          <div className="mt-1.5 flex items-center gap-2">
            <Input
              type="number"
              min={0}
              aria-label="Хвилини"
              value={minutes}
              onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))}
            />
            <span className="text-sm text-muted-foreground">хв</span>
            <Input
              type="number"
              min={0}
              max={59}
              aria-label="Секунди"
              value={seconds}
              onChange={(e) => setSeconds(Math.min(59, Math.max(0, Number(e.target.value) || 0)))}
            />
            <span className="text-sm text-muted-foreground">сек</span>
          </div>
        </div>
        <div>
          <Label>Тип</Label>
          <Select value={type} onValueChange={(v) => setType(v as WorkoutType)}>
            <SelectTrigger className="mt-1.5 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(workoutTypeLabels) as WorkoutType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {workoutTypeLabels[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Розділ</Label>
          <Select value={section} onValueChange={(v) => setSection(v as ExerciseSection)}>
            <SelectTrigger className="mt-1.5 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(sectionLabels) as ExerciseSection[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {sectionLabels[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end md:col-span-2">
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending && <Loader2 className="mr-2 size-4 animate-spin" />} Зберегти вправу
          </Button>
        </div>
      </form>

      <div className="surface mt-6 p-5">
        <h2 className="text-lg font-bold">Мої вправи</h2>
        {isLoading ? (
          <div className="mt-4 h-24 animate-pulse rounded-lg bg-secondary" />
        ) : (data?.length ?? 0) === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Поки немає жодної вправи — створіть першу у формі вище.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {data!.map((ex) => (
              <li
                key={ex.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-secondary/50 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm">{ex.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{formatClock(ex.duration)}</Badge>
                    <span>{sectionLabels[ex.section]}</span>
                    <span>· {workoutTypeLabels[ex.type]}</span>
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="destructive"
                  aria-label="Видалити вправу"
                  onClick={() => setToDelete({ id: ex.id, name: ex.name })}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Видалити вправу «{toDelete?.name}»?</AlertDialogTitle>
            <AlertDialogDescription>Цю дію не можна буде скасувати.</AlertDialogDescription>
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

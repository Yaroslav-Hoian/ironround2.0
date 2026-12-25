import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLibraryExercises } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import {
  formatClock,
  sectionLabels,
  workoutTypeLabels,
  type Exercise,
  type ExerciseSection,
  type LibraryExercise,
  type Workout,
  type WorkoutType,
} from "@/lib/types";
import type { WorkoutInput } from "@/services/api";
import { generateId } from "@/lib/utils";

const totalSeconds = (exercises: Exercise[], rest: number) =>
  exercises.reduce((s, e) => s + e.duration, 0) + Math.max(0, exercises.length - 1) * rest;

export function WorkoutForm({
  workout,
  onSubmit,
  pending,
  submitLabel,
}: {
  workout?: Workout;
  onSubmit: (input: WorkoutInput) => void | Promise<void>;
  pending?: boolean;
  submitLabel: string;
}) {
  const { userId } = useCurrentUser();
  const library = useLibraryExercises(userId ?? undefined);

  const [name, setName] = useState(workout?.name ?? "");
  const [type, setType] = useState<WorkoutType>(workout?.type ?? "individual");
  const [description, setDescription] = useState(workout?.description ?? "");
  const [rest, setRest] = useState<number>(workout?.rest_sec ?? 60);
  const [exercises, setExercises] = useState<Exercise[]>(workout?.exercises ?? []);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<WorkoutType | "all">("all");

  const work = exercises.reduce((s, e) => s + e.duration, 0);
  const total = totalSeconds(exercises, rest);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (library.data ?? []).filter((e) => {
      const typeOk =
        filter === "all" || e.type === "both" || filter === "both" || e.type === filter;
      return typeOk && (!q || e.name.toLowerCase().includes(q));
    });
  }, [library.data, search, filter]);

  const addFromLibrary = (item: LibraryExercise) => {
    setExercises((list) => [
      ...list,
      {
        id: generateId(),
        library_id: item.id,
        name: item.name,
        description: item.description,
        duration: item.duration,
        reps: 0,
        sets: 0,
        rest,
        media: "",
        notes: "",
        section: item.section as ExerciseSection,
      },
    ]);
  };

  const move = (index: number, dir: -1 | 1) =>
    setExercises((list) => {
      const next = [...list];
      const target = index + dir;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });

  const duplicate = (index: number) =>
    setExercises((list) => {
      const copy = { ...list[index]!, id: generateId(), };
      return [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
    });

  const remove = (index: number) => setExercises((list) => list.filter((_, i) => i !== index));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Вкажіть назву тренування");
    if (exercises.length === 0) return setError("Додайте хоча б одну вправу");
    setError(null);
    void onSubmit({
      name: name.trim(),
      type,
      description,
      rest_sec: rest,
      duration_min: Math.round(total / 60),
      exercises: exercises.map((ex) => ({ ...ex, rest })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="surface grid gap-4 p-5 md:grid-cols-2">
        <div>
          <Label htmlFor="name">Назва тренування</Label>
          <Input
            id="name"
            className="mt-1.5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Boxing Beginner #1"
          />
        </div>
        <div>
          <Label>Тип тренування</Label>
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
        <div className="md:col-span-2">
          <Label htmlFor="description">Опис</Label>
          <Textarea
            id="description"
            className="mt-1.5"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Для кого це тренування і яка мета заняття"
          />
        </div>
        <div>
          <Label htmlFor="rest">Перерва між вправами (секунд)</Label>
          <Input
            id="rest"
            type="number"
            min={0}
            className="mt-1.5"
            value={rest}
            onChange={(e) => setRest(Math.max(0, Number(e.target.value) || 0))}
          />
        </div>
        <div className="flex items-end">
          <div className="text-sm text-muted-foreground">
            Час вправ: <b className="text-foreground">{formatClock(work)}</b> · загальний час із
            перервами: <b className="text-foreground">{formatClock(total)}</b>
          </div>
        </div>
      </div>

      <div className="surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Вправи тренування</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Порядок можна змінювати стрілками, вправи — дублювати або видаляти.
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="sm">
                <Plus className="mr-1 size-4" /> Додати вправу
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-hidden">
              <DialogHeader>
                <DialogTitle>Мої вправи</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Пошук вправи"
                  />
                </div>
                <Select value={filter} onValueChange={(v) => setFilter(v as WorkoutType | "all")}>
                  <SelectTrigger className="w-full sm:w-52">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Усі типи</SelectItem>
                    {(Object.keys(workoutTypeLabels) as WorkoutType[]).map((t) => (
                      <SelectItem key={t} value={t}>
                        {workoutTypeLabels[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ul className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
                {filtered.length === 0 && (
                  <li className="py-8 text-center text-sm text-muted-foreground">
                    Вправ не знайдено. Створіть їх у вкладці «Створити вправу».
                  </li>
                )}
                {filtered.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-secondary/50 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm">{item.name}</div>
                      <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span>{formatClock(item.duration)}</span>
                        <span>· {sectionLabels[item.section]}</span>
                        <span>· {workoutTypeLabels[item.type]}</span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      aria-label={`Додати ${item.name}`}
                      onClick={() => addFromLibrary(item)}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </DialogContent>
          </Dialog>
        </div>

        <ol className="mt-4 space-y-2">
          {exercises.length === 0 && (
            <li className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Ще немає вправ. Натисніть «Додати вправу».
            </li>
          )}
          {exercises.map((ex, i) => (
            <li
              key={ex.id}
              className="flex flex-col gap-3 rounded-lg bg-secondary/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="text-sm">
                  {i + 1}. {ex.name || "Вправа"}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary">{formatClock(ex.duration)}</Badge>
                  {ex.section && <span>{sectionLabels[ex.section]}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Вгору"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                >
                  <ArrowUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Вниз"
                  onClick={() => move(i, 1)}
                  disabled={i === exercises.length - 1}
                >
                  <ArrowDown className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Дублювати"
                  onClick={() => duplicate(i)}
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Видалити"
                  onClick={() => remove(i)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="sticky bottom-20 lg:bottom-4">
        <Button type="submit" size="lg" className="w-full shadow-elevated" disabled={pending}>
          {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

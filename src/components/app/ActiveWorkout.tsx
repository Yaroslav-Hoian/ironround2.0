import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronLeft, Loader2, Pause, Play, SkipForward, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatClock, type Workout } from "@/lib/types";
import { saveSession, setBookingStatus } from "@/services/api";
import { useCurrentUser } from "@/hooks/useAuth";

type Phase = "intro" | "work" | "rest";

export function ActiveWorkout({
  workout,
  bookingId,
  clientId,
}: {
  workout: Workout;
  bookingId?: string | undefined;
  clientId?: string | undefined;
}) {
  const { userId, isTrainer } = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const rest = workout.rest_sec ?? 60;
  const exercises = workout.exercises;
  const planned = exercises.reduce((s, e) => s + e.duration, 0) + Math.max(0, exercises.length - 1) * rest;

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [remaining, setRemaining] = useState(exercises[0]?.duration ?? 0);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const startedAt = useRef(new Date().toISOString());

  const exercise = exercises[index];
  const next = exercises[index + 1];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((r) => r - 1);
      setElapsed((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && remaining <= 0) {
      setRunning(false);
      if (phase === "work") {
        if (exercise) setCompleted((c) => (c.includes(exercise.id) ? c : [...c, exercise.id]));
        if (index < exercises.length - 1 && rest > 0) {
          setPhase("rest");
          setRemaining(rest);
          setRunning(true);
        } else if (index < exercises.length - 1) {
          setIndex(index + 1);
          setPhase("intro");
          setRemaining(exercises[index + 1]?.duration ?? 0);
        } else {
          setFinishing(true);
        }
      } else if (phase === "rest") {
        setIndex(index + 1);
        setPhase("intro");
        setRemaining(exercises[index + 1]?.duration ?? 0);
      }
    }
  }, [remaining, running, phase, index, exercise, exercises, rest]);

  const start = () => {
    setRemaining(exercise?.duration ?? 0);
    setPhase("work");
    setRunning(true);
  };

  const goTo = (target: number) => {
    const i = Math.max(0, Math.min(exercises.length - 1, target));
    setIndex(i);
    setPhase("intro");
    setRunning(false);
    setRemaining(exercises[i]?.duration ?? 0);
  };

  const skip = () => {
    if (phase === "work" && exercise) setSkipped((s) => [...s, exercise.id]);
    if (index < exercises.length - 1) goTo(index + 1);
    else {
      setRunning(false);
      setFinishing(true);
    }
  };

  const cancel = () => navigate({ to: isTrainer ? "/trainer/workouts" : "/dashboard" });

  const finish = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await saveSession({
        trainer_id: isTrainer ? userId : workout.trainer_id,
        client_id: isTrainer ? (clientId ?? null) : userId,
        booking_id: bookingId ?? null,
        workout_id: workout.id,
        workout_name: workout.name,
        planned_duration: planned,
        actual_duration: elapsed,
        completed_exercises: completed,
        skipped_exercises: skipped,
        notes,
        completed_at: new Date().toISOString(),
      });
      if (bookingId) await setBookingStatus(bookingId, "completed").catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Тренування збережено");
      navigate({ to: isTrainer ? "/trainer" : "/dashboard" });
    } catch {
      toast.error("Не вдалося зберегти тренування");
    } finally {
      setSaving(false);
    }
  };

  const phaseTotal = phase === "rest" ? rest : (exercise?.duration ?? 0);
  const phaseProgress = phaseTotal
    ? Math.min(100, Math.max(0, ((phaseTotal - remaining) / phaseTotal) * 100))
    : 0;
  const overall = Math.round((index / exercises.length) * 100);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between px-5 py-4">
        <div className="text-xs text-muted-foreground">
          {workout.name} · вправа {index + 1} з {exercises.length}
        </div>
        <Button variant="ghost" size="icon" aria-label="Завершити" onClick={() => setFinishing(true)}>
          <X className="size-5" />
        </Button>
      </header>

      <div className="px-5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${phase === "intro" ? overall : Math.max(overall, 0)}%` }}
          />
        </div>
      </div>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-10 text-center">
        {phase === "intro" ? (
          <>
            <div className="text-xs tracking-widest text-muted-foreground uppercase">
              Наступна вправа
            </div>
            <h1 className="text-display max-w-2xl text-4xl leading-tight sm:text-6xl">
              {exercise?.name || "Вправа"}
            </h1>
            <div className="text-2xl tabular-nums text-muted-foreground">
              {formatClock(exercise?.duration ?? 0)}
            </div>
            <div className="flex w-full max-w-md items-center gap-3">
              <Button
                variant="secondary"
                size="lg"
                className="h-16 flex-1 text-base"
                onClick={index > 0 ? () => goTo(index - 1) : cancel}
              >
                <ChevronLeft className="mr-1 size-5" /> Назад
              </Button>
              <Button size="lg" className="h-16 flex-[2] text-lg" onClick={start}>
                Старт
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="text-xs tracking-widest text-muted-foreground uppercase">
              {phase === "rest" ? "Перерва" : "Вправа"}
            </div>
            <h1 className="text-display max-w-2xl text-3xl leading-tight sm:text-5xl">
              {phase === "rest" ? "Відпочинок" : exercise?.name || "Вправа"}
            </h1>
            <div className="text-display text-7xl tabular-nums sm:text-8xl">
              {formatClock(Math.max(0, remaining))}
            </div>
            <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${phaseProgress}%`, transition: "width 1s linear" }}
              />
            </div>
            <div className="text-sm text-muted-foreground">
              {phase === "rest"
                ? `Далі: ${next?.name || exercise?.name || "—"}`
                : next
                  ? `Далі: ${next.name}`
                  : "Остання вправа"}
            </div>
            <div className="flex w-full max-w-md items-center gap-3">
              <Button
                variant="secondary"
                size="lg"
                className="h-16 flex-1"
                aria-label="Попередня вправа"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <ChevronLeft className="size-6" />
              </Button>
              <Button
                size="lg"
                className="h-16 flex-[2] text-lg"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? <Pause className="size-6" /> : <Play className="size-6" />}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="h-16 flex-1"
                aria-label="Пропустити"
                onClick={skip}
              >
                <SkipForward className="size-6" />
              </Button>
            </div>
          </>
        )}
      </main>

      <Dialog open={finishing} onOpenChange={setFinishing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Завершити тренування</DialogTitle>
            <DialogDescription>
              Загальний час {formatClock(elapsed)} · виконано {completed.length} із{" "}
              {exercises.length} вправ. Початок: {startedAt.current.slice(11, 16)}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Нотатки після тренування: самопочуття, техніка, що покращити"
          />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setFinishing(false)}>
              Продовжити
            </Button>
            <Button onClick={finish} disabled={saving}>
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              Зберегти й завершити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

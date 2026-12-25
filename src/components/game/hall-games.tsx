import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Cover, Status } from "@/components/game/focus-games";
import { Button } from "@/components/ui/button";
import { completeQuest, saveBest, useQuests } from "@/lib/quests";
import { playBell, playPunch } from "@/lib/sound";
import { cn } from "@/lib/utils";
import bagsPhoto from "@/assets/gym-interior.webp";
import ringPhoto from "@/assets/ring2.webp";
import cagePhoto from "@/assets/cage.webp";

/* -------------------------------- find it --------------------------------- */

/** left, top, right, bottom as parts of the photo */
type Area = [number, number, number, number];
interface Task {
  photo: string;
  find: string;
  areas: Area[];
}

const tasks: Task[] = [
  {
    photo: bagsPhoto,
    find: "грушу BOOSTER",
    areas: [
      [0.01, 0.24, 0.08, 0.57],
      [0.15, 0.24, 0.21, 0.53],
      [0.25, 0.24, 0.3, 0.5],
      [0.355, 0.28, 0.39, 0.49],
    ],
  },
  { photo: bagsPhoto, find: "червоний табурет", areas: [[0.583, 0.43, 0.615, 0.48]] },
  { photo: bagsPhoto, find: "полицю з рукавицями", areas: [[0.82, 0.3, 0.97, 0.45]] },
  { photo: ringPhoto, find: "напис GBROTEAM", areas: [[0.09, 0.3, 0.45, 0.37]] },
  {
    photo: ringPhoto,
    find: "кутову подушку V'NOKS",
    areas: [
      [0.57, 0.43, 0.61, 0.56],
      [0.94, 0.44, 1, 0.68],
      [0.13, 0.445, 0.19, 0.52],
    ],
  },
  { photo: ringPhoto, find: "дерев'яний ящик", areas: [[0.64, 0.51, 0.7, 0.55]] },
  {
    photo: cagePhoto,
    find: "напис FESTA",
    areas: [
      [0.715, 0.3, 0.76, 0.75],
      [0.59, 0.4, 0.612, 0.49],
    ],
  },
  { photo: cagePhoto, find: "емблему на підлозі", areas: [[0.38, 0.57, 0.47, 0.61]] },
  {
    photo: cagePhoto,
    find: "лампу на стелі",
    areas: [
      [0.37, 0.01, 0.54, 0.1],
      [0.47, 0.26, 0.54, 0.285],
      [0.13, 0.22, 0.21, 0.27],
      [0.82, 0.18, 0.91, 0.24],
    ],
  },
];
/** Fingers are bigger than a stool on a small screen. */
const REACH = 14;

/** Real photos of the gym: find the named thing as fast as you can. */
export function FindGame() {
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [step, setStep] = useState(0);
  const [misses, setMisses] = useState(0);
  const [mark, setMark] = useState<{ x: number; y: number; hit: boolean; id: number } | null>(null);
  const [result, setResult] = useState(0);
  const startedAt = useRef(0);
  const best = useQuests().best.find;
  const task = tasks[step] ?? tasks[0]!;

  const start = () => {
    setStep(0);
    setMisses(0);
    setMark(null);
    startedAt.current = performance.now();
    setPhase("live");
    playBell();
  };

  const tap = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const hit = task.areas.some(
      ([left, top, right, bottom]) =>
        x > left * box.width - REACH &&
        x < right * box.width + REACH &&
        y > top * box.height - REACH &&
        y < bottom * box.height + REACH,
    );
    setMark({ x: x / box.width, y: y / box.height, hit, id: (mark?.id ?? 0) + 1 });
    if (!hit) return setMisses(misses + 1);
    playPunch();
    if (step + 1 < tasks.length) return setStep(step + 1);
    const seconds = Math.round((performance.now() - startedAt.current) / 1000) + misses * 3;
    setResult(seconds);
    setPhase("over");
    playBell();
    saveBest("find", seconds);
    if (seconds <= 45) completeQuest("find");
  };

  if (phase !== "live") {
    return (
      <div>
        <Cover
          title={phase === "idle" ? "Знайди в залі" : `${result} секунд`}
          text={
            phase === "idle"
              ? "Справжні фото нашого залу і дев'ять речей на них. Знайди всі якнайшвидше. Промах додає три секунди."
              : result <= 45
                ? "Залік. Прийдеш на перше тренування, а вже знаєш, де що стоїть."
                : "Для заліку треба вкластися в 45 секунд. Тепер ти вже знаєш, куди дивитися."
          }
          button={phase === "idle" ? "Шукати" : "Ще раз"}
          onStart={start}
        />
        <Status>{best === undefined ? "Рекорду ще немає." : `Твій рекорд: ${best} секунд.`}</Status>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-4 text-center text-lg font-semibold sm:text-xl" aria-live="polite">
        Знайди: <span className="text-primary">{task.find}</span>
      </p>
      <div
        onPointerDown={tap}
        className="relative mx-auto aspect-[1200/896] w-full max-w-3xl cursor-crosshair touch-manipulation overflow-hidden rounded-lg select-none"
      >
        <img
          src={task.photo}
          alt="Фото залу"
          draggable={false}
          className="size-full object-cover brightness-125"
        />
        {mark && (
          <span
            key={mark.id}
            className={cn(
              "find-mark pointer-events-none absolute size-12 -translate-1/2 rounded-full border-4",
              mark.hit ? "border-primary" : "border-destructive",
            )}
            style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%` }}
          />
        )}
      </div>
      {/* The next photos are fetched while the first one is searched. */}
      <div hidden>
        {[ringPhoto, cagePhoto].map((photo) => (
          <img key={photo} src={photo} alt="" />
        ))}
      </div>
      <Status>
        Знайдено: {step} з {tasks.length}. Промахів: {misses}
      </Status>
    </div>
  );
}

/* -------------------------------- the count ------------------------------- */

const COUNT_MS = 10_000;
const decimal = (value: number) => value.toFixed(2).replace(".", ",");
/** The referee counts out loud up to here, then it is up to you. */
const ALOUD = 3;

/** Feel ten seconds: get up exactly on the referee's "ten". */
export function CountGame() {
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [second, setSecond] = useState(0);
  const [off, setOff] = useState(0);
  const startedAt = useRef(0);
  const best = useQuests().best.count;

  useEffect(() => {
    if (phase !== "live") return;
    const timers = Array.from({ length: ALOUD + 1 }, (_, i) =>
      window.setTimeout(() => setSecond(i + 1), (i + 1) * 1000),
    );
    // Nobody lies on the canvas for that long.
    timers.push(window.setTimeout(() => setPhase("idle"), COUNT_MS * 2));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [phase]);

  const start = () => {
    setSecond(0);
    startedAt.current = performance.now();
    setPhase("live");
    playBell();
  };

  const stand = () => {
    if (phase !== "live") return;
    const difference = performance.now() - startedAt.current - COUNT_MS;
    const missed = Math.abs(Math.round(difference / 10) / 100);
    setOff(Math.round(difference / 10) / 100);
    setPhase("over");
    playPunch();
    saveBest("count", missed);
    if (missed <= 0.3) completeQuest("count");
  };

  if (phase !== "live") {
    const missed = Math.abs(off);
    return (
      <div>
        <Cover
          title={
            phase === "idle"
              ? "Рахунок рефері"
              : missed === 0
                ? "Рівно десять!"
                : `${off < 0 ? "Раніше" : "Пізніше"} на ${decimal(missed)}\u00a0с`
          }
          text={
            phase === "idle"
              ? "Нокдаун. Рефері рахує вголос лише до трьох, далі рахуй сам. Встань рівно на десятій секунді."
              : missed <= 0.3
                ? "Залік. Холодна голова навіть у нокдауні."
                : "Для заліку похибка має бути до 0,3 секунди. Дихай рівно й не поспішай."
          }
          button={phase === "idle" ? "Почати рахунок" : "Ще раз"}
          onStart={start}
        />
        <Status>
          {best === undefined
            ? "Рекорду ще немає."
            : `Твоя найменша похибка: ${decimal(best)} секунди.`}
        </Status>
      </div>
    );
  }

  const aloud = second >= 1 && second <= ALOUD;
  return (
    <div>
      <div
        className="flex min-h-64 items-center justify-center rounded-lg bg-secondary"
        aria-live="assertive"
      >
        {aloud ? (
          <span key={second} className="pop-in score text-8xl text-primary sm:text-9xl">
            {second}
          </span>
        ) : (
          <span className="text-display text-3xl text-muted-foreground sm:text-4xl">
            {second === 0 ? "Слухай рахунок" : "Далі рахуй сам"}
          </span>
        )}
      </div>
      <Button
        size="lg"
        className="mt-4 h-16 w-full touch-manipulation text-lg"
        onPointerDown={stand}
        onKeyDown={(event) => {
          if (!event.repeat && (event.key === "Enter" || event.key === " ")) stand();
        }}
      >
        <Check /> Встаю!
      </Button>
      <Status>Натисни рівно через десять секунд після гонга.</Status>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { GloveIcon } from "@/components/icons/GloveIcon";
import { Button } from "@/components/ui/button";
import { completeQuest, saveBest, useQuests } from "@/lib/quests";
import { playBell, playPunch } from "@/lib/sound";
import { cn } from "@/lib/utils";

const pick = (n: number) => Math.floor(Math.random() * n);

/** Title, rules and a start button, shown before and after a round. */
export function Cover({
  title,
  text,
  button,
  onStart,
}: {
  title: string;
  text: string;
  button: string;
  onStart: () => void;
}) {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center rounded-lg bg-secondary px-5 py-8 text-center">
      <div className="text-display text-4xl sm:text-5xl">{title}</div>
      <p className="mt-4 max-w-md text-muted-foreground">{text}</p>
      <Button className="mt-6" size="lg" onClick={onStart}>
        {button}
      </Button>
    </div>
  );
}

export function Status({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-sm text-muted-foreground">{children}</p>;
}

const record = (best: number | undefined) =>
  best === undefined ? "Рекорду ще немає." : `Твій рекорд: ${best}.`;

/* --------------------------------- targets -------------------------------- */

const TARGETS_MS = 20_000;

/** Hit the orange mitts, leave the crossed-out ones alone. */
export function TargetsGame() {
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [target, setTarget] = useState({ cell: 4, trap: false, id: 0 });
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(20);
  const [flash, setFlash] = useState<"good" | "bad" | null>(null);
  const endsAt = useRef(0);
  const scoreRef = useRef(0);
  const best = useQuests().best.targets;

  const next = useCallback(
    () =>
      setTarget((old) => ({
        // Never the same cell twice in a row.
        cell: (old.cell + 1 + pick(8)) % 9,
        trap: Math.random() < 0.28,
        id: old.id + 1,
      })),
    [],
  );

  const add = useCallback((points: number) => {
    scoreRef.current = Math.max(0, scoreRef.current + points);
    setScore(scoreRef.current);
    setFlash(points > 0 ? "good" : "bad");
  }, []);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setInterval(() => {
      const rest = endsAt.current - performance.now();
      setLeft(Math.max(0, Math.ceil(rest / 1000)));
      if (rest > 0) return;
      setPhase("over");
      playBell();
      saveBest("targets", scoreRef.current);
      if (scoreRef.current >= 15) completeQuest("targets");
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Every mitt stays only for a moment, and less as the score grows.
  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setTimeout(next, Math.max(620, 1150 - scoreRef.current * 18));
    return () => window.clearTimeout(timer);
  }, [phase, target, next]);

  const start = () => {
    scoreRef.current = 0;
    setScore(0);
    setLeft(20);
    setFlash(null);
    endsAt.current = performance.now() + TARGETS_MS;
    next();
    setPhase("live");
    playBell();
  };

  if (phase !== "live") {
    return (
      <div>
        <Cover
          title={phase === "idle" ? "Влучний джеб" : `Очок: ${score}`}
          text={
            phase === "idle"
              ? "Бий помаранчеві рукавиці. Сірі з хрестиком не чіпай: це пастка, вона забирає два очки. 20 секунд."
              : score >= 15
                ? "Залік. Бачиш ціль і не ведешся на обманки."
                : "Для заліку треба 15. Дивись на колір, а тоді бий."
          }
          button={phase === "idle" ? "Почати" : "Ще раз"}
          onStart={start}
        />
        <Status>{record(best)}</Status>
      </div>
    );
  }

  return (
    <div>
      <div
        className={cn(
          "mx-auto grid max-w-md grid-cols-3 gap-2 rounded-lg p-2 transition-colors",
          flash === "bad" ? "bg-destructive/40" : "bg-secondary",
        )}
      >
        {Array.from({ length: 9 }, (_, cell) => {
          const shown = target.cell === cell;
          return (
            <button
              key={cell}
              type="button"
              aria-label={
                shown ? (target.trap ? "Пастка" : "Ціль") : `Порожньо, клітинка ${cell + 1}`
              }
              onPointerDown={() => {
                if (!shown) return add(-1);
                if (target.trap) add(-2);
                else {
                  add(1);
                  playPunch();
                }
                next();
              }}
              className="flex aspect-square cursor-pointer touch-manipulation items-center justify-center rounded-md bg-background select-none"
            >
              {shown && (
                <span
                  key={target.id}
                  className={cn(
                    "pop-in relative flex size-4/5 items-center justify-center rounded-full",
                    target.trap
                      ? "bg-steel text-foreground/50"
                      : "bg-primary text-primary-foreground",
                  )}
                >
                  <GloveIcon className="size-3/5" />
                  {target.trap && (
                    <span className="absolute h-1 w-4/5 rotate-45 rounded-full bg-foreground" />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Status>
        <span className="flex justify-center gap-6 text-base font-semibold text-foreground">
          <span>Очки: {score}</span>
          <span>Час: {left}</span>
        </span>
      </Status>
    </div>
  );
}

/* ---------------------------------- slips --------------------------------- */

type Move = "left" | "right" | "down";
interface Attack {
  text: string;
  answer: Move;
  id: number;
}

const attacks: { text: string; answer: Move }[] = [
  { text: "Удар зліва", answer: "right" },
  { text: "Удар справа", answer: "left" },
  { text: "Гук у голову", answer: "down" },
];
const moves: { move: Move; label: string; icon: typeof ArrowLeft; key: string }[] = [
  { move: "left", label: "Вліво", icon: ArrowLeft, key: "ArrowLeft" },
  { move: "down", label: "Пірнай", icon: ArrowDown, key: "ArrowDown" },
  { move: "right", label: "Вправо", icon: ArrowRight, key: "ArrowRight" },
];

/** Read the attack and slip to the safe side before the clock runs out. */
export function SlipGame() {
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [attack, setAttack] = useState<Attack>({ text: "", answer: "left", id: 0 });
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const best = useQuests().best.slip;
  const limit = Math.max(650, 1900 - score * 65);

  const deal = useCallback(
    () => setAttack((old) => ({ ...(attacks[pick(3)] ?? attacks[0]!), id: old.id + 1 })),
    [],
  );

  const missed = useCallback(() => {
    if (lives > 1) {
      setLives(lives - 1);
      deal();
      return;
    }
    setLives(0);
    setPhase("over");
    playBell();
    saveBest("slip", score);
  }, [lives, score, deal]);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setTimeout(missed, limit);
    return () => window.clearTimeout(timer);
  }, [phase, attack, limit, missed]);

  const move = useCallback(
    (to: Move) => {
      if (phase !== "live") return;
      if (to !== attack.answer) return missed();
      playPunch();
      if (score + 1 >= 12) completeQuest("slip");
      setScore(score + 1);
      deal();
    },
    [phase, attack, score, missed, deal],
  );

  useEffect(() => {
    if (phase !== "live") return;
    const onKey = (event: KeyboardEvent) => {
      const found = moves.find((m) => m.key === event.key);
      if (!found || event.repeat) return;
      event.preventDefault();
      move(found.move);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, move]);

  const start = () => {
    setScore(0);
    setLives(3);
    deal();
    setPhase("live");
    playBell();
  };

  if (phase !== "live") {
    return (
      <div>
        <Cover
          title={phase === "idle" ? "Не дай влучити" : `Ухилів: ${score}`}
          text={
            phase === "idle"
              ? "Удар зліва? Тікай вправо. Удар справа? Вліво. Гук у голову? Пірнай. Кнопками або стрілками, у тебе три життя."
              : score >= 12
                ? "Залік. Суперник б'є повітря."
                : "Для заліку треба 12 ухилів. Спершу прочитай удар, тоді рухайся."
          }
          button={phase === "idle" ? "До бою" : "Ще раз"}
          onStart={start}
        />
        <Status>{record(best)}</Status>
      </div>
    );
  }

  return (
    <div>
      <div className="flex min-h-56 flex-col items-center justify-center overflow-hidden rounded-lg bg-secondary px-4 py-8 text-center">
        <div key={attack.id} className="pop-in flex items-center gap-5" aria-live="assertive">
          <GloveIcon
            className={cn(
              "size-16 text-[#d3201f] sm:size-24",
              attack.answer === "right" && "rotate-90",
              attack.answer === "left" && "order-last -scale-x-100 -rotate-90",
            )}
          />
          <span className="text-display text-3xl sm:text-5xl">{attack.text}</span>
        </div>
        <div className="mt-7 h-1.5 w-full max-w-sm overflow-hidden bg-background">
          <div
            key={attack.id}
            className="h-full origin-left bg-primary"
            style={{ animation: `combo-clock ${limit}ms linear both` }}
          />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {moves.map(({ move: to, label, icon: Icon }) => (
          <button
            key={to}
            type="button"
            onPointerDown={() => move(to)}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === "Enter" || event.key === " ")) move(to);
            }}
            className="flex cursor-pointer touch-manipulation flex-col items-center gap-1.5 rounded-lg border border-border bg-card py-4 select-none hover:border-primary active:bg-primary active:text-primary-foreground"
          >
            <Icon className="size-7" />
            <span className="text-sm">{label}</span>
          </button>
        ))}
      </div>
      <Status>
        Ухилів: {score}. Життя: {lives}
      </Status>
    </div>
  );
}

/* --------------------------------- memory --------------------------------- */

const pads = ["Джеб", "Крос", "Хук", "Аперкот"];

/** The coach shows a growing series once; repeat it from memory. */
export function MemoryGame() {
  const [phase, setPhase] = useState<"idle" | "show" | "repeat" | "over">("idle");
  const [series, setSeries] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const best = useQuests().best.memory;
  const done = Math.max(0, series.length - 1);

  useEffect(() => {
    if (phase !== "show") return;
    const pace = Math.max(360, 720 - series.length * 35);
    const timers = series.flatMap((pad, i) => [
      window.setTimeout(
        () => {
          setLit(pad);
          playPunch();
        },
        500 + i * pace,
      ),
      window.setTimeout(() => setLit(null), 500 + i * pace + pace * 0.65),
    ]);
    timers.push(
      window.setTimeout(
        () => {
          setStep(0);
          setPhase("repeat");
        },
        500 + series.length * pace,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [phase, series]);

  const press = (pad: number) => {
    if (phase !== "repeat") return;
    if (series[step] !== pad) {
      setPhase("over");
      playBell();
      saveBest("memory", done);
      return;
    }
    playPunch();
    if (step + 1 < series.length) return setStep(step + 1);
    if (series.length >= 6) completeQuest("memory");
    setSeries([...series, pick(4)]);
    setPhase("show");
  };

  const start = () => {
    setSeries([pick(4), pick(4)]);
    setPhase("show");
    playBell();
  };

  if (phase === "idle" || phase === "over") {
    return (
      <div>
        <Cover
          title={phase === "idle" ? "Запам'ятай серію" : `Довжина серії: ${done}`}
          text={
            phase === "idle"
              ? "Тренер показує серію один раз. Повтори її в тому самому порядку. Щоразу додається ще один удар."
              : done >= 6
                ? "Залік. Тренеру не доведеться повторювати двічі."
                : "Для заліку треба серія з шести ударів. Проговорюй назви вголос, так легше."
          }
          button={phase === "idle" ? "Показуй" : "Ще раз"}
          onStart={start}
        />
        <Status>{record(best)}</Status>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 text-center text-lg font-semibold" aria-live="polite">
        {phase === "show" ? "Дивись" : `Повторюй: ${step} з ${series.length}`}
      </div>
      <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
        {pads.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-disabled={phase === "show"}
            onPointerDown={() => press(i)}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === "Enter" || event.key === " ")) press(i);
            }}
            className={cn(
              "flex h-32 cursor-pointer touch-manipulation flex-col items-center justify-center gap-2 rounded-lg border border-border bg-secondary font-semibold transition-[background-color,transform] duration-100 select-none sm:h-36",
              lit === i && "scale-[1.03] bg-primary text-primary-foreground",
              phase === "repeat" && "active:bg-primary active:text-primary-foreground",
              phase === "show" && "cursor-default",
            )}
          >
            <GloveIcon className="size-10" />
            {name}
          </button>
        ))}
      </div>
      <Status>
        <span className="block text-center">Серія: {series.length}</span>
      </Status>
    </div>
  );
}

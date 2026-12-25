import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { completeQuest, saveBest, useQuests } from "@/lib/quests";
import { rememberQuiz } from "@/lib/questionnaire";
import { playBell, playPunch } from "@/lib/sound";
import { cn } from "@/lib/utils";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------- bag ---------------------------------- */

const ROUND_MS = 15_000;

export function BagGame() {
  const bag = useRef<SVGGElement>(null);
  const body = useRef({ angle: 0, speed: 0 });
  const frame = useRef(0);
  const endsAt = useRef(0);
  const hitsRef = useRef(0);
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [hits, setHits] = useState(0);
  const [left, setLeft] = useState(15);
  const best = useQuests().best.bag;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setInterval(() => {
      const rest = endsAt.current - performance.now();
      setLeft(Math.max(0, Math.ceil(rest / 1000)));
      if (rest > 0) return;
      window.clearInterval(timer);
      setPhase("over");
      playBell();
      saveBest("bag", hitsRef.current);
      if (hitsRef.current >= 40) completeQuest("bag");
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase]);

  const swing = () => {
    const b = body.current;
    b.speed += -b.angle * 0.022;
    b.speed *= 0.975;
    b.angle = Math.max(-34, Math.min(34, b.angle + b.speed));
    bag.current?.setAttribute("transform", `rotate(${b.angle.toFixed(2)} 150 0)`);
    frame.current = Math.abs(b.angle) + Math.abs(b.speed) > 0.05 ? requestAnimationFrame(swing) : 0;
  };

  const hit = (direction: number) => {
    if (phase === "over") return;
    if (phase === "idle") {
      hitsRef.current = 0;
      endsAt.current = performance.now() + ROUND_MS;
      setLeft(15);
      setPhase("live");
      playBell();
    }
    hitsRef.current += 1;
    setHits(hitsRef.current);
    playPunch();
    if (calm()) return;
    body.current.speed += direction * 2.1;
    if (!frame.current) frame.current = requestAnimationFrame(swing);
  };

  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The bag flies away from the side you hit.
    hit(event.clientX < box.left + box.width / 2 ? -1 : 1);
  };

  const reset = () => {
    hitsRef.current = 0;
    setHits(0);
    setLeft(15);
    setPhase("idle");
  };

  return (
    <div className="grid items-center gap-6 md:grid-cols-[1fr_1.1fr]">
      <button
        type="button"
        aria-label="Вдарити по груші"
        onPointerDown={onDown}
        onKeyDown={(event) => {
          if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          hit(hitsRef.current % 2 ? 1 : -1);
        }}
        className="mx-auto w-full max-w-xs cursor-pointer touch-manipulation select-none"
      >
        <svg viewBox="0 0 300 350" className="w-full overflow-visible">
          <g ref={bag}>
            <path
              d="M150 0V52M150 52 116 82M150 52l34 30"
              stroke="var(--color-rope)"
              strokeWidth="4"
              fill="none"
            />
            <rect x="104" y="78" width="92" height="250" rx="20" fill="var(--color-steel)" />
            <rect x="104" y="78" width="26" height="250" rx="13" fill="black" opacity=".22" />
            <path d="M104 126h92v72h-92z" fill="var(--color-primary)" />
            <text
              x="150"
              y="173"
              textAnchor="middle"
              className="logo"
              fontSize="22"
              fill="var(--color-primary-foreground)"
            >
              IRON
            </text>
            <path d="M104 292h92" stroke="var(--color-rope)" strokeWidth="4" />
          </g>
        </svg>
      </button>

      <div aria-live="polite">
        <div className="flex items-end gap-8">
          <Score value={hits} label="ударів" big />
          <Score value={left} label="секунд" />
          {best !== undefined && <Score value={best} label="рекорд" />}
        </div>
        <p className="mt-5 max-w-sm text-muted-foreground">
          {phase === "idle" &&
            "Перший удар запускає раунд. Бий то зліва, то справа — груша відповість."}
          {phase === "live" && "Не зупиняйся!"}
          {phase === "over" &&
            (hits >= 40
              ? "Гонг! Залік. Уяви, що буде з технікою."
              : `Гонг! До заліку треба 40, у тебе ${hits}. Ще раунд?`)}
        </p>
        {phase === "over" && (
          <Button className="mt-5" onClick={reset}>
            Ще раунд
          </Button>
        )}
      </div>
    </div>
  );
}

function Score({ value, label, big }: { value: number; label: string; big?: boolean }) {
  return (
    <div>
      <div className={cn("score", big ? "text-6xl text-primary sm:text-7xl" : "text-3xl")}>
        {value}
      </div>
      <div className="mt-2 text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

/* -------------------------------- reaction ------------------------------- */

const verdict = (ms: number) =>
  ms < 220
    ? "Рівень чемпіона. З тобою страшно спарингувати."
    : ms < 300
      ? "Швидко! Джеб точно не проспиш."
      : ms < 420
        ? "Нормальна людська реакція. На лапах вона стане кращою."
        : "Суперник уже встиг випити води. Ще раз?";

export function ReactionGame() {
  const [phase, setPhase] = useState<"idle" | "wait" | "go" | "early" | "done">("idle");
  const [ms, setMs] = useState(0);
  const timer = useRef(0);
  const shownAt = useRef(0);
  const best = useQuests().best.reaction;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const press = () => {
    if (phase === "wait") {
      window.clearTimeout(timer.current);
      setPhase("early");
      return;
    }
    if (phase === "go") {
      const result = Math.round(performance.now() - shownAt.current);
      setMs(result);
      setPhase("done");
      playPunch();
      saveBest("reaction", result);
      completeQuest("reaction");
      return;
    }
    setPhase("wait");
    timer.current = window.setTimeout(
      () => {
        shownAt.current = performance.now();
        setPhase("go");
        playBell();
      },
      1400 + Math.random() * 2600,
    );
  };

  const text = {
    idle: ["Готовий?", "Натисни, тоді чекай на помаранчевий екран."],
    wait: ["Чекай…", "Ще ні. Тримай руки біля підборіддя."],
    go: ["Бий!", "Зараз!"],
    early: ["Фальстарт", "Поспішив. Натисни, щоб спробувати ще."],
    done: [`${ms} мс`, verdict(ms)],
  }[phase];

  return (
    <div>
      <button
        type="button"
        onPointerDown={press}
        onKeyDown={(event) => {
          if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          press();
        }}
        className={cn(
          "flex min-h-80 w-full cursor-pointer touch-manipulation flex-col items-center justify-center rounded-lg px-5 text-center select-none",
          phase === "go" ? "bg-primary text-primary-foreground" : "bg-secondary",
          phase === "early" && "bg-destructive/30",
        )}
      >
        <span className="text-display text-5xl sm:text-7xl">{text[0]}</span>
        <span className="mt-5 max-w-sm text-base opacity-80">{text[1]}</span>
      </button>
      <p className="mt-4 text-sm text-muted-foreground">
        {best === undefined ? "Рекорду ще немає." : `Твій рекорд: ${best} мс.`}
      </p>
    </div>
  );
}

/* --------------------------------- combo --------------------------------- */

const punches = ["Джеб", "Крос", "Хук"];
const LENGTHS = [2, 3, 3, 4, 4, 5, 5, 6];

export function ComboGame() {
  const [phase, setPhase] = useState<"idle" | "live" | "over">("idle");
  const [call, setCall] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const best = useQuests().best.combo;

  const limit = Math.max(1500, call.length * 850 - score * 90);

  const deal = useCallback((round: number) => {
    const length = LENGTHS[Math.min(round, LENGTHS.length - 1)] ?? 3;
    const next = [1];
    while (next.length < length) {
      const last = next[next.length - 1];
      const options = [1, 2, 3].filter((n) => n !== last || n === 1);
      next.push(options[Math.floor(Math.random() * options.length)] ?? 2);
    }
    setCall(next);
    setStep(0);
  }, []);

  const finish = useCallback(() => {
    setPhase("over");
    playBell();
    saveBest("combo", score);
  }, [score]);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setTimeout(finish, limit);
    return () => window.clearTimeout(timer);
    // A new call restarts the clock; single punches do not.
  }, [phase, call, limit, finish]);

  const punch = useCallback(
    (n: number) => {
      if (phase !== "live") return;
      if (call[step] !== n) return finish();
      playPunch();
      if (step + 1 < call.length) return setStep(step + 1);
      const next = score + 1;
      setScore(next);
      if (next >= 5) completeQuest("combo");
      deal(next);
    },
    [phase, call, step, score, deal, finish],
  );

  useEffect(() => {
    if (phase !== "live") return;
    const onKey = (event: KeyboardEvent) => {
      const n = Number(event.key);
      if (!event.repeat && n >= 1 && n <= 3) punch(n);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, punch]);

  const start = () => {
    setScore(0);
    deal(0);
    setPhase("live");
    playBell();
  };

  return (
    <div>
      <div className="flex min-h-56 flex-col items-center justify-center rounded-lg bg-secondary px-4 py-8 text-center">
        {phase === "live" ? (
          <>
            <div className="flex gap-3 sm:gap-6" aria-label={`Комбінація ${call.join(", ")}`}>
              {call.map((n, i) => (
                <span
                  key={i}
                  className={cn(
                    "score text-5xl transition-colors sm:text-7xl",
                    i < step
                      ? "text-primary"
                      : i === step
                        ? "text-foreground"
                        : "text-foreground/35",
                  )}
                >
                  {n}
                </span>
              ))}
            </div>
            <div className="mt-6 h-1.5 w-full max-w-sm overflow-hidden bg-background">
              <div
                key={score}
                className="h-full origin-left bg-primary"
                style={{ animation: `combo-clock ${limit}ms linear both` }}
              />
            </div>
          </>
        ) : (
          <>
            <div className="text-display text-4xl sm:text-5xl">
              {phase === "idle" ? "Тримаю лапи" : `Комбінацій: ${score}`}
            </div>
            <p className="mt-4 max-w-md text-muted-foreground">
              {phase === "idle"
                ? "Називаю номери — повторюй. Кнопками або клавішами 1, 2, 3. Далі буде довше і швидше."
                : score >= 5
                  ? "Залік. Саме так ми й ставимо серії."
                  : "Для заліку треба п'ять. Дихай і починай знову."}
            </p>
            <Button className="mt-6" size="lg" onClick={start}>
              {phase === "idle" ? "Працюємо" : "Ще раз"}
            </Button>
          </>
        )}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {punches.map((name, i) => (
          <button
            key={name}
            type="button"
            disabled={phase !== "live"}
            onPointerDown={() => punch(i + 1)}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === "Enter" || event.key === " ")) punch(i + 1);
            }}
            className="cursor-pointer touch-manipulation rounded-lg border border-border bg-card py-4 select-none hover:border-primary active:bg-primary active:text-primary-foreground disabled:cursor-default disabled:opacity-50 disabled:hover:border-border"
          >
            <span className="score block text-2xl">{i + 1}</span>
            <span className="text-sm">{name}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {phase === "live"
          ? `Зараховано: ${score}`
          : best === undefined
            ? "Рекорду ще немає."
            : `Твій рекорд: ${best}.`}
      </p>
    </div>
  );
}

/* ---------------------------------- quiz --------------------------------- */

const questions = [
  { q: "Навіщо тобі бокс?", a: ["Швидко поставити техніку", "Форма, енергія і компанія"] },
  { q: "Як тобі легше вчитися?", a: ["Коли вся увага на мені", "Коли поруч ще хтось працює"] },
  {
    q: "Який у тебе графік?",
    a: ["Плаваючий, треба гнучкість", "Стабільний, ходитиму за розкладом"],
  },
  { q: "Що важливіше?", a: ["Програма саме під мене", "Доступніша ціна"] },
];

const prefersGroup = (answers: number[]) => answers.reduce((sum, a) => sum + a, 0) > 2;

export function QuizGame() {
  const [answers, setAnswers] = useState<number[]>([]);
  const current = questions[answers.length];

  const answer = (choice: number) => {
    const next = [...answers, choice];
    setAnswers(next);
    if (next.length === questions.length) {
      completeQuest("quiz");
      rememberQuiz(next, prefersGroup(next));
      playBell();
    }
  };

  if (current) {
    return (
      <div className="min-h-80">
        <div className="text-sm text-muted-foreground">
          Запитання {answers.length + 1} з {questions.length}
        </div>
        <h3 className="text-display mt-3 text-3xl sm:text-5xl">{current.q}</h3>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {current.a.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => answer(i)}
              className="min-h-20 cursor-pointer rounded-lg border border-border bg-secondary px-5 py-4 text-left text-lg font-semibold transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const group = prefersGroup(answers);
  return (
    <div className="min-h-80">
      <div className="text-sm text-muted-foreground">Тобі підійде</div>
      <h3 className="text-display mt-3 text-3xl text-primary sm:text-5xl">
        {group ? "Групове тренування" : "Індивідуальне тренування"}
      </h3>
      <p className="mt-5 max-w-lg text-muted-foreground">
        {group
          ? "Група від 4 осіб: школа боксу, кросфіт і робота в парах. 350 ₴ за заняття."
          : "Персональна програма, робота над технікою і контроль прогресу. 450 ₴ за заняття."}
      </p>
      <p className="mt-3 max-w-lg font-semibold">
        Твої відповіді з'являться в анкеті, щойно ввійдеш у кабінет. Тренер побачить їх і
        підготується.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button size="lg" asChild>
          <Link to="/auth" search={{ mode: "register" }}>
            Перейти в кабінет
          </Link>
        </Button>
        <Button size="lg" variant="outline" onClick={() => setAnswers([])}>
          Пройти ще раз
        </Button>
      </div>
    </div>
  );
}

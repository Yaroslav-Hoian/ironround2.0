import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Cover, Status } from "@/components/game/focus-games";
import { Button } from "@/components/ui/button";
import { completeQuest, saveBest, useQuests } from "@/lib/quests";
import { playBell, playPunch } from "@/lib/sound";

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

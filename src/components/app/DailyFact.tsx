import { useState } from "react";
import { GloveIcon } from "@/components/icons/GloveIcon";
import { Button } from "@/components/ui/button";
import { factFor } from "@/lib/boxingFacts";
import { dayKey } from "@/lib/date";

const KEY = "ironround-fact";

interface Seen {
  day: string;
  streak: number;
}

function readSeen(): Seen | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Seen | null;
  } catch {
    return null;
  }
}

const word = (n: number) => {
  const last = n % 10;
  if (n % 100 > 10 && n % 100 < 15) return "днів";
  return last === 1 ? "день" : last > 1 && last < 5 ? "дні" : "днів";
};

/** A new boxing story every day. The client "punches" the card open; the streak counts days in a row. */
export function DailyFact() {
  const [now] = useState(() => new Date());
  const [seen, setSeen] = useState(readSeen);
  const fact = factFor(now);
  const today = dayKey(now);
  const opened = seen?.day === today;

  const open = () => {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const next = {
      day: today,
      streak: seen?.day === dayKey(yesterday) ? seen.streak + 1 : 1,
    };
    setSeen(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Without storage the card still opens, only the streak is not kept.
    }
  };

  return (
    <section className="relative flex min-h-64 flex-col justify-between overflow-hidden rounded-xl bg-primary p-5 text-primary-foreground sm:p-7">
      <GloveIcon className="absolute -right-8 -bottom-10 size-52 -rotate-12 opacity-12" />
      {opened ? (
        <div key="open" className="card-flip relative">
          <h2 className="text-display text-3xl sm:text-4xl">{fact.title}</h2>
          <p className="mt-4 max-w-prose text-base leading-relaxed font-semibold sm:text-lg">
            {fact.text}
          </p>
        </div>
      ) : (
        <div className="relative">
          <h2 className="text-display text-5xl sm:text-6xl">Факт дня з рингу</h2>
          <p className="mt-3 max-w-xs font-medium">
            Щодня нова історія: бій, чемпіон або секрет із залу.
          </p>
        </div>
      )}
      <div className="relative mt-6 text-sm font-semibold">
        {opened ? (
          `${seen.streak} ${word(seen.streak)} поспіль. Завтра буде нова історія.`
        ) : (
          <Button
            size="lg"
            className="bg-primary-foreground text-foreground hover:bg-primary-foreground/85"
            onClick={open}
          >
            Відкрити
          </Button>
        )}
      </div>
    </section>
  );
}

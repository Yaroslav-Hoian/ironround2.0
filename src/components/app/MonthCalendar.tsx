import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dayKey } from "@/lib/date";
import type { BookingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

export interface CalendarMark {
  date: string;
  status: BookingStatus;
}

/** Month grid. Finished sessions are filled, planned ones outlined. */
export function MonthCalendar({
  marks,
  selected,
  onSelect,
}: {
  marks: CalendarMark[];
  selected: string;
  onSelect: (date: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date(`${selected}T12:00:00`);
    return new Date(d.getFullYear(), d.getMonth(), 1, 12);
  });
  const today = dayKey(new Date());

  const days = useMemo(() => {
    const offset = (month.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= count; d += 1) {
      cells.push(dayKey(new Date(month.getFullYear(), month.getMonth(), d, 12)));
    }
    return cells;
  }, [month]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarMark[]>();
    for (const mark of marks) {
      if (mark.status !== "cancelled") map.set(mark.date, [...(map.get(mark.date) ?? []), mark]);
    }
    return map;
  }, [marks]);

  const move = (by: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1, 12));
  const name = month.toLocaleDateString("uk-UA", { month: "long" });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-display text-2xl" aria-live="polite">
          {name} <span className="text-muted-foreground">{month.getFullYear()}</span>
        </h2>
        <div className="flex gap-1">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Попередній місяць"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Наступний місяць"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1 text-center sm:gap-1.5">
        {WEEK.map((day) => (
          <div key={day} className="pb-1 text-xs text-muted-foreground">
            {day}
          </div>
        ))}
        {days.map((date, i) => {
          if (!date) return <span key={`gap-${i}`} />;
          const list = byDay.get(date) ?? [];
          const planned = list.some((m) => m.status === "scheduled");
          const done = list.some((m) => m.status === "completed");
          const missed = list.length > 0 && !planned && !done;
          return (
            <button
              // The month in the key replays the entrance when the month changes.
              key={date}
              type="button"
              aria-pressed={date === selected}
              aria-label={`${new Date(`${date}T12:00:00`).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}${list.length ? `, занять: ${list.length}` : ""}`}
              onClick={() => onSelect(date)}
              style={{ animationDelay: `${i * 13}ms` }}
              className={cn(
                "pop-in relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-md border border-transparent text-base font-semibold tabular-nums transition-colors hover:border-foreground/40 sm:aspect-auto sm:h-14",
                !list.length && "bg-secondary/40 text-foreground/70",
                done && "bg-primary text-primary-foreground",
                planned && !done && "border-primary bg-primary/12 text-foreground",
                missed && "bg-secondary text-muted-foreground line-through",
                date === selected && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
              )}
            >
              {Number(date.slice(8))}
              {date === today && (
                <span
                  className={cn(
                    "absolute bottom-1.5 h-0.5 w-4",
                    done ? "bg-primary-foreground" : "bg-foreground",
                  )}
                />
              )}
              {list.length > 1 && (
                <span className="absolute top-1 right-1.5 text-[10px] opacity-80">
                  {list.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-xs bg-primary" /> проведено
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-xs border border-primary bg-primary/12" /> заплановано
        </span>
      </div>
    </div>
  );
}

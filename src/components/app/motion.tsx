import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True once the element has been scrolled into view. */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (calm()) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const base = from.current;
    let frame = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, Math.max(0, (now - start) / 900));
      const next = Math.round(base + (value - base) * (1 - Math.pow(1 - k, 4)));
      from.current = next;
      setShown(next);
      if (k < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="tabular-nums">{shown}</span>;
}

/** Card with a heading; its chart is drawn only when the card scrolls into view. */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface p-4 sm:p-6", className)}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface BarItem {
  label: string;
  value: number;
  /** Shown above the bar; defaults to the value itself. */
  note?: string;
  strong?: boolean;
}

/** Bars that rise one after another. */
export function RisingBars({ items, unit }: { items: BarItem[]; unit: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div
      ref={ref}
      className="mt-5 flex h-56 items-end gap-1.5 sm:gap-3"
      role="img"
      aria-label={items.map((item) => `${item.label}: ${item.value} ${unit}`).join(", ")}
    >
      {items.map((item, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center">
          <div
            className={cn(
              "text-xs font-semibold tabular-nums transition-opacity duration-500",
              seen && item.value > 0 ? "opacity-100" : "opacity-0",
            )}
            style={{ transitionDelay: `${300 + i * 60}ms` }}
          >
            {item.note ?? item.value}
          </div>
          <div className="mt-1.5 flex min-h-0 flex-1 items-end">
            <div
              className={cn(
                "w-full origin-bottom rounded-t-sm transition-transform duration-700 ease-[cubic-bezier(0.2,1.3,0.4,1)] motion-reduce:transition-none",
                item.strong ? "bg-primary" : "bg-primary/45",
              )}
              style={{
                height: `max(3px, ${(item.value / max) * 100}%)`,
                transform: seen ? "none" : "scaleY(0)",
                transitionDelay: `${i * 60}ms`,
              }}
            />
          </div>
          <div className="mt-2 truncate text-xs text-muted-foreground">{item.label}</div>
        </div>
      ))}
    </div>
  );
}

/** Ring that fills to a percentage. */
export function RingGauge({ percent, label }: { percent: number; label: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  const length = 2 * Math.PI * 52;
  return (
    <div ref={ref} className="relative mx-auto size-48">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="var(--color-secondary)"
          strokeWidth="11"
        />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="11"
          strokeDasharray={length}
          strokeDashoffset={seen ? length * (1 - percent / 100) : length}
          className="transition-[stroke-dashoffset] duration-1200 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="score text-4xl">
          {seen ? <CountUp value={percent} /> : 0}
          <span className="text-3xl">%</span>
        </div>
        <div className="mt-1 text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

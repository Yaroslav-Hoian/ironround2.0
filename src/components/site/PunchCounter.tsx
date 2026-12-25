import { useEffect, useRef, useState } from "react";

interface PunchCounterProps {
  target: number;
  suffix?: string;
  duration?: number;
  className?: string;
}

export function PunchCounter({
  target,
  suffix = "",
  duration = 1100,
  className,
}: PunchCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(target);
  const [impact, setImpact] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || started.current) return;
        started.current = true;
        observer.disconnect();

        if (prefersReduced) {
          setCount(target);
          return;
        }

        const start = performance.now();
        const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

        const tick = (now: number) => {
          const elapsed = now - start;
          const progress = Math.min(elapsed / duration, 1);
          setCount(Math.round(easeOutExpo(progress) * target));

          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            setCount(target);
            setImpact(true);
            window.setTimeout(() => setImpact(false), 450);
          }
        };

        requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);

  return (
    <span ref={ref} className={`inline-block ${impact ? "punch-impact" : ""} ${className ?? ""}`}>
      {count}
      {suffix}
    </span>
  );
}

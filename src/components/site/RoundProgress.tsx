import { useEffect, useRef } from "react";

/** Page scroll shown as a twelve-round fight. */
export function RoundProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const rounds = room > 0 ? (window.scrollY / room) * 12 : 0;
      Array.from(bar.current?.children ?? []).forEach((node, i) => {
        const fill = Math.max(0, Math.min(1, rounds - i));
        (node.firstElementChild as HTMLElement).style.transform = `scaleX(${fill})`;
      });
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={bar} aria-hidden className="grid h-1 grid-cols-12 gap-1">
      {Array.from({ length: 12 }).map((_, i) => (
        <span key={i} className="overflow-hidden bg-rope/15">
          <span className="block h-full origin-left scale-x-0 bg-primary" />
        </span>
      ))}
    </div>
  );
}

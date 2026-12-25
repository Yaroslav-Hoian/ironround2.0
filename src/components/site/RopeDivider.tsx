import { useEffect, useRef, type PointerEvent } from "react";

const ROPES = [26, 60, 94];

/** Three ring ropes between sections. Run the cursor across and they twang. */
export function RopeDivider() {
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const ropes = useRef(ROPES.map(() => ({ x: 500, force: 0, start: 0 })));
  const lastY = useRef<number | null>(null);
  const frame = useRef(0);

  const draw = (now: number) => {
    let moving = false;
    ropes.current.forEach((rope, i) => {
      const y = ROPES[i] ?? 0;
      const t = (now - rope.start) / 1000;
      const swing = rope.force * Math.exp(-t * 3.2) * Math.cos(t * 34);
      const alive = Math.abs(rope.force) * Math.exp(-t * 3.2) > 0.3;
      moving ||= alive;
      paths.current[i]?.setAttribute(
        "d",
        `M0 ${y} Q${rope.x} ${y + (alive ? swing * 2 : 0)} 1000 ${y}`,
      );
    });
    frame.current = moving ? requestAnimationFrame(draw) : 0;
  };

  const pluck = (index: number, x: number, force: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ropes.current[index] = { x, force, start: performance.now() };
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  };

  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        ROPES.forEach((_, i) => pluck(i, 300 + i * 200, 8));
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const y = ((event.clientY - box.top) / box.height) * 120;
    const x = ((event.clientX - box.left) / box.width) * 1000;
    const before = lastY.current;
    lastY.current = y;
    if (before === null) return;
    ROPES.forEach((rope, i) => {
      if ((before - rope) * (y - rope) <= 0 && before !== y) {
        pluck(i, x, Math.max(-18, Math.min(18, (y - before) * 1.6)));
      }
    });
  };

  return (
    <div aria-hidden className="relative h-24 md:h-30">
      <svg
        ref={svg}
        viewBox="0 0 1000 120"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
        onPointerMove={onMove}
        onPointerLeave={() => (lastY.current = null)}
      >
        <rect width="1000" height="120" fill="transparent" />
        {ROPES.map((y, i) => (
          <path
            key={y}
            ref={(node) => {
              paths.current[i] = node;
            }}
            d={`M0 ${y} Q500 ${y} 1000 ${y}`}
            fill="none"
            stroke={i === 1 ? "var(--color-primary)" : "var(--color-rope)"}
            strokeWidth={5}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}

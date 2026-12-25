import { useEffect, useRef } from "react";

type Props = { count?: number; maxPile?: number; color?: string; pileOn?: string };

export function Snowfall({ count = 150, maxPile = 40, color = "#fff", pileOn }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    let W = 0,
      H = 0,
      pile = new Float32Array(0),
      raf = 0;
    type Flake = { x: number; y: number; r: number; vy: number; ph: number };

    const resize = () => {
      W = c.width = innerWidth;
      H = c.height = innerHeight;
      pile = new Float32Array(W);
    };

    const newFlake = (any: boolean): Flake => ({
      x: Math.random() * W,
      y: any ? Math.random() * H : -5,
      r: 1 + Math.random() * 2.5,
      vy: 0.5 + Math.random() * 1.2,
      ph: Math.random() * 6.28,
    });

    resize();
    const mouse = { x: -1000, y: -1000 };
    const R = 35; // радіус "лопати" курсора
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -1000;
    };
    addEventListener("pointermove", onMove);
    document.addEventListener("mouseleave", onLeave);
    addEventListener("resize", resize);
    const flakes = Array.from({ length: count }, () => newFlake(true));

    const loop = () => {
      const el = pileOn ? document.querySelector(pileOn) : null;
      const top = el ? Math.min(el.getBoundingClientRect().top, H) : H;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = color;
      for (const f of flakes) {
        f.y += f.vy;
        f.ph += 0.02;
        f.x += Math.sin(f.ph) * 0.5;
        const dx = f.x - mouse.x,
          dy = f.y - mouse.y,
          dist = Math.hypot(dx, dy);
        if (dist < R && dist > 0) {
          f.x += (dx / dist) * 3;
          f.y += (dy / dist) * 3;
        }
        const xi = Math.max(0, Math.min(W - 1, f.x | 0));
        if (f.y >= top - pile[xi]) {
          for (let d = -3; d <= 3; d++) {
            const j = xi + d;
            if (j >= 0 && j < W)
              pile[j] = Math.min(pile[j] + f.r * (1 - Math.abs(d) / 4) * 0.6, maxPile);
          }
          Object.assign(f, newFlake(false));
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.28);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(0, top);
      for (let x = Math.max(0, (mouse.x - R) | 0); x < Math.min(W, mouse.x + R); x++) {
        const dx = x - mouse.x;
        const bottom = mouse.y + Math.sqrt(R * R - dx * dx); // нижній край кола курсора
        const surface = top - pile[x]; // верх снігу в цій точці
        if (bottom > surface) pile[x] = Math.max(0, top - bottom);
      }
      for (let x = 0; x < W; x++) ctx.lineTo(x, top - pile[x]);
      ctx.lineTo(W, top);
      ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [count, maxPile, color, pileOn]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[9999]" />;
}

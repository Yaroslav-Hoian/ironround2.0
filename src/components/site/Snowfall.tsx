import { useEffect, useRef } from "react";

type Props = { count?: number; maxPile?: number; color?: string };

const SHOVEL = 35; // radius of the cursor "shovel"
const MIN_BALL = 9; // from this size the snowball can be picked up
const MAX_BALL = 34;
const GRAVITY = 0.42;

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Amount of snow inside, in square pixels. */
  snow: number;
  turn: number;
  state: "resting" | "held" | "flying";
}

interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const radius = (snow: number) => Math.min(MAX_BALL, Math.sqrt(snow / Math.PI));

/**
 * Falling snow that piles up at the bottom of the window. Sweeping the pile with
 * the cursor rolls a snowball; it can be picked up, thrown, and it shatters back
 * into the pile when it lands.
 */
export function Snowfall({ count = 150, maxPile = 40, color = "#fff" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const grip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const handle = grip.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !handle || !ctx) return;

    let W = 0;
    let H = 0;
    let pile = new Float32Array(0);
    let raf = 0;
    let last = performance.now();
    let ball: Ball | null = null;
    let crumbs: Crumb[] = [];
    let trail: { x: number; y: number; t: number }[] = [];
    const mouse = { x: -1000, y: -1000 };

    const depth = (x: number) => pile[Math.max(0, Math.min(W - 1, x | 0))] ?? 0;
    /** Drops snow onto the pile, spread around x. */
    const drop = (x: number, amount: number, spread: number) => {
      const from = Math.round(x) - spread;
      const unit = amount / (spread + 1);
      for (let i = 0; i <= spread * 2; i += 1) {
        const at = from + i;
        if (at < 0 || at >= W) continue;
        const share = unit * (1 - Math.abs(i - spread) / (spread + 1));
        pile[at] = Math.min(maxPile, (pile[at] ?? 0) + share);
      }
    };

    const resize = () => {
      const width = innerWidth;
      // Phones change only the height when the address bar hides: keep the snow then.
      if (width !== W) pile = new Float32Array(width);
      W = canvas.width = width;
      H = canvas.height = innerHeight;
      if (ball) ball.x = Math.min(ball.x, W - MAX_BALL);
    };
    resize();

    const newFlake = (anywhere: boolean) => ({
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -5,
      r: 1 + Math.random() * 2.5,
      vy: 0.5 + Math.random() * 1.2,
      ph: Math.random() * 6.28,
    });
    const flakes = Array.from({ length: count }, () => newFlake(true));

    const shatter = (b: Ball) => {
      const r = radius(b.snow);
      const pieces = Math.round(12 + r * 1.3);
      for (let i = 0; i < pieces; i += 1) {
        const angle = Math.PI + Math.random() * Math.PI;
        const speed = 1.5 + Math.random() * (2.5 + Math.min(7, Math.abs(b.vy) * 0.35));
        crumbs.push({
          x: b.x + Math.cos(angle) * r * 0.6,
          y: b.y + Math.sin(angle) * r * 0.4,
          vx: Math.cos(angle) * speed + b.vx * 0.35,
          vy: Math.sin(angle) * speed,
          r: 1.2 + Math.random() * 3.2,
        });
      }
      drop(b.x, b.snow * 0.7, Math.round(r * 2.2));
      ball = null;
    };

    /* ---- pointer ---- */

    const onMove = (event: PointerEvent) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -1000;
    };
    const grab = (event: PointerEvent) => {
      if (event.button !== 0 || !ball) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      handle.style.cursor = "grabbing";
      ball.state = "held";
      ball.vx = ball.vy = 0;
      onMove(event);
      trail = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
    };
    const drag = (event: PointerEvent) => {
      if (ball?.state !== "held") return;
      const now = performance.now();
      trail.push({ x: event.clientX, y: event.clientY, t: now });
      trail = trail.filter((point) => now - point.t < 90);
    };
    const release = () => {
      handle.style.cursor = "grab";
      if (ball?.state !== "held") return;
      const now = performance.now();
      const start = trail.find((point) => now - point.t < 90);
      const end = trail[trail.length - 1];
      ball.state = "flying";
      if (start && end && end.t > start.t) {
        // Pixels per 60 Hz frame over the last moments of the throw.
        const frames = Math.max(1, (end.t - start.t) / 16.7);
        const limit = (v: number) => Math.max(-32, Math.min(32, v));
        ball.vx = limit((end.x - start.x) / frames);
        ball.vy = limit((end.y - start.y) / frames);
      }
    };

    addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    addEventListener("resize", resize);
    handle.addEventListener("pointerdown", grab);
    handle.addEventListener("pointermove", drag);
    handle.addEventListener("pointerup", release);
    handle.addEventListener("pointercancel", release);

    /* ---- one step of 1/60 s ---- */

    const step = () => {
      for (const f of flakes) {
        f.y += f.vy;
        f.ph += 0.02;
        f.x += Math.sin(f.ph) * 0.5;
        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < SHOVEL && dist > 0) {
          f.x += (dx / dist) * 3;
          f.y += (dy / dist) * 3;
        }
        if (f.y >= H - depth(f.x)) {
          drop(f.x, f.r * 2.4, 3);
          Object.assign(f, newFlake(false));
        }
      }

      // The shovel: snow under the cursor goes into the ball.
      if (ball?.state !== "held") {
        let taken = 0;
        for (
          let x = Math.max(0, Math.ceil(mouse.x - SHOVEL));
          x < Math.min(W, mouse.x + SHOVEL);
          x += 1
        ) {
          const bottom = mouse.y + Math.sqrt(Math.max(0, SHOVEL ** 2 - (x - mouse.x) ** 2));
          const had = pile[x] ?? 0;
          if (bottom <= H - had) continue;
          const left = Math.max(0, H - bottom);
          taken += had - left;
          pile[x] = left;
        }
        if (taken > 0 && ball?.state !== "flying") {
          ball ??= { x: mouse.x, y: H, vx: 0, vy: 0, snow: 0, turn: 0, state: "resting" };
          ball.snow = Math.min(Math.PI * MAX_BALL ** 2, ball.snow + taken * 1.5);
        }
      }

      if (ball) {
        const r = radius(ball.snow);
        if (ball.state === "held") {
          ball.x += (mouse.x - ball.x) * 0.5;
          ball.y += (mouse.y - ball.y) * 0.5;
        } else if (ball.state === "flying") {
          ball.vy += GRAVITY;
          ball.x += ball.vx;
          ball.y += ball.vy;
          ball.turn += ball.vx / Math.max(8, r);
          if (ball.x < r || ball.x > W - r) {
            ball.x = Math.max(r, Math.min(W - r, ball.x));
            ball.vx *= -0.55;
          }
          if (ball.y >= H - depth(ball.x) * 0.5 - r * 0.6) shatter(ball);
        } else {
          // Rolls along the pile after the cursor while snow is being gathered.
          const near = mouse.y > H - 110 && Math.abs(mouse.x - ball.x) < 260;
          const goal = near ? Math.max(r, Math.min(W - r, mouse.x)) : ball.x;
          const move = (goal - ball.x) * 0.16;
          ball.x += move;
          ball.turn += move / Math.max(8, r);
          ball.y += (H - depth(ball.x) * 0.6 - r - ball.y) * 0.3;
        }
      }

      crumbs = crumbs.filter((c) => {
        c.vy += GRAVITY * 0.8;
        c.x += c.vx;
        c.y += c.vy;
        if (c.y < H - depth(c.x)) return true;
        drop(c.x, c.r * c.r * 2, 4);
        return false;
      });
    };

    /* ---- drawing ---- */

    const dot = (x: number, y: number, r: number) => {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 6.29);
    };

    const paint = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const f of flakes) dot(f.x, f.y, f.r);
      for (const c of crumbs) dot(c.x, c.y, c.r);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x < W; x += 1) ctx.lineTo(x, H - (pile[x] ?? 0));
      ctx.lineTo(W, H);
      ctx.fill();

      const r = ball ? radius(ball.snow) : 0;
      if (!ball || r < 3) return;
      ctx.save();
      ctx.translate(ball.x, ball.y);
      const light = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
      light.addColorStop(0, "#ffffff");
      light.addColorStop(0.6, "#e9edf4");
      light.addColorStop(1, "#aab4c6");
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 6.29);
      ctx.fill();
      // Dents turn with the ball, so rolling is visible.
      ctx.rotate(ball.turn);
      ctx.fillStyle = "rgb(140 152 176 / 0.35)";
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const far = r * (0.3 + (i % 3) * 0.2);
        dot(Math.cos(i * 2.1) * far, Math.sin(i * 2.1) * far, r * 0.1);
      }
      ctx.fill();
      ctx.restore();
    };

    const loop = (now: number) => {
      // Same speed on 60 and 165 Hz screens.
      let steps = 0;
      while (now - last >= 16.6 && steps < 3) {
        step();
        last += 16.7;
        steps += 1;
      }
      if (now - last > 50) last = now;
      if (steps) paint();
      const r = ball ? radius(ball.snow) : 0;
      if (ball && (r >= MIN_BALL || ball.state === "held")) {
        handle.style.display = "block";
        handle.style.transform = `translate(${ball.x - 42}px, ${ball.y - 42}px)`;
      } else {
        handle.style.display = "none";
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      handle.removeEventListener("pointerdown", grab);
      handle.removeEventListener("pointermove", drag);
      handle.removeEventListener("pointerup", release);
      handle.removeEventListener("pointercancel", release);
    };
  }, [count, maxPile, color]);

  return (
    <>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[9999]" />
      <div
        ref={grip}
        aria-hidden
        className="fixed top-0 left-0 z-[9999] hidden size-21 cursor-grab touch-none rounded-full select-none"
      />
    </>
  );
}

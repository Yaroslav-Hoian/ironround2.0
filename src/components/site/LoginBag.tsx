import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { GloveIcon } from "@/components/icons/GloveIcon";

export interface LoginBagHandle {
  hit: () => void;
}

/**
 * Heavy bag beside the logo. Each typed character throws one red glove at it;
 * fast typing makes the punches heavier. Left alone, the bag swings until it settles.
 */
export function LoginBag({ ref }: { ref: Ref<LoginBagHandle> }) {
  const bag = useRef<SVGGElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const body = useRef({ angle: 0, speed: 0, squash: 0, last: 0 });
  const frame = useRef(0);
  const turn = useRef(0);
  const lastHit = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const swing = (now: number) => {
    const b = body.current;
    const dt = Math.min(0.034, (now - b.last) / 1000);
    b.last = now;
    b.speed += (-b.angle * 26 - b.speed * 1.1) * dt;
    b.angle += b.speed * dt;
    b.squash *= Math.exp(-dt * 14);
    bag.current?.setAttribute(
      "transform",
      `rotate(${b.angle.toFixed(2)} 60 0) translate(60 95) scale(${(1 - b.squash).toFixed(3)} ${(1 + b.squash * 0.5).toFixed(3)}) translate(-60 -95)`,
    );
    const resting = Math.abs(b.angle) < 0.08 && Math.abs(b.speed) < 0.3;
    frame.current = resting ? 0 : requestAnimationFrame(swing);
  };

  useImperativeHandle(ref, () => ({
    hit() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const now = performance.now();
      const gap = now - lastHit.current;
      lastHit.current = now;
      // 1 for an unhurried key, up to 2.2 for a fast series
      const power = Math.max(1, Math.min(2.2, 320 / Math.max(gap, 60)));
      const fromLeft = turn.current++ % 2 === 0;
      const side = fromLeft ? 1 : -1;
      const glove = (fromLeft ? left : right).current;
      glove?.getAnimations().forEach((animation) => animation.cancel());
      glove?.animate(
        [
          { transform: `translateX(${-34 * side}px) scale(.8)`, opacity: 0 },
          { transform: "translateX(0) scale(1.1)", opacity: 1, offset: 0.35 },
          { transform: "translateX(0) scale(1.1)", opacity: 1, offset: 0.5 },
          { transform: `translateX(${-30 * side}px) scale(.85)`, opacity: 0 },
        ],
        { duration: 300 / Math.sqrt(power), easing: "ease-out" },
      );
      const b = body.current;
      // A positive angle swings the bottom of the bag left, so a hit from the left subtracts.
      b.speed = Math.max(-150, Math.min(150, b.speed - side * 55 * power));
      b.squash = Math.min(0.16, 0.07 * power);
      if (!frame.current) {
        b.last = now;
        frame.current = requestAnimationFrame(swing);
      }
    },
  }));

  return (
    <div aria-hidden className="relative -mt-12 h-44 w-30 shrink-0 lg:-mt-20 lg:h-52">
      <svg viewBox="0 0 120 176" className="size-full overflow-visible">
        <g ref={bag}>
          <path
            d="M60 -120V24M60 24 44 42M60 24l16 18"
            stroke="#8b8b90"
            strokeWidth="2.5"
            fill="none"
          />
          <rect x="38" y="40" width="44" height="122" rx="11" fill="#26262a" />
          <rect x="38" y="40" width="12" height="122" rx="6" fill="#000" opacity=".3" />
          <rect x="72" y="46" width="4" height="110" rx="2" fill="#fff" opacity=".1" />
          <path d="M38 66h44v30H38z" fill="var(--color-primary)" />
          <text x="60" y="85" textAnchor="middle" className="logo" fontSize="11" fill="#141416">
            IRON
          </text>
          <path d="M38 142h44" stroke="var(--color-primary)" strokeWidth="2.5" />
        </g>
      </svg>
      <div ref={left} className="absolute top-[42%] -left-1 text-[#d3201f] opacity-0">
        <GloveIcon className="size-11 rotate-90" />
      </div>
      <div ref={right} className="absolute top-[50%] -right-1 text-[#d3201f] opacity-0">
        <GloveIcon className="size-11 -scale-x-100 -rotate-90" />
      </div>
    </div>
  );
}

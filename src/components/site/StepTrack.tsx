import { useEffect, useRef } from "react";
import { Reveal } from "@/components/site/Reveal";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Numbered steps joined by a line. The line follows the scroll, and each
 * number is flooded with orange exactly while the line runs through it.
 */
export function StepTrack({ steps }: { steps: { title: string; text: string }[] }) {
  const list = useRef<HTMLOListElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = list.current;
    const bar = line.current;
    if (!root || !bar) return;
    const badges = [...root.querySelectorAll<HTMLElement>("[data-badge]")];
    let frame = 0;

    const draw = () => {
      frame = 0;
      const boxes = badges.map((badge) => badge.getBoundingClientRect());
      const first = boxes[0];
      const last = boxes[boxes.length - 1];
      if (!first || !last) return;
      const tip = window.innerHeight * 0.62;
      bar.style.transform = `scaleY(${clamp((tip - first.top) / (last.bottom - first.top))})`;
      badges.forEach((badge, i) => {
        const box = boxes[i];
        if (box) badge.style.setProperty("--fill", `${clamp((tip - box.top) / box.height) * 100}%`);
      });
    };
    const place = () => {
      const first = badges[0];
      const last = badges[badges.length - 1];
      if (!first || !last) return;
      // The track runs from the top of the first number to the bottom of the last one.
      const top = root.getBoundingClientRect().top;
      root.style.setProperty("--from", `${first.getBoundingClientRect().top - top}px`);
      root.style.setProperty(
        "--to",
        `${root.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom}px`,
      );
      draw();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const sizes = new ResizeObserver(place);
    sizes.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    place();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const track = "absolute top-(--from,0px) bottom-(--to,0px) left-6 w-1 sm:left-9";

  return (
    <ol ref={list} className="relative pl-20 sm:pl-28">
      <span aria-hidden className={`${track} bg-secondary`} />
      <span
        ref={line}
        aria-hidden
        className={`${track} origin-top bg-primary`}
        style={{ transform: "scaleY(0)" }}
      />
      {steps.map((step, i) => (
        <li key={step.title} className="relative py-8 md:py-12">
          <span
            data-badge
            className="score absolute top-1/2 -left-20 size-13 -translate-y-1/2 text-2xl sm:-left-28 sm:size-19 sm:text-4xl"
          >
            <span className="absolute inset-0 flex items-center justify-center rounded-md border-4 border-secondary bg-background text-muted-foreground">
              {i + 1}
            </span>
            <span
              aria-hidden
              className="absolute inset-0 flex items-center justify-center rounded-md bg-primary text-primary-foreground"
              style={{ clipPath: "inset(0 0 calc(100% - var(--fill, 0%)) 0)" }}
            >
              {i + 1}
            </span>
          </span>
          <Reveal>
            <h3 className="text-display text-2xl sm:text-3xl">{step.title}</h3>
            <p className="mt-3 text-muted-foreground sm:text-lg">{step.text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

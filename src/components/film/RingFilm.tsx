import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PunchCounter } from "@/components/site/PunchCounter";
import { cn } from "@/lib/utils";
import posterTall from "@/assets/film-tall.webp";
import posterWide from "@/assets/film-wide.webp";

const heroStats = [
  { target: 10, suffix: "+", label: "років досвіду" },
  { target: 1000, suffix: "+", label: "тренувань" },
  { target: 100, suffix: "+", label: "клієнтів" },
];

function BookButton() {
  return (
    <Button size="lg" asChild>
      <Link to="/auth" search={{ mode: "register" }}>
        Забронювати тренування <ArrowRight />
      </Link>
    </Button>
  );
}

/** from / to: part of the scroll during which the caption is on screen */
const captions: { from: number; to: number; content: ReactNode }[] = [
  {
    from: -1,
    to: 0.09,
    content: (
      <>
        <h1 className="text-display text-[clamp(2.5rem,min(12.5vw,12svh),5.75rem)]">
          <span className="slam">Бокс.</span>
          <span className="slam" style={{ animationDelay: "0.22s" }}>
            Дисципліна.
          </span>
          <span className="slam text-primary" style={{ animationDelay: "0.44s" }}>
            Результат.
          </span>
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-foreground/85 sm:text-lg">
          Індивідуальні та групові тренування з боксу для тих, хто хоче реального прогресу.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <BookButton />
          <span className="flex items-center gap-2 text-sm text-foreground/70 sm:px-3">
            <ArrowDown className="size-4 animate-bounce text-primary motion-reduce:animate-none" />
            Гортай, починаємо раунд
          </span>
        </div>
      </>
    ),
  },
  {
    from: 0.13,
    to: 0.28,
    content: (
      <>
        <h2 className="text-display text-[clamp(2.4rem,min(11.5vw,11svh),5.25rem)]">
          Арсен
          <br />
          Дмитрук
        </h2>
        <p className="mt-5 max-w-sm text-base leading-relaxed text-foreground/85 sm:text-lg">
          Майстер спорту з боксу. Понад 10 років виводить у ринг і новачків, і аматорських бійців.
        </p>
      </>
    ),
  },
  {
    from: 0.32,
    to: 0.49,
    content: (
      <>
        <h2 className="text-display text-[clamp(2.4rem,min(11.5vw,11svh),5.25rem)]">
          Один
          <br />
          на один
        </h2>
        <p className="mt-5 max-w-sm text-base leading-relaxed text-foreground/85 sm:text-lg">
          Персональна програма, робота над технікою та контроль прогресу. Уся увага тренера твоя.
        </p>
        <p className="score mt-5 text-3xl text-primary">
          450 ₴{" "}
          <span className="font-sans text-base font-medium text-foreground/70">/ заняття</span>
        </p>
      </>
    ),
  },
  {
    from: 0.54,
    to: 0.78,
    content: (
      <>
        <h2 className="text-display text-[clamp(2.4rem,min(11.5vw,11svh),5.25rem)]">
          Працює
          <br />
          весь зал
        </h2>
        <p className="mt-5 max-w-sm text-base leading-relaxed text-foreground/85 sm:text-lg">
          Група від 4 осіб: розминка, школа боксу, кросфіт, мішки та робота в парах.
        </p>
        <p className="score mt-5 text-3xl text-primary">
          350 ₴{" "}
          <span className="font-sans text-base font-medium text-foreground/70">/ заняття</span>
        </p>
      </>
    ),
  },
  {
    from: 0.86,
    to: 2,
    content: (
      <>
        <h2 className="text-display text-[clamp(2.4rem,min(11.5vw,11svh),5.25rem)]">
          Твоя рука
          <br />
          <span className="text-primary">вгорі</span>
        </h2>
        <dl className="mt-7 flex gap-7 sm:gap-10">
          {heroStats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-xs text-foreground/70 sm:text-sm">{stat.label}</dt>
              <dd className="score text-3xl sm:text-4xl">
                <PunchCounter target={stat.target} suffix={stat.suffix} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8">
          <BookButton />
        </div>
      </>
    ),
  },
];

/** Resolves once the page has loaded and the browser has nothing urgent to do. */
const calm = () =>
  new Promise<void>((resolve) => {
    const idle = () => {
      if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 800 });
      else setTimeout(resolve, 100);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });

/** Opening scroll film: a fighter walks out of the dark, trains, and wins. */
export function RingFilm() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const root = section.current;
    const surface = canvas.current;
    if (!root || !surface) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let film: import("@/components/film/scene").Film | null = null;
    let frame = 0;
    let stopped = false;
    let onScreen = true;
    let shown = -1;
    let last = 0;
    let slow = 0.016;
    let watched = 0;
    let canSimplify = true;

    const scrolled = () => {
      const room = root.offsetHeight - window.innerHeight;
      return room > 0 ? Math.max(0, Math.min(1, -root.getBoundingClientRect().top / room)) : 0;
    };

    const paintCaptions = (p: number) => {
      captions.forEach(({ from, to }, i) => {
        const layer = layers.current[i];
        if (!layer) return;
        const inside = Math.min((p - from) / 0.03, (to - p) / 0.03, 1);
        const alpha = Math.max(0, inside);
        layer.style.opacity = String(alpha);
        layer.style.visibility = alpha > 0 ? "visible" : "hidden";
        layer.style.transform = `translateY(${(p < (from + to) / 2 ? 1 : -1) * (1 - alpha) * 36}px)`;
      });
    };

    const loop = (now: number) => {
      frame = 0;
      if (stopped || !onScreen || document.hidden) return;
      const goal = scrolled();
      const step = Math.min(0.1, (now - last) / 1000);
      last = now;
      // The film glides after the scroll wheel instead of jumping with it.
      shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-step * 7));
      paintCaptions(shown);
      film?.render(shown, now / 1000);
      // A slow device: after a second of heavy frames, draw with fewer dots.
      if (film && canSimplify && step < 0.1) {
        slow = slow * 0.95 + step * 0.05;
        watched += 1;
        if (watched > 50 && slow > 0.024) {
          canSimplify = film.simplify();
          watched = 0;
          slow = 0.016;
        }
      }
      frame = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (still || frame || stopped) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const fit = () => {
      const { clientWidth, clientHeight } = surface;
      if (!film || !clientWidth || !clientHeight) return;
      film.resize(clientWidth, clientHeight);
      if (still) film.render(0.62, 1);
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      if (onScreen) wake();
    });
    observer.observe(root);
    const sizes = new ResizeObserver(fit);
    sizes.observe(surface);
    document.addEventListener("visibilitychange", wake);
    wake();

    void (async () => {
      try {
        // The page becomes usable first; until then the picture stands in for the film.
        await calm();
        if (stopped) return;
        const [{ createFilm }, parts] = await Promise.all([
          import("@/components/film/scene"),
          import("@/components/film/body").then(({ loadBody }) => loadBody()),
          document.fonts.load("700 100px Sora", "IRON"),
          document.fonts.load("700 100px Manrope", "ТРЕНЕР"),
        ]);
        if (stopped) return;
        const ready = await createFilm(surface, window.innerWidth < 768, parts);
        if (stopped) return ready.dispose();
        film = ready;
        fit();
        surface.style.opacity = "1";
      } catch (error) {
        // No WebGL: the photo of the ring stays as the backdrop.
        console.warn("Ring film is unavailable", error);
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizes.disconnect();
      document.removeEventListener("visibilitychange", wake);
      film?.dispose();
    };
  }, []);

  return (
    <section ref={section} id="home" className="film relative">
      <div className="film-stage sticky top-0 h-svh w-full overflow-hidden bg-background">
        {/* The first frame of the film: seen at once, replaced by the live scene unnoticed. */}
        <picture>
          <source media="(orientation: portrait)" srcSet={posterTall} />
          <img
            src={posterWide}
            alt=""
            className="absolute inset-0 size-full object-cover"
            fetchPriority="high"
          />
        </picture>
        <canvas
          ref={canvas}
          aria-hidden
          className="absolute inset-0 size-full opacity-0 transition-opacity duration-1000"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-background via-background/55 via-35% to-transparent md:bg-gradient-to-r md:from-background/90 md:via-background/35 md:via-45%"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent"
        />
      </div>
      <div className="film-captions pointer-events-none sticky top-0 -mt-[100svh] h-svh">
        {captions.map(({ content }, i) => (
          <div
            key={i}
            ref={(node) => {
              layers.current[i] = node;
            }}
            className={cn(
              "film-caption inset-0 mx-auto flex max-w-7xl flex-col items-start justify-end px-5 pb-12 md:justify-center md:pt-16 md:pb-0 lg:px-8",
              "[&_a]:pointer-events-auto",
            )}
          >
            {content}
          </div>
        ))}
      </div>
    </section>
  );
}

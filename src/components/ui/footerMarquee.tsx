export function FooterMarquee() {
  return (
    <div
      aria-hidden
      className="marquee-row flex select-none gap-(--marquee-gap) border-t border-border py-10 [--marquee-duration:30s] [--marquee-gap:4rem]"
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="footer-marquee-content flex min-w-full shrink-0 items-center justify-around gap-(--marquee-gap)"
        >
          {Array.from({ length: 3 }).map((_, j) => (
            <span
              key={j}
              className="text-display whitespace-nowrap text-6xl uppercase tracking-widest sm:text-8xl lg:text-9xl"
            >
              Iron<span className="text-primary">Round</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

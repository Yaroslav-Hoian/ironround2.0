import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoundProgress } from "@/components/site/RoundProgress";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const nav = [
  { hash: "home", label: "Головна" },
  { hash: "about", label: "Про тренера" },
  { hash: "services", label: "Послуги" },
  { hash: "contacts", label: "Контакти" },
];

/** Id of the last menu section whose top has passed the middle of the screen. */
function useActiveSection() {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const onScroll = () => {
      const passed = nav.filter(({ hash }) => {
        const node = document.getElementById(hash);
        return node && node.getBoundingClientRect().top < window.innerHeight / 2;
      });
      setActive(passed[passed.length - 1]?.hash ?? "home");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return active;
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
  const { user, isTrainer, loading } = useCurrentUser();
  const signedIn = !loading && !!user;
  const cabinet = isTrainer ? "/trainer" : "/dashboard";

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-background/95 to-background/60 backdrop-blur-md">
      <RoundProgress />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-18 lg:px-8">
        <Link to="/" hash="home" className="logo text-2xl md:text-3xl">
          Iron<span className="text-primary">Round</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Розділи">
          {nav.map((item) => (
            <Link
              key={item.hash}
              to="/"
              hash={item.hash}
              aria-current={active === item.hash ? "location" : undefined}
              className={cn(
                "relative px-3 py-2 text-sm font-semibold transition-colors hover:text-foreground lg:px-4",
                "after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:origin-left after:bg-primary after:transition-transform after:duration-300 lg:after:inset-x-4",
                active === item.hash
                  ? "text-foreground after:scale-x-100"
                  : "text-foreground/65 after:scale-x-0",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <Button asChild>
              <Link to={cabinet}>Мій кабінет</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link to="/auth">Увійти</Link>
              </Button>
              <Button asChild>
                <Link to="/auth" search={{ mode: "register" }}>
                  Забронювати
                </Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="-mr-2 flex size-11 cursor-pointer items-center justify-center md:hidden"
          aria-label={open ? "Закрити меню" : "Відкрити меню"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open && (
        <div className="h-[calc(100svh-4.25rem)] overflow-y-auto bg-background px-5 pt-4 pb-10 md:hidden">
          <nav className="flex flex-col" aria-label="Розділи">
            {nav.map((item, i) => (
              <Link
                key={item.hash}
                to="/"
                hash={item.hash}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${i * 60}ms` }}
                className={cn(
                  "text-display pop-in border-b border-border py-5 text-5xl",
                  active === item.hash && "text-primary",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-8 grid gap-3">
            {signedIn ? (
              <Button size="lg" asChild>
                <Link to={cabinet}>Мій кабінет</Link>
              </Button>
            ) : (
              <>
                <Button size="lg" asChild>
                  <Link to="/auth" search={{ mode: "register" }}>
                    Забронювати тренування
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link to="/auth">Увійти</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

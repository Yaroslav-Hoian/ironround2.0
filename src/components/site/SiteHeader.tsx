import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Головна" },
  { to: "/about", label: "Про тренера" },
  { to: "/services", label: "Послуги" },
  { to: "/contact", label: "Контакти" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isTrainer, loading } = useCurrentUser();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const cabinet = isTrainer ? "/trainer" : "/dashboard";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "glass" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 lg:px-8">
        <Link to="/" className="text-display text-lg tracking-widest uppercase md:text-xl">
          Iron<span className="text-primary">Round</span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-sm text-muted-foreground transition-all duration-300 hover:scale-110 hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {!loading && user ? (
            <Button
              className="transition-all duration-300 hover:scale-110"
              onClick={() => navigate({ to: cabinet })}
            >
              Мій кабінет
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                className="transition-all duration-300 hover:scale-110"
                onClick={() => navigate({ to: "/auth" })}
              >
                Увійти
              </Button>
              <Button
                className="transition-all duration-300 hover:scale-110"
                onClick={() => navigate({ to: "/auth", search: { mode: "register" } })}
              >
                Забронювати
              </Button>
            </>
          )}
        </div>

        <button className="md:hidden" aria-label="Меню" onClick={() => setOpen((v) => !v)}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open && (
        <div className="glass border-t border-border px-5 pb-6 md:hidden">
          <nav className="flex flex-col gap-1 py-3">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-3 text-base text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {!loading && user ? (
            <Button className="w-full" onClick={() => navigate({ to: cabinet })}>
              Мій кабінет
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <Button className="w-full" onClick={() => navigate({ to: "/auth" })}>
                Забронювати тренування
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

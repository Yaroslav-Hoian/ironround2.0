import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, LogOut, Menu, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  hint?: string;
}

function isPrefixOfAnother(path: string, allPaths: string[]) {
  return allPaths.some((p) => p !== path && p.startsWith(path + "/"));
}

export function AppShell({
  nav,
  title,
  action,
  children,
}: {
  nav: NavItem[];
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const { profile, isTrainer } = useCurrentUser();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const navPaths = nav.map((item) => item.to);
  const isExactPath = (to: string) => isPrefixOfAnother(to, navPaths);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    router.invalidate();
    navigate({ to: "/auth", replace: true });
  };

  const mobileNav = nav.slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <Link to="/" className="text-display px-6 py-6 text-lg tracking-widest uppercase">
          Iron<span className="text-primary">Round</span>
        </Link>
        <div className="px-6 pb-4 text-xs tracking-wide text-muted-foreground uppercase">
          {isTrainer ? "Кабінет тренера" : "Кабінет клієнта"}
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-3 pb-3">
          {nav.map((item, i) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: isExactPath(item.to) }}
              className="group relative flex min-h-12 shrink-0 grow-0 basis-12 flex-col overflow-hidden rounded-xl bg-secondary/50 px-4 py-3 text-muted-foreground transition-[flex-grow,background-color,color] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] not-data-[status=active]:hover:bg-secondary not-data-[status=active]:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none data-[status=active]:grow data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
            >
              <span className="flex items-center gap-3">
                <span className="text-[11px] tabular-nums opacity-60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 truncate text-sm font-medium">{item.label}</span>
                <item.icon className="size-4 shrink-0 transition-opacity duration-300 group-data-[status=active]:opacity-0" />
              </span>

              <span className="mt-auto flex items-end justify-between gap-3 pt-4 opacity-0 transition-opacity duration-300 group-data-[status=active]:opacity-100 group-data-[status=active]:delay-300">
                <span className="max-w-[9rem] text-xs leading-snug opacity-80">{item.hint}</span>
                <item.icon className="size-14 shrink-0 opacity-25" strokeWidth={1.25} />
              </span>
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <div className="truncate text-sm">{profile?.full_name || profile?.email}</div>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start" asChild>
            <Link to="/">
              <Home className="mr-2 size-4" /> На головну
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={signOut}>
            <LogOut className="mr-2 size-4" /> Вийти
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/85 px-5 backdrop-blur lg:px-8">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" aria-label="Меню" onClick={() => setOpen((v) => !v)}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>
          <div className="flex items-center gap-2">{action}</div>
        </header>

        {open && (
          <div className="border-b border-border bg-card px-3 py-3 lg:hidden">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
            <Button variant="ghost" size="sm" className="mt-1 w-full justify-start" asChild>
              <Link to="/" onClick={() => setOpen(false)}>
                <Home className="mr-2 size-4" /> На головну
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 w-full justify-start"
              onClick={signOut}
            >
              <LogOut className="mr-2 size-4" /> Вийти
            </Button>
          </div>
        )}

        <main className="px-5 pt-6 pb-28 lg:px-8 lg:pb-12">{children}</main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        {mobileNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="flex flex-col items-center gap-1 py-2.5 text-[10px] text-muted-foreground"
            activeProps={{ className: "text-primary" }}
            activeOptions={{ exact: isExactPath(item.to) }}
          >
            <item.icon className="size-5" />
            <span className="max-w-full truncate px-1">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="surface p-5">
      <div className="flex items-start justify-between">
        <span className="text-xs tracking-wide text-muted-foreground uppercase">{label}</span>
        {Icon && <Icon className="size-4 text-primary" />}
      </div>
      <div className="text-display mt-3 text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={cn("surface flex flex-col items-center px-6 py-14 text-center")}>
      <h3 className="text-base font-medium">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingBlock() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="surface h-28 animate-pulse" />
      ))}
    </div>
  );
}

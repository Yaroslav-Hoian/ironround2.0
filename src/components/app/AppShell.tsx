import { useState, type ReactNode } from "react";
import { TelegramPrompt } from "@/components/app/TelegramConnect";
import { CountUp } from "@/components/app/motion";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Ellipsis, ExternalLink, LogOut } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/useAuth";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown inside the open rectangle of the current page. */
  hint: string;
  /** The main action: highlighted in the menu. */
  primary?: boolean;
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
  const { userId, profile, isTrainer } = useCurrentUser();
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

  // Five fit on a phone. Longer menus keep four there and fold the rest away.
  const bottom = nav.length > 5 ? nav.slice(0, 4) : nav;
  const folded = nav.slice(bottom.length);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <Link to="/" className="logo px-6 py-6 text-lg">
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
              className="group relative flex min-h-12 shrink-0 grow-0 basis-12 flex-col overflow-hidden rounded-2xl bg-secondary/50 px-4 py-3 text-muted-foreground transition-[flex-grow,background-color,color] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] not-data-[status=active]:hover:bg-secondary not-data-[status=active]:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none data-[status=active]:grow data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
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
        <div className="border-t border-sidebar-border p-3">
          <div className="truncate px-3 py-2 text-sm font-semibold">
            {profile?.full_name || profile?.email}
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start" asChild>
            <Link to="/">
              <ExternalLink /> На сайт
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={signOut}>
            <LogOut /> Вийти
          </Button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
            <h1 className="text-display truncate py-1 text-xl lg:text-2xl">{title}</h1>
            <div className="flex shrink-0 items-center gap-2">
              {action}
              {nav.length <= 5 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Вийти з кабінету"
                  onClick={signOut}
                >
                  <LogOut />
                </Button>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
          {userId && <TelegramPrompt userId={userId} />}
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Меню кабінету"
      >
        {bottom.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: isExactPath(item.to) }}
            className="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold text-foreground/65 data-[status=active]:text-primary"
          >
            <span
              className={cn(
                "flex h-7 items-center justify-center",
                item.primary && "w-11 rounded-md bg-primary text-primary-foreground",
              )}
            >
              <item.icon className="size-5.5" />
            </span>
            {item.label}
          </Link>
        ))}
        {folded.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-16 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold text-foreground/65"
          >
            <span className="flex h-7 items-center">
              <Ellipsis className="size-5.5" />
            </span>
            Ще
          </button>
        )}
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-xl px-4 pb-8">
          <SheetHeader className="px-2 text-left">
            <SheetTitle>{profile?.full_name || "Кабінет"}</SheetTitle>
            <SheetDescription>{isTrainer ? "Кабінет тренера" : "Кабінет клієнта"}</SheetDescription>
          </SheetHeader>
          <div className="mt-3 grid gap-1">
            {folded.map((item) => (
              <Button
                key={item.to}
                variant="ghost"
                size="lg"
                className="justify-start px-3"
                asChild
              >
                <Link to={item.to} onClick={() => setOpen(false)}>
                  <item.icon className="text-primary" /> {item.label}
                </Link>
              </Button>
            ))}
            <Button variant="ghost" size="lg" className="justify-start px-3" asChild>
              <Link to="/">
                <ExternalLink /> На сайт
              </Link>
            </Button>
            <Button variant="ghost" size="lg" className="justify-start px-3" onClick={signOut}>
              <LogOut /> Вийти
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export interface Stat {
  label: string;
  value: number;
  unit?: string;
}

/** Key numbers in one strip instead of a wall of cards. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-4">
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className="pop-in flex flex-col-reverse justify-end bg-card p-4 sm:p-5"
          style={{ animationDelay: `${i * 70}ms` }}
        >
          <dt className="mt-1.5 text-sm text-muted-foreground">{stat.label}</dt>
          <dd className="score text-3xl sm:text-4xl">
            <CountUp value={stat.value} />
            {stat.unit && (
              <span className="ml-1 font-sans text-base font-semibold text-muted-foreground">
                {stat.unit}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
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
      <h3 className="text-display text-2xl">{title}</h3>
      <p className="mt-3 max-w-sm text-muted-foreground">{description}</p>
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

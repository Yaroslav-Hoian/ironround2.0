import { Link } from "@tanstack/react-router";

const tabs = [
  { to: "/trainer/workouts", label: "Тренування" },
  { to: "/trainer/exercises", label: "Вправи" },
] as const;

/** Workouts and the exercises they are built from live side by side. */
export function LibraryTabs() {
  return (
    <nav className="mb-5 grid h-12 max-w-sm grid-cols-2 gap-1 rounded-lg bg-secondary p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          className="flex items-center justify-center rounded-md font-semibold text-muted-foreground transition-colors data-[status=active]:bg-background data-[status=active]:text-foreground"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

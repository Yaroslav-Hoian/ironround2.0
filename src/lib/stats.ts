import type { Booking, WorkoutSession } from "@/lib/types";

/** The last n calendar months, oldest first: { key: "2026-12", label: "гру" } */
export function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1, 12);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("uk-UA", { month: "short" }).replace(".", ""),
      current: i === n - 1,
    };
  });
}

export const bookingsPerMonth = (list: Booking[], n = 6) =>
  lastMonths(n).map(({ key, label, current }) => ({
    label,
    value: list.filter((b) => b.status === "completed" && b.date.startsWith(key)).length,
    strong: current,
  }));

/** Share of past bookings the client actually came to. Cancelled and future ones do not count. */
export function attendance(list: Booking[]) {
  const came = list.filter((b) => b.status === "completed").length;
  const missed = list.filter((b) => b.status === "no-show").length;
  return came + missed ? Math.round((came / (came + missed)) * 100) : 0;
}

export const totalMinutes = (list: WorkoutSession[]) =>
  Math.round(list.reduce((sum, s) => sum + s.actual_duration, 0) / 60);

export const byTime = (a: Booking, b: Booking) =>
  (a.date + a.start_time).localeCompare(b.date + b.start_time);

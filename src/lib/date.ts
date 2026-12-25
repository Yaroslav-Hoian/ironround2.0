/** Local calendar day as "YYYY-MM-DD". */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** "2026-12-28" → "пн, 28 грудня" */
export const formatDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("uk-UA", {
    weekday: "short",
    day: "numeric",
    month: "long",
  });

/** Whole days between today and a "YYYY-MM-DD" date, in words. */
export function daysUntil(date: string) {
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  const days = Math.round((new Date(`${date}T12:00:00`).getTime() - now.getTime()) / 86_400_000);
  if (days <= 0) return "сьогодні";
  if (days === 1) return "завтра";
  const last = days % 10;
  const teen = days % 100 > 10 && days % 100 < 15;
  const word = !teen && last === 1 ? "день" : !teen && last > 1 && last < 5 ? "дні" : "днів";
  return `через ${days} ${word}`;
}

import type { BookingSettings } from "@/lib/types";

export const DEFAULT_BOOKING_SETTINGS: Omit<BookingSettings, "trainer_id"> = {
  weekday_start: "17:30",
  weekday_end: "20:30",
  weekend_start: "09:30",
  weekend_end: "13:00",
  step_minutes: 60,
};

const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
};

export const timeFromMinutes = (total: number) =>
  `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

export function bookingSlots(date: string, settings?: BookingSettings | null) {
  const current = settings ?? { trainer_id: "", ...DEFAULT_BOOKING_SETTINGS };
  const day = new Date(`${date}T12:00:00`).getDay();
  const weekend = day === 0 || day === 6;
  const start = minutesOf(weekend ? current.weekend_start : current.weekday_start);
  const end = minutesOf(weekend ? current.weekend_end : current.weekday_end);
  const slots: string[] = [];
  for (let minute = start; minute + current.step_minutes <= end; minute += current.step_minutes) {
    slots.push(timeFromMinutes(minute));
  }
  return slots;
}

export function bookingEndTime(start: string, stepMinutes: number) {
  return timeFromMinutes(minutesOf(start) + stepMinutes);
}

export function filterPastSlots(date: string, slots: string[]) {
  const today = new Date().toISOString().slice(0, 10);
  if (date !== today) return slots;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return slots.filter((s) => minutesOf(s) > nowMinutes);
}

export function isDayOff(date: string, daysOff: { date: string }[]) {
  return daysOff.some((d) => d.date === date);
}

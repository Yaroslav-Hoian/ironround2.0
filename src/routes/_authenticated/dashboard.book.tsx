import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useCurrentUser } from "@/hooks/useAuth";
import { useBookingSettings, usePrimaryTrainer, useDaysOff } from "@/hooks/useData";
import { bookedSlots, createBooking, updateProfile } from "@/services/api";
import { formatPhone, isValidPhone, PHONE_HINT, PHONE_PLACEHOLDER } from "@/lib/phone";
import { PhoneInput } from "@/components/app/PhoneInput";
import { bookingEndTime, bookingSlots, filterPastSlots, isDayOff } from "@/lib/bookingSchedule";
import { dayKey, formatDay } from "@/lib/date";
import type { WorkoutType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/book")({
  validateSearch: (search: Record<string, unknown>): { date?: string } =>
    typeof search["date"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search["date"])
      ? { date: search["date"] }
      : {},
  head: () => ({ meta: [{ title: "Бронювання — IRON ROUND" }] }),
  component: BookPage,
});

function BookPage() {
  const { userId, profile } = useCurrentUser();
  const trainer = usePrimaryTrainer();
  const settings = useBookingSettings(trainer.data);
  const daysOff = useDaysOff(trainer.data ?? undefined);
  const wanted = Route.useSearch().date;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const days = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d;
      }),
    [],
  );

  const [date, setDate] = useState(() =>
    wanted && days.some((d) => dayKey(d) === wanted) ? wanted : dayKey(new Date()),
  );
  const [slot, setSlot] = useState<string | null>(null);
  const [type, setType] = useState<WorkoutType>("individual");
  const [phone, setPhone] = useState("");
  const [boxing, setBoxing] = useState(5);
  const [fitness, setFitness] = useState(5);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (profile?.phone) setPhone(formatPhone(profile.phone));
  }, [profile?.phone]);

  const taken = useQuery({
    queryKey: ["slots", trainer.data, date],
    queryFn: () => bookedSlots(trainer.data!, date),
    enabled: !!trainer.data,
  });

  useEffect(() => setSlot(null), [date]);
  const dayIsOff = isDayOff(date, daysOff.data ?? []);
  const slots = useMemo(() => {
    if (dayIsOff) return [];
    return filterPastSlots(date, bookingSlots(date, settings.data));
  }, [date, settings.data, dayIsOff]);

  const confirm = async () => {
    if (!userId || !trainer.data || !slot) return;
    if (!isValidPhone(phone)) {
      toast.error(PHONE_HINT);
      return;
    }
    setPending(true);
    try {
      const end = bookingEndTime(slot, settings.data?.step_minutes ?? 60);
      await createBooking({
        client_id: userId,
        trainer_id: trainer.data,
        workout_id: null,
        date,
        start_time: slot,
        end_time: end,
        client_phone: phone,
        boxing_level: boxing,
        fitness_level: fitness,
        type,
      });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      await queryClient.invalidateQueries({ queryKey: ["slots"] });
      await updateProfile(userId, { phone }).catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success("Тренування заброньовано");
      navigate({ to: "/dashboard/bookings" });
    } catch {
      toast.error("Цей час уже зайнятий або сталася помилка");
    } finally {
      setPending(false);
    }
  };

  if (!trainer.isLoading && !trainer.data) {
    return (
      <AppShell nav={clientNav} title="Забронювати">
        <EmptyState
          title="Тренер ще не зареєстрований"
          description="Щойно тренер створить обліковий запис, бронювання стане доступним."
        />
      </AppShell>
    );
  }

  return (
    <AppShell nav={clientNav} title="Записатись">
      <div className="mx-auto max-w-3xl space-y-9">
        <Step n={1} title="Формат">
          <div className="grid gap-3 sm:grid-cols-2">
            {formats.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={type === f.value}
                onClick={() => setType(f.value)}
                className={cn(
                  "flex cursor-pointer items-end justify-between rounded-xl border p-5 text-left transition-colors",
                  type === f.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary/60",
                )}
              >
                <span className="text-display text-4xl">{f.label}</span>
                <span className="font-bold">{f.price}</span>
              </button>
            ))}
          </div>
        </Step>

        <Step n={2} title="День">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:px-0">
            {days.map((d, i) => {
              const key = dayKey(d);
              const active = key === date;
              const off = isDayOff(key, daysOff.data ?? []);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDate(key)}
                  style={{ animationDelay: `${i * 30}ms` }}
                  className={cn(
                    "pop-in min-w-18 shrink-0 cursor-pointer rounded-lg border py-3 text-center transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:border-primary/60",
                    off && !active && "text-muted-foreground line-through",
                  )}
                >
                  <span className="block text-xs">
                    {i === 0 ? "сьогодні" : d.toLocaleDateString("uk-UA", { weekday: "short" })}
                  </span>
                  <span className="score my-1.5 block text-4xl">{d.getDate()}</span>
                  <span className="block text-xs">
                    {d.toLocaleDateString("uk-UA", { month: "short" })}
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step n={3} title="Час">
          {dayIsOff ? (
            <p className="text-muted-foreground">Цей день вихідний. Обери іншу дату.</p>
          ) : slots.length === 0 && !taken.isLoading ? (
            <p className="text-muted-foreground">Вільних годин більше немає. Обери іншу дату.</p>
          ) : (
            <div key={date} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((s, i) => {
                const busy = (taken.data ?? []).includes(s);
                const active = slot === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={active}
                    disabled={busy || taken.isLoading}
                    onClick={() => setSlot(s)}
                    style={{ animationDelay: `${i * 50}ms` }}
                    className={cn(
                      "score pop-in h-16 cursor-pointer rounded-lg border text-3xl transition-colors disabled:cursor-not-allowed",
                      busy &&
                        "border-transparent bg-secondary/40 text-muted-foreground line-through",
                      !busy && active && "border-primary bg-primary text-primary-foreground",
                      !busy && !active && "border-border bg-card hover:border-primary/60",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </Step>

        <Step n={4} title="Про тебе">
          <div className="surface space-y-6 p-5">
            <div>
              <Label htmlFor="booking-phone">Номер телефону</Label>
              <PhoneInput
                id="booking-phone"
                className="mt-2"
                placeholder={PHONE_PLACEHOLDER}
                value={phone}
                onValueChange={setPhone}
              />
            </div>
            <LevelPicker label="Навички боксу" value={boxing} onChange={setBoxing} />
            <LevelPicker label="Фізична форма" value={fitness} onChange={setFitness} />
            <p className="text-sm text-muted-foreground">
              Оціни себе від 1 до 10, щоб тренер підібрав навантаження.
            </p>
          </div>
        </Step>

        <div className="sticky bottom-20 z-10 lg:bottom-5">
          <Button
            size="lg"
            className="h-15 w-full shadow-elevated disabled:bg-secondary disabled:text-foreground/70 disabled:opacity-100"
            disabled={!slot || pending}
            onClick={confirm}
          >
            {pending && <Loader2 className="animate-spin" />}
            {slot ? `Записатись: ${formatDay(date)}, ${slot}` : "Обери час"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

const formats: { value: WorkoutType; label: string; price: string }[] = [
  { value: "individual", label: "Індивідуальне", price: "450 ₴" },
  { value: "group", label: "Групове", price: "350 ₴" },
];

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-display mb-4 flex items-baseline gap-3 text-4xl">
        <span className="text-primary">{n}</span> {title}
      </h2>
      {children}
    </section>
  );
}

function LevelPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-end justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="score text-4xl text-primary">{value}</span>
      </div>
      <Slider
        className="mt-3 py-2"
        min={1}
        max={10}
        step={1}
        value={[value]}
        onValueChange={([next]) => onChange(next ?? value)}
        aria-label={label}
      />
    </div>
  );
}

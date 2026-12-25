import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/hooks/useAuth";
import { useBookingSettings, usePrimaryTrainer, useDaysOff } from "@/hooks/useData";
import { bookedSlots, createBooking, updateProfile } from "@/services/api";
import { formatPhone, isValidPhone, PHONE_HINT, PHONE_PLACEHOLDER } from "@/lib/phone";
import { PhoneInput } from "@/components/app/PhoneInput";
import { bookingEndTime, bookingSlots, filterPastSlots, isDayOff } from "@/lib/bookingSchedule";
import type { WorkoutType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/book")({
  head: () => ({ meta: [{ title: "Бронювання — IRON ROUND" }] }),
  component: BookPage,
});

function BookPage() {
  const { userId, profile } = useCurrentUser();
  const trainer = usePrimaryTrainer();
  const settings = useBookingSettings(trainer.data);
  const daysOff = useDaysOff(trainer.data);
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

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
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
    <AppShell nav={clientNav} title="Забронювати">
      <div className="space-y-6">
        <div className="surface p-5">
          <Label>Дата</Label>
          <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {days.map((d) => {
              const key = d.toISOString().slice(0, 10);
              const active = key === date;
              const off = isDayOff(key, daysOff.data ?? []);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDate(key)}
                  className={cn(
                    "min-w-16 shrink-0 rounded-xl border px-3 py-3 text-center transition-colors",
                    off && "opacity-40",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary/50 hover:border-primary/50",
                  )}
                >
                  <div className="text-[10px] uppercase opacity-80">
                    {d.toLocaleDateString("uk-UA", { weekday: "short" })}
                  </div>
                  <div className="text-lg leading-tight font-semibold">{d.getDate()}</div>
                  <div className="text-[10px] opacity-80">
                    {d.toLocaleDateString("uk-UA", { month: "short" })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="surface p-5">
          <Label>Тип тренування</Label>
          <Tabs value={type} onValueChange={(v) => setType(v as WorkoutType)} className="mt-3">
            <TabsList>
              <TabsTrigger value="individual">Індивідуальне</TabsTrigger>
              <TabsTrigger value="group">Групове</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="surface p-5">
          <Label htmlFor="booking-phone">Номер телефону</Label>
          <PhoneInput
            id="booking-phone"
            className="mt-3"
            placeholder={PHONE_PLACEHOLDER}
            value={phone}
            onValueChange={setPhone}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Ваш актуальний номер телефону. {PHONE_HINT}
          </p>
        </div>

        <div className="surface p-5">
          <Label>Самооцінка</Label>
          <p className="mt-2 text-xs text-muted-foreground">
            Оцініть себе цілими числами від 1 до 10 — тренер підбере навантаження.
          </p>
          <div className="mt-4 space-y-5">
            <LevelPicker label="Навички боксу" value={boxing} onChange={setBoxing} />
            <LevelPicker label="Фізична підготовка" value={fitness} onChange={setFitness} />
          </div>
        </div>

        <div className="surface p-5">
          <Label>Вільний час</Label>
          {dayIsOff ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Цей день вихідний. Оберіть іншу дату.
            </p>
          ) : slots.length === 0 && !taken.isLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">
              На сьогодні більше немає вільних годин. Оберіть іншу дату.
            </p>
          ) : taken.isLoading ? (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map((s) => (
                <div key={s} className="h-11 animate-pulse rounded-lg bg-secondary" />
              ))}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {slots.map((s) => {
                const busy = (taken.data ?? []).includes(s);
                const active = slot === s;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => setSlot(s)}
                    className={cn(
                      "h-11 rounded-lg border text-sm transition-colors",
                      busy &&
                        "cursor-not-allowed border-border bg-secondary/30 text-muted-foreground line-through",
                      !busy && active && "border-primary bg-primary text-primary-foreground",
                      !busy && !active && "border-border bg-secondary/60 hover:border-primary/60",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="sticky bottom-20 lg:bottom-4">
          <Button
            size="lg"
            className="w-full shadow-elevated"
            disabled={!slot || pending}
            onClick={confirm}
          >
            {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {slot ? `Забронювати ${date} о ${slot}` : "Оберіть час"}
          </Button>
        </div>
      </div>
    </AppShell>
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
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-primary">{value}/10</span>
      </div>
      <div className="mt-2 grid grid-cols-10 gap-1.5">
        {Array.from({ length: 10 }).map((_, i) => {
          const n = i + 1;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className={cn(
                "h-10 rounded-lg border text-sm transition-colors",
                n === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary/60 hover:border-primary/60",
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

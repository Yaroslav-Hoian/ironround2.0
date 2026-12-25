import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit3, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBookingSettings, useDaysOff } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { saveBookingSettings, addDayOff, removeDayOff } from "@/services/api";
import type { BookingSettings } from "@/lib/types";

const steps = [30, 45, 60, 90, 120];
const shortTime = (value?: string) => value?.slice(0, 5) ?? "—";

export function BookingSettingsCard() {
  const { userId } = useCurrentUser();
  const settings = useBookingSettings(userId);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<BookingSettings | null>(null);
  const [pending, setPending] = useState(false);
  const daysOff = useDaysOff(userId);
  const [newDayOff, setNewDayOff] = useState("");
  const [daysOffPending, setDaysOffPending] = useState(false);

  useEffect(() => {
    if (settings.data) setDraft(settings.data);
  }, [settings.data]);

  const change = <K extends keyof BookingSettings>(key: K, value: BookingSettings[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const save = async () => {
    if (!draft) return;
    if (draft.weekday_start > draft.weekday_end || draft.weekend_start > draft.weekend_end) {
      toast.error("Час завершення має бути не раніше початку");
      return;
    }
    setPending(true);
    try {
      await saveBookingSettings(draft);
      await queryClient.invalidateQueries({ queryKey: ["booking-settings", userId] });
      toast.success("Графік бронювання оновлено");
      setOpen(false);
    } catch {
      toast.error("Не вдалося зберегти графік");
    } finally {
      setPending(false);
    }
  };

  const value = settings.data;

  const addOff = async () => {
    if (!userId || !newDayOff) return;
    setDaysOffPending(true);
    try {
      await addDayOff(userId, newDayOff);
      await queryClient.invalidateQueries({ queryKey: ["days-off", userId] });
      setNewDayOff("");
      toast.success("Вихідний день додано");
    } catch {
      toast.error("Не вдалося додати вихідний день");
    } finally {
      setDaysOffPending(false);
    }
  };

  const removeOff = async (id: string) => {
    try {
      await removeDayOff(id);
      await queryClient.invalidateQueries({ queryKey: ["days-off", userId] });
      toast.success("Вихідний день видалено");
    } catch {
      toast.error("Не вдалося видалити");
    }
  };

  return (
    <div className="surface max-w-xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium">Години бронювання</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Цей графік визначає доступний час для всіх записів.
          </p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Редагувати години бронювання"
          onClick={() => setOpen(true)}
          disabled={!value}
        >
          <Edit3 />
        </Button>
      </div>
      {settings.isLoading ? (
        <div className="mt-4 h-20 animate-pulse rounded-md bg-secondary" />
      ) : (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Пн–Пт</dt>
            <dd className="mt-1 font-medium">
              {shortTime(value?.weekday_start)}–{shortTime(value?.weekday_end)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Сб–Нд</dt>
            <dd className="mt-1 font-medium">
              {shortTime(value?.weekend_start)}–{shortTime(value?.weekend_end)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Крок</dt>
            <dd className="mt-1 font-medium">{value?.step_minutes ?? 60} хвилин</dd>
          </div>
        </dl>
      )}

      <div className="mt-6 border-t border-border pt-5">
        <h3 className="text-sm font-medium">Вихідні дні</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Дати, у які клієнти не зможуть нічого забронювати.
        </p>

        <div className="mt-3 flex gap-2">
          <Input
            type="date"
            value={newDayOff}
            onChange={(e) => setNewDayOff(e.target.value)}
            min={new Date().toISOString().slice(0, 10)}
          />
          <Button onClick={addOff} disabled={!newDayOff || daysOffPending}>
            {daysOffPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Додати
          </Button>
        </div>

        {daysOff.data && daysOff.data.length > 0 && (
          <ul className="mt-3 space-y-2">
            {daysOff.data.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between rounded-lg bg-secondary/60 px-3 py-2 text-sm"
              >
                <span>{d.date.split("-").reverse().join(".")}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Видалити вихідний день"
                  onClick={() => removeOff(d.id)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Години бронювання</DialogTitle>
            <DialogDescription>
              Окремо налаштуйте доступний час у будні та вихідні.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="space-y-5">
              <div>
                <Label>Понеділок–П'ятниця</Label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <Input
                    type="time"
                    aria-label="Початок у будні"
                    value={shortTime(draft.weekday_start)}
                    onChange={(e) => change("weekday_start", e.target.value)}
                  />
                  <Input
                    type="time"
                    aria-label="Завершення у будні"
                    value={shortTime(draft.weekday_end)}
                    onChange={(e) => change("weekday_end", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Субота–Неділя</Label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <Input
                    type="time"
                    aria-label="Початок у вихідні"
                    value={shortTime(draft.weekend_start)}
                    onChange={(e) => change("weekend_start", e.target.value)}
                  />
                  <Input
                    type="time"
                    aria-label="Завершення у вихідні"
                    value={shortTime(draft.weekend_end)}
                    onChange={(e) => change("weekend_end", e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Крок бронювання</Label>
                <Select
                  value={String(draft.step_minutes)}
                  onValueChange={(v) => change("step_minutes", Number(v))}
                >
                  <SelectTrigger className="mt-2 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {steps.map((step) => (
                      <SelectItem key={step} value={String(step)}>
                        {step} хвилин
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Скасувати
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}Зберегти
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

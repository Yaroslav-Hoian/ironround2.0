import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Plus, Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBookingSettings, useManagedClients, useDaysOff } from "@/hooks/useData";
import { createManagedClient, scheduleTraining, searchClientAccounts } from "@/services/api";
import {
  formatPhone,
  isValidPhone,
  normalizePhone,
  PHONE_HINT,
  PHONE_PLACEHOLDER,
  phoneDigits,
} from "@/lib/phone";
import { PhoneInput } from "@/components/app/PhoneInput";
import { bookingEndTime, bookingSlots, filterPastSlots, isDayOff } from "@/lib/bookingSchedule";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ClientContact, WorkoutType } from "@/lib/types";

interface Props {
  trainerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScheduleDialog({ trainerId, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const managed = useManagedClients(trainerId);
  const settings = useBookingSettings(trainerId);
  const daysOff = useDaysOff(trainerId);

  const [query, setQuery] = useState("");
  const [type, setType] = useState<WorkoutType>("individual");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("");
  const [comment, setComment] = useState("");
  const [picked, setPicked] = useState<ClientContact[]>([]);
  const [pending, setPending] = useState(false);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const accounts = useQuery({
    queryKey: ["client-search", query],
    queryFn: () => searchClientAccounts(query),
    enabled: open,
  });

  const dayIsOff = isDayOff(date, daysOff.data ?? []);
  const slots = useMemo(() => {
    if (dayIsOff) return [];
    return filterPastSlots(date, bookingSlots(date, settings.data));
  }, [date, settings.data, dayIsOff]);

  useEffect(() => {
    if (time && !slots.includes(time)) {
      setTime("");
    }
  }, [slots, time]);

  const options = useMemo(() => {
    const manual: ClientContact[] = (managed.data ?? [])
      .filter(
        (c) =>
          query.trim() === "" ||
          c.full_name.toLowerCase().includes(query.toLowerCase()) ||
          (phoneDigits(query) !== "" && phoneDigits(c.phone).includes(phoneDigits(query))),
      )
      .map((c) => ({ id: c.id, kind: "manual" as const, full_name: c.full_name, phone: c.phone }));
    const all = [...manual, ...(accounts.data ?? [])];
    return all.filter((c) => !picked.some((p) => p.id === c.id));
  }, [managed.data, accounts.data, query, picked]);

  const pick = (c: ClientContact) => {
    setPicked((prev) => (type === "individual" ? [c] : [...prev, c]));
  };

  const addManual = async () => {
    if (newName.trim().length < 2) {
      toast.error("Введіть ім'я клієнта");
      return;
    }
    if (!isValidPhone(newPhone)) {
      toast.error(PHONE_HINT);
      return;
    }
    setPending(true);
    try {
      await createManagedClient(trainerId, {
        full_name: newName.trim(),
        phone: normalizePhone(newPhone),
      });
      await queryClient.invalidateQueries({ queryKey: ["managed-clients", trainerId] });
      toast.success("Клієнта додано");
      setNewName("");
      setNewPhone("");
      setAdding(false);
    } catch {
      toast.error("Не вдалося додати клієнта");
    } finally {
      setPending(false);
    }
  };

  const save = async () => {
    if (picked.length === 0) {
      toast.error("Додайте щонайменше одного клієнта");
      return;
    }
    if (dayIsOff) {
      toast.error("Цей день позначено як вихідний");
      return;
    }
    if (!time) {
      toast.error("Оберіть доступний час");
      return;
    }
    setPending(true);
    try {
      await scheduleTraining({
        trainer_id: trainerId,
        participants: picked,
        date,
        start_time: time,
        end_time: bookingEndTime(time, settings.data?.step_minutes ?? 60),
        type,
        comment,
      });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Тренування заплановано");
      setPicked([]);
      setComment("");
      onOpenChange(false);
    } catch (err) {
      console.error("scheduleTraining failed:", err);
      toast.error("Не вдалося зберегти тренування");
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Запланувати тренування</DialogTitle>
          <DialogDescription>
            Оберіть клієнтів, тип, дату й час. Клієнти побачать заняття у своєму кабінеті.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div>
            <Label>Тип</Label>
            <Tabs
              value={type}
              onValueChange={(v) => {
                setType(v as WorkoutType);
                if (v === "individual") setPicked((p) => p.slice(0, 1));
              }}
              className="mt-2"
            >
              <TabsList>
                <TabsTrigger value="individual">Індивідуальне</TabsTrigger>
                <TabsTrigger value="group">Групове</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div>
            <Label>Клієнти</Label>
            {picked.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {picked.map((c) => (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs text-primary"
                  >
                    {c.full_name}
                    <button
                      type="button"
                      aria-label={`Прибрати ${c.full_name}`}
                      onClick={() => setPicked((prev) => prev.filter((x) => x.id !== c.id))}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Пошук за номером або іменем"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Додати нового клієнта"
                onClick={() => setAdding((v) => !v)}
              >
                <Plus className="size-4" />
              </Button>
            </div>

            {adding && (
              <div className="mt-3 space-y-3 rounded-xl bg-secondary/50 p-3">
                <Input
                  placeholder="Ім'я клієнта"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <PhoneInput
                  placeholder={PHONE_PLACEHOLDER}
                  value={newPhone}
                  onValueChange={setNewPhone}
                />
                <Button type="button" size="sm" onClick={addManual} disabled={pending}>
                  Зберегти клієнта
                </Button>
              </div>
            )}

            <ul className="mt-3 max-h-52 space-y-1 overflow-y-auto">
              {options.length === 0 ? (
                <li className="px-1 py-2 text-xs text-muted-foreground">Нічого не знайдено</li>
              ) : (
                options.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => pick(c)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"
                    >
                      <span>
                        {c.full_name}
                        <span className="ml-2 text-xs text-muted-foreground">
                          {formatPhone(c.phone)}
                        </span>
                      </span>
                      <Plus className="size-4 text-primary" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="plan-date">Дата</Label>
              <Input
                id="plan-date"
                type="date"
                className="mt-1.5"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="plan-time">Час</Label>
              <Select value={time} onValueChange={setTime} disabled={dayIsOff}>
                <SelectTrigger id="plan-time" className="mt-1.5 w-full">
                  <SelectValue placeholder={dayIsOff ? "Вихідний день" : "Оберіть час"} />
                </SelectTrigger>
                <SelectContent>
                  {slots.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      {dayIsOff ? "Цей день позначено як вихідний" : "Немає доступних слотів"}
                    </div>
                  ) : (
                    slots.map((slot) => (
                      <SelectItem key={slot} value={slot}>
                        {slot}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="plan-comment">Коментар (необов'язково)</Label>
            <Textarea
              id="plan-comment"
              className="mt-1.5"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <Button className="w-full" onClick={save} disabled={pending}>
            {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Зберегти тренування
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

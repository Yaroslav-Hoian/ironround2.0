import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronRight, Loader2, Phone, Search, Trash2 } from "lucide-react";
import { formatDay } from "@/lib/date";
import { AppShell, EmptyState } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/app/PhoneInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useBookings, useClients, useManagedClients } from "@/hooks/useData";
import { useCurrentUser } from "@/hooks/useAuth";
import { createManagedClient, deleteManagedClient } from "@/services/api";
import {
  formatPhone,
  isValidPhone,
  normalizePhone,
  phoneDigits,
  PHONE_HINT,
  PHONE_PLACEHOLDER,
  telHref,
} from "@/lib/phone";

type ClientFilter = "all" | "registered" | "manual";

export const Route = createFileRoute("/_authenticated/trainer/clients/")({
  head: () => ({ meta: [{ title: "Клієнти — IRON ROUND" }] }),
  component: ClientsPage,
});

function ClientsPage() {
  const { userId } = useCurrentUser();
  const clients = useClients();
  const managed = useManagedClients(userId ?? undefined);
  const bookings = useBookings();
  const queryClient = useQueryClient();

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);
  const [filter, setFilter] = useState<ClientFilter>("all");
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const stats = (id: string) => {
    const list = (bookings.data ?? []).filter(
      (b) => b.client_id === id || b.managed_client_id === id,
    );
    const past = list.filter((b) => b.status === "completed");
    const next = list
      .filter((b) => b.status === "scheduled")
      .sort((a, b) => (a.date + a.start_time).localeCompare(b.date + b.start_time))[0];
    return { total: list.length, completed: past.length, next };
  };

  const addClient = async () => {
    if (!userId) return;
    if (name.trim().length < 2) {
      toast.error("Введіть ім'я клієнта");
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error(PHONE_HINT);
      return;
    }
    setPending(true);
    try {
      await createManagedClient(userId, { full_name: name.trim(), phone: normalizePhone(phone) });
      await queryClient.invalidateQueries({ queryKey: ["managed-clients", userId] });
      toast.success("Клієнта додано");
      setName("");
      setPhone("");
      setAddOpen(false);
    } catch {
      toast.error("Не вдалося додати клієнта");
    } finally {
      setPending(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteManagedClient(toDelete.id);
      await queryClient.invalidateQueries({ queryKey: ["managed-clients", userId] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Клієнта видалено");
    } catch {
      toast.error("Не вдалося видалити клієнта");
    } finally {
      setToDelete(null);
    }
  };

  const isEmpty = (clients.data?.length ?? 0) === 0 && (managed.data?.length ?? 0) === 0;
  const searchDigits = phoneDigits(search);
  const registeredClients = (clients.data ?? []).filter(
    (client) => searchDigits === "" || phoneDigits(client.phone ?? "").includes(searchDigits),
  );
  const manualClients = (managed.data ?? []).filter(
    (client) => searchDigits === "" || phoneDigits(client.phone).includes(searchDigits),
  );

  return (
    <AppShell
      nav={trainerNav}
      title="Клієнти"
      action={
        <Button size="sm" onClick={() => setAddOpen(true)}>
          Додати клієнта
        </Button>
      }
    >
      {clients.isLoading ? (
        <div className="surface h-48 animate-pulse" />
      ) : isEmpty ? (
        <EmptyState
          title="Ще немає клієнтів"
          description="Додайте клієнта вручну або дочекайтесь реєстрації в застосунку."
        />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Select value={filter} onValueChange={(value) => setFilter(value as ClientFilter)}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Всі клієнти</SelectItem>
                <SelectItem value="registered">Зареєстровані</SelectItem>
                <SelectItem value="manual">Додані вручну</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                inputMode="tel"
                placeholder="Пошук за номером телефону"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          {(filter === "all" || filter === "registered") && (
            <section>
              <h2 className="text-lg font-bold">Зареєстровані</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {registeredClients.map((c) => {
                  const s = stats(c.id);
                  return (
                    <Link
                      key={c.id}
                      to="/trainer/clients/$id"
                      params={{ id: c.id }}
                      className="surface flex items-center justify-between p-5 transition-colors hover:border-primary/50"
                    >
                      <div>
                        <div className="text-lg font-bold">{c.full_name || c.email}</div>
                        {c.phone && (
                          <div className="mt-1 text-xs text-primary">{formatPhone(c.phone)}</div>
                        )}
                        <div className="mt-1 text-xs text-muted-foreground">
                          {s.completed} проведених · {s.total} записів
                        </div>
                        {s.next && (
                          <div className="mt-1 text-xs text-primary">
                            Наступне: {formatDay(s.next.date)} о {s.next.start_time.slice(0, 5)}
                          </div>
                        )}
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  );
                })}
                {registeredClients.length === 0 && (
                  <p className="text-sm text-muted-foreground">Поки нікого немає.</p>
                )}
              </div>
            </section>
          )}

          {(filter === "all" || filter === "manual") && (
            <section>
              <h2 className="text-lg font-bold">Додані вручну</h2>
              <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {manualClients.map((c) => {
                  const s = stats(c.id);
                  return (
                    <div key={c.id} className="surface flex items-start justify-between p-5">
                      <div>
                        <div className="text-lg font-bold">{c.full_name}</div>
                        <a
                          href={telHref(c.phone)}
                          className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <Phone className="size-3" /> {formatPhone(c.phone)}
                        </a>
                        <div className="mt-1 text-xs text-muted-foreground">
                          {s.completed} проведених · {s.total} записів
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Видалити ${c.full_name}`}
                        onClick={() => setToDelete({ id: c.id, name: c.full_name })}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  );
                })}
                {manualClients.length === 0 && (
                  <p className="text-sm text-muted-foreground">Поки нікого немає.</p>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Новий клієнт</DialogTitle>
            <DialogDescription>
              Клієнт без реєстрації — його можна одразу записувати на тренування.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="c-name">Ім'я</Label>
              <Input
                id="c-name"
                className="mt-1.5"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="c-phone">Номер телефону</Label>
              <PhoneInput
                id="c-phone"
                className="mt-1.5"
                placeholder={PHONE_PLACEHOLDER}
                value={phone}
                onValueChange={setPhone}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">{PHONE_HINT}</p>
            </div>
            <Button className="w-full" onClick={addClient} disabled={pending}>
              {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
              Зберегти
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Видалити клієнта?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.name} та його записи у вашому розкладі буде видалено. Дані інших клієнтів
              не постраждають.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Видалити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

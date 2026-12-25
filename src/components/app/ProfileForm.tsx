import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/app/PhoneInput";
import { Label } from "@/components/ui/label";
import { useCurrentUser } from "@/hooks/useAuth";
import { updateProfile } from "@/services/api";
import { formatPhone, isValidPhone, PHONE_HINT, PHONE_PLACEHOLDER } from "@/lib/phone";

export function ProfileForm() {
  const { userId, profile } = useCurrentUser();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setPhone(profile?.phone ? formatPhone(profile.phone) : "");
  }, [profile?.full_name, profile?.phone]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!isValidPhone(phone)) {
      toast.error(PHONE_HINT);
      return;
    }
    setPending(true);
    try {
      await updateProfile(userId, { full_name: fullName, phone });
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success("Профіль оновлено");
    } catch {
      toast.error("Не вдалося зберегти профіль");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="surface max-w-xl space-y-4 p-5">
      <div>
        <Label htmlFor="full_name">Ім'я та прізвище</Label>
        <Input
          id="full_name"
          className="mt-1.5"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="phone">Телефон</Label>
        <PhoneInput
          id="phone"
          className="mt-1.5"
          value={phone}
          onValueChange={setPhone}
          placeholder={PHONE_PLACEHOLDER}
        />
        <p className="mt-1.5 text-xs text-muted-foreground">{PHONE_HINT}</p>
      </div>
      <div>
        <Label>Email</Label>
        <Input className="mt-1.5" value={profile?.email ?? ""} disabled />
      </div>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
        Зберегти
      </Button>
    </form>
  );
}

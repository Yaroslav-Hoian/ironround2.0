import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { trainerNav } from "@/components/app/navigation";
import { ProfileForm } from "@/components/app/ProfileForm";
import { BookingSettingsCard } from "@/components/app/BookingSettingsCard";
import { TelegramConnect } from "@/components/app/TelegramConnect";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/trainer/settings")({
  head: () => ({ meta: [{ title: "Налаштування — IRON ROUND" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { userId } = useCurrentUser();
  return (
    <AppShell nav={trainerNav} title="Налаштування">
      <div className="space-y-6">
        <ProfileForm />
        <TelegramConnect userId={userId!} />
        <BookingSettingsCard />
      </div>
    </AppShell>
  );
}

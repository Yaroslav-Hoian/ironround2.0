import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { ProfileForm } from "@/components/app/ProfileForm";
import { TelegramConnect } from "@/components/app/TelegramConnect";
import { useCurrentUser } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/dashboard/profile")({
  head: () => ({ meta: [{ title: "Профіль — IRON ROUND" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { userId } = useCurrentUser();

  return (
    <AppShell nav={clientNav} title="Профіль">
      <div className="space-y-6">
        <ProfileForm />
        <TelegramConnect userId={userId!} />
      </div>
    </AppShell>
  );
}

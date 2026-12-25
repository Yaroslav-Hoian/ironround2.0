import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { ProfileForm } from "@/components/app/ProfileForm";
import { TelegramConnect } from "@/components/app/TelegramConnect";
import { Button } from "@/components/ui/button";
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
        <section className="surface max-w-xl p-5">
          <h2 className="text-lg font-bold">Анкета для тренера</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Мета, досвід, здоров'я і зручний графік. Бачите тільки ти і тренер.
          </p>
          <Button variant="secondary" className="mt-4" asChild>
            <Link to="/dashboard/questionnaire">Відкрити анкету</Link>
          </Button>
        </section>
        <TelegramConnect userId={userId!} />
      </div>
    </AppShell>
  );
}

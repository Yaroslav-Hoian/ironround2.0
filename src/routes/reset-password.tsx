import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/app/PasswordInput";
import { Label } from "@/components/ui/label";
import { getRole } from "@/services/api";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Новий пароль — IRON ROUND" },
      {
        name: "description",
        content: "Створіть новий пароль для свого кабінету IRON ROUND.",
      },
      { property: "og:title", content: "Новий пароль — IRON ROUND" },
      { property: "og:description", content: "Відновлення доступу до кабінету IRON ROUND." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => setReady(!!session));
    return () => subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Мінімум 6 символів");
      return;
    }
    if (password !== repeat) {
      toast.error("Паролі не збігаються");
      return;
    }
    setPending(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (error) {
      toast.error("Не вдалося змінити пароль. Запросіть новий лист.");
      return;
    }
    toast.success("Пароль змінено");
    // Той самий користувач і та сама сесія — лише повертаємо його у власний кабінет.
    const { data } = await supabase.auth.getUser();
    const role = data.user ? await getRole(data.user.id).catch(() => null) : null;
    navigate({ to: role === "trainer" ? "/trainer" : "/dashboard" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <Link
          to="/auth"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> До входу
        </Link>
        <h1 className="text-display text-2xl">Новий пароль</h1>
        {!ready ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Відкрийте цю сторінку за посиланням із листа для скидання пароля.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="new-password">Новий пароль</Label>
              <PasswordInput
                id="new-password"
                className="mt-1.5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="repeat-password">Повторіть пароль</Label>
              <PasswordInput
                id="repeat-password"
                className="mt-1.5"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2 className="mr-2 size-4 animate-spin" />} Зберегти пароль
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

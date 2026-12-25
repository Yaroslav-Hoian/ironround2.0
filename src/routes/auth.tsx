import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/app/PasswordInput";
import { PhoneInput } from "@/components/app/PhoneInput";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getRole } from "@/services/api";
import { isValidPhone, normalizePhone, PHONE_HINT, PHONE_PLACEHOLDER } from "@/lib/phone";
import { signInWithTelegram, telegramProblem, useInTelegram } from "@/lib/telegram";
import { LoginBag, type LoginBagHandle } from "@/components/site/LoginBag";
import { RopeDivider } from "@/components/site/RopeDivider";
import { Snowfall } from "@/components/site/Snowfall";
import heroImg from "@/assets/hero-boxer.webp";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Вхід та реєстрація — IRON ROUND" },
      {
        name: "description",
        content:
          "Увійдіть у кабінет IRON ROUND, щоб бронювати тренування з боксу та бачити свій прогрес.",
      },
      { property: "og:title", content: "Вхід та реєстрація — IRON ROUND" },
      { property: "og:description", content: "Кабінет клієнта боксерської студії." },
    ],
  }),
  component: AuthPage,
});

const loginSchema = z.object({
  email: z.string().email("Введіть коректний email"),
  password: z.string().min(6, "Мінімум 6 символів"),
});

const registerSchema = loginSchema.extend({
  full_name: z.string().min(2, "Введіть ім'я"),
  phone: z.string().refine(isValidPhone, PHONE_HINT),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [pending, setPending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const inTelegram = useInTelegram();
  const bag = useRef<LoginBagHandle>(null);

  const onForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(resetEmail)) {
      toast.error("Введіть коректний email");
      return;
    }
    setPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setPending(false);
    if (error) {
      toast.error("Не вдалося надіслати лист. Спробуйте пізніше.");
      return;
    }
    setResetSent(true);
  };

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("mode=register")) {
      setTab("register");
    }
  }, []);

  const goToCabinet = async (userId: string) => {
    const role = await getRole(userId).catch(() => null);
    navigate({ to: role === "trainer" ? "/trainer" : "/dashboard" });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void goToCabinet(data.session.user.id);
    });
  }, []);

  // Signing in through Telegram may finish while this page is already open.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        window.setTimeout(() => void goToCabinet(session.user.id), 0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const onTelegram = async () => {
    setPending(true);
    const result = await signInWithTelegram();
    setPending(false);
    if (result !== "ok") toast.error(telegramProblem(result));
  };

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", full_name: "", phone: "" },
  });

  const onLogin = async (values: LoginValues) => {
    setPending(true);
    const { data, error } = await supabase.auth.signInWithPassword(values);
    setPending(false);
    if (error) {
      toast.error(
        error.message.includes("Invalid login")
          ? "Невірний email або пароль"
          : "Не вдалося увійти. Спробуйте ще раз.",
      );
      return;
    }
    toast.success("Вітаємо!");
    await goToCabinet(data.user.id);
  };

  const onRegister = async (values: RegisterValues) => {
    setPending(true);
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: values.full_name, phone: normalizePhone(values.phone) },
      },
    });
    setPending(false);
    if (error) {
      toast.error(
        error.message.includes("already registered")
          ? "Такий email вже зареєстровано"
          : "Не вдалося створити акаунт",
      );
      return;
    }
    if (data.session) {
      await goToCabinet(data.session.user.id);
      return;
    }
    setEmailSent(true);
  };

  return (
    <div className="relative min-h-svh overflow-x-clip lg:grid lg:grid-cols-[1.1fr_1fr]">
      <Snowfall />
      <div className="relative hidden overflow-hidden lg:block">
        <img src={heroImg} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-background/10" />
        <div className="absolute inset-y-0 right-0 w-40 bg-gradient-to-l from-background to-transparent" />
        <div className="absolute inset-x-0 bottom-0 pb-8">
          <p className="text-display max-w-xl px-10 text-5xl xl:text-6xl">
            Твоя сила починається з першого удару
          </p>
          <RopeDivider />
        </div>
      </div>

      <div className="flex justify-center px-5 pt-6 pb-24 lg:items-center lg:py-10">
        {/* Only the fact that something was typed reaches the bag, never the text. */}
        <div className="w-full max-w-sm" onInput={() => bag.current?.hit()}>
          <Link
            to="/"
            className="inline-flex items-center gap-2 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> На головну
          </Link>

          <div className="flex items-end justify-between">
            <div className="pb-6">
              <div className="logo text-2xl">
                Iron<span className="text-primary">Round</span>
              </div>
            </div>
            <LoginBag ref={bag} />
          </div>

          {forgot ? (
            <div className="surface mt-4 p-6">
              <h1 className="text-lg">Відновлення пароля</h1>
              {resetSent ? (
                <>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Ми надіслали лист на {resetEmail}. Перейдіть за посиланням у листі, щоб
                    встановити новий пароль.
                  </p>
                  <Button
                    variant="secondary"
                    className="mt-5 w-full"
                    onClick={() => {
                      setForgot(false);
                      setResetSent(false);
                    }}
                  >
                    Повернутись до входу
                  </Button>
                </>
              ) : (
                <form onSubmit={onForgot} className="mt-4 space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Введіть email, і ми надішлемо лист для скидання пароля.
                  </p>
                  <div>
                    <Label htmlFor="reset-email">Email</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      className="mt-1.5"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={pending}>
                    {pending && <Loader2 className="mr-2 size-4 animate-spin" />} Надіслати лист
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setForgot(false)}
                  >
                    Назад
                  </Button>
                </form>
              )}
            </div>
          ) : emailSent ? (
            <div className="surface mt-4 p-6">
              <h1 className="text-lg">Підтвердіть пошту</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Ми надіслали лист на вашу адресу. Перейдіть за посиланням у листі, щоб завершити
                реєстрацію та увійти.
                {inTelegram && " Після цього повернись сюди, у бот, і увійди."}
              </p>
              <Button
                variant="secondary"
                className="mt-5 w-full"
                onClick={() => setEmailSent(false)}
              >
                Назад
              </Button>
            </div>
          ) : (
            <>
              <Tabs
                value={tab}
                onValueChange={(v) => setTab(v as "login" | "register")}
                className="mt-2"
              >
                <TabsList className="h-12 w-full">
                  <TabsTrigger value="login" className="h-10 flex-1 text-base">
                    Вхід
                  </TabsTrigger>
                  <TabsTrigger value="register" className="h-10 flex-1 text-base">
                    Реєстрація
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {tab === "login" ? (
                <form onSubmit={loginForm.handleSubmit(onLogin)} className="mt-6 space-y-4">
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      className="mt-1.5"
                      {...loginForm.register("email")}
                    />
                    <FieldError message={loginForm.formState.errors.email?.message} />
                  </div>
                  <div>
                    <Label htmlFor="password">Пароль</Label>
                    <PasswordInput
                      id="password"
                      autoComplete="current-password"
                      className="mt-1.5"
                      {...loginForm.register("password")}
                    />
                    <FieldError message={loginForm.formState.errors.password?.message} />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={pending}>
                    {pending && <Loader2 className="mr-2 size-4 animate-spin" />} Увійти
                  </Button>
                  {inTelegram && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      className="w-full"
                      disabled={pending}
                      onClick={onTelegram}
                    >
                      <Send /> Увійти через Telegram
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      setResetEmail(loginForm.getValues("email"));
                      setForgot(true);
                    }}
                  >
                    Забули пароль?
                  </Button>
                </form>
              ) : (
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="mt-6 space-y-4">
                  <div>
                    <Label htmlFor="full_name">Ім'я</Label>
                    <Input
                      id="full_name"
                      autoComplete="name"
                      className="mt-1.5"
                      {...registerForm.register("full_name")}
                    />
                    <FieldError message={registerForm.formState.errors.full_name?.message} />
                  </div>
                  <div>
                    <Label htmlFor="r-phone">Номер телефону</Label>
                    <PhoneInput
                      id="r-phone"
                      className="mt-1.5"
                      placeholder={PHONE_PLACEHOLDER}
                      value={registerForm.watch("phone")}
                      onValueChange={(value) =>
                        registerForm.setValue("phone", value, {
                          shouldValidate: registerForm.formState.isSubmitted,
                        })
                      }
                    />
                    <FieldError message={registerForm.formState.errors.phone?.message} />
                  </div>
                  <div>
                    <Label htmlFor="r-email">Email</Label>
                    <Input
                      id="r-email"
                      type="email"
                      autoComplete="email"
                      className="mt-1.5"
                      {...registerForm.register("email")}
                    />
                    <FieldError message={registerForm.formState.errors.email?.message} />
                  </div>
                  <div>
                    <Label htmlFor="r-password">Пароль</Label>
                    <PasswordInput
                      id="r-password"
                      autoComplete="new-password"
                      className="mt-1.5"
                      {...registerForm.register("password")}
                    />
                    <FieldError message={registerForm.formState.errors.password?.message} />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={pending}>
                    {pending && <Loader2 className="mr-2 size-4 animate-spin" />} Створити акаунт
                  </Button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-destructive">{message}</p>;
}

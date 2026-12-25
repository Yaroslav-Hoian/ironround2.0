import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, LoadingBlock } from "@/components/app/AppShell";
import { clientNav } from "@/components/app/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/useAuth";
import { useMyQuestionnaire } from "@/hooks/useQuestionnaire";
import { NO_LIMITS, questionnaire, type Answers, type Field } from "@/lib/questionnaire";
import { cn } from "@/lib/utils";
import { saveQuestionnaire } from "@/services/api";

export const Route = createFileRoute("/_authenticated/dashboard/questionnaire")({
  head: () => ({ meta: [{ title: "Анкета — IRON ROUND" }] }),
  component: QuestionnairePage,
});

function QuestionnairePage() {
  const { userId } = useCurrentUser();
  const { mine, isLoading, isError, refetch } = useMyQuestionnaire(userId);

  return (
    <AppShell nav={clientNav} title="Анкета">
      {isLoading || !userId ? (
        <LoadingBlock />
      ) : isError ? (
        // Never show an empty form here: saving it would wipe the earlier answers.
        <div className="surface mx-auto max-w-xl p-6 text-center">
          <p className="text-lg font-bold">Анкета зараз не відкривається</p>
          <p className="mt-2 text-muted-foreground">Спробуй ще раз трохи згодом.</p>
          <Button variant="secondary" className="mt-5" onClick={() => refetch()}>
            Спробувати ще раз
          </Button>
        </div>
      ) : (
        <QuestionnaireForm key={mine?.updated_at ?? "new"} userId={userId} saved={mine?.answers} />
      )}
    </AppShell>
  );
}

function QuestionnaireForm({ userId, saved }: { userId: string; saved: Answers | undefined }) {
  const [answers, setAnswers] = useState<Answers>(saved ?? {});
  const [pending, setPending] = useState(false);
  const [changed, setChanged] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const set = (key: string, value: string | string[]) => {
    setAnswers((old) => ({ ...old, [key]: value }));
    setChanged(true);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      await saveQuestionnaire(userId, answers);
      setChanged(false);
      toast.success("Анкету збережено. Тренер її вже бачить.");
      await queryClient.invalidateQueries({ queryKey: ["questionnaires"] });
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("Не вдалося зберегти анкету. Відповіді лишилися на екрані, спробуй ще раз.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-4 lg:space-y-5">
      <p className="text-muted-foreground">
        Дві хвилини, і тренер підготує заняття саме під тебе. Відповіді можна змінити будь-коли.
      </p>
      {questionnaire.map((section) => (
        <fieldset key={section.title} className="surface p-5 sm:p-7">
          <legend className="sr-only">{section.title}</legend>
          <h2 aria-hidden className="text-xl font-bold">
            {section.title}
          </h2>
          {section.note && <p className="mt-2 text-sm text-muted-foreground">{section.note}</p>}
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {section.fields.map((field) => (
              <FieldInput
                key={field.key}
                field={field}
                value={answers[field.key]}
                onChange={(value) => set(field.key, value)}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-20 z-10 lg:bottom-5">
        <Button type="submit" size="lg" className="w-full shadow-elevated" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Зберегти анкету
        </Button>
      </div>
    </form>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
}) {
  const id = `q-${field.key}`;
  const text = typeof value === "string" ? value : "";

  if (field.kind === "number") {
    return (
      <div>
        <Label htmlFor={id}>{field.label}</Label>
        <div className="relative mt-2">
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            min={field.min}
            max={field.max}
            className="pr-14"
            value={text}
            onChange={(event) => onChange(event.target.value)}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
            {field.unit}
          </span>
        </div>
      </div>
    );
  }

  if (field.kind === "text") {
    return (
      <div className="sm:col-span-3">
        <Label htmlFor={id}>{field.label}</Label>
        <Textarea
          id={id}
          rows={2}
          maxLength={400}
          className="mt-2"
          placeholder={field.placeholder}
          value={text}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    );
  }

  const list = Array.isArray(value) ? value : [];
  const toggle = (option: string) => {
    if (field.kind === "one") return onChange(text === option ? "" : option);
    if (list.includes(option)) return onChange(list.filter((item) => item !== option));
    // "No limits" and a concrete limit cannot both be true.
    if (option === NO_LIMITS) return onChange([NO_LIMITS]);
    onChange([...list.filter((item) => item !== NO_LIMITS), option]);
  };

  return (
    <div role="group" aria-labelledby={id} className="sm:col-span-3">
      <div id={id} className="text-sm font-medium">
        {field.label}
      </div>
      {field.hint && <p className="mt-0.5 text-sm text-muted-foreground">{field.hint}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {field.options.map((option) => {
          const active = field.kind === "one" ? text === option : list.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(option)}
              className={cn(
                "min-h-11 cursor-pointer rounded-md border px-4 text-sm font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background/60 hover:border-primary/60",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

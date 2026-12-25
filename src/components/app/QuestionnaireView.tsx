import { TriangleAlert } from "lucide-react";
import { Panel } from "@/components/app/motion";
import { healthWarning, isFilled, questionnaire, type Questionnaire } from "@/lib/questionnaire";

/** The client's answers, as the trainer reads them. Empty fields are left out. */
export function QuestionnaireView({ data }: { data: Questionnaire | undefined }) {
  if (!data) {
    return (
      <Panel title="Анкета">
        <p className="mt-2 text-muted-foreground">Клієнт ще не заповнив анкету.</p>
      </Panel>
    );
  }
  const { answers } = data;
  const warning = healthWarning(answers);
  const sections = questionnaire
    .map((section) => ({
      ...section,
      fields: section.fields.filter((field) => isFilled(answers[field.key])),
    }))
    .filter((section) => section.fields.length > 0);

  return (
    <Panel
      title="Анкета"
      action={
        <span className="text-sm text-muted-foreground">
          Оновлено {new Date(data.updated_at).toLocaleDateString("uk-UA")}
        </span>
      }
    >
      {warning && (
        <p className="mt-3 flex items-start gap-3 rounded-lg bg-warning/12 p-4 font-semibold text-warning">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" /> Зверни увагу: {warning}
        </p>
      )}
      <div className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
        {sections.map((section) => (
          <section key={section.title}>
            <h3 className="font-bold text-primary">{section.title}</h3>
            <dl className="mt-2 divide-y divide-border">
              {section.fields.map((field) => {
                const value = answers[field.key];
                return (
                  <div key={field.key} className="flex justify-between gap-5 py-2.5 text-sm">
                    <dt className="text-muted-foreground">{field.label}</dt>
                    <dd className="max-w-[60%] text-right font-medium break-words">
                      {Array.isArray(value) ? value.join(", ") : value}
                      {field.kind === "number" && ` ${field.unit}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}
      </div>
    </Panel>
  );
}

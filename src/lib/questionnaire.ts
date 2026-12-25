/** Answers are stored as { field key: text | list of texts }. */
export type Answers = Record<string, string | string[]>;

export interface Questionnaire {
  client_id: string;
  answers: Answers;
  updated_at: string;
}

interface FieldBase {
  key: string;
  label: string;
  hint?: string;
}
export type Field = FieldBase &
  (
    | { kind: "one" | "many"; options: string[] }
    | { kind: "number"; unit: string; min: number; max: number }
    | { kind: "text"; placeholder: string }
  );

export const NO_LIMITS = "Обмежень немає";

export const questionnaire: { title: string; note?: string; fields: Field[] }[] = [
  {
    title: "Мета",
    fields: [
      {
        key: "goals",
        label: "Чого хочеш досягти?",
        hint: "Можна вибрати кілька.",
        kind: "many",
        options: [
          "Поставити техніку",
          "Форма й витривалість",
          "Схуднути",
          "Набрати силу",
          "Самозахист",
          "Виступати на змаганнях",
          "Зняти стрес",
        ],
      },
      {
        key: "experience",
        label: "Досвід у боксі",
        kind: "one",
        options: ["Починаю з нуля", "До пів року", "До двох років", "Понад два роки"],
      },
      {
        key: "sport",
        label: "Інший спорт",
        kind: "text",
        placeholder: "Наприклад: футбол, 3 роки",
      },
    ],
  },
  {
    title: "Фізичні дані",
    fields: [
      { key: "age", label: "Вік", kind: "number", unit: "років", min: 5, max: 99 },
      { key: "height", label: "Зріст", kind: "number", unit: "см", min: 90, max: 230 },
      { key: "weight", label: "Вага", kind: "number", unit: "кг", min: 20, max: 250 },
      {
        key: "hand",
        label: "Сильна рука",
        kind: "one",
        options: ["Права", "Ліва", "Однаково"],
      },
      {
        key: "activity",
        label: "Звичайний день",
        kind: "one",
        options: ["Переважно сиджу", "Багато ходжу", "Фізична робота"],
      },
    ],
  },
  {
    title: "Здоров'я",
    note: "Це побачать тільки ти і тренер. Можна не заповнювати, але так навантаження буде безпечнішим.",
    fields: [
      {
        key: "health",
        label: "Що врахувати?",
        kind: "many",
        options: [
          NO_LIMITS,
          "Кисті",
          "Плечі",
          "Спина",
          "Коліна",
          "Серце або тиск",
          "Дихання",
          "Нещодавня травма",
        ],
      },
      {
        key: "healthNote",
        label: "Подробиці",
        kind: "text",
        placeholder: "Наприклад: розтягнення зап'ястка у вересні",
      },
    ],
  },
  {
    title: "Як тренуватись",
    fields: [
      {
        key: "format",
        label: "Формат",
        kind: "one",
        options: ["Індивідуально", "У групі", "Ще думаю"],
      },
      {
        key: "learning",
        label: "Як легше вчитися?",
        kind: "one",
        options: ["Коли вся увага на мені", "Коли поруч ще хтось працює"],
      },
      {
        key: "intensity",
        label: "Навантаження на старті",
        kind: "one",
        options: ["Спокійне", "Середнє", "Високе"],
      },
      {
        key: "sparring",
        label: "Спаринги",
        kind: "one",
        options: ["Хочу", "Можливо, згодом", "Не цікаво"],
      },
      {
        key: "priority",
        label: "Що важливіше?",
        kind: "one",
        options: ["Програма саме під мене", "Доступніша ціна"],
      },
    ],
  },
  {
    title: "Графік",
    fields: [
      {
        key: "perWeek",
        label: "Тренувань на тиждень",
        kind: "one",
        options: ["1", "2", "3", "4 і більше"],
      },
      {
        key: "days",
        label: "Зручні дні",
        kind: "many",
        options: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
      },
      {
        key: "schedule",
        label: "Який у тебе графік?",
        kind: "one",
        options: ["Плаваючий", "Стабільний"],
      },
      {
        key: "note",
        label: "Що ще варто знати тренеру?",
        kind: "text",
        placeholder: "Побажання, запитання, попередній тренер",
      },
    ],
  },
];

const KEY_FIELDS = ["goals", "experience", "health", "perWeek"];

export const isFilled = (value: Answers[string] | undefined) => !!value && value.length > 0;

/** The trainer has enough to plan the first session. */
export const isReady = (answers: Answers) => KEY_FIELDS.every((key) => isFilled(answers[key]));

/** What the trainer must not miss, or null. */
export function healthWarning(answers: Answers | undefined) {
  const list = answers?.["health"];
  const limits = Array.isArray(list) ? list.filter((item) => item !== NO_LIMITS) : [];
  const note = answers?.["healthNote"];
  if (typeof note === "string" && note.trim()) limits.push(note.trim());
  return limits.length ? limits.join(", ") : null;
}

/* ------------- answers of the "Твій формат" quiz on the main page ------------- */

const QUIZ_KEY = "ironround-quiz";

/** choices: 0 or 1 for each of the four quiz questions. */
export function rememberQuiz(choices: number[], group: boolean) {
  const at = <T>(i: number, options: [T, T]) => options[choices[i] === 1 ? 1 : 0];
  const answers: Answers = {
    goals: [at(0, ["Поставити техніку", "Форма й витривалість"])],
    learning: at(1, ["Коли вся увага на мені", "Коли поруч ще хтось працює"]),
    schedule: at(2, ["Плаваючий", "Стабільний"]),
    priority: at(3, ["Програма саме під мене", "Доступніша ціна"]),
    format: group ? "У групі" : "Індивідуально",
  };
  try {
    localStorage.setItem(QUIZ_KEY, JSON.stringify(answers));
  } catch {
    // Without storage the quiz still shows its result, it just cannot be carried over.
  }
}

export function pendingQuiz(): Answers | null {
  try {
    return JSON.parse(localStorage.getItem(QUIZ_KEY) ?? "null") as Answers | null;
  } catch {
    return null;
  }
}

export function forgetQuiz() {
  try {
    localStorage.removeItem(QUIZ_KEY);
  } catch {
    // see rememberQuiz()
  }
}

/** The quiz adds to goals and updates the rest of its fields. */
export function withQuiz(answers: Answers, quiz: Answers): Answers {
  const list = (value: Answers[string] | undefined) => (Array.isArray(value) ? value : []);
  return {
    ...answers,
    ...quiz,
    goals: [...new Set([...list(answers["goals"]), ...list(quiz["goals"])])],
  };
}

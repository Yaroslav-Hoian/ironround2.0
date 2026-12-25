import { useSyncExternalStore } from "react";

/** Warm-up games on the landing page. Results live only in this browser (localStorage). */
export type QuestId =
  "bag" | "reaction" | "combo" | "targets" | "slip" | "memory" | "find" | "count" | "quiz";
type ScoredGame = Exclude<QuestId, "quiz">;

const ids: QuestId[] = [
  "bag",
  "reaction",
  "combo",
  "targets",
  "slip",
  "memory",
  "find",
  "count",
  "quiz",
];

interface QuestState {
  done: QuestId[];
  best: Partial<Record<ScoredGame, number>>;
  sound: boolean;
}

/** Games where a smaller number is a better result. */
const lowerWins: ScoredGame[] = ["reaction", "find", "count"];

const KEY = "ironround-warmup";
const initial: QuestState = { done: [], best: {}, sound: false };
let state = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<QuestState> | null;
    if (!saved) return;
    state = {
      done: ids.filter((id) => saved.done?.includes(id)),
      best: saved.best ?? {},
      sound: saved.sound === true,
    };
  } catch {
    // Storage is blocked or damaged: quests still work, just without saving.
  }
}

function update(next: QuestState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // see load()
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getQuests = () => {
  load();
  return state;
};

export const useQuests = () => useSyncExternalStore(subscribe, getQuests, () => initial);

export function completeQuest(id: QuestId) {
  const current = getQuests();
  if (current.done.includes(id)) return;
  update({ ...current, done: [...current.done, id] });
}

export function saveBest(game: ScoredGame, value: number) {
  const current = getQuests();
  const previous = current.best[game];
  const better =
    previous === undefined || (lowerWins.includes(game) ? value < previous : value > previous);
  if (better) update({ ...current, best: { ...current.best, [game]: value } });
}

export const toggleSound = () => update({ ...getQuests(), sound: !getQuests().sound });

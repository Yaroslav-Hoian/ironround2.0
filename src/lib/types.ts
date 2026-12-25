import { generateId } from "./utils";

export type Role = "trainer" | "client";
export type WorkoutType = "individual" | "group" | "both";
export type BookingStatus = "scheduled" | "completed" | "cancelled" | "no-show";
export type ExerciseSection = "warmup" | "school" | "pairs" | "bag";

export const workoutTypeLabels: Record<WorkoutType, string> = {
  individual: "Індивідуальні",
  group: "Групові",
  both: "Індивідуальні та групові",
};

export const sectionLabels: Record<ExerciseSection, string> = {
  warmup: "Розминка",
  school: "Школа боксу",
  pairs: "Робота в парах",
  bag: "Робота на мішку",
};

/** Exercise saved in the trainer's own library. */
export interface LibraryExercise {
  id: string;
  trainer_id: string;
  name: string;
  description: string;
  duration: number; // seconds
  type: WorkoutType;
  section: ExerciseSection;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  duration: number; // seconds
  reps: number;
  sets: number;
  rest: number; // seconds
  media: string;
  notes: string;
  section?: ExerciseSection;
  library_id?: string;
}

export interface Workout {
  id: string;
  trainer_id: string;
  name: string;
  type: WorkoutType;
  description: string;
  duration_min: number;
  rest_sec: number;
  exercises: Exercise[];
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  phone: string | null;
  created_at: string;
}

export interface BookingSettings {
  trainer_id: string;
  weekday_start: string;
  weekday_end: string;
  weekend_start: string;
  weekend_end: string;
  step_minutes: number;
}

export interface Booking {
  id: string;
  client_id: string | null;
  managed_client_id: string | null;
  group_id: string | null;
  comment: string;
  client_phone: string;
  boxing_level: number | null;
  fitness_level: number | null;
  trainer_id: string;
  workout_id: string | null;
  date: string;
  start_time: string;
  end_time: string;
  type: WorkoutType;
  status: BookingStatus;
  created_at: string;
}

/** A contact the trainer created manually (no account required). */
export interface ManagedClient {
  id: string;
  trainer_id: string;
  full_name: string;
  phone: string;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Unified participant shown in trainer screens. */
export interface ClientContact {
  id: string;
  kind: "account" | "manual";
  full_name: string;
  phone: string;
}

export interface WorkoutSession {
  id: string;
  trainer_id: string;
  client_id: string | null;
  booking_id: string | null;
  workout_id: string | null;
  workout_name: string;
  planned_duration: number; // seconds
  actual_duration: number; // seconds
  completed_exercises: string[];
  skipped_exercises: string[];
  notes: string;
  started_at: string;
  completed_at: string | null;
}

export const emptyExercise = (): Exercise => ({
  id: generateId(),
  name: "",
  description: "",
  duration: 180,
  reps: 0,
  sets: 0,
  rest: 30,
  media: "",
  notes: "",
});

export const workoutDurationMin = (exercises: Exercise[]) =>
  Math.round(exercises.reduce((sum, e) => sum + e.duration + e.rest, 0) / 60);

export const formatClock = (totalSeconds: number) => {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

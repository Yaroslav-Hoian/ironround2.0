import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type {
  Booking,
  BookingSettings,
  BookingStatus,
  ClientContact,
  ManagedClient,
  Exercise,
  ExerciseSection,
  LibraryExercise,
  Profile,
  Role,
  Workout,
  WorkoutSession,
  WorkoutType,
} from "@/lib/types";
import { DEFAULT_BOOKING_SETTINGS } from "@/lib/bookingSchedule";
import type { Answers, Questionnaire } from "@/lib/questionnaire";
import { normalizePhone } from "@/lib/phone";
import { generateId } from "@/lib/utils";

const asWorkout = (row: Record<string, unknown>): Workout => ({
  ...(row as unknown as Workout),
  exercises: (row["exercises"] as Exercise[]) ?? [],
});

/* ---------------------------------- auth --------------------------------- */

export async function getRole(userId: string): Promise<Role | null> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data?.role as Role) ?? null;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function updateProfile(userId: string, patch: Partial<Profile>) {
  const normalized =
    patch.phone === undefined ? patch : { ...patch, phone: normalizePhone(patch.phone ?? "") };
  const { error } = await supabase.from("profiles").update(normalized).eq("id", userId);
  if (error) throw error;
}

export async function getPrimaryTrainerId(): Promise<string | null> {
  const { data, error } = await supabase.rpc("primary_trainer");
  if (error) throw error;
  return (data as string | null) ?? null;
}

/* -------------------------------- workouts -------------------------------- */

export async function listWorkouts(trainerId?: string): Promise<Workout[]> {
  let query = supabase.from("workouts").select("*").order("created_at", { ascending: false });
  if (trainerId) query = query.eq("trainer_id", trainerId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(asWorkout);
}

export async function getWorkout(id: string): Promise<Workout | null> {
  const { data, error } = await supabase.from("workouts").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? asWorkout(data) : null;
}

export interface WorkoutInput {
  name: string;
  type: WorkoutType;
  description: string;
  duration_min: number;
  rest_sec: number;
  exercises: Exercise[];
}

/* --------------------------- exercise library ---------------------------- */

export interface LibraryExerciseInput {
  name: string;
  description: string;
  duration: number;
  type: WorkoutType;
  section: ExerciseSection;
}

export async function listLibraryExercises(trainerId?: string): Promise<LibraryExercise[]> {
  let query = supabase.from("exercises").select("*").order("created_at", { ascending: false });
  if (trainerId) query = query.eq("trainer_id", trainerId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as LibraryExercise[];
}

export async function createLibraryExercise(trainerId: string, input: LibraryExerciseInput) {
  const { error } = await supabase.from("exercises").insert({ ...input, trainer_id: trainerId });
  if (error) throw error;
}

export async function updateLibraryExercise(id: string, input: Partial<LibraryExerciseInput>) {
  const { error } = await supabase.from("exercises").update(input).eq("id", id);
  if (error) throw error;
}

export async function deleteLibraryExercise(id: string) {
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) throw error;
}

export async function createWorkout(trainerId: string, input: WorkoutInput) {
  const { data, error } = await supabase
    .from("workouts")
    .insert({ ...input, exercises: input.exercises as never, trainer_id: trainerId })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function updateWorkout(id: string, input: Partial<WorkoutInput>) {
  const { error } = await supabase
    .from("workouts")
    .update({
      ...input,
      exercises: input.exercises as never,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteWorkout(id: string) {
  const { error } = await supabase.from("workouts").delete().eq("id", id);
  if (error) throw error;
}

/* -------------------------------- bookings -------------------------------- */

export async function listBookings(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Booking[];
}

export async function bookedSlots(trainerId: string, date: string): Promise<string[]> {
  const { data, error } = await supabase.rpc("booked_slots", {
    _trainer_id: trainerId,
    _date: date,
  });
  if (error) throw error;
  return ((data ?? []) as { start_time: string }[]).map((r) => r.start_time.slice(0, 5));
}

export async function getBookingSettings(trainerId: string): Promise<BookingSettings> {
  const { data, error } = await supabase
    .from("booking_settings")
    .select("trainer_id, weekday_start, weekday_end, weekend_start, weekend_end, step_minutes")
    .eq("trainer_id", trainerId)
    .maybeSingle();
  if (error) throw error;
  return (data as BookingSettings | null) ?? { trainer_id: trainerId, ...DEFAULT_BOOKING_SETTINGS };
}

export async function saveBookingSettings(settings: BookingSettings) {
  const { error } = await supabase.from("booking_settings").upsert(settings);
  if (error) throw error;
}

export interface BookingInput {
  client_id: string;
  trainer_id: string;
  workout_id: string | null;
  date: string;
  start_time: string;
  end_time: string;
  type: WorkoutType;
  client_phone: string;
  boxing_level: number;
  fitness_level: number;
  comment?: string;
}

export interface ScheduleInput {
  trainer_id: string;
  participants: ClientContact[];
  date: string;
  start_time: string;
  end_time: string;
  type: WorkoutType;
  comment: string;
}

/** Trainer schedules a session for one or more clients (shared group_id). */
export async function scheduleTraining(input: ScheduleInput) {
  const groupId = generateId();
  const rows = input.participants.map((p) => ({
    trainer_id: input.trainer_id,
    client_id: p.kind === "account" ? p.id : null,
    managed_client_id: p.kind === "manual" ? p.id : null,
    group_id: groupId,
    workout_id: null,
    date: input.date,
    start_time: input.start_time,
    end_time: input.end_time,
    type: input.type,
    comment: input.comment,
    client_phone: normalizePhone(p.phone),
  }));
  const { error } = await supabase.from("bookings").insert(rows);
  if (error) throw error;
}

export async function createBooking(input: BookingInput) {
  const { error } = await supabase
    .from("bookings")
    .insert({ ...input, client_phone: normalizePhone(input.client_phone) });
  if (error) throw error;
}

export async function setBookingStatus(id: string, status: BookingStatus) {
  const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function setBookingWorkout(id: string, workoutId: string | null) {
  const { error } = await supabase.from("bookings").update({ workout_id: workoutId }).eq("id", id);
  if (error) throw error;
}

export async function rescheduleBooking(
  id: string,
  date: string,
  start_time: string,
  end_time: string,
) {
  const { error } = await supabase
    .from("bookings")
    .update({ date, start_time, end_time })
    .eq("id", id);
  if (error) throw error;
}

/* --------------------------------- clients -------------------------------- */

export async function listManagedClients(trainerId: string): Promise<ManagedClient[]> {
  const { data, error } = await supabase
    .from("managed_clients")
    .select("*")
    .eq("trainer_id", trainerId)
    .order("full_name");
  if (error) throw error;
  return (data ?? []) as ManagedClient[];
}

export async function createManagedClient(
  trainerId: string,
  input: { full_name: string; phone: string },
) {
  const { error } = await supabase
    .from("managed_clients")
    .insert({ ...input, phone: normalizePhone(input.phone), trainer_id: trainerId });
  if (error) throw error;
}

export async function deleteManagedClient(id: string) {
  const { error } = await supabase.from("managed_clients").delete().eq("id", id);
  if (error) throw error;
}

export async function removeClientFromTrainer(clientId: string) {
  const { error } = await supabase.rpc("trainer_remove_client", { _client_id: clientId });
  if (error) throw error;
}

export async function searchClientAccounts(query: string): Promise<ClientContact[]> {
  const { data, error } = await supabase.rpc("search_clients", { _query: query });
  if (error) throw error;
  return ((data ?? []) as { id: string; full_name: string; phone: string }[]).map((r) => ({
    id: r.id,
    kind: "account" as const,
    full_name: r.full_name,
    phone: r.phone ?? "",
  }));
}

export async function listClients(): Promise<Profile[]> {
  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "client");
  if (rolesError) throw rolesError;
  const ids = (roles ?? []).map((r) => r.user_id);
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("profiles").select("*").in("id", ids);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

/* -------------------------------- sessions -------------------------------- */

export async function listSessions(): Promise<WorkoutSession[]> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("*")
    .order("started_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as WorkoutSession[];
}

export interface SessionInput {
  trainer_id: string;
  client_id: string | null;
  booking_id: string | null;
  workout_id: string | null;
  workout_name: string;
  planned_duration: number;
  actual_duration: number;
  completed_exercises: string[];
  skipped_exercises: string[];
  notes: string;
  completed_at: string;
}

export async function saveSession(input: SessionInput) {
  const { error } = await supabase.from("workout_sessions").insert({
    ...input,
    completed_exercises: input.completed_exercises as never,
    skipped_exercises: input.skipped_exercises as never,
  });
  if (error) throw error;
}

/* -------------------------------- TelegramNotifications -------------------------------- */

export interface TelegramLink {
  chat_id: number;
  telegram_username: string | null;
  linked_at: string;
}

export async function getTelegramLink(userId: string): Promise<TelegramLink | null> {
  const { data, error } = await supabase
    .from("telegram_links")
    .select("chat_id, telegram_username, linked_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createTelegramLinkToken(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("telegram_link_tokens")
    .insert({ user_id: userId })
    .select("token")
    .single();
  if (error) throw error;
  return data.token as string;
}

export async function disconnectTelegram(userId: string) {
  const { error } = await supabase.from("telegram_links").delete().eq("user_id", userId);
  if (error) throw error;
}

/* -------------------------------- DayOff -------------------------------- */
export interface DayOff {
  id: string;
  date: string;
  reason: string | null;
}

export async function listDaysOff(trainerId: string): Promise<DayOff[]> {
  const { data, error } = await supabase
    .from("trainer_days_off")
    .select("id, date, reason")
    .eq("trainer_id", trainerId)
    .order("date");
  if (error) throw error;
  return (data ?? []) as DayOff[];
}

export async function addDayOff(trainerId: string, date: string, reason?: string) {
  const { error } = await supabase
    .from("trainer_days_off")
    .insert({ trainer_id: trainerId, date, reason: reason || null });
  if (error) throw error;
}

export async function removeDayOff(id: string) {
  const { error } = await supabase.from("trainer_days_off").delete().eq("id", id);
  if (error) throw error;
}

/* ----------------------------- questionnaires ----------------------------- */

// The table is newer than the generated database types.
const questionnaires = () => (supabase as unknown as SupabaseClient).from("client_questionnaires");

export async function listQuestionnaires(): Promise<Questionnaire[]> {
  const { data, error } = await questionnaires().select("client_id, answers, updated_at");
  if (error) throw error;
  return (data ?? []) as Questionnaire[];
}

export async function saveQuestionnaire(clientId: string, answers: Answers) {
  const { error } = await questionnaires().upsert({
    client_id: clientId,
    answers,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

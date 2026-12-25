import { useQuery } from "@tanstack/react-query";
import {
  getPrimaryTrainerId,
  getBookingSettings,
  getWorkout,
  listBookings,
  listClients,
  listManagedClients,
  listLibraryExercises,
  listSessions,
  listWorkouts,
  getTelegramLink,
  listDaysOff,
} from "@/services/api";

export const useWorkouts = (trainerId?: string) =>
  useQuery({ queryKey: ["workouts", trainerId ?? "all"], queryFn: () => listWorkouts(trainerId) });

export const useWorkout = (id: string) =>
  useQuery({ queryKey: ["workout", id], queryFn: () => getWorkout(id) });

export const useBookings = () => useQuery({ queryKey: ["bookings"], queryFn: listBookings });

export const useClients = () => useQuery({ queryKey: ["clients"], queryFn: listClients });

export const useManagedClients = (trainerId?: string) =>
  useQuery({
    queryKey: ["managed-clients", trainerId ?? "none"],
    queryFn: () => listManagedClients(trainerId!),
    enabled: !!trainerId,
  });

export const useSessions = () => useQuery({ queryKey: ["sessions"], queryFn: listSessions });

export const usePrimaryTrainer = () =>
  useQuery({ queryKey: ["primary-trainer"], queryFn: getPrimaryTrainerId });

export const useBookingSettings = (trainerId?: string | null) =>
  useQuery({
    queryKey: ["booking-settings", trainerId ?? "none"],
    queryFn: () => getBookingSettings(trainerId ?? ""),
    enabled: !!trainerId,
  });

export const useLibraryExercises = (trainerId?: string) =>
  useQuery({
    queryKey: ["library-exercises", trainerId ?? "all"],
    queryFn: () => listLibraryExercises(trainerId),
  });

export const useTelegramLink = (userId?: string) =>
  useQuery({
    queryKey: ["telegram-link", userId ?? "none"],
    queryFn: () => getTelegramLink(userId!),
    enabled: !!userId,
  });

export const useDaysOff = (trainerId?: string) =>
  useQuery({
    queryKey: ["days-off", trainerId ?? "none"],
    queryFn: () => listDaysOff(trainerId!),
    enabled: !!trainerId,
  });

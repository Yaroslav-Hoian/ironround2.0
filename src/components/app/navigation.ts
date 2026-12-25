import {
  BarChart3,
  CalendarCheck,
  CalendarDays,
  Dumbbell,
  House,
  LineChart,
  Plus,
  Settings,
  User,
  Users,
} from "lucide-react";
import type { NavItem } from "@/components/app/AppShell";

/** The first four go to the phone's bottom bar, the rest sit under "Ще". */
export const trainerNav: NavItem[] = [
  { to: "/trainer", label: "Сьогодні", icon: CalendarCheck },
  { to: "/trainer/schedule", label: "Розклад", icon: CalendarDays },
  { to: "/trainer/clients", label: "Клієнти", icon: Users },
  { to: "/trainer/workouts", label: "Програми", icon: Dumbbell },
  { to: "/trainer/analytics", label: "Аналітика", icon: BarChart3 },
  { to: "/trainer/settings", label: "Налаштування", icon: Settings },
];

export const clientNav: NavItem[] = [
  { to: "/dashboard", label: "Головна", icon: House },
  { to: "/dashboard/bookings", label: "Календар", icon: CalendarDays },
  { to: "/dashboard/book", label: "Записатись", icon: Plus, primary: true },
  { to: "/dashboard/progress", label: "Прогрес", icon: LineChart },
  { to: "/dashboard/profile", label: "Профіль", icon: User },
];

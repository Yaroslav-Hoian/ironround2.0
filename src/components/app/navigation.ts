import {
  BarChart3,
  CalendarDays,
  Dumbbell,
  LayoutDashboard,
  LineChart,
  PlusCircle,
  Settings,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import type { NavItem } from "@/components/app/AppShell";

export const trainerNav: NavItem[] = [
  { to: "/trainer", label: "Огляд", icon: LayoutDashboard, hint: "Сьогодні та головні цифри" },
  {
    to: "/trainer/exercises",
    label: "Створити вправу",
    icon: Sparkles,
    hint: "Бібліотека ваших вправ",
  },
  {
    to: "/trainer/workouts/create",
    label: "Створити тренування",
    icon: PlusCircle,
    hint: "Збирайте програму з вправ",
  },
  { to: "/trainer/workouts", label: "Тренування", icon: Dumbbell, hint: "Усі збережені програми" },
  {
    to: "/trainer/schedule",
    label: "Розклад",
    icon: CalendarDays,
    hint: "Записи на день, тиждень, місяць",
  },
  { to: "/trainer/clients", label: "Клієнти", icon: Users, hint: "Акаунти та додані вручну" },
  { to: "/trainer/analytics", label: "Аналітика", icon: BarChart3, hint: "Прогрес і результати" },
  {
    to: "/trainer/settings",
    label: "Налаштування",
    icon: Settings,
    hint: "Профіль, Telegram, години",
  },
];

export const clientNav: NavItem[] = [
  { to: "/dashboard", label: "Огляд", icon: LayoutDashboard, hint: "Сьогодні та головні цифри" },
  { to: "/dashboard/book", label: "Забронювати", icon: CalendarDays, hint: "Забронювати тренування" },
  { to: "/dashboard/bookings", label: "Записи", icon: Dumbbell, hint: "Найближчі записи та історія" },
  { to: "/dashboard/progress", label: "Прогрес", icon: LineChart, hint: "Прогрес і результати" },
  { to: "/dashboard/profile", label: "Профіль", icon: User, hint: "Профіль, Telegram" },
];

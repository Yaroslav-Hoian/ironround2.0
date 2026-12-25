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
  { to: "/trainer", label: "Сьогодні", icon: CalendarCheck, hint: "Заняття на сьогодні" },
  { to: "/trainer/schedule", label: "Розклад", icon: CalendarDays, hint: "Календар усіх записів" },
  { to: "/trainer/clients", label: "Клієнти", icon: Users, hint: "Акаунти, анкети, додані вручну" },
  { to: "/trainer/workouts", label: "Програми", icon: Dumbbell, hint: "Тренування та вправи" },
  { to: "/trainer/analytics", label: "Аналітика", icon: BarChart3, hint: "Прогрес і результати" },
  {
    to: "/trainer/settings",
    label: "Налаштування",
    icon: Settings,
    hint: "Профіль, Telegram, години",
  },
];

export const clientNav: NavItem[] = [
  { to: "/dashboard", label: "Головна", icon: House, hint: "Сьогодні та головні цифри" },
  {
    to: "/dashboard/bookings",
    label: "Календар",
    icon: CalendarDays,
    hint: "Найближчі записи та історія",
  },
  {
    to: "/dashboard/book",
    label: "Записатись",
    icon: Plus,
    hint: "Формат, день і час",
    primary: true,
  },
  { to: "/dashboard/progress", label: "Прогрес", icon: LineChart, hint: "Прогрес і результати" },
  { to: "/dashboard/profile", label: "Профіль", icon: User, hint: "Дані, анкета, Telegram" },
];

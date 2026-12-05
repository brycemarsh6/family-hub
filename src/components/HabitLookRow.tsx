import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import { HABIT_LOOK_WORDS } from "@/lib/habits/habitLook";

/** The "Habits look" row in Settings, Habits & Chores: opens the page where each person's look is picked. */
export function HabitLookRow() {
  return (
    <Link
      href="/settings/habits-look"
      className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 text-base font-medium transition-colors active:bg-surface-2"
    >
      <LayoutGrid aria-hidden="true" size={22} className="shrink-0 text-muted" />
      <span className="flex flex-1 flex-col">
        {HABIT_LOOK_WORDS.title}
        <span className="text-sm font-normal text-muted">{HABIT_LOOK_WORDS.rowHelp}</span>
      </span>
      <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
    </Link>
  );
}

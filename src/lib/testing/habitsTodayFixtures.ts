// Shared fixtures for the habitsToday*.test.ts files (they pin habitsToday.ts).
// Not a test itself (no .test.ts in the name), so the test glob skips it. "Today" is Thursday
// 2026-11-05 throughout.

import type { CalendarDate } from "../householdDate";
import type { HabitActor, HabitLogDay } from "../habits/types";
import type { TodayHabitInput } from "../habitsToday";

export const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });
export const today = d(2026, 11, 5);
export const me: HabitActor = { userId: "me", role: "kid" };
export const stranger: HabitActor = { userId: "stranger", role: "admin" };
export const old = new Date("2026-01-01T12:00:00Z");

export function member(userId: string, sortOrder = 0) {
  return { userId, sortOrder, joinedAt: old, user: { displayName: userId, avatarColor: "#123456", deactivatedAt: null } };
}

export function habit(overrides: Partial<TodayHabitInput> & { id: string }): TodayHabitInput {
  return {
    title: overrides.id,
    icon: null,
    kind: "habit",
    mode: "build",
    timeOfDay: null,
    lifeArea: null,
    sharing: "each",
    isPrivate: false,
    everyone: false,
    carryOver: false,
    createdAt: old,
    archivedAt: null,
    schedule: "daily",
    weekdays: null,
    times: null,
    anchorWeek: null,
    participants: [member("me")],
    ...overrides,
  };
}

export const MONDAYS_ONLY = "0100000";
export const noLogs = new Map<string, HabitLogDay[]>();
export const logsFor = (id: string, logs: HabitLogDay[]) => new Map([[id, logs]]);

export const withStreak = (userId: string, currentStreak: number, streakAsOf: Date | null) => ({ ...member(userId), currentStreak, bestStreak: currentStreak, streakAsOf });

export const flags = (dueState: string, doneToday: boolean, skippedToday: boolean) => ({ dueState: dueState as "required", doneToday, skippedToday });

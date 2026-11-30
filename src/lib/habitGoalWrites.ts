import "server-only";

// Files a habit that already exists under a goal, as a plan item (Weekly
// Planning, mission 103 C2b). `createPlanItem` always makes a NEW habit, so
// this is the other write: the same goal guard, the same last-in-list
// `sortOrder`, no new Habit. No session check and no `revalidatePath` (the
// action does both). Rules and words: `habitGoalFiling.ts`.

import { db } from "@/lib/db";
import type { PlanItem } from "@/generated/prisma/client";
import { GOAL_GONE, GOAL_NOT_ALLOWED, type GoalGuard } from "./goalWrites";
import { habitFilingRefusal, planRepeatForHabit } from "./habitGoalFiling";
import { atomically } from "./habits/participantWrites";
import { isForeignKeyViolationError } from "./prismaErrors";
import { invalid, missing, type WriteError } from "./writeError";

/** The habit's access facts, as `canEditHabit` reads them. */
export type HabitGuard = (habit: { isPrivate: boolean; participantIds: string[] }) => boolean;

export async function attachHabitToGoal(
  guard: GoalGuard,
  habitGuard: HabitGuard,
  goalId: string,
  habitId: string,
): Promise<{ item: PlanItem } | WriteError> {
  try {
    return await atomically(db, async (tx) => {
      const goal = await tx.goal.findUnique({ where: { id: goalId }, select: { ownerId: true, visibility: true, area: true } });
      if (!goal) return missing(GOAL_GONE);
      if (!guard(goal)) return missing(GOAL_NOT_ALLOWED);

      const habit = await tx.habit.findUnique({ where: { id: habitId }, include: { participants: { select: { userId: true } } } });
      const existing = habit ? await tx.planItem.findFirst({ where: { goalId, habitId }, select: { id: true } }) : null;
      const refusal = habitFilingRefusal({
        habitFound: habit !== null,
        habitEditable: habit !== null && habitGuard({ isPrivate: habit.isPrivate, participantIds: habit.participants.map((p) => p.userId) }),
        alreadyUnderGoal: existing !== null,
      });
      if (refusal || !habit) return invalid(refusal ?? "");

      const { _max } = await tx.planItem.aggregate({ where: { goalId }, _max: { sortOrder: true } });
      const item = await tx.planItem.create({
        data: {
          goalId,
          title: habit.title,
          kind: "habit",
          ...planRepeatForHabit(habit.schedule, habit.times),
          habitId,
          sortOrder: (_max.sortOrder ?? -1) + 1,
        },
      });
      return { item };
    });
  } catch (error) {
    if (isForeignKeyViolationError(error)) return missing(GOAL_GONE);
    throw error;
  }
}

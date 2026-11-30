import "server-only";

import { db } from "@/lib/db";
import { isForeignKeyViolationError, isMissingRowError } from "./prismaErrors";
import { missing, type WriteError } from "./writeError";
import { TOPIC_GONE, retryOnCreateRace } from "./weeklyPlanWrites";

// The one write for spouse feedback (mission 102): `server-only`, NO session
// check and NO `revalidatePath`. `src/app/actions/weeklyPlanFeedback.ts` adds
// the guard. Like a note, a save skips the page refresh (the browser holds the
// state). Nothing is deleted: an emptied box is saved as empty text.

/** Save one person's feedback about another on a topic and week; a later save of the same author replaces it. */
export async function upsertWeeklyPlanFeedback(input: { topicId: string; weekStart: Date; authorId: string; aboutId: string; wins: readonly string[]; improve: string }): Promise<{ ok: true } | WriteError> {
  const { topicId, weekStart, authorId, aboutId, improve } = input;
  const wins = JSON.stringify(input.wins);
  try {
    await retryOnCreateRace(() =>
      db.weeklyPlanFeedback.upsert({
        where: { topicId_weekStart_authorId: { topicId, weekStart, authorId } },
        create: { topicId, weekStart, authorId, aboutId, wins, improve },
        update: { aboutId, wins, improve },
      }),
    );
    return { ok: true };
  } catch (error) {
    if (isMissingRowError(error) || isForeignKeyViolationError(error)) return missing(TOPIC_GONE);
    throw error;
  }
}

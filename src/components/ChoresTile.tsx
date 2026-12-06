"use client";

import { Flame, House } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { HabitTileRows } from "./HabitsTile";
import type { HabitRowView } from "@/lib/habitsRead";
import { streakLabel } from "@/lib/habitVocabulary";
import type { HabitPictureSize } from "@/lib/habits/habitLook";
import type { LateStars } from "@/lib/rewardVocabulary";

/**
 * The dashboard's "Chores today" tile (decision 133): chores due or done today,
 * the chore flame after the title from 2 days when the person shows streaks
 * (as on Today, decision 120). Panel shape like the Habits tile.
 */
export default function ChoresTile({
  rows,
  todayRows,
  empty,
  choreStreak,
  showStreaks,
  limit,
  lateStars,
  logFor,
  pictureSize,
}: {
  rows: HabitRowView[];
  todayRows: HabitRowView[];
  empty: string | null;
  choreStreak: number;
  showStreaks: boolean;
  limit?: number;
  /** The household's Late checks setting: a carried row's chip shows what the late tap pays. */
  lateStars: LateStars;
  /** Under a face: whose chores these are (see HabitTileRows). */
  logFor?: string | null;
  /** The shown person's picture size, already tile-sized (see HabitTileRows). */
  pictureSize?: HabitPictureSize;
}) {
  return (
    <DashboardTile
      shape="panel"
      href="/habits"
      icon={<House aria-hidden="true" size={20} className="text-muted" />}
      title="Chores today"
      aside={
        showStreaks && streakLabel(choreStreak, "days") ? (
          <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-streak">
            <Flame aria-hidden="true" size={14} />
            {streakLabel(choreStreak, "days")}
          </span>
        ) : undefined
      }
    >
      <HabitTileRows rows={rows} todayRows={todayRows} empty={empty} showStreaks={showStreaks} limit={limit} lateStars={lateStars} logFor={logFor} pictureSize={pictureSize} />
    </DashboardTile>
  );
}

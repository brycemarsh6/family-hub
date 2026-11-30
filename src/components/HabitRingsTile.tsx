"use client";

import Link from "next/link";
import { ListChecks } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { HabitRing, RingName, RingStreak } from "./HabitRing";
import { HabitTileSheet, habitRowTaps } from "./HabitsTile";
import { useHabitTileState } from "./useHabitTileState";
import type { HabitRowView } from "@/lib/habitsRead";
import { doneCount } from "@/lib/habitsDashboard";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { HABIT_WIDGET_WORDS, HABITS_TILE_NOTHING_DUE } from "@/lib/habitVocabulary";
import type { LateStars } from "@/lib/rewardVocabulary";

/** How many rings each size draws (decision 287): the Small ring is one, Medium is a row of four, Large is 4 across and 2 down. */
const RING_COUNTS = { s: 1, m: 4, l: 8 } as const;

/**
 * The Habits widget's ring styles (decisions 284 to 287): the Small "Ring", and
 * "Rings" at Medium and Large. `rows` is every habit the tile may draw (the
 * viewer's habits, or the ones they picked); the tile takes the first few and
 * says how many more there are. A tap on a ring checks the habit off through
 * the same hook and `habitRowTaps` the list uses.
 */
export default function HabitRingsTile({
  size,
  rows,
  todayRows,
  showStreaks,
  lateStars,
}: {
  size: keyof typeof RING_COUNTS;
  rows: HabitRowView[];
  todayRows: HabitRowView[];
  showStreaks: boolean;
  lateStars: LateStars;
}) {
  const shownRows = rows.slice(0, RING_COUNTS[size]);
  const hidden = rows.length - shownRows.length;
  const state = useHabitTileState({ rows: shownRows, todayRows, empty: shownRows.length === 0 ? HABITS_TILE_NOTHING_DUE : null });
  const { live, keep, fly, openLog, emptyLine } = state;
  const tapsOf = (row: HabitRowView) => habitRowTaps(row, keep, openLog, { fly, lateStars });

  if (size === "s") {
    const row = live[0];
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface p-3">
        {row ? (
          <>
            <HabitRing row={row} size="s" showStreaks={showStreaks} caption={false} onToggle={tapsOf(row).onToggle} />
            <Link href="/habits" className="flex min-h-11 w-full min-w-0 flex-col items-center justify-center rounded-xl">
              <RingName row={row} />
              <RingStreak row={row} showStreaks={showStreaks} />
            </Link>
          </>
        ) : (
          <Link href="/habits" className="flex min-h-11 items-center text-center text-sm text-muted">
            {emptyLine}
          </Link>
        )}
        <HabitTileSheet state={state} />
      </div>
    );
  }

  return (
    <DashboardTile
      shape="panel"
      href="/habits"
      icon={<ListChecks aria-hidden="true" size={20} className="text-muted" />}
      title={DASHBOARD_WIDGETS.habits.label}
      aside={<span className="text-sm text-muted">{HABIT_WIDGET_WORDS.doneOfToday(doneCount(live), live.length)}</span>}
    >
      {live.length === 0 && emptyLine && <p className="text-sm text-muted">{emptyLine}</p>}
      {live.length > 0 && (
        <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
          {live.map((row) => (
            <li key={row.id} className="flex justify-center">
              <HabitRing row={row} size="m" showStreaks={showStreaks} onToggle={tapsOf(row).onToggle} />
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(hidden)}</p>}
      <HabitTileSheet state={state} />
    </DashboardTile>
  );
}

"use client";

import { useOptimistic, useState } from "react";
import { useStarFlight } from "./StarFlightLayer";
import { applyHabitChange, type HabitChange } from "@/lib/habitChanges";
import type { HabitRowView } from "@/lib/habitsRead";
import { keepShownRows } from "@/lib/habitsDashboard";
import { useOptimisticRun } from "@/lib/useOptimisticRun";

/**
 * The live state behind every dashboard tile whose rows can be tapped (the
 * Habits list, Chores, the rings): one optimistic, held-rows and star-flight
 * path, so a tap behaves the same in each look. The rows shown at load stay
 * until the next real page load (decision 147): a tapped row keeps its place
 * with its change even when the refresh behind the tap no longer lists it, and
 * no new row slides in. `empty` is the server's line for no rows.
 */
export function useHabitTileState({
  rows,
  todayRows,
  empty,
}: {
  rows: HabitRowView[];
  /** The server's full Today rows for this tile's kind, for a shown row the tile filter drops. */
  todayRows: HabitRowView[];
  empty: string | null;
}) {
  // Fixed at load: which rows this tile shows, the rows as the last saved tap
  // left them (for a row the server stops sending), and the empty line to fall back on.
  const [shownIds] = useState(() => rows.map((row) => row.id));
  const [held, setHeld] = useState(rows);
  const [firstEmpty] = useState(empty);
  const kept = keepShownRows(shownIds, rows, todayRows, held);
  const [live, applyOptimistic] = useOptimistic<HabitRowView[], HabitChange>(kept, applyHabitChange);
  const { run, error, setError, pending } = useOptimisticRun<HabitChange>(applyOptimistic);
  const fly = useStarFlight();
  // The hours row whose log sheet is open, by id, so the sheet reads the row's live week.
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const logging = live.find((row) => row.id === loggingId && row.hours);
  // Takes `onError` as a fourth argument (the star flight's cancel); the log sheet's `RunChange` never passes it.
  const keep = (change: HabitChange, action: () => Promise<{ error?: string }>, onSuccess?: () => void, onError?: (message: string) => void) =>
    run(
      change,
      action,
      () => {
        setHeld((prev) => applyHabitChange(prev, change));
        onSuccess?.();
      },
      onError,
    );
  const openLog = (row: HabitRowView) => {
    setError(null);
    setLoggingId(row.id);
  };
  return { live, keep, error, setError, pending, fly, logging, openLog, closeLog: () => setLoggingId(null), emptyLine: empty ?? firstEmpty };
}

export type HabitTileState = ReturnType<typeof useHabitTileState>;

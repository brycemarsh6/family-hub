"use client";

import { ListChecks } from "lucide-react";
import DashboardTile from "./DashboardTile";
import type { StarFlight } from "./StarFlightLayer";
import { useHabitTileState, type HabitTileState } from "./useHabitTileState";
import { HabitRow } from "./HabitRow";
import { HoursLogSheet } from "./HoursLogSheet";
import { checkHabit, skipHabit, uncheckHabit, unskipHabit } from "@/app/actions/habitChecks";
import type { HabitChange } from "@/lib/habitChanges";
import type { HabitRowView } from "@/lib/habitsRead";
import { DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { formatCalendarDate } from "@/lib/householdDate";
import { checkedPeople, starPayments, takeBackPayments, uncheckedPeople } from "@/lib/starFlights";
import type { HabitPictureSize } from "@/lib/habits/habitLook";
import type { LateStars } from "@/lib/rewardVocabulary";

/**
 * The three taps of one Today row, shared by Today's list and the dashboard
 * tiles: check or uncheck, skip (the missed day for a carried row, decision 89)
 * and undo a skip. A carried row's tap is for the missed day, not today. An
 * hours row has no check: its tap calls `openLog` for the log sheet (decision
 * 189) and never writes one. Every check or uncheck first sends the
 * star flight what it pays (mission 80), then runs exactly as before. Under a
 * face on the wall tablet (mission 114) `forUserId` is that person, passed to
 * every action so the check is for them (the Tablet's own rights); left out,
 * the actions act for the signed-in login as before.
 */
export function habitRowTaps(
  row: HabitRowView,
  run: (change: HabitChange, action: () => Promise<{ error?: string }>, onSuccess?: () => void, onError?: (message: string) => void) => void,
  openLog: ((row: HabitRowView) => void) | undefined,
  stars: { fly: StarFlight; lateStars: LateStars },
  forUserId?: string,
) {
  const day = row.carriedFrom ? formatCalendarDate(row.carriedFrom) : undefined;
  return {
    onToggle: (from?: HTMLElement) => {
      if (row.hours) return openLog?.(row);
      const change: HabitChange = { type: row.doneToday ? "uncheck" : "check", habitId: row.id };
      const payments = starPayments([row], change, stars.lateStars);
      const checked = checkedPeople([row], change);
      stars.fly(from ?? null, payments, checked, uncheckedPeople([row], change));
      if (row.doneToday) return run(change, () => uncheckHabit(row.id, forUserId, day));
      // A failed save cancels any ring still in the air for these people.
      run(change, () => checkHabit(row.id, forUserId, day), undefined, () => stars.fly(null, takeBackPayments(payments), [], checked));
    },
    onSkip: () =>
      run({ type: row.carriedFrom ? "skipCarried" : "skip", habitId: row.id }, () => skipHabit(row.id, forUserId, day)),
    onUnskip: () => run({ type: "unskip", habitId: row.id }, () => unskipHabit(row.id, forUserId)),
  };
}

/**
 * A failed save's line and the hours log sheet, for every tile built on
 * `useHabitTileState`: one component, so List and Rings show the same sheet.
 */
export function HabitTileSheet({ state }: { state: HabitTileState }) {
  const { error, setError, pending, keep, logging, closeLog } = state;
  return (
    <>
      {error && !logging && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {error}
        </p>
      )}
      {logging?.hours && (
        <HoursLogSheet
          habitId={logging.id}
          title={logging.title}
          hours={logging.hours}
          forUserId={logging.viewerId}
          run={keep}
          pending={pending}
          error={error}
          onEdit={() => setError(null)}
          onClose={closeLog}
        />
      )}
    </>
  );
}

/**
 * The live Today rows inside a dashboard tile (decisions 132, 133, 134): the
 * same `HabitRow`, the same taps and the same optimistic wrapper as
 * `HabitTodayList`. The rows shown at load stay until the next real page load
 * (decision 147): a tapped row keeps its place with its change even when the
 * refresh behind the tap no longer lists it, and no new row slides in.
 * `empty` is the server's line for no rows. `limit` (a Medium widget) shows
 * the first rows only and says how many more there are, in plain text: the
 * whole tile is still one place to tap, so no link (decision 207).
 */
export function HabitTileRows({
  rows,
  todayRows,
  empty,
  showStreaks,
  limit,
  lateStars,
  logFor,
  pictureSize,
}: {
  rows: HabitRowView[];
  /** The server's full Today rows for this tile's kind, for a shown row the tile filter drops. */
  todayRows: HabitRowView[];
  empty: string | null;
  showStreaks: boolean;
  /** Most rows to list; the rest become a "+N more" line. Without it every row shows. */
  limit?: number;
  /** The household's Late checks setting: a carried row's chip shows what the late tap pays. */
  lateStars: LateStars;
  /** Under a face: whose habits these are, so a tap checks for them. Null or left out: the signed-in login's own. */
  logFor?: string | null;
  /** Draw each row's picture in a square of this size; left out, the small outline-icon look. */
  pictureSize?: HabitPictureSize;
}) {
  const state = useHabitTileState({ rows, todayRows, empty });
  const { live, keep, error, fly, openLog, emptyLine } = state;
  const shown = limit === undefined ? live : live.slice(0, limit);
  const hidden = live.length - shown.length;

  return (
    <>
      {live.length === 0 && emptyLine && <p className="text-sm text-muted">{emptyLine}</p>}
      {live.length > 0 && (
        // The list runs to the card's edge when nothing sits under it, so there is no empty strip below the last row.
        <ul className={`-mx-4 divide-y divide-line border-t border-line ${error || hidden > 0 ? "border-b" : "-mb-4"}`}>
          {shown.map((row) => (
            <li key={row.id}>
              <HabitRow row={row} showStreaks={showStreaks} lateStars={lateStars} {...habitRowTaps(row, keep, openLog, { fly, lateStars }, logFor ?? undefined)} pictureSize={pictureSize} />
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && <p className="mt-2 text-sm text-muted">{DASHBOARD_WIDGET_WORDS.moreRows(hidden)}</p>}
      <HabitTileSheet state={state} />
    </>
  );
}

/**
 * The dashboard's Habits tile (decision 132). Its header is the tap into
 * Habits & Chores; the rows keep their own taps, so it uses DashboardTile's
 * panel shape. `label` is "The ones you picked" when the person has picks.
 */
export default function HabitsTile({
  rows,
  todayRows,
  label,
  empty,
  showStreaks,
  limit,
  lateStars,
  logFor,
  pictureSize,
}: {
  rows: HabitRowView[];
  todayRows: HabitRowView[];
  label: string | null;
  empty: string | null;
  showStreaks: boolean;
  limit?: number;
  /** The household's Late checks setting: a carried row's chip shows what the late tap pays. */
  lateStars: LateStars;
  /** Under a face: whose habits these are (see HabitTileRows). */
  logFor?: string | null;
  /** The shown person's picture size, already tile-sized (see HabitTileRows). */
  pictureSize?: HabitPictureSize;
}) {
  return (
    <DashboardTile
      shape="panel"
      href="/habits"
      icon={<ListChecks aria-hidden="true" size={20} className="text-muted" />}
      title="Habits"
    >
      {label && <p className="mb-1 text-sm text-muted">{label}</p>}
      <HabitTileRows rows={rows} todayRows={todayRows} empty={empty} showStreaks={showStreaks} limit={limit} lateStars={lateStars} logFor={logFor} pictureSize={pictureSize} />
    </DashboardTile>
  );
}

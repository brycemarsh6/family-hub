"use client";

import { useEffect, useOptimistic, useRef, useState, type ReactNode } from "react";
import { HoursLogSheet } from "./HoursLogSheet";
import { HabitFamilyColumn } from "./HabitFamilyColumn";
import { HabitFamilyWide } from "./HabitFamilyWide";
import { checkHabit, uncheckHabit } from "@/app/actions/habitChecks";
import { applyHabitChange, type HabitChange } from "@/lib/habitChanges";
import type { FamilyPage, FamilyRow } from "@/lib/habitsFamily";
import { formatCalendarDate } from "@/lib/householdDate";
import { shownColumns } from "@/lib/habitsReportScope";
import { HABITS_VIEW_LABELS } from "@/lib/habitVocabulary";
import type { LateStars } from "@/lib/rewardVocabulary";
import { shownBanks, starDiff } from "@/lib/rewards/starDiff";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { checkedPeople, starPayments, takeBackPayments, uncheckedPeople } from "@/lib/starFlights";
import { useStarFlight } from "./StarFlightLayer";

/** A tap applied to every place the habit shows: each Together row and each column (an Each habit's `userId` keeps it to one person's own flags). */
function applyToPage(page: FamilyPage, change: HabitChange): FamilyPage {
  return {
    ...page,
    together: applyHabitChange(page.together, change),
    columns: page.columns.map((column) => ({ ...column, rows: applyHabitChange(column.rows, change) })),
  };
}

/** A past day (mission 53): nobody can tick anything, and the Sunday shout-out is not for that day. */
function lockPage(page: FamilyPage): FamilyPage {
  const lock = (row: FamilyRow): FamilyRow => ({ ...row, canLog: false });
  return { ...page, together: page.together.map(lock), columns: page.columns.map((column) => ({ ...column, shoutOut: false, rows: column.rows.map(lock) })) };
}

/** A carried row's tap is for the missed day, not today (same rule as Today). */
const dayOf = (row: FamilyRow) => (row.carriedFrom ? formatCalendarDate(row.carriedFrom) : undefined);

/**
 * The family view (decision 95): a card per person, each with its Together rows.
 * Under 45rem of room: the stacked cards (side by side where two fit). From 45rem up
 * (an iPad): `HabitFamilyWide`'s columns by time of day (mission 41, 51). The switch
 * is on the container's width, not the screen's.
 * Both layouts are rendered from this one optimistic state.
 * A tap logs for `row.logForId` through the same actions and the same optimistic
 * reducer as Today; a row the viewer may not log for has no button.
 */
export function HabitFamilyView({
  page,
  showStreaks,
  focusPersonId,
  keep,
  hiddenPeople,
  readOnly = false,
  banks,
  lateStars,
  bar,
}: {
  page: FamilyPage;
  showStreaks: boolean;
  /** `?person=<id>`: that person's column (wide) or card (stacked) scrolls into view on load. An unknown id does nothing. */
  focusPersonId?: string;
  /** The Filter sheet's test (time of day, Together only): whether a row shows. */
  keep: (row: FamilyRow) => boolean;
  /** People the Filter sheet turned off: their columns are left out. */
  hiddenPeople: string[];
  /** A past day: plain markers, no checks, no hours log. */
  readOnly?: boolean;
  /** Each person's star bank as the server has it, by user id. */
  banks: Record<string, number>;
  /** The Late checks setting, so a tap on a carried row moves a bank by what the server will pay. */
  lateStars: LateStars;
  /** Draws the page's bar with this view's subtitle. */
  bar: (subtitle: ReactNode) => ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [state, applyOptimistic] = useOptimistic<FamilyPage, HabitChange>(page, applyToPage);
  const { run, error, setError, pending } = useOptimisticRun(applyOptimistic);
  const fly = useStarFlight();
  const live = readOnly ? lockPage(state) : state;
  // Each bank moves the instant a tap does: the server's number plus what the tapped rows have paid since (one diff for both layouts).
  const pageRows = (p: FamilyPage) => [...p.together, ...p.columns.flatMap((column) => column.rows)];
  const bankNow = shownBanks(banks, starDiff(pageRows(page), pageRows(state), lateStars));
  // What the Filter sheet leaves: its people. Each layout filters its own rows with `keep`, so "x of y done" stays the whole day.
  const columns = shownColumns(live.columns, hiddenPeople);
  // The hours row whose log sheet is open: the habit and the person, read live so bars move as soon as Add is tapped.
  const [logging, setLogging] = useState<{ habitId: string; userId: string } | null>(null);
  const loggingRow = logging ? live.columns.flatMap((column) => column.rows).find((row) => row.id === logging.habitId && row.logForId === logging.userId && row.hours) : undefined;

  // Both layouts are in the page; the hidden one has no box, so scrolling it does nothing.
  useEffect(() => {
    if (!focusPersonId) return;
    for (const el of root.current?.querySelectorAll<HTMLElement>("[data-family-person]") ?? []) {
      if (el.dataset.familyPerson === focusPersonId) el.scrollIntoView({ inline: "start", block: el.dataset.layout === "wide" ? "nearest" : "start" });
    }
  }, [focusPersonId]);

  function toggle(row: FamilyRow, from?: HTMLElement) {
    if (readOnly) return;
    if (row.hours) {
      setError(null);
      return setLogging({ habitId: row.id, userId: row.logForId });
    }
    const change = { habitId: row.id, userId: row.logForId };
    // The flight first (who the tap pays, over every row it reaches), then the save exactly as before.
    const tap: HabitChange = { ...change, type: row.doneToday ? "uncheck" : "check" };
    const payments = starPayments(pageRows(state), tap, lateStars);
    const checked = checkedPeople(pageRows(state), tap);
    fly(from ?? null, payments, checked, uncheckedPeople(pageRows(state), tap));
    if (row.doneToday) return run({ ...change, type: "uncheck" }, () => uncheckHabit(row.id, row.logForId, dayOf(row)));
    // A failed save cancels any ring still in the air for these people.
    run({ ...change, type: "check" }, () => checkHabit(row.id, row.logForId, dayOf(row)), undefined, () => fly(null, takeBackPayments(payments), [], checked));
  }

  return (
    <div ref={root} className="flex flex-col gap-3.5 md:min-h-0 md:flex-1">
      {bar(HABITS_VIEW_LABELS.family)}
      {error && !loggingRow && (
        <p role="alert" className="text-sm text-warn">
          {error}
        </p>
      )}
      {/* One container round both layouts decides which shows. 45rem and the chrome's `md` frame switch together: a 768 screen leaves a 736px container (the Sidebar pins only from 1024, which leaves 736 too), over 720. The sheet below stays outside (STRUCTURE.md, Wide pages, rule 1). */}
      <div className="@container flex flex-col gap-3.5 md:min-h-0 md:flex-1">
        <div className="flex flex-col gap-3.5 @min-[45rem]:hidden">
          {columns.length === 0 ? (
            <p className="text-sm text-muted">No one to show yet.</p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] items-start gap-3.5">
              {columns.map((column) => (
                <HabitFamilyColumn key={column.id} column={column} bank={bankNow[column.id] ?? 0} together={live.together} showStreaks={showStreaks} keep={keep} onToggle={toggle} lateStars={lateStars} />
              ))}
            </div>
          )}
        </div>
        <HabitFamilyWide page={{ ...live, columns }} banks={bankNow} showStreaks={showStreaks} keep={keep} onToggle={toggle} lateStars={lateStars} />
      </div>
      {loggingRow?.hours && (
        <HoursLogSheet
          habitId={loggingRow.id}
          title={loggingRow.title}
          hours={loggingRow.hours}
          forUserId={loggingRow.logForId}
          forName={loggingRow.participants.find((p) => p.userId === loggingRow.logForId)?.displayName}
          run={run}
          pending={pending}
          error={error}
          onEdit={() => setError(null)}
          onClose={() => setLogging(null)}
        />
      )}
    </div>
  );
}

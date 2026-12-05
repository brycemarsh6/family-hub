"use client";

import { useState, type ReactNode } from "react";
import { HabitFamilyView } from "./HabitFamilyView";
import { HabitFilterSheet } from "./HabitFilterSheet";
import { withTimeIcons } from "./HabitFilterChips";
import { HabitTodayList } from "./HabitTodayList";
import { HabitsBar } from "./HabitsBar";
import type { FamilyPage } from "@/lib/habitsFamily";
import { habitsHref } from "@/lib/habitsDay";
import { manageHref, personParam } from "@/lib/habitsManage";
import type { HabitLook } from "@/lib/habits/habitLook";
import type { TodayPage } from "@/lib/habitsRead";
import type { HabitRowView } from "@/lib/habitsToday";
import type { LateStars } from "@/lib/rewardVocabulary";
import { useTabletViewing } from "./TabletViewingProvider";
import { usePeopleFilter } from "@/lib/peopleFilterStore";
import { lensStartingHidden } from "@/lib/tabletLens";
import { REPORT_FILTER_ALL, activeReportFilter, matchesHabitsFilter, narrowedFilterCount, reportFilterOptions, shownColumns, stillHiddenPeople } from "@/lib/habitsReportScope";

/**
 * The one client owner of the Habits page (mission 53): the Filter state (time
 * of day, Together only, who), the sheet, and the bar. Each list draws the bar
 * itself through `bar(subtitle)`, so the "2 of 7 done" under the date follows
 * the list's live rows. The filter is a plain `keep` test both lists share.
 * A past day passes `readOnly` down: markers instead of buttons.
 */
export function HabitsDayView({
  mine,
  family,
  day,
  todayKey,
  dateLabel,
  prev,
  next,
  canManage,
  showStreaks,
  focusPersonId,
  viewerId,
  banks,
  lateStars,
  look,
}: {
  /** Exactly one of these is set: the Mine page or the Whole family page. */
  mine: TodayPage | null;
  family: FamilyPage | null;
  /** The shown day, "YYYY-MM-DD"; a past day is read only. */
  day: string;
  todayKey: string;
  /** "Friday, November 7", made on the server so the browser agrees with it. */
  dateLabel: string;
  prev: string | null;
  next: string | null;
  /** False on the wall tablet: no Manage, Report or Show group. */
  canManage: boolean;
  /** The viewer's switch (always true on the tablet); the list hides streaks on a past day itself. */
  showStreaks: boolean;
  focusPersonId?: string;
  /** The signed-in person: whose bank Mine shows. */
  viewerId: string;
  /** Each shown person's star bank as the server has it, by user id. */
  banks: Record<string, number>;
  /** The household's Late checks setting, so a tap on a carried row moves the bank by what the server will pay. */
  lateStars: LateStars;
  /** The signed-in person's Habits look; Mine draws its rows in it (Whole family reads each column's own). */
  look: HabitLook;
}) {
  const [timeKey, setTimeKey] = useState(REPORT_FILTER_ALL);
  const [togetherOnly, setTogetherOnly] = useState(false);
  // Remembered per login per device (mission 111), and per Tablet face (mission 116); the other two filters reset each visit.
  const viewingId = useTabletViewing()?.viewingId ?? null;
  const [savedHidden, setHiddenPeople] = usePeopleFilter("habits", viewerId, viewingId);
  const [sheetOpen, setSheetOpen] = useState(false);

  const isToday = day === todayKey;
  const readOnly = !isToday;
  const isFamily = family !== null;
  const rows: HabitRowView[] = family ? [...family.columns.flatMap((column) => column.rows), ...family.together] : (mine?.rows ?? []);
  const timeOptions = withTimeIcons(reportFilterOptions(rows, { kinds: false, areas: false }));
  const time = activeReportFilter(timeOptions, timeKey);
  const people = family ? family.columns.map(({ id, displayName, avatarColor }) => ({ id, displayName, avatarColor })) : [];
  // Nothing saved under a face starts as "just that person"; the toggle below starts from this list too.
  const hiddenPeople = savedHidden ?? (viewingId === null ? [] : lensStartingHidden(people.map((person) => person.id), viewingId));
  const hidden = stillHiddenPeople(hiddenPeople, people);

  // Whole family with exactly one person left by the Filter: Manage opens on them (mission 89).
  const onlyShown = isFamily ? shownColumns(people, hidden) : [];
  const manageLink = manageHref(onlyShown.length === 1 ? personParam(onlyShown[0].id, viewerId) : null);

  const keep = (row: HabitRowView) => matchesHabitsFilter(row, { time, togetherOnly });
  const narrowed = narrowedFilterCount({ time, togetherOnly, hiddenPeople: hidden });
  const dayParam = (target: string | null) => (target && target !== todayKey ? target : null);
  const hrefFor = (family: boolean, target: string | null) => habitsHref({ family, day: dayParam(target), person: focusPersonId });

  const bar = (subtitle: ReactNode) => (
    <HabitsBar
      dateLabel={dateLabel}
      subtitle={subtitle}
      isToday={isToday}
      filterCount={narrowed}
      onFilter={() => setSheetOpen(true)}
      prevHref={prev ? hrefFor(isFamily, prev) : null}
      nextHref={next ? hrefFor(isFamily, next) : null}
      todayHref={hrefFor(isFamily, null)}
      canManage={canManage}
      manageHref={manageLink}
    />
  );

  return (
    <>
      {family ? (
        <HabitFamilyView
          key={day}
          page={family}
          showStreaks={showStreaks && !readOnly}
          focusPersonId={focusPersonId}
          keep={keep}
          hiddenPeople={hidden}
          readOnly={readOnly}
          banks={banks}
          lateStars={lateStars}
          bar={bar}
        />
      ) : (
        mine && (
          <HabitTodayList
            key={day}
            rows={mine.rows}
            canManage={canManage}
            // A past day is a look back: no nudges, confetti, shout-out, vacation banner or Pick a day.
            nudges={readOnly ? [] : mine.nudges}
            confetti={readOnly ? false : mine.confetti}
            choreStreak={mine.choreStreak}
            shoutOut={readOnly ? false : mine.shoutOut}
            vacationThrough={readOnly ? null : mine.vacationThrough}
            prompts={readOnly ? [] : mine.prompts}
            showStreaks={showStreaks && !readOnly}
            todayKey={todayKey}
            keep={keep}
            readOnly={readOnly}
            viewerId={viewerId}
            bank={banks[viewerId] ?? 0}
            lateStars={lateStars}
            look={look}
            bar={bar}
          />
        )
      )}
      {sheetOpen && (
        <HabitFilterSheet
          family={isFamily}
          showViews={canManage}
          mineHref={hrefFor(false, day)}
          familyHref={hrefFor(true, day)}
          timeOptions={timeOptions}
          timeValue={time}
          onTime={setTimeKey}
          togetherOnly={togetherOnly}
          onTogetherOnly={setTogetherOnly}
          people={people}
          hiddenPeople={hidden}
          onTogglePerson={(id) => setHiddenPeople(hiddenPeople.includes(id) ? hiddenPeople.filter((entry) => entry !== id) : [...hiddenPeople, id])}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </>
  );
}

"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WeekCard } from "./WeekCard";
import { WeekGrid } from "./WeekGrid";
import { SlotEditSheet } from "./SlotEditSheet";
import { WeeklyPlanPrepSheet, type PrepEventForm } from "./WeeklyPlanPrepSheet";
import { parseLocalDateString } from "./EventDateTimeFields";
import { useToday } from "@/lib/useToday";
import { navLabelForPath } from "@/lib/nav";
import { addDays, formatDayLabel } from "@/lib/mealPlanDates";
import type { MealSlot } from "@/lib/constants";
import type { MealPlanView } from "@/lib/types";
import type { RecipePickerData } from "@/lib/recipePicker";
import { mealWeekDays, type MealEntry } from "@/lib/weeklyPlanMeals";
import { parseDateParam } from "@/lib/householdDate";
import { WEEKLY_PLAN_MEALS_LINKS, WEEKLY_PLAN_MEALS_WORDS, openPrepLabel } from "@/lib/weeklyPlanMealsVocabulary";
import { clearMealPlanEntryOnDay, setMealPlanEntryOnDay } from "@/app/actions/mealPlans";

type Prep = { eventId: string; title: string; whenLabel: string; mealKeys: string[] };

type EditingSlot = {
  dayOffset: number;
  slot: MealSlot;
  dayLabel: string;
  currentTitle: string;
  currentRecipeId: string | null;
};

const LINK_CLASSES =
  "flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface px-2 text-center text-sm font-semibold transition-colors active:bg-surface-2";

/**
 * The Meals step's own pieces: the real meal plan week (the Meal Plan's
 * WeekGrid when the step is `wide`, WeekCard below that, the real SlotEditSheet) and the tools under it (three links,
 * "Plan when to prep" and the viewer's preps). One component owns the state
 * both halves share, the week's entries (a prep lists the meals as they are
 * now), and hands the two halves to `layout`, so the step can place them in
 * either order without a second copy of that state.
 *
 * Meals cross to the server by day ("YYYY-MM-DD"), so a meal added here lands
 * in the Meal Plan exactly as if added there. Those actions do not revalidate
 * this page, so the entries live in local state: a change shows at once and is
 * undone when the server refuses (or cannot be reached). Once the last write in
 * flight has landed the page is re-read, so leaving the step and coming back
 * shows the saved meals. The step measures its own width once and passes
 * `wide`; this block never measures, so the week is never re-parented.
 */
export function WeeklyPlanMeals({
  topicId,
  weekKey,
  mondayKey,
  entries: serverEntries,
  picker,
  preps,
  eventForm,
  wide,
  layout,
}: {
  topicId: string;
  /** The session week (the page's `week` value), sent back with a recorded prep. */
  weekKey: string;
  mondayKey: string;
  /** The planning week's meals, `dayOffset` 0 = Monday to 6 = Sunday. */
  entries: MealEntry[];
  picker: RecipePickerData;
  preps: Prep[];
  eventForm: PrepEventForm;
  /** The step is wide enough for the seven-column week. */
  wide: boolean;
  /** Places the two halves. */
  layout: (parts: { week: ReactNode; tools: ReactNode }) => ReactNode;
}) {
  const today = useToday();
  const router = useRouter();
  // Day writes in flight, and whether one has saved since the last re-read.
  const inFlight = useRef(0);
  const savedSinceRefresh = useRef(false);
  const [entries, setEntries] = useState(serverEntries);
  const [seenServerEntries, setSeenServerEntries] = useState(serverEntries);
  const [error, setError] = useState<string | null>(null);
  const [editingSlot, setEditingSlot] = useState<EditingSlot | null>(null);
  const [planningPrep, setPlanningPrep] = useState(false);

  // A fresh read from the server (after a prep is saved) replaces what is shown.
  if (serverEntries !== seenServerEntries) {
    setSeenServerEntries(serverEntries);
    setEntries(serverEntries);
  }

  const monday = parseLocalDateString(mondayKey);
  const days = mealWeekDays(parseDateParam(mondayKey)!);
  const plan: MealPlanView = { id: `week-${mondayKey}`, weekStart: monday, entries };

  function openSlot(dayOffset: number, slot: MealSlot, currentTitle: string, currentRecipeId: string | null) {
    setEditingSlot({ dayOffset, slot, dayLabel: formatDayLabel(addDays(monday, dayOffset)), currentTitle, currentRecipeId });
  }

  function change(next: MealEntry[], send: () => Promise<{ error?: string }>) {
    const before = entries;
    setError(null);
    setEntries(next);
    inFlight.current += 1;
    void send()
      .catch(() => ({ error: WEEKLY_PLAN_MEALS_WORDS.saveFailed }))
      .then((result) => {
        inFlight.current -= 1;
        if (result.error) {
          setEntries(before);
          setError(result.error);
        } else {
          savedSinceRefresh.current = true;
        }
        if (inFlight.current === 0 && savedSinceRefresh.current) {
          savedSinceRefresh.current = false;
          router.refresh();
        }
      });
  }

  function handleSave(title: string, recipeId: string | null = null) {
    if (!editingSlot) return;
    const { dayOffset, slot } = editingSlot;
    const without = entries.filter((e) => !(e.dayOffset === dayOffset && e.slot === slot));
    const entry: MealEntry = { id: `optimistic-${dayOffset}-${slot}`, dayOffset, slot, title, recipeId };
    change([...without, entry], () => setMealPlanEntryOnDay({ date: days[dayOffset].dateKey, slot, title, recipeId }));
    setEditingSlot(null);
  }

  function handleClear() {
    if (!editingSlot) return;
    const { dayOffset, slot } = editingSlot;
    change(
      entries.filter((e) => !(e.dayOffset === dayOffset && e.slot === slot)),
      () => clearMealPlanEntryOnDay({ date: days[dayOffset].dateKey, slot }),
    );
    setEditingSlot(null);
  }

  const Week = wide ? WeekGrid : WeekCard;
  const week = (
    <div>
      {today === null ? <div aria-hidden="true" className="h-40" /> : <Week plan={plan} today={today} onSlotTap={openSlot} />}
      {error && (
        <p role="alert" className="mt-2 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
          {error}
        </p>
      )}
      {editingSlot && (
        <SlotEditSheet
          dayLabel={editingSlot.dayLabel}
          slot={editingSlot.slot}
          currentTitle={editingSlot.currentTitle}
          currentRecipeId={editingSlot.currentRecipeId}
          picker={picker}
          onClose={() => setEditingSlot(null)}
          onSave={handleSave}
          onClear={handleClear}
        />
      )}
    </div>
  );

  const tools = (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <Link href={WEEKLY_PLAN_MEALS_LINKS.inventory} className={LINK_CLASSES}>
          {navLabelForPath(WEEKLY_PLAN_MEALS_LINKS.inventory)}
        </Link>
        <Link href={WEEKLY_PLAN_MEALS_LINKS.expiring} className={LINK_CLASSES}>
          {navLabelForPath(WEEKLY_PLAN_MEALS_LINKS.expiring)}
        </Link>
        <Link href={WEEKLY_PLAN_MEALS_LINKS.recipes} className={LINK_CLASSES}>
          {navLabelForPath(WEEKLY_PLAN_MEALS_LINKS.recipes)}
        </Link>
      </div>

      <button type="button" onClick={() => setPlanningPrep(true)} className={`${LINK_CLASSES} w-full text-base`}>
        {WEEKLY_PLAN_MEALS_WORDS.planPrepButton}
      </button>

      {preps.length > 0 && (
        <ul className="flex flex-col gap-2">
          {preps.map((prep) => (
            <li key={prep.eventId} className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block break-words text-base font-semibold">{prep.title}</span>
                <span className="block text-sm text-muted">{prep.whenLabel}</span>
              </span>
              <Link
                href={`/calendar/${prep.eventId}/edit`}
                aria-label={openPrepLabel(prep.title)}
                className="flex min-h-12 shrink-0 items-center px-2 text-sm font-semibold text-accent"
              >
                {WEEKLY_PLAN_MEALS_WORDS.openPrep}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {planningPrep && (
        <WeeklyPlanPrepSheet
          topicId={topicId}
          weekKey={weekKey}
          mondayKey={mondayKey}
          entries={entries}
          preps={preps}
          eventForm={eventForm}
          onClose={() => setPlanningPrep(false)}
        />
      )}
    </div>
  );

  return <>{layout({ week, tools })}</>;
}

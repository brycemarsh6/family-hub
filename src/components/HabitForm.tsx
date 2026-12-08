"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LifeAreaField, Segmented } from "./HabitFormFields";
import { HabitEditActions } from "./HabitEditActions";
import { HabitGoalField } from "./HabitGoalField";
import { HABIT_GOAL_WORDS } from "@/lib/habitGoalFiling";
import { HabitFormWhenWho } from "./HabitFormWhenWho";
import { HabitPictureField } from "./HabitPictureField";
import { HabitPicturePicker } from "./HabitPicturePicker";
import { HabitStarsField } from "./HabitStarsField";
import { TrackField } from "./HabitHoursFields";
import { IdeaChips } from "./IdeaChips";
import type { Person } from "./ParticipantPicker";
import { useHabitFormState, type HabitFormInitial } from "./useHabitFormState";
import { createHabit, updateHabit, type HabitActionResult } from "@/app/actions/habits";
import { attachHabitToGoal } from "@/app/actions/planItems";
import { FORM_COLUMN_CLASSES, FORM_EYEBROW_CLASSES, FORM_GRID_CLASSES, FORM_SAVE_WIDE_CLASSES } from "@/lib/gridClasses";
import { HABIT_TITLE_MAX, SHARED_NEEDS_TWO_MESSAGE } from "@/lib/habitVocabulary";
import {
  CHORE_IDEAS,
  CHORE_IDEAS_LABEL,
  HABIT_IDEAS,
  LIFE_AREA_HINT,
  LIFE_AREA_HINT_PICK,
  habitIdeasLabel,
} from "@/lib/habitIdeas";
import { sharedNeedsMorePeople } from "@/lib/habitsToday";

/** Idea title to its picture id, for the chips. */
function ideaPictures(ideas: readonly { title: string; picture: string }[]): Record<string, string> {
  return Object.fromEntries(ideas.map((idea) => [idea.title, idea.picture]));
}

const BUTTON_PRIMARY =
  "flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg disabled:opacity-40";

/**
 * The New and Edit form for a habit or chore (one component, so the two pages
 * cannot drift). `initial` is the habit being edited; without it the form is
 * blank. The order is the same on both (decisions 176, 178): kind, name, chore
 * ideas (New only), life area, habit ideas (New only), picture, stars (parents and
 * admins, not for hours habits), then the rest.
 * Saving goes through the habit actions and then returns to /habits/manage;
 * Archive and Delete live in HabitEditActions, under Save when editing.
 *
 * Layout: the fields are one DOM in two column divs. On a phone the columns
 * stack in the order above; from a 48rem container they sit side by side, the
 * left "What" (kind to picture) and the right "When and who" (the rest, then
 * Save). The form itself is the `@container` because it holds no sheet, so
 * the container rule (STRUCTURE.md rule 1) is kept.
 */
export function HabitForm({
  people,
  viewerId,
  thisWeekStart,
  nextWeekStart,
  initial,
  canSetStars,
  returnHref = "/habits/manage",
  forPersonId,
  defaultLifeArea,
  privateHidden,
  startTogetherWith,
  goalChoices,
  defaultGoalId,
  onSaved,
}: {
  people: Person[];
  viewerId: string;
  /** The Monday that starts this household week, "YYYY-MM-DD". */
  thisWeekStart: string;
  nextWeekStart: string;
  initial?: HabitFormInitial;
  /** Parents and admins only (mission 79); for anyone else the field is hidden and a save leaves stars alone. */
  canSetStars: boolean;
  /** Where Save, Archive, Restore and Delete go next: the Manage list this form came from. */
  returnHref?: string;
  /** New only: the person whose list "Add" was tapped on, so "Just me" reads "Just Ledger" and they start picked. */
  forPersonId?: string;
  /** New only: the life area that starts picked (the Weekly Planning step passes its topic's area). */
  defaultLifeArea?: string;
  /** Hides the Private switch and saves not private (the Weekly Planning step on a Together topic). */
  privateHidden?: boolean;
  /** New only (ignored with `initial`): other people's ids, those not on `people` dropped (a topic keeps a deactivated person's id); Who starts on Together with them picked (the Weekly Planning step passes a Together topic's other people). */
  startTogetherWith?: string[];
  /** New only: goals to offer in an optional "Goal" row (the Weekly Planning step passes its linked goals). Empty or missing: no row. A goal picked files the new habit under it after it is saved. */
  goalChoices?: { id: string; title: string }[];
  /** The goal that starts picked; none (or one not in `goalChoices`) starts on None. */
  defaultGoalId?: string | null;
  /** Called with the habit's id after a save, instead of going to `returnHref` (a sheet that uses the form). Archive and Delete are left out then. `notice` is set when the habit saved but filing it under the goal failed. */
  onSaved?: (habitId: string, notice?: string) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const goals = initial ? [] : (goalChoices ?? []);
  const [goalId, setGoalId] = useState<string | null>(goals.some((goal) => goal.id === defaultGoalId) ? (defaultGoalId ?? null) : null);

  const f = useHabitFormState({ people, viewerId, thisWeekStart, initial, canSetStars, forPersonId, defaultLifeArea, privateHidden, startTogetherWith });
  const { kind, hours } = f;
  // The Picture picker: a sheet on a page; inside a sheet (`onSaved`) it takes the form's view in place (one modal at a time).
  const [pickerOpen, setPickerOpen] = useState(false);
  const changeRef = useRef<HTMLButtonElement>(null);
  const closePicker = useCallback(() => setPickerOpen(false), []);
  // A private habit never goes under a goal others can see (the plan item carries its title), so the row is gone while Private is on.
  const showGoalRow = goals.length > 0 && !f.savesPrivate;

  function run(action: () => Promise<HabitActionResult>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        // Filing under the goal comes after the habit exists. If it fails the habit stays and still goes to `onSaved` (the step links it); the notice goes to `onSaved` so the step can show it after the sheet closes.
        const filed = !result.error && result.id && goalId && showGoalRow ? await attachHabitToGoal(goalId, result.id) : null;
        const notice = filed?.error ? `${HABIT_GOAL_WORDS.notFiled} ${filed.error}` : undefined;
        if (notice) setError(notice);
        if (result.error) setError(result.error);
        else if (!onSaved) router.push(returnHref);
        else if (result.id ?? initial?.id) onSaved((result.id ?? initial?.id)!, notice);
        else setError("Couldn't save it. Try again.");
      } catch {
        setError("Couldn't save it. Try again.");
      }
    });
  }

  function save() {
    if (sharedNeedsMorePeople(f.who !== "me", f.peopleCount)) {
      setError(SHARED_NEEDS_TWO_MESSAGE);
      return;
    }
    setError(null);
    run(() => (initial ? updateHabit(initial.id, f.toInput()) : createHabit(f.toInput())));
  }

  const picker = pickerOpen && (
    <HabitPicturePicker
      title={f.title}
      icon={f.icon}
      kind={kind}
      value={f.picture}
      onChange={f.setPicture}
      onClose={closePicker}
      inline={Boolean(onSaved)}
      returnFocusRef={changeRef}
    />
  );
  const takenOver = pickerOpen && Boolean(onSaved);

  return (
    <>
    {picker}
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      hidden={takenOver}
      className="@container"
    >
      <div className={FORM_GRID_CLASSES}>
        <div className={FORM_COLUMN_CLASSES}>
          <p className={FORM_EYEBROW_CLASSES}>What</p>
          <Segmented
            label="Kind of item"
            value={kind}
            options={[
              { key: "habit", label: "Habit" },
              { key: "chore", label: "Chore" },
            ]}
            onChange={f.pickKind}
          />

          {kind === "habit" && <TrackField value={f.track} onChange={f.pickTrack} unit={f.timeUnit} onUnit={f.pickTimeUnit} />}

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Name</span>
            <input
              type="text"
              value={f.title}
              maxLength={HABIT_TITLE_MAX}
              onChange={(event) => f.setTitle(event.target.value)}
              className="min-h-12 rounded-xl border border-line bg-surface px-3.5 text-base text-fg"
            />
          </label>

          {showGoalRow && <HabitGoalField goals={goals} value={goalId} onChange={setGoalId} />}

          {!initial && kind === "chore" && (
            <IdeaChips label={CHORE_IDEAS_LABEL} ideas={CHORE_IDEAS.map((idea) => idea.title)} onPick={f.pickIdea} pictures={ideaPictures(CHORE_IDEAS)} />
          )}

          <LifeAreaField
            value={f.lifeArea}
            hint={initial || kind === "chore" || f.lifeArea ? LIFE_AREA_HINT : LIFE_AREA_HINT_PICK}
            onChange={f.setLifeArea}
          />

          {!initial && kind === "habit" && f.ideaArea && (
            <IdeaChips
              label={habitIdeasLabel(f.ideaArea)}
              ideas={HABIT_IDEAS[f.ideaArea].map((idea) => idea.title)}
              onPick={f.pickIdea}
              pictures={ideaPictures(HABIT_IDEAS[f.ideaArea])}
            />
          )}

          <HabitPictureField
            ref={changeRef}
            title={f.title}
            icon={f.icon}
            kind={kind}
            picture={f.picture}
            onChange={() => setPickerOpen(true)}
          />

          {canSetStars && !hours && <HabitStarsField value={f.stars} onChange={f.setStars} />}
        </div>

        <div className={FORM_COLUMN_CLASSES}>
          <p className={FORM_EYEBROW_CLASSES}>When and who</p>
          <HabitFormWhenWho f={f} people={people} thisWeekStart={thisWeekStart} nextWeekStart={nextWeekStart} />

          {error && (
            <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending} className={`${BUTTON_PRIMARY} ${FORM_SAVE_WIDE_CLASSES}`}>
            Save
          </button>

          {initial && !onSaved && <HabitEditActions initial={initial} pending={pending} run={run} />}
        </div>
      </div>
    </form>
    </>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { Field, Segmented } from "./HabitFormFields";
import { chipClass } from "./ParticipantPicker";
import { ToggleSwitch } from "./ToggleSwitch";
import { addWeeklyPlanTopic, editWeeklyPlanTopic } from "@/app/actions/weeklyPlan";
import { lifeAreaInfo, type LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanTopicInput } from "@/lib/weeklyPlanAccess";
import type { WeeklyPlanTopicView } from "@/lib/weeklyPlanRead";
import {
  WEEKLY_PLAN_AREA_ORDER,
  WEEKLY_PLAN_SHARINGS,
  WEEKLY_PLAN_SHARING_HINTS,
  WEEKLY_PLAN_SHARING_LABELS,
  WEEKLY_PLAN_TITLE_MAX,
  WEEKLY_PLAN_WORDS,
  type WeeklyPlanSharing,
  type WeeklyPlanTopicKind,
} from "@/lib/weeklyPlanVocabulary";

/**
 * Add a topic, or edit the one in `initial` (which adds Archive, one tap, no
 * confirmation; the page does the archiving). Fields: Topic, Life area, Who,
 * Notes (Together or Separate), and the switches: On this page (Goal, Plan, Notes, Last week's check-in, Recommit), Meal plan and Spouse feedback. A new
 * topic starts Separate, on the viewer, in the first area. Save waits for the
 * server and shows a refusal on the form. The page decides who sees it.
 */
export function WeeklyPlanTopicSheet({
  initial,
  viewerId,
  adults,
  onArchive,
  onSaved,
  beforeSave,
  onClose,
}: {
  initial?: WeeklyPlanTopicView;
  viewerId: string;
  adults: { id: string; displayName: string }[];
  onArchive: (id: string) => void;
  /** Called with the saved topic once the server accepted it (the session step uses it to update at once). */
  onSaved?: (value: WeeklyPlanTopicInput) => void;
  /** Runs before the save goes out (the session step sends its unsaved notes first, so they land under the old sharing). Resolves false when anything is still unsaved; the save then stops. */
  beforeSave?: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [area, setArea] = useState<LifeArea>(initial?.area ?? WEEKLY_PLAN_AREA_ORDER[0]);
  const [personIds, setPersonIds] = useState<string[]>(initial ? initial.people.map((person) => person.id) : [viewerId]);
  const [sharing, setSharing] = useState<WeeklyPlanSharing>(initial?.sharing ?? "each");
  const [reviewPlan, setReviewPlan] = useState(initial?.reviewPlan ?? true);
  const [showGoal, setShowGoal] = useState(initial?.showGoal ?? true);
  const [showPlan, setShowPlan] = useState(initial?.showPlan ?? true);
  const [showLastWeek, setShowLastWeek] = useState(initial?.showLastWeek ?? true);
  const [showRecommit, setShowRecommit] = useState(initial?.showRecommit ?? true);
  const [kind, setKind] = useState<WeeklyPlanTopicKind>(initial?.kind ?? "notes");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  function togglePerson(id: string) {
    setPersonIds((current) => (current.includes(id) ? current.filter((personId) => personId !== id) : [...current, id]));
  }

  function handleSave() {
    if (!title.trim() || pending) return;
    setError(null);
    startTransition(async () => {
      const value = { title, area, sharing, reviewPlan, showGoal, showPlan, showLastWeek, showRecommit, kind, personIds };
      try {
        if (beforeSave && !(await beforeSave())) {
          setError(WEEKLY_PLAN_WORDS.notesUnsavedError);
          return;
        }
        const result = initial ? await editWeeklyPlanTopic(initial.id, value) : await addWeeklyPlanTopic(value);
        if (result.error) setError(result.error);
        else {
          onSaved?.(value as WeeklyPlanTopicInput);
          onClose();
        }
      } catch {
        setError(WEEKLY_PLAN_WORDS.offlineError);
      }
    });
  }

  const heading = initial ? WEEKLY_PLAN_WORDS.sheetEditHeading : WEEKLY_PLAN_WORDS.sheetNewHeading;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
      {/* A tap outside closes it (not while saving); Escape does too. */}
      <div aria-hidden="true" onClick={() => !pending && onClose()} className="absolute inset-0 bg-black/40" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        className="relative flex max-h-[90vh] w-full flex-col overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-lg md:max-w-md md:rounded-2xl"
        style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <button
            type="button"
            onClick={() => !pending && onClose()}
            aria-label={WEEKLY_PLAN_WORDS.closeLabel}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-surface-2"
          >
            ×
          </button>
        </div>

        <div className="mt-2 flex flex-col gap-5">
          <Field label={WEEKLY_PLAN_WORDS.topicLabel}>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={WEEKLY_PLAN_TITLE_MAX}
              autoComplete="off"
              autoFocus={!initial}
              enterKeyHint="done"
              className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-base text-fg"
            />
          </Field>

          <Field label={WEEKLY_PLAN_WORDS.lifeAreaLabel}>
            <div className="flex flex-wrap gap-2">
              {WEEKLY_PLAN_AREA_ORDER.map((key) => {
                const { short, icon: Icon } = lifeAreaInfo(key);
                return (
                  <button key={key} type="button" aria-pressed={area === key} onClick={() => setArea(key)} className={chipClass(area === key)}>
                    <Icon aria-hidden="true" size={16} />
                    {short}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label={WEEKLY_PLAN_WORDS.whoLabel}>
            <div className="flex flex-wrap gap-2">
              {adults.map((adult) => {
                const selected = personIds.includes(adult.id);
                return (
                  <button key={adult.id} type="button" aria-pressed={selected} onClick={() => togglePerson(adult.id)} className={chipClass(selected)}>
                    {adult.displayName}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label={WEEKLY_PLAN_WORDS.sharingLabel}>
            <Segmented
              label={WEEKLY_PLAN_WORDS.sharingLabel}
              value={sharing}
              options={WEEKLY_PLAN_SHARINGS.map((key) => ({ key, label: WEEKLY_PLAN_SHARING_LABELS[key] }))}
              onChange={setSharing}
            />
            {WEEKLY_PLAN_SHARING_HINTS[sharing] && <p className="text-[0.8125rem] text-muted">{WEEKLY_PLAN_SHARING_HINTS[sharing]}</p>}
          </Field>

          <Field label={WEEKLY_PLAN_WORDS.onThisPageHeading}>
            {[
              // A Meal plan step has no Goal or Plan part (Bryce, 2026-11-30), so those switches hide there.
              ...(kind === "meals"
                ? []
                : [
                    { label: WEEKLY_PLAN_WORDS.goalLabel, checked: showGoal, onChange: setShowGoal },
                    { label: WEEKLY_PLAN_WORDS.planLabel, checked: showPlan, onChange: setShowPlan },
                  ]),
              { label: WEEKLY_PLAN_WORDS.reviewPlanLabel, checked: reviewPlan, onChange: setReviewPlan },
              { label: WEEKLY_PLAN_WORDS.lastWeekLabel, checked: showLastWeek, onChange: setShowLastWeek },
              { label: WEEKLY_PLAN_WORDS.recommitLabel, checked: showRecommit, onChange: setShowRecommit },
            ].map((part) => (
              <div key={part.label} className="flex min-h-12 items-center justify-between gap-3">
                <span className="text-base">{part.label}</span>
                <ToggleSwitch checked={part.checked} onChange={part.onChange} label={part.label} />
              </div>
            ))}
          </Field>

          <div className="flex min-h-12 items-center justify-between gap-3">
            <span className="text-base">{WEEKLY_PLAN_WORDS.mealPlanLabel}</span>
            <ToggleSwitch checked={kind === "meals"} onChange={(on) => setKind(on ? "meals" : "notes")} label={WEEKLY_PLAN_WORDS.mealPlanLabel} />
          </div>

          {/* A topic is one kind: this switch and Meal plan turn each other off. */}
          <div className="flex min-h-12 items-center justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-base">{WEEKLY_PLAN_WORDS.spouseFeedbackLabel}</span>
              <span className="text-[0.8125rem] text-muted">{WEEKLY_PLAN_WORDS.spouseFeedbackHint}</span>
            </span>
            <ToggleSwitch checked={kind === "feedback"} onChange={(on) => setKind(on ? "feedback" : "notes")} label={WEEKLY_PLAN_WORDS.spouseFeedbackLabel} />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2 border-t border-line pt-4">
          {initial && (
            <button
              type="button"
              onClick={() => {
                onArchive(initial.id);
                onClose();
              }}
              disabled={pending}
              className="min-h-12 flex-1 rounded-xl border border-line text-base font-semibold transition-colors active:bg-surface-2 disabled:opacity-50"
            >
              {WEEKLY_PLAN_WORDS.archiveButton}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={pending || !title.trim()}
            className="min-h-12 flex-1 rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
          >
            {WEEKLY_PLAN_WORDS.saveButton}
          </button>
        </div>
      </div>
    </div>
  );
}

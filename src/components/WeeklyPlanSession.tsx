"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BackLink } from "./BackLink";
import { WeeklyPlanSchedule } from "./WeeklyPlanSchedule";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import { WeeklyPlanSessionAreas } from "./WeeklyPlanSessionAreas";
import { WeeklyPlanSessionFinish } from "./WeeklyPlanSessionFinish";
import { WeeklyPlanStepLinks } from "./WeeklyPlanStepLinks";
import { WeeklyPlanSessionStep, type WeeklyPlanMealsStepData, type WeeklyPlanNoteField } from "./WeeklyPlanSessionStep";
import { saveWeeklyPlanFeedback } from "@/app/actions/weeklyPlanFeedback";
import { finishWeeklyPlanWeek, saveWeeklyPlanNote, saveWeeklyPlanStep, setWeeklyPlanRecommitAction } from "@/app/actions/weeklyPlan";
import { linkWeeklyPlanItem, refreshWeeklyPlanLinks, unlinkWeeklyPlanItem } from "@/app/actions/weeklyPlanLinks";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanStepFeedback } from "@/lib/weeklyPlanFeedbackRead";
import type { WeeklyPlanStep } from "@/lib/weeklyPlanSessionRead";
import type { Pickables, WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import { useWeeklyPlanFeedback } from "@/lib/useWeeklyPlanFeedback";
import { useWeeklyPlanLinks } from "@/lib/useWeeklyPlanLinks";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import { scheduleSeedPeople, type ScheduleSeed } from "@/lib/weeklyPlanSchedule";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";
import {
  WEEKLY_PLAN_SESSION_WORDS as WORDS,
  weeklyPlanAreaShortLabel,
  weeklyPlanNoteSaveError,
  weeklyPlanRecommittedLine,
  weeklyPlanTopicNames,
  weeklyPlanStepLine,
  type WeeklyPlanSaveButton,
} from "@/lib/weeklyPlanSessionVocabulary";

type Button = WeeklyPlanSaveButton | null;
type Texts = Record<string, { review: string; plan: string }>;

const FIELDS: WeeklyPlanNoteField[] = ["review", "plan"];

/**
 * The whole weekly session in one client component: every step lives in
 * state, so moving between steps is instant and never waits on the network.
 * A box saves on blur, and `flushAll` sends every box whose text differs from
 * its last good save (on every step, failed ones included) on every move, when
 * the screen unmounts, and when the page is hidden or closed. Only the box
 * that changed is sent, so two people in different boxes of a Together topic
 * never overwrite each other. A failed save keeps the words and shows the
 * error in the bottom bar. Finish is the one place that waits for saves.
 * Linked goals and plans come in with the page and change through
 * `useWeeklyPlanLinks`.
 */
export function WeeklyPlanSession({
  steps: initialSteps,
  weekKey,
  weekTitle,
  startIndex,
  links: initialLinks,
  pickables,
  mealsByTopic,
  feedbackByTopic,
  scheduled,
  eventForm,
  seed,
}: {
  steps: WeeklyPlanStep[];
  weekKey: string;
  weekTitle: string;
  startIndex: number;
  /** Each step's linked goals and plans, by topic id (mission 97). */
  links: Record<string, WeeklyPlanTopicLinks>;
  /** What the picker offers: one list for Together topics, one for the rest. */
  pickables: { together: Pickables; each: Pickables };
  /** The meals steps' data by topic id (empty when no step is meals). */
  mealsByTopic: Record<string, WeeklyPlanMealsStepData>;
  /** The feedback steps' own boxes and the spouse's view, by topic id (empty when no step is feedback). */
  feedbackByTopic: Record<string, WeeklyPlanStepFeedback>;
  /** What each step scheduled this week, by topic id (mission 101). */
  scheduled: Record<string, WeeklyPlanScheduledItem[]>;
  /** The event and task forms' inputs: sync targets, the roster and the viewer. */
  eventForm: PrepEventForm;
  /** Where the schedule sheet's forms start. */
  seed: ScheduleSeed;
}) {
  const [steps, setSteps] = useState(initialSteps);
  const [index, setIndex] = useState(startIndex);
  const [view, setView] = useState<"step" | "finish">("step");
  const [texts, setTexts] = useState<Texts>(() => Object.fromEntries(initialSteps.map((step) => [step.topicId, { ...step.note }])));
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const [noteError, setNoteError] = useState<string | null>(null);
  const [tickError, setTickError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  // Links live here (not in the step) so moving between steps keeps them; the hook shows a change at once and the server's answer replaces that topic's links.
  const linkState = useWeeklyPlanLinks(initialLinks, weekKey, { link: linkWeeklyPlanItem, unlink: unlinkWeeklyPlanItem, refresh: refreshWeeklyPlanLinks });

  // Spouse feedback saves like the notes; its flush joins flushAll.
  const feedbackState = useWeeklyPlanFeedback(feedbackByTopic, weekKey, saveWeeklyPlanFeedback);

  // The latest text, the last text the server confirmed, and each box's save queue (saves of one box run in order).
  const textsRef = useRef<Texts>(texts);
  const savedRef = useRef<Texts>(Object.fromEntries(initialSteps.map((step) => [step.topicId, { ...step.note }])));
  const unsavedRef = useRef(new Set<string>());
  const chains = useRef(new Map<string, Promise<void>>());

  const step = steps[index];
  const topicNames = weeklyPlanTopicNames(steps.map((entry) => ({ id: entry.topicId, title: entry.title, area: entry.area })));
  const done = steps.filter((entry) => entry.recommitted).length;
  const nextIndex = steps.findIndex((entry, at) => at > index && !entry.recommitted);

  function queue(key: string, run: () => Promise<void>): Promise<void> {
    const next = (chains.current.get(key) ?? Promise.resolve()).then(run);
    chains.current.set(key, next);
    return next;
  }

  function mark(key: string, isUnsaved: boolean) {
    if (isUnsaved) unsavedRef.current.add(key);
    else unsavedRef.current.delete(key);
    setUnsaved(new Set(unsavedRef.current));
    if (!isUnsaved && unsavedRef.current.size === 0) setNoteError(null);
  }

  /** Save one box if its text changed since the last good save. `button` words the error. Never throws. */
  function saveBox(topicId: string, field: WeeklyPlanNoteField, button: Button): Promise<void> {
    const key = `${topicId}:${field}`;
    return queue(key, async () => {
      const text = textsRef.current[topicId][field];
      if (text === savedRef.current[topicId][field]) return;
      try {
        const result = await saveWeeklyPlanNote({ topicId, week: weekKey, ...(field === "review" ? { review: text } : { plan: text }) });
        if (result.error) {
          mark(key, true);
          setNoteError(result.error);
          return;
        }
        savedRef.current[topicId][field] = text;
        mark(key, false);
      } catch {
        mark(key, true);
        setNoteError(weeklyPlanNoteSaveError(button));
      }
    });
  }

  /** Save every box (on any step) whose text differs from its last good save. Never throws. */
  function flushAll(button: Button): Promise<void> {
    const saves = Object.keys(textsRef.current).flatMap((topicId) => FIELDS.map((field) => saveBox(topicId, field, button)));
    return Promise.all([...saves, feedbackState.flush()]).then(() => undefined);
  }

  // The effects below must call the latest flushAll without re-subscribing on every render.
  const flushRef = useRef(flushAll);
  useEffect(() => {
    flushRef.current = flushAll;
  });

  // Words must survive leaving by any road: the screen closing (BackLink, the drawer), the page hiding or closing.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flushRef.current(null);
    };
    const onPageHide = () => void flushRef.current(null);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      void flushRef.current(null);
    };
  }, []);

  function saveStepPosition(topicId: string) {
    saveWeeklyPlanStep({ week: weekKey, topicId }).catch(() => {});
  }

  // Opening the session writes the step it opens on (so the week counts as started).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    saveStepPosition(initialSteps[startIndex].topicId);
  });

  function moveTo(to: number, button: Button) {
    void flushAll(button);
    saveStepPosition(steps[to].topicId);
    setIndex(to);
    setView("step");
    window.scrollTo({ top: 0 });
  }

  function jumpToArea(area: LifeArea) {
    const inArea = steps.map((entry, at) => ({ entry, at })).filter(({ entry }) => entry.area === area);
    const target = inArea.find(({ entry }) => !entry.recommitted) ?? inArea[0];
    if (target) moveTo(target.at, null);
  }

  function changeText(field: WeeklyPlanNoteField, value: string) {
    textsRef.current = { ...textsRef.current, [step.topicId]: { ...textsRef.current[step.topicId], [field]: value } };
    setTexts(textsRef.current);
  }

  function toggleRecommit() {
    const topicId = step.topicId;
    const value = !step.recommitted;
    const set = (recommitted: boolean) => setSteps((all) => all.map((entry) => (entry.topicId === topicId ? { ...entry, recommitted } : entry)));
    set(value);
    setTickError(null);
    void queue(`${topicId}:tick`, async () => {
      try {
        const result = await setWeeklyPlanRecommitAction({ topicId, week: weekKey, recommitted: value });
        if (!result.error) return;
        set(!value);
        setTickError(result.error);
      } catch {
        set(!value);
        setTickError(WORDS.tickSaveError);
      }
    });
  }

  async function finish() {
    if (finishing) return;
    setFinishing(true);
    setNoteError(null);
    await flushAll("finish");
    // Words typed while the first save was waiting go out now.
    await flushAll("finish");
    if (unsavedRef.current.size === 0 && !feedbackState.hasUnsaved()) {
      try {
        const result = await finishWeeklyPlanWeek({ week: weekKey });
        if (result.error) setNoteError(result.error);
        else {
          setView("finish");
          window.scrollTo({ top: 0 });
        }
      } catch {
        setNoteError(weeklyPlanNoteSaveError("finish"));
      }
    }
    setFinishing(false);
  }

  const errors = [noteError, tickError, linkState.error, feedbackState.error].filter((message): message is string => message !== null);
  const areaIndex = steps.filter((entry) => entry.area === step.area).indexOf(step) + 1;
  const areaTotal = steps.filter((entry) => entry.area === step.area).length;
  const spouse = feedbackByTopic[step.topicId]?.spouse;
  const boxUnsaved = { review: unsaved.has(`${step.topicId}:review`), plan: unsaved.has(`${step.topicId}:plan`) };

  return (
    <>
      {/* The column is narrow for every step but a meals step or a feedback step with a spouse (the week, or two columns, need the room); the top line and bottom bar follow it. */}
      <div className={`mx-auto ${view === "step" && (step.kind === "meals" || spouse) ? "" : "max-w-2xl"}`}>
        <div className="flex items-start justify-between gap-3">
          <BackLink href={`/weekly-planning?week=${weekKey}`} label={WEEKLY_PLAN_WORDS.pageTitle} />
          <p className="flex min-h-11 items-center text-sm font-medium text-muted">{weeklyPlanRecommittedLine(done, steps.length)}</p>
        </div>
        {view === "finish" ? (
          <WeeklyPlanSessionFinish
            weekTitle={weekTitle}
            weekKey={weekKey}
            done={done}
            total={steps.length}
            open={steps.filter((entry) => !entry.recommitted).map((entry) => ({ topicId: entry.topicId, title: topicNames[entry.topicId] }))}
            onOpen={(topicId) => moveTo(steps.findIndex((entry) => entry.topicId === topicId), null)}
          />
        ) : (
          <>
            <WeeklyPlanSessionAreas steps={steps} currentArea={step.area} onJump={jumpToArea} />
            <p className="mt-2 mb-5 text-sm text-muted">{weeklyPlanStepLine(weeklyPlanAreaShortLabel(step.area), areaIndex, areaTotal)}</p>
            <WeeklyPlanSessionStep
              key={step.topicId}
              step={step}
              weekKey={weekKey}
              mealsData={mealsByTopic[step.topicId]}
              text={texts[step.topicId]}
              unsaved={boxUnsaved}
              onText={changeText}
              onLeaveBox={(field) => void saveBox(step.topicId, field, null)}
              onToggleRecommit={toggleRecommit}
              feedback={spouse && feedbackState.stepData(step.topicId, spouse.displayName)}
              schedule={
                <WeeklyPlanSchedule
                  topicId={step.topicId}
                  weekKey={weekKey}
                  area={step.area}
                  seedPeople={scheduleSeedPeople(step, eventForm.currentUserId, eventForm.people.map((person) => person.userId))}
                  seed={seed}
                  eventForm={eventForm}
                  items={scheduled[step.topicId] ?? []}
                />
              }
              links={
                <WeeklyPlanStepLinks
                  together={step.sharing === "together"}
                  togetherWith={step.sharing === "together" ? step.others.map((other) => other.id) : []}
                  area={step.area}
                  links={linkState.links[step.topicId]}
                  pickables={step.sharing === "together" ? pickables.together : pickables.each}
                  onToggle={(target, draft) => linkState.toggle(step.topicId, target, draft)}
                  onRemove={(target) => linkState.unlink(step.topicId, target)}
                  onMade={(target) => linkState.made(step.topicId, target)}
                  onReload={() => linkState.reload(step.topicId)}
                />
              }
            />

            {/* Sticky so it stays above the home bar; the error sits over Back and Next. */}
            <div
              className="sticky bottom-0 z-20 mt-6 -mx-4 border-t border-line bg-bg px-4 pt-3"
              style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
            >
              {errors.length > 0 && (
                <div role="alert" className="mb-3 flex flex-col gap-1 rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                  {[...new Set(errors)].map((message, at) => (
                    <p key={at}>{message}</p>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveTo(index - 1, "back")}
                  disabled={index === 0}
                  className="flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl border border-line bg-surface text-base font-semibold transition-colors active:bg-surface-2 disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden="true" size={18} />
                  {WORDS.backButton}
                </button>
                {nextIndex >= 0 ? (
                  <button
                    type="button"
                    onClick={() => moveTo(nextIndex, "next")}
                    className="flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
                  >
                    {WORDS.nextButton}
                    <ChevronRight aria-hidden="true" size={18} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void finish()}
                    disabled={finishing}
                    className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-60"
                  >
                    {WORDS.finishButton}
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

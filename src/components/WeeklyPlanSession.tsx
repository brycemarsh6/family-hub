"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BackLink } from "./BackLink";
import { WeeklyPlanSchedule } from "./WeeklyPlanSchedule";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import { WeeklyPlanSessionBar } from "./WeeklyPlanSessionBar";
import { WeeklyPlanSessionAreas } from "./WeeklyPlanSessionAreas";
import { WeeklyPlanSessionFinish } from "./WeeklyPlanSessionFinish";
import { WeeklyPlanStepLinks } from "./WeeklyPlanStepLinks";
import { WeeklyPlanTopicSheet } from "./WeeklyPlanTopicSheet";
import { WeeklyPlanSessionStep, type WeeklyPlanMealsStepData } from "./WeeklyPlanSessionStep";
import { saveWeeklyPlanFeedback } from "@/app/actions/weeklyPlanFeedback";
import { archiveWeeklyPlanTopicAction, finishWeeklyPlanWeek, saveWeeklyPlanNote, saveWeeklyPlanStep, setWeeklyPlanRecommitAction } from "@/app/actions/weeklyPlan";
import { linkWeeklyPlanItem, refreshWeeklyPlanLinks, unlinkWeeklyPlanItem } from "@/app/actions/weeklyPlanLinks";
import type { LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanTopicInput } from "@/lib/weeklyPlanAccess";
import type { WeeklyPlanTopicView } from "@/lib/weeklyPlanRead";
import type { WeeklyPlanStepFeedback } from "@/lib/weeklyPlanFeedbackRead";
import type { WeeklyPlanStep } from "@/lib/weeklyPlanSessionRead";
import type { Pickables, WeeklyPlanTopicLinks } from "@/lib/weeklyPlanLinkRead";
import { useWeeklyPlanFeedback } from "@/lib/useWeeklyPlanFeedback";
import { useWeeklyPlanLinks } from "@/lib/useWeeklyPlanLinks";
import { useWeeklyPlanNotes } from "@/lib/useWeeklyPlanNotes";
import type { WeeklyPlanScheduledItem } from "@/lib/weeklyPlanAddsRead";
import { scheduleSeedPeople, type ScheduleSeed } from "@/lib/weeklyPlanSchedule";
import { applyTopicEditToStep, openRecommitSteps, recommitProgress } from "@/lib/weeklyPlanStepSwitches";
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

/**
 * The whole weekly session in one client component: every step lives in
 * state, so moving between steps is instant and never waits on the network.
 * A box saves on blur, and `flushAll` sends every box whose text differs from
 * its last good save (on every step, failed ones included) on every move, when
 * the screen unmounts, and when the page is hidden or closed. The boxes and
 * their saves live in `useWeeklyPlanNotes`. A failed save keeps the words and
 * shows the error in the bottom bar. Finish is the one place that waits for saves.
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
  topicViews: initialTopicViews,
  adults,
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
  /** Each step's topic as the settings sheet edits it (everyone on it, every switch), by topic id. */
  topicViews: Record<string, WeeklyPlanTopicView>;
  /** Who may be on a topic: the sheet's Who chips. */
  adults: { id: string; displayName: string }[];
}) {
  const [steps, setSteps] = useState(initialSteps);
  const [index, setIndex] = useState(startIndex);
  const [view, setView] = useState<"step" | "finish">("step");
  const [tickError, setTickError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  // The pencil's sheet: the topic being edited, over the step. A save updates the step in `steps` (and the sheet's copy) at once, so unsaved notes stay.
  const [topicViews, setTopicViews] = useState(initialTopicViews);
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  // Links live here (not in the step) so moving between steps keeps them; the hook shows a change at once and the server's answer replaces that topic's links.
  const linkState = useWeeklyPlanLinks(initialLinks, weekKey, { link: linkWeeklyPlanItem, unlink: unlinkWeeklyPlanItem, refresh: refreshWeeklyPlanLinks });

  // Spouse feedback saves like the notes; its flush joins flushAll.
  const feedbackState = useWeeklyPlanFeedback(feedbackByTopic, weekKey, saveWeeklyPlanFeedback);
  // The Review and Plan boxes: their text, saves and errors.
  const notes = useWeeklyPlanNotes(initialSteps, weekKey, saveWeeklyPlanNote);

  const step = steps[index];
  const topicNames = weeklyPlanTopicNames(steps.map((entry) => ({ id: entry.topicId, title: entry.title, area: entry.area })));
  // Only topics with Recommit on count (and Finish lists only those).
  const { done, total } = recommitProgress(steps);
  const nextIndex = steps.findIndex((entry, at) => at > index && !entry.recommitted);

  /** Save every box and the feedback (on any step) whose text differs from its last good save. Never throws. */
  function flushAll(button: Button): Promise<void> {
    return Promise.all([notes.flush(button), feedbackState.flush()]).then(() => undefined);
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

  function topicSaved(value: WeeklyPlanTopicInput) {
    const topicId = step.topicId;
    setSteps((all) => all.map((entry) => (entry.topicId === topicId ? applyTopicEditToStep(entry, value, adults, eventForm.currentUserId) : entry)));
    setTopicViews((all) => {
      const current = all[topicId];
      if (!current) return all;
      const people = adults.filter((adult) => value.personIds.includes(adult.id));
      return { ...all, [topicId]: { ...current, ...value, title: value.title.trim(), group: value.area === current.area ? current.group : null, people } };
    });
  }

  // Archiving from the step leaves the session: the topic is gone from it, so go back to the week's page (the notes flush on the way out).
  async function archiveTopic(id: string) {
    try {
      const result = await archiveWeeklyPlanTopicAction(id);
      if (result.error) setTickError(result.error);
      else router.push(`/weekly-planning?week=${weekKey}`);
    } catch {
      setTickError(WEEKLY_PLAN_WORDS.offlineError);
    }
  }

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

  function toggleRecommit() {
    const topicId = step.topicId;
    const value = !step.recommitted;
    const set = (recommitted: boolean) => setSteps((all) => all.map((entry) => (entry.topicId === topicId ? { ...entry, recommitted } : entry)));
    set(value);
    setTickError(null);
    void notes.queue(`${topicId}:tick`, async () => {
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
    notes.setError(null);
    await flushAll("finish");
    // Words typed while the first save was waiting go out now.
    await flushAll("finish");
    if (!notes.hasUnsaved() && !feedbackState.hasUnsaved()) {
      try {
        const result = await finishWeeklyPlanWeek({ week: weekKey });
        if (result.error) notes.setError(result.error);
        else {
          setView("finish");
          window.scrollTo({ top: 0 });
        }
      } catch {
        notes.setError(weeklyPlanNoteSaveError("finish"));
      }
    }
    setFinishing(false);
  }

  const errors = [notes.error, tickError, linkState.error, feedbackState.error].filter((message): message is string => message !== null);
  const areaIndex = steps.filter((entry) => entry.area === step.area).indexOf(step) + 1;
  const areaTotal = steps.filter((entry) => entry.area === step.area).length;
  const spouse = feedbackByTopic[step.topicId]?.spouse;

  return (
    <>
      {/* The column is narrow for every step but a meals step or a feedback step with a spouse (the week, or two columns, need the room); the top line and bottom bar follow it. */}
      <div className={`mx-auto ${view === "step" && (step.kind === "meals" || spouse) ? "" : "max-w-2xl"}`}>
        <div className="flex items-start justify-between gap-3">
          <BackLink href={`/weekly-planning?week=${weekKey}`} label={WEEKLY_PLAN_WORDS.pageTitle} />
          {total > 0 && <p className="flex min-h-11 items-center text-sm font-medium text-muted">{weeklyPlanRecommittedLine(done, total)}</p>}
        </div>
        {view === "finish" ? (
          <WeeklyPlanSessionFinish
            weekTitle={weekTitle}
            weekKey={weekKey}
            done={done}
            total={total}
            open={openRecommitSteps(steps).map((entry) => ({ topicId: entry.topicId, title: topicNames[entry.topicId] }))}
            onOpen={(topicId) => moveTo(steps.findIndex((entry) => entry.topicId === topicId), null)}
          />
        ) : (
          <>
            <WeeklyPlanSessionAreas steps={steps.map((entry) => ({ area: entry.area, recommitted: entry.recommitted || !entry.showRecommit }))} currentArea={step.area} onJump={jumpToArea} />
            <p className="mt-2 mb-5 text-sm text-muted">{weeklyPlanStepLine(weeklyPlanAreaShortLabel(step.area), areaIndex, areaTotal)}</p>
            <WeeklyPlanSessionStep
              key={step.topicId}
              step={step}
              weekKey={weekKey}
              mealsData={mealsByTopic[step.topicId]}
              text={notes.texts[step.topicId]}
              unsaved={notes.unsavedFor(step.topicId)}
              onText={(field, value) => notes.changeText(step.topicId, field, value)}
              onLeaveBox={(field) => void notes.saveBox(step.topicId, field, null)}
              onToggleRecommit={toggleRecommit}
              onEdit={topicViews[step.topicId] ? () => setEditing(true) : undefined}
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

            <WeeklyPlanSessionBar
              errors={errors}
              canGoBack={index > 0}
              hasNext={nextIndex >= 0}
              finishing={finishing}
              onBack={() => moveTo(index - 1, "back")}
              onNext={() => moveTo(nextIndex, "next")}
              onFinish={() => void finish()}
            />
          </>
        )}
      </div>
      {editing && topicViews[step.topicId] && (
        <WeeklyPlanTopicSheet
          key={step.topicId}
          initial={topicViews[step.topicId]}
          viewerId={eventForm.currentUserId}
          adults={adults}
          onArchive={(id) => void archiveTopic(id)}
          onSaved={topicSaved}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}

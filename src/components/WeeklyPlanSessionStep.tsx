"use client";

import { useRef, type ReactNode } from "react";
import { Check, Pencil } from "lucide-react";
import { WeeklyPlanFeedback } from "./WeeklyPlanFeedback";
import { WeeklyPlanMeals } from "./WeeklyPlanMeals";
import type { PrepEventForm } from "./WeeklyPlanPrepSheet";
import { WeeklyPlanSessionBox } from "./WeeklyPlanSessionBox";
import { COLUMN_MIN_WIDTH_PX } from "@/lib/splitColumns";
import { useContainerWidth } from "@/lib/useContainerWidth";
import type { WeeklyPlanFeedbackStepData } from "@/lib/useWeeklyPlanFeedback";
import type { WeeklyPlanMeals as WeeklyPlanMealsData } from "@/lib/weeklyPlanMealsRead";
import type { WeeklyPlanStep } from "@/lib/weeklyPlanSessionRead";
import {
  WEEKLY_PLAN_SESSION_WORDS as WORDS,
  weeklyPlanRecommitHint,
  weeklyPlanWithTag,
} from "@/lib/weeklyPlanSessionVocabulary";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

/** What a meals step needs beyond the step: its week's meals and preps, and the prep event form's three inputs. */
export type WeeklyPlanMealsStepData = { meals: WeeklyPlanMealsData; eventForm: PrepEventForm };

type StepProps = {
  step: WeeklyPlanStep;
  /** The Notes box's text (the old Review and Plan merged). */
  text: string;
  /** The Notes box failed its last save. */
  unsaved: boolean;
  onText: (value: string) => void;
  onLeaveBox: () => void;
  onToggleRecommit: () => void;
  /** Opens the topic settings sheet over the step; no pencil is drawn without it. */
  onEdit?: () => void;
  /** The meals step's data; only a meals step reads it. */
  mealsData?: WeeklyPlanMealsStepData;
  /** The session week, sent back when a prep is recorded. */
  weekKey: string;
  /** The step's Goal and Plan sections (missions 97, 103); the notes layouts draw them under the header, before Notes. */
  links?: ReactNode;
  /** The feedback step's data; only a feedback step reads it. */
  feedback?: WeeklyPlanFeedbackStepData;
  /** The meals step's "+ Event" / "+ Task" block and what it scheduled (mission 101); other steps schedule from the Plan section. */
  schedule?: ReactNode;
};

/** The pieces every kind shares, built once so the kinds only choose their order. */
function stepParts({ step, text, unsaved, onText, onLeaveBox, onToggleRecommit, onEdit }: StepProps) {
  const together = step.sharing === "together";
  const otherNames = step.others.map((other) => other.displayName);

  const header = (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold tracking-wider text-muted uppercase">{step.areaLabel}</p>
        <h2 id="weekly-plan-step-title" className="text-2xl font-bold tracking-tight">
          {step.title}
        </h2>
        {together && otherNames.length > 0 && (
          <p className="mt-2 inline-block rounded-full bg-accent-soft px-3 py-1 text-[0.8125rem] font-semibold text-accent">{weeklyPlanWithTag(otherNames)}</p>
        )}
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={WEEKLY_PLAN_WORDS.editTopicLabel}
          className="-mt-1 -mr-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-muted transition-colors active:bg-surface-2"
        >
          <Pencil aria-hidden="true" size={20} />
        </button>
      )}
    </div>
  );

  // Each part is null when its switch is off; the layouts below leave a null part out.
  const lastWeek = !step.showLastWeek ? null : (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{WORDS.lastWeekHeading}</h3>
        {step.lastWeek && (
          <span className={`inline-flex items-center gap-1 text-[0.8125rem] font-semibold ${step.lastWeek.recommitted ? "text-accent" : "text-muted"}`}>
            {step.lastWeek.recommitted && <Check aria-hidden="true" size={14} strokeWidth={3} />}
            {step.lastWeek.recommitted ? WORDS.recommittedPill : WORDS.notRecommittedPill}
          </span>
        )}
      </div>
      <p className={`mt-1.5 text-base whitespace-pre-wrap ${step.lastWeek?.notes.trim() ? "" : "text-muted"}`}>
        {step.lastWeek?.notes.trim() ? step.lastWeek.notes : WORDS.noNotesLastWeek}
      </p>
    </div>
  );

  const boxes = step.reviewPlan ? (
    <WeeklyPlanSessionBox
      label={WORDS.notesHeading}
      placeholder={WORDS.notesHint}
      value={text}
      unsaved={unsaved}
      onChange={onText}
      onBlur={onLeaveBox}
    />
  ) : null;

  const recommit = !step.showRecommit ? null : (
    <button
      type="button"
      role="checkbox"
      aria-checked={step.recommitted}
      onClick={onToggleRecommit}
      className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
        step.recommitted ? "border-accent bg-accent-soft" : "border-line bg-surface active:bg-surface-2"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${
          step.recommitted ? "border-accent bg-accent text-accent-fg" : "border-line-strong"
        }`}
      >
        {step.recommitted && <Check size={18} strokeWidth={3} />}
      </span>
      <span className="flex flex-col">
        <span className="text-base font-semibold">{WORDS.recommitLabel}</span>
        <span className={`text-sm ${step.recommitted ? "text-muted-strong" : "text-muted"}`}>{weeklyPlanRecommitHint(otherNames, together)}</span>
      </span>
    </button>
  );

  return { header, lastWeek, boxes, recommit };
}

const ROW_START: Record<number, string> = { 3: "row-start-3", 4: "row-start-4", 5: "row-start-5" };
const ROW_SPAN: Record<number, string> = { 1: "row-span-1", 2: "row-span-2", 3: "row-span-3" };

/**
 * The meals step, ONE element tree whose classes change with the step's own
 * measured width (so the week, the tools and an open prep sheet are never
 * remounted when an iPad turns). Phone order: header, last week, the week, the
 * tools, the boxes, Recommit. Wide (fits seven columns): header, the week
 * across, then two columns, tools on the left and last week, boxes, Recommit
 * on the right. The elements keep their phone order in the page; the wide
 * grid places each by line.
 */
function MealsStep(props: StepProps & { mealsData: WeeklyPlanMealsStepData }) {
  const ref = useRef<HTMLElement>(null);
  const wide = useContainerWidth(ref) >= COLUMN_MIN_WIDTH_PX[3];
  const { header, lastWeek, boxes, recommit } = stepParts(props);
  const { meals, eventForm } = props.mealsData;
  const place = (wideClasses: string) => (wide ? wideClasses : undefined);

  // The right column holds whichever of last week, the boxes and Recommit are on, each on the next row from row 3; the tools on the left span as many rows. (Static class names, so Tailwind sees them.)
  const rightParts = [lastWeek, boxes, recommit].filter((part) => part !== null).length;
  const rowStart = (before: ReactNode[]) => ROW_START[3 + before.filter((part) => part !== null).length];

  const layout = ({ week, tools }: { week: ReactNode; tools: ReactNode }) => (
    <>
      {lastWeek && <div className={place(`col-start-2 ${rowStart([])}`)}>{lastWeek}</div>}
      <div className={place("col-span-2 row-start-2")}>{week}</div>
      <div className={place(`col-start-1 row-start-3 ${ROW_SPAN[Math.max(1, rightParts)]}`)}>
        <div className="flex flex-col gap-4">
          {tools}
          {props.schedule}
        </div>
      </div>
      {boxes && <div className={`flex flex-col gap-4 ${wide ? `col-start-2 ${rowStart([lastWeek])}` : ""}`}>{boxes}</div>}
      {recommit && <div className={place(`col-start-2 ${rowStart([lastWeek, boxes])}`)}>{recommit}</div>}
    </>
  );

  return (
    <section
      ref={ref}
      className={wide ? "grid grid-cols-2 items-start gap-4" : "flex flex-col gap-4"}
      aria-labelledby="weekly-plan-step-title"
    >
      <div className={place("col-span-2 row-start-1")}>{header}</div>
      <WeeklyPlanMeals
        topicId={props.step.topicId}
        weekKey={props.weekKey}
        mondayKey={meals.mondayKey}
        entries={meals.entries}
        picker={meals.picker}
        preps={meals.preps}
        eventForm={eventForm}
        wide={wide}
        layout={layout}
      />
    </section>
  );
}

/**
 * One step, drawn by the topic's kind. "notes" is the plain step; "meals" adds
 * the meal plan week and prep; "feedback" adds the spouse feedback section. A new kind is a new case here (the `never`
 * default makes the compiler list the gap).
 */
export function WeeklyPlanSessionStep(props: StepProps) {
  const { step, mealsData, feedback } = props;
  switch (step.kind) {
    case "meals": {
      if (mealsData) return <MealsStep {...props} mealsData={mealsData} />;
      // The page loads the data for every meals step, so this is only a safety net: draw it as notes.
      return <NotesStep {...props} />;
    }
    case "feedback": {
      if (feedback?.draft) return <FeedbackStep {...props} feedback={feedback} />;
      // A feedback topic without exactly two people (or without its boxes yet, right after the kind was switched) has no spouse to write about: draw it as notes.
      return <NotesStep {...props} />;
    }
    case "notes":
      return <NotesStep {...props} />;
    default: {
      const unreachable: never = step.kind;
      return unreachable;
    }
  }
}

function NotesStep(props: StepProps) {
  const { header, lastWeek, boxes, recommit } = stepParts(props);
  return (
    <section className="flex flex-col gap-4" aria-labelledby="weekly-plan-step-title">
      {header}
      {props.links}
      {boxes}
      {lastWeek}
      {recommit}
    </section>
  );
}

/**
 * The notes step with the spouse feedback section after Notes: header, Goal, Plan,
 * Notes, feedback, last week's check-in, Recommit. Like MealsStep it measures its own width: at least
 * two columns wide, Notes, last week and Recommit take the first column of a matching two-column grid
 * (above "your" feedback column); narrower, everything is one column.
 */
function FeedbackStep(props: StepProps & { feedback: WeeklyPlanFeedbackStepData }) {
  const ref = useRef<HTMLElement>(null);
  const wide = useContainerWidth(ref) >= COLUMN_MIN_WIDTH_PX[2];
  const { header, lastWeek, boxes, recommit } = stepParts(props);
  const pair = "grid grid-cols-2 items-start gap-5";
  return (
    <section ref={ref} className="flex flex-col gap-4" aria-labelledby="weekly-plan-step-title">
      {header}
      {props.links}
      {boxes && (wide ? <div className={pair}>{boxes}</div> : boxes)}
      <WeeklyPlanFeedback {...props.feedback} />
      {lastWeek && (wide ? <div className={pair}>{lastWeek}</div> : lastWeek)}
      {recommit && (wide ? <div className={pair}>{recommit}</div> : recommit)}
    </section>
  );
}

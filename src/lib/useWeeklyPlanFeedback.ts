"use client";

import { useRef, useState } from "react";
import { isFeedbackComplete, type SpouseFeedbackView, type WeeklyPlanFeedbackText } from "./weeklyPlanAccess";
import type { WeeklyPlanStepFeedback } from "./weeklyPlanFeedbackRead";
import { WEEKLY_PLAN_FEEDBACK_WORDS } from "./weeklyPlanFeedbackVocabulary";

// The spouse feedback each step holds (mission 102), kept in the session so
// moving between steps never waits. Each topic's six boxes are one save: it
// runs on blur and on every flush, only when the text differs from the last
// good save, and in order per topic. A failed save keeps the words, marks the
// topic unsaved and shows the error. PRIVACY: the other person's words arrive
// only inside a "revealed" view from the server, and the shown view is "hidden"
// whenever the local draft is not complete, so emptying a box hides theirs at
// once. The Server Action comes in as a parameter (a hook in `src/lib/` never
// imports from the app folder).

type ActionResult = { error?: string; view?: SpouseFeedbackView };

export type WeeklyPlanFeedbackAction = (raw: { topicId: string; week: string; wins: string[]; improve: string }) => Promise<ActionResult>;

/** What a feedback step draws and calls: the spouse, the viewer's own boxes, the view of the spouse's (already "hidden" unless the boxes are complete), and the handlers. */
export type WeeklyPlanFeedbackStepData = {
  spouseName: string;
  draft: WeeklyPlanFeedbackText;
  view: SpouseFeedbackView;
  unsaved: boolean;
  onWin: (at: number, value: string) => void;
  onImprove: (value: string) => void;
  onLeave: () => void;
};

const HIDDEN: SpouseFeedbackView = { state: "hidden" };

const copy = (text: WeeklyPlanFeedbackText): WeeklyPlanFeedbackText => ({ wins: [...text.wins], improve: text.improve });
const same = (a: WeeklyPlanFeedbackText, b: WeeklyPlanFeedbackText) => a.improve === b.improve && a.wins.every((win, at) => win === b.wins[at]);

export function useWeeklyPlanFeedback(initial: Record<string, WeeklyPlanStepFeedback>, week: string, save: WeeklyPlanFeedbackAction) {
  const [drafts, setDrafts] = useState<Record<string, WeeklyPlanFeedbackText>>(() => Object.fromEntries(Object.entries(initial).map(([id, entry]) => [id, copy(entry.mine)])));
  // The server's latest answer per topic; what is drawn also needs a complete local draft.
  const [views, setViews] = useState<Record<string, SpouseFeedbackView>>(() => Object.fromEntries(Object.entries(initial).map(([id, entry]) => [id, entry.view])));
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const draftsRef = useRef(drafts);
  const savedRef = useRef<Record<string, WeeklyPlanFeedbackText>>(Object.fromEntries(Object.entries(drafts).map(([id, text]) => [id, copy(text)])));
  const unsavedRef = useRef(new Set<string>());
  const chains = useRef(new Map<string, Promise<void>>());

  function mark(topicId: string, isUnsaved: boolean) {
    if (isUnsaved) unsavedRef.current.add(topicId);
    else unsavedRef.current.delete(topicId);
    setUnsaved(new Set(unsavedRef.current));
    if (!isUnsaved && unsavedRef.current.size === 0) setError(null);
  }

  function change(topicId: string, edit: (text: WeeklyPlanFeedbackText) => WeeklyPlanFeedbackText) {
    draftsRef.current = { ...draftsRef.current, [topicId]: edit(draftsRef.current[topicId]) };
    setDrafts(draftsRef.current);
  }

  const setWin = (topicId: string, at: number, value: string) => change(topicId, (text) => ({ ...text, wins: text.wins.map((win, index) => (index === at ? value : win)) }));
  const setImprove = (topicId: string, value: string) => change(topicId, (text) => ({ ...text, improve: value }));

  /** Save one topic's feedback if it differs from the last good save. Never throws. */
  function saveTopic(topicId: string): Promise<void> {
    const next = (chains.current.get(topicId) ?? Promise.resolve()).then(async () => {
      const text = copy(draftsRef.current[topicId]);
      if (same(text, savedRef.current[topicId])) return;
      try {
        const result = await save({ topicId, week, wins: text.wins, improve: text.improve });
        if (result.error || !result.view) {
          mark(topicId, true);
          setError(result.error ?? WEEKLY_PLAN_FEEDBACK_WORDS.saveError);
          return;
        }
        savedRef.current[topicId] = text;
        const view = result.view;
        setViews((all) => ({ ...all, [topicId]: view }));
        mark(topicId, false);
      } catch {
        mark(topicId, true);
        setError(WEEKLY_PLAN_FEEDBACK_WORDS.saveError);
      }
    });
    chains.current.set(topicId, next);
    return next;
  }

  /** Save every topic whose feedback differs from its last good save, failed ones included. Never throws. */
  function flush(): Promise<void> {
    return Promise.all(Object.keys(draftsRef.current).map(saveTopic)).then(() => undefined);
  }

  /** True while any topic's last save failed or has not been confirmed; Finish must not go on. */
  const hasUnsaved = () => unsavedRef.current.size > 0;

  /** The other person's feedback as the screen may show it: hidden unless the local draft is complete. */
  const viewOf = (topicId: string): SpouseFeedbackView => (isFeedbackComplete(drafts[topicId] ?? null) ? (views[topicId] ?? HIDDEN) : HIDDEN);

  const stepData = (topicId: string, spouseName: string): WeeklyPlanFeedbackStepData => ({
    spouseName,
    draft: drafts[topicId],
    view: viewOf(topicId),
    unsaved: unsaved.has(topicId),
    onWin: (at, value) => setWin(topicId, at, value),
    onImprove: (value) => setImprove(topicId, value),
    onLeave: () => void saveTopic(topicId),
  });

  return { error, stepData, flush, hasUnsaved };
}

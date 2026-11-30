"use client";

import { useRef, useState } from "react";
import { mergeNotesText } from "./weeklyPlanNotesText";
import type { WeeklyPlanStep } from "./weeklyPlanSessionRead";
import { weeklyPlanNoteSaveError, type WeeklyPlanSaveButton } from "./weeklyPlanSessionVocabulary";

// The Notes box of a weekly session (moved out of WeeklyPlanSession.tsx by
// mission 102 when it reached the soft cap; one box since mission 103, C2a: it
// shows the old Review and Plan merged and saves the whole text to `review`
// with `plan` cleared). Every box's text lives here, so moving between steps keeps it. A box saves only
// when its text differs from its last good save, and only that box is sent.
// There is one box per topic, so two people editing a Together note is
// last-save-wins (a box left alone is never sent). A failed save keeps the words, marks the box unsaved and sets
// `error`. The save action comes in as a parameter (src/lib never imports
// from src/app).

type Button = WeeklyPlanSaveButton | null;
type Texts = Record<string, string>;
type SaveNote = (input: { topicId: string; week: string; review?: string; plan?: string }) => Promise<{ error?: string }>;

/** What a step's Notes box starts with: its stored review and plan, merged. */
const startText = (step: WeeklyPlanStep) => mergeNotesText(step.note.review, step.note.plan);

export function useWeeklyPlanNotes(initialSteps: WeeklyPlanStep[], weekKey: string, saveNote: SaveNote) {
  const [texts, setTexts] = useState<Texts>(() => Object.fromEntries(initialSteps.map((step) => [step.topicId, startText(step)])));
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // The latest text, the last text the server confirmed, and each key's save queue (saves of one key run in order).
  const textsRef = useRef<Texts>(texts);
  const savedRef = useRef<Texts>(Object.fromEntries(initialSteps.map((step) => [step.topicId, startText(step)])));
  const unsavedRef = useRef(new Set<string>());
  const chains = useRef(new Map<string, Promise<void>>());

  /** Run `run` after every earlier run with the same key. Also used by the session for Recommit ticks. */
  function queue(key: string, run: () => Promise<void>): Promise<void> {
    const next = (chains.current.get(key) ?? Promise.resolve()).then(run);
    chains.current.set(key, next);
    return next;
  }

  function mark(key: string, isUnsaved: boolean) {
    if (isUnsaved) unsavedRef.current.add(key);
    else unsavedRef.current.delete(key);
    setUnsaved(new Set(unsavedRef.current));
    if (!isUnsaved && unsavedRef.current.size === 0) setError(null);
  }

  /** Save one step's box if its text changed since the last good save. `button` words the error. Never throws. */
  function saveBox(topicId: string, button: Button): Promise<void> {
    const key = `${topicId}:review`;
    return queue(key, async () => {
      const text = textsRef.current[topicId];
      if (text === savedRef.current[topicId]) return;
      try {
        const result = await saveNote({ topicId, week: weekKey, review: text, plan: "" });
        if (result.error) {
          mark(key, true);
          setError(result.error);
          return;
        }
        savedRef.current[topicId] = text;
        mark(key, false);
      } catch {
        mark(key, true);
        setError(weeklyPlanNoteSaveError(button));
      }
    });
  }

  /** Save every box (on any step) whose text differs from its last good save. Never throws. */
  function flush(button: Button): Promise<void> {
    const saves = Object.keys(textsRef.current).map((topicId) => saveBox(topicId, button));
    return Promise.all(saves).then(() => undefined);
  }

  function changeText(topicId: string, value: string) {
    textsRef.current = { ...textsRef.current, [topicId]: value };
    setTexts(textsRef.current);
  }

  return {
    texts,
    error,
    setError,
    queue,
    saveBox,
    flush,
    changeText,
    /** True while any box's last save failed. */
    hasUnsaved: () => unsavedRef.current.size > 0,
    /** Whether a step's box holds words the server has not confirmed. */
    unsavedFor: (topicId: string) => unsaved.has(`${topicId}:review`),
  };
}

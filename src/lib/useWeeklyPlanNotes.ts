"use client";

import { useRef, useState } from "react";
import type { WeeklyPlanStep } from "./weeklyPlanSessionRead";
import { weeklyPlanNoteSaveError, type WeeklyPlanSaveButton } from "./weeklyPlanSessionVocabulary";

// The Review and Plan boxes of a weekly session (moved out of
// WeeklyPlanSession.tsx by mission 102 when it reached the soft cap). Every
// box's text lives here, so moving between steps keeps it. A box saves only
// when its text differs from its last good save, and only that box is sent,
// so two people in different boxes of a Together topic never overwrite each
// other. A failed save keeps the words, marks the box unsaved and sets
// `error`. The save action comes in as a parameter (src/lib never imports
// from src/app).

type Button = WeeklyPlanSaveButton | null;
/** "review" or "plan" (the step's `WeeklyPlanNoteField`). */
type WeeklyPlanNoteField = keyof WeeklyPlanStep["note"];
type Texts = Record<string, { review: string; plan: string }>;
type SaveNote = (input: { topicId: string; week: string; review?: string; plan?: string }) => Promise<{ error?: string }>;

const FIELDS: WeeklyPlanNoteField[] = ["review", "plan"];

export function useWeeklyPlanNotes(initialSteps: WeeklyPlanStep[], weekKey: string, saveNote: SaveNote) {
  const [texts, setTexts] = useState<Texts>(() => Object.fromEntries(initialSteps.map((step) => [step.topicId, { ...step.note }])));
  const [unsaved, setUnsaved] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // The latest text, the last text the server confirmed, and each key's save queue (saves of one key run in order).
  const textsRef = useRef<Texts>(texts);
  const savedRef = useRef<Texts>(Object.fromEntries(initialSteps.map((step) => [step.topicId, { ...step.note }])));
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

  /** Save one box if its text changed since the last good save. `button` words the error. Never throws. */
  function saveBox(topicId: string, field: WeeklyPlanNoteField, button: Button): Promise<void> {
    const key = `${topicId}:${field}`;
    return queue(key, async () => {
      const text = textsRef.current[topicId][field];
      if (text === savedRef.current[topicId][field]) return;
      try {
        const result = await saveNote({ topicId, week: weekKey, ...(field === "review" ? { review: text } : { plan: text }) });
        if (result.error) {
          mark(key, true);
          setError(result.error);
          return;
        }
        savedRef.current[topicId][field] = text;
        mark(key, false);
      } catch {
        mark(key, true);
        setError(weeklyPlanNoteSaveError(button));
      }
    });
  }

  /** Save every box (on any step) whose text differs from its last good save. Never throws. */
  function flush(button: Button): Promise<void> {
    const saves = Object.keys(textsRef.current).flatMap((topicId) => FIELDS.map((field) => saveBox(topicId, field, button)));
    return Promise.all(saves).then(() => undefined);
  }

  function changeText(topicId: string, field: WeeklyPlanNoteField, value: string) {
    textsRef.current = { ...textsRef.current, [topicId]: { ...textsRef.current[topicId], [field]: value } };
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
    /** Which of a step's boxes hold words the server has not confirmed. */
    unsavedFor: (topicId: string) => ({ review: unsaved.has(`${topicId}:review`), plan: unsaved.has(`${topicId}:plan`) }),
  };
}

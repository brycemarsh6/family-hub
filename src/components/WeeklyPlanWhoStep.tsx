"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setWeeklyPlanPeople } from "@/app/actions/weeklyPlan";
import { UndoBar } from "./UndoBar";
import { chipClass } from "./ParticipantPicker";
import { WEEKLY_PLAN_WORDS } from "@/lib/weeklyPlanVocabulary";

type WhoTopic = { id: string; title: string; personIds: string[] };

/**
 * "Who's on these?": one row per active topic that had nobody when the page
 * opened, with a chip per adult. A chip tap saves at once (optimistic, and a
 * failure puts the chip back with the reason). The rows stay until Done even
 * after they get someone, so a row never jumps away under a finger.
 */
export function WeeklyPlanWhoStep({ topics, adults }: { topics: WhoTopic[]; adults: { id: string; displayName: string }[] }) {
  // The rows are fixed at first render: only topics with nobody on them.
  const [rowIds] = useState(() => topics.filter((topic) => topic.personIds.length === 0).map((topic) => topic.id));
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A new key per failure, so a second failure restarts the bar's 5 seconds.
  const [errorKey, setErrorKey] = useState(0);
  function fail(message: string) {
    setError(message);
    setErrorKey((key) => key + 1);
  }
  const [, startTransition] = useTransition();
  const [people, setPeople] = useOptimistic(
    Object.fromEntries(topics.map((topic) => [topic.id, topic.personIds])) as Record<string, string[]>,
    (current, change: { id: string; personIds: string[] }) => ({ ...current, [change.id]: change.personIds }),
  );

  if (dismissed || rowIds.length === 0) return null;
  const rows = rowIds.map((id) => topics.find((topic) => topic.id === id)).filter((topic): topic is WhoTopic => Boolean(topic));

  function toggle(topicId: string, personId: string) {
    const current = people[topicId] ?? [];
    const next = current.includes(personId) ? current.filter((id) => id !== personId) : [...current, personId];
    setError(null);
    startTransition(async () => {
      setPeople({ id: topicId, personIds: next });
      try {
        const result = await setWeeklyPlanPeople(topicId, next);
        if (result.error) fail(result.error);
      } catch {
        // The chip reverts when this ends.
        fail(WEEKLY_PLAN_WORDS.offlineError);
      }
    });
  }

  return (
    <section className="mb-5 max-w-2xl rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-lg font-semibold">{WEEKLY_PLAN_WORDS.whoStepTitle}</h2>
      <ul className="mt-2">
        {rows.map((topic) => (
          <li key={topic.id} className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0">
            <span className="text-base font-medium">{topic.title}</span>
            <div className="flex flex-wrap gap-2">
              {adults.map((adult) => {
                const selected = (people[topic.id] ?? []).includes(adult.id);
                return (
                  <button key={adult.id} type="button" aria-pressed={selected} onClick={() => toggle(topic.id, adult.id)} className={chipClass(selected)}>
                    {adult.displayName}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      {error && <UndoBar key={errorKey} tone="warn" message={error} onClose={() => setError(null)} />}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="mt-3 min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
      >
        {WEEKLY_PLAN_WORDS.whoStepDone}
      </button>
    </section>
  );
}

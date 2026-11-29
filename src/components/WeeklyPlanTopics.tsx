"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Archive, Plus, Undo2 } from "lucide-react";
import { UndoBar } from "./UndoBar";
import { EmptyState } from "./EmptyState";
import { SortableList } from "./SortableList";
import { SwipeActions } from "./SwipeActions";
import { WeeklyPlanTopicSheet } from "./WeeklyPlanTopicSheet";
import { archiveWeeklyPlanTopicAction, reorderWeeklyPlanArea, restoreWeeklyPlanTopicAction } from "@/app/actions/weeklyPlan";
import { lifeAreaInfo, type LifeArea } from "@/lib/goalVocabulary";
import type { WeeklyPlanTopicView, WeeklyPlanTopicsView } from "@/lib/weeklyPlanRead";
import {
  WEEKLY_PLAN_AREA_ORDER,
  WEEKLY_PLAN_SHARING_LABELS,
  WEEKLY_PLAN_WORDS,
  weeklyPlanArchivedHeading,
  weeklyPlanRestoreLabel,
} from "@/lib/weeklyPlanVocabulary";

type Flat = { active: WeeklyPlanTopicView[]; archived: WeeklyPlanTopicView[] };

type Change =
  | { kind: "reorder"; area: LifeArea; ids: string[] }
  | { kind: "archive"; id: string }
  | { kind: "restore"; id: string };

/** The screen's own picture of the topics, so a tap shows at once and the server's copy replaces it. */
function applyChange(current: Flat, change: Change): Flat {
  if (change.kind === "reorder") {
    const inArea = new Map(current.active.filter((topic) => topic.area === change.area).map((topic) => [topic.id, topic]));
    const ordered = change.ids.map((id) => inArea.get(id)).filter((topic): topic is WeeklyPlanTopicView => Boolean(topic));
    let next = 0;
    return { ...current, active: current.active.map((topic) => (topic.area === change.area ? ordered[next++] ?? topic : topic)) };
  }
  if (change.kind === "archive") {
    const topic = current.active.find((entry) => entry.id === change.id);
    if (!topic) return current;
    return { active: current.active.filter((entry) => entry.id !== change.id), archived: [...current.archived, topic] };
  }
  const topic = current.archived.find((entry) => entry.id === change.id);
  if (!topic) return current;
  // The end of its area: the array's tail comes after every other topic of that area.
  return { active: [...current.active, topic], archived: current.archived.filter((entry) => entry.id !== change.id) };
}

/** The pill on a row: who the notes are for, or a warn "Nobody yet". */
function RowPill({ topic }: { topic: WeeklyPlanTopicView }) {
  return topic.people.length === 0 ? (
    <span className="shrink-0 rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">{WEEKLY_PLAN_WORDS.nobodyYet}</span>
  ) : (
    <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted-strong">{WEEKLY_PLAN_SHARING_LABELS[topic.sharing]}</span>
  );
}

/**
 * Manage the topics: one drag-to-reorder list per life area, tap a row to edit
 * it, swipe left (or the sheet's Archive) to archive, and an Archived section
 * with Restore. Reorder, archive and restore are optimistic (each is a flip
 * that Restore or a second drag undoes); a refusal brings the row back and
 * shows the reason. Add and Save wait for the server, in the sheet.
 */
export function WeeklyPlanTopics({
  data,
  adults,
  viewerId,
}: {
  data: WeeklyPlanTopicsView;
  adults: { id: string; displayName: string }[];
  viewerId: string;
}) {
  const base = useMemo<Flat>(() => ({ active: data.areas.flatMap((entry) => entry.topics), archived: data.archived }), [data]);
  const [flat, applyOptimistic] = useOptimistic(base, applyChange);
  const [sheet, setSheet] = useState<{ topic?: WeeklyPlanTopicView } | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A new key per failure, so a second failure restarts the bar's 5 seconds.
  const [errorKey, setErrorKey] = useState(0);
  function fail(message: string) {
    setError(message);
    setErrorKey((key) => key + 1);
  }
  const [, startTransition] = useTransition();

  function run(change: Change, call: () => Promise<{ error?: string }>) {
    setError(null);
    startTransition(async () => {
      applyOptimistic(change);
      try {
        const result = await call();
        if (result.error) fail(result.error);
      } catch {
        // The call never reached the server; the optimistic change reverts when this ends.
        fail(WEEKLY_PLAN_WORDS.offlineError);
      }
    });
  }

  const archive = (id: string) => run({ kind: "archive", id }, () => archiveWeeklyPlanTopicAction(id));
  const restore = (id: string) => run({ kind: "restore", id }, () => restoreWeeklyPlanTopicAction(id));
  const reorder = (area: LifeArea, ids: string[]) => run({ kind: "reorder", area, ids }, () => reorderWeeklyPlanArea(area, ids));

  const areas = WEEKLY_PLAN_AREA_ORDER.map((area) => ({ area, topics: flat.active.filter((topic) => topic.area === area) })).filter((entry) => entry.topics.length > 0);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{WEEKLY_PLAN_WORDS.topicsTitle}</h1>
        <button
          type="button"
          onClick={() => setSheet({})}
          className="flex min-h-12 items-center gap-1.5 rounded-xl bg-accent px-4 text-base font-semibold text-accent-fg transition-opacity active:opacity-80"
        >
          <Plus aria-hidden="true" size={18} />
          {WEEKLY_PLAN_WORDS.addButton}
        </button>
      </div>

      {error && <UndoBar key={errorKey} tone="warn" message={error} onClose={() => setError(null)} />}

      {areas.length === 0 && <EmptyState emoji="📋" title={WEEKLY_PLAN_WORDS.emptyTopicsTitle} hint={WEEKLY_PLAN_WORDS.emptyTopicsHint} />}

      <div className="@container">
        <div className="grid grid-cols-1 gap-4 @min-[48rem]:grid-cols-2">
          {areas.map(({ area, topics }) => (
            <section key={area} className="rounded-2xl border border-line bg-surface p-3">
              <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">{lifeAreaInfo(area).label}</h2>
              <SortableList
                items={topics}
                label={(topic) => topic.title}
                onReorder={(ids) => reorder(area, ids)}
                className="mt-1 flex flex-col"
                itemClassName="border-b border-line last:border-b-0"
                renderItem={(topic, { grip }) => (
                  <SwipeActions
                    actions={[
                      {
                        label: WEEKLY_PLAN_WORDS.archiveButton,
                        accessibleLabel: `${WEEKLY_PLAN_WORDS.archiveButton} ${topic.title}`,
                        icon: <Archive aria-hidden="true" size={20} />,
                        onAction: () => archive(topic.id),
                        tone: "neutral",
                      },
                    ]}
                  >
                    <div className="flex min-h-12 items-center gap-1">
                      {grip}
                      <button type="button" onClick={() => setSheet({ topic })} className="flex min-h-12 min-w-0 flex-1 flex-col justify-center text-left">
                        <span className="text-base">{topic.title}</span>
                        {topic.people.length > 0 && <span className="text-sm text-muted">{topic.people.map((person) => person.displayName).join(", ")}</span>}
                      </button>
                      <RowPill topic={topic} />
                    </div>
                  </SwipeActions>
                )}
              />
            </section>
          ))}
        </div>
      </div>

      {areas.length > 0 && <p className="py-3 text-sm text-muted">{WEEKLY_PLAN_WORDS.topicsHint}</p>}

      {flat.archived.length > 0 && (
        <section className="max-w-xl">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{weeklyPlanArchivedHeading(flat.archived.length)}</h2>
          <ul className="mt-1">
            {flat.archived.map((topic) => (
              <li key={topic.id} className="flex min-h-12 items-center gap-2 border-b border-line last:border-b-0">
                <span className="min-w-0 flex-1 text-base text-muted">{topic.title}</span>
                <button
                  type="button"
                  onClick={() => restore(topic.id)}
                  aria-label={weeklyPlanRestoreLabel(topic.title)}
                  className="flex min-h-12 items-center gap-1.5 px-3 text-base font-medium text-accent transition-opacity active:opacity-70"
                >
                  <Undo2 aria-hidden="true" size={16} />
                  {WEEKLY_PLAN_WORDS.restoreButton}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sheet && (
        <WeeklyPlanTopicSheet
          key={sheet.topic?.id ?? "new"}
          initial={sheet.topic}
          viewerId={viewerId}
          adults={adults}
          onArchive={archive}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}

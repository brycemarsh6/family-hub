"use client";

import { useRef, useState } from "react";
import type { WeeklyPlanTopicLinks } from "./weeklyPlanLinkRead";
import { WEEKLY_PLAN_LINK_WORDS } from "./weeklyPlanLinkVocabulary";

// The links each step shows (mission 97), kept in the session so moving between
// steps never waits. A change shows at once (the card appears or goes), then the
// server's answer replaces that topic's links. The Server Actions come in as
// parameters (STRUCTURE.md: a hook in `src/lib/` never imports from the app folder).

/** What a link or unlink names: a goal or a habit. A link row is found by this, never by a remembered row id, so a tap made before the server answered still works. */
export type LinkTarget = { goalId: string } | { habitId: string };

/** A placeholder card for a target just tapped: the title and one line are all the picker knows. */
export type LinkDraft = { title: string; detail: string };

type ActionResult = { error?: string; links?: WeeklyPlanTopicLinks };

export type WeeklyPlanLinkActions = {
  link: (raw: { topicId: string; week: string } & LinkTarget) => Promise<ActionResult>;
  unlink: (raw: { linkId: string; week: string }) => Promise<ActionResult>;
  /** Reads a topic's links again, changing nothing. */
  refresh: (raw: { topicId: string; week: string }) => Promise<ActionResult>;
};

const isGoal = (target: LinkTarget): target is { goalId: string } => "goalId" in target;

/** `target` taken out of a topic's links (a goal card or a directly linked plan). */
function without(links: WeeklyPlanTopicLinks, target: LinkTarget): WeeklyPlanTopicLinks {
  return {
    goals: links.goals.filter((goal) => !(isGoal(target) && goal.goalId === target.goalId)),
    plans: links.plans.filter((plan) => !(!isGoal(target) && plan.habitId === target.habitId)),
  };
}

/** The `linkId` of the row that links `target` on this server copy, or null. */
function linkIdOf(links: WeeklyPlanTopicLinks | undefined, target: LinkTarget): string | null {
  if (!links) return null;
  if (isGoal(target)) return links.goals.find((goal) => goal.goalId === target.goalId)?.linkId ?? null;
  return links.plans.find((plan) => plan.habitId === target.habitId)?.linkId ?? null;
}

export function useWeeklyPlanLinks(initial: Record<string, WeeklyPlanTopicLinks>, week: string, actions: WeeklyPlanLinkActions) {
  const [links, setLinks] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  // `server` is the last answer the server gave per topic; `links` is what is drawn (it may be ahead).
  const server = useRef(initial);
  // One queue per topic (changes run in the order tapped), and how many are still on their way.
  const chains = useRef(new Map<string, Promise<void>>());
  const waiting = useRef(new Map<string, number>());

  function run(topicId: string, change: (current: WeeklyPlanTopicLinks) => WeeklyPlanTopicLinks, send: () => Promise<ActionResult | null>) {
    setError(null);
    setLinks((all) => ({ ...all, [topicId]: change(all[topicId] ?? { goals: [], plans: [] }) }));
    waiting.current.set(topicId, (waiting.current.get(topicId) ?? 0) + 1);
    const next = (chains.current.get(topicId) ?? Promise.resolve()).then(async () => {
      let result: ActionResult | null;
      try {
        result = await send();
      } catch {
        result = { error: WEEKLY_PLAN_LINK_WORDS.saveError };
      }
      const left = (waiting.current.get(topicId) ?? 1) - 1;
      waiting.current.set(topicId, left);
      if (result?.links) server.current = { ...server.current, [topicId]: result.links };
      if (result?.error) setError(result.error);
      // Only the last answer redraws: an earlier one would flash over a tap still on its way. The topic always redraws from the server copy, so a failure or a skipped change puts the card back.
      if (left === 0) setLinks((all) => ({ ...all, [topicId]: server.current[topicId] ?? { goals: [], plans: [] } }));
    });
    chains.current.set(topicId, next);
  }

  function link(topicId: string, target: LinkTarget, draft: LinkDraft) {
    const key = isGoal(target) ? target.goalId : target.habitId;
    run(
      topicId,
      (current) => {
        const now = isGoal(target) ? current.goals.some((goal) => goal.goalId === target.goalId) : current.plans.some((plan) => plan.habitId === target.habitId);
        if (now) return current;
        if (isGoal(target)) {
          const goal = { linkId: `pending:${key}`, goalId: target.goalId, title: draft.title, dateLabel: draft.detail, number: null, editable: false, checkIn: null, plans: [] };
          return { ...current, goals: [...current.goals, goal] };
        }
        const plan = { linkId: `pending:${key}`, habitId: target.habitId, title: draft.title, kind: "habit" as const, planItemId: null, target: null, targetText: "", lastWeek: null, thisMonth: null, thisWeek: null, isNew: false };
        return { ...current, plans: [...current.plans, plan] };
      },
      () => actions.link({ topicId, week, ...target }),
    );
  }

  function unlink(topicId: string, target: LinkTarget) {
    run(
      topicId,
      (current) => without(current, target),
      async () => {
        // Found when it is this change's turn, so a link tapped a moment before has its real id by now.
        const linkId = linkIdOf(server.current[topicId], target);
        if (!linkId) return null;
        const result = await actions.unlink({ linkId, week });
        // A link already gone has nothing to redraw; the server copy forgets it too.
        if (!result.error && !result.links) server.current = { ...server.current, [topicId]: without(server.current[topicId], target) };
        return result;
      },
    );
  }

  /** Tap in the picker: link it when it is not on the topic, unlink it when it is. */
  function toggle(topicId: string, target: LinkTarget, draft: LinkDraft) {
    const current = links[topicId];
    const linked = isGoal(target) ? current?.goals.some((goal) => goal.goalId === target.goalId) : current?.plans.some((plan) => plan.habitId === target.habitId);
    if (linked) unlink(topicId, target);
    else link(topicId, target, draft);
  }

  /** A goal or habit was just made in a sheet: link it to the topic. It goes through the topic's queue, so an older answer never draws over it. The make worked, so any failure says so and points at the list. */
  function made(topicId: string, target: LinkTarget) {
    run(
      topicId,
      (current) => current,
      async () => {
        try {
          const result = await actions.link({ topicId, week, ...target });
          return result.links ? result : { error: WEEKLY_PLAN_LINK_WORDS.linkedButFailed };
        } catch {
          return { error: WEEKLY_PLAN_LINK_WORDS.linkedButFailed };
        }
      },
    );
  }

  /** Reads a topic's links again after a sheet changed something (a goal, a number, a target, a plan). The links are state here, so a page refresh would not show it. Queued like a tap. */
  function reload(topicId: string) {
    run(topicId, (current) => current, () => actions.refresh({ topicId, week }));
  }

  return { links, error, link, unlink, toggle, made, reload };
}

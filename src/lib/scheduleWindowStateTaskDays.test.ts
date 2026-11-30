// Quick Lists L2: how the Schedule window files tasks by their calendar day
// (taskDays.ts). Split out of scheduleWindowState.test.ts, which sits at
// STRUCTURE.md's line cap.

import { test } from "node:test";
import assert from "node:assert/strict";
import { applyChunkResult, buildInitialScheduleState } from "./scheduleWindowState";
import type { CalendarTaskView } from "./types";

function fakeTask(id: string, dueDate: Date | null, deadline: Date | null): CalendarTaskView {
  return { id, title: `task ${id}`, details: null, dueDate, deadline, completedAt: null, people: [], isMine: false };
}

test("applyChunkResult: a deadline-only task is placed on its deadline day, a no-day task is never placed", () => {
  const initial = buildInitialScheduleState(new Date(2026, 4, 15));
  const chunk = { start: new Date(2026, 4, 15), end: new Date(2026, 5, 14) };
  const deadlineOnly = fakeTask("dl", null, new Date(Date.UTC(2026, 4, 20)));
  const noDay = fakeTask("nd", null, null);

  const next = applyChunkResult(initial, "forward", chunk, [], [deadlineOnly, noDay]);

  assert.deepEqual([...next.entries.keys()], ["dl"]);
  assert.equal(next.entries.get("dl")?.startAt.getTime(), new Date(2026, 4, 20).getTime());
  assert.ok(next.records.has("dl"));
  assert.ok(!next.records.has("nd"));
});

test("applyChunkResult: a task with both days stays on its Do it on day", () => {
  const initial = buildInitialScheduleState(new Date(2026, 4, 15));
  const chunk = { start: new Date(2026, 4, 15), end: new Date(2026, 5, 14) };
  const both = fakeTask("b", new Date(Date.UTC(2026, 4, 18)), new Date(Date.UTC(2026, 4, 25)));

  const next = applyChunkResult(initial, "forward", chunk, [], [both]);

  assert.equal(next.entries.get("b")?.startAt.getTime(), new Date(2026, 4, 18).getTime());
});

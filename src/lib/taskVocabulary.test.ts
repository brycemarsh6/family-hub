import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_ANYTIME_LABEL,
  TASK_DEADLINE_LABEL,
  TASK_DO_IT_ON_LABEL,
  TASK_DUE_MARK,
  taskDeadlineLine,
  taskDoItOnLine,
  taskDueTitle,
} from "./taskVocabulary";

test("the task words are pinned", () => {
  assert.equal(TASK_DO_IT_ON_LABEL, "Do it on");
  assert.equal(TASK_DEADLINE_LABEL, "Hard deadline");
  assert.equal(TASK_DUE_MARK, "Due");
  assert.equal(TASK_ANYTIME_LABEL, "Anytime");
});

test("taskDueTitle puts the Due mark and a colon in front", () => {
  assert.equal(taskDueTitle("Call the insurance company"), "Due: Call the insurance company");
});

test("the sheet's day lines join the label and the day", () => {
  assert.equal(taskDoItOnLine("Wed, Dec 2"), "Do it on Wed, Dec 2");
  assert.equal(taskDeadlineLine("Fri, Dec 4"), "Hard deadline Fri, Dec 4");
});

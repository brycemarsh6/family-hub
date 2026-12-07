import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHabitInput } from "@/lib/habitInput";
import { STAR_REFUSAL } from "@/lib/rewardVocabulary";
import {
  habitChartQuery,
  habitCreateBody,
  habitHoursBody,
  habitInputFromRow,
  habitListQuery,
  habitPatchBody,
  habitTapBody,
  habitTapQuery,
  habitStarsRefusal,
  newHabitInput,
  patchedHabitInput,
  timeGoalRefusal,
} from "./schemasHabits";

const ok = (r: { success: boolean }) => r.success;
const HOUSEHOLD = ["bryce", "emily", "lucy"];

test("habitCreateBody: a title and exactly one of participantIds or everyone", () => {
  assert.ok(ok(habitCreateBody.safeParse({ title: "Read", participantIds: ["bryce"] })));
  assert.ok(ok(habitCreateBody.safeParse({ title: "Read", everyone: true })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Read" })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Read", participantIds: ["bryce"], everyone: true })));
  assert.ok(!ok(habitCreateBody.safeParse({ participantIds: ["bryce"] })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Read", everyone: false })));
});

test("habitCreateBody: isPrivate and any other unknown key are a 400, not ignored", () => {
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Read", participantIds: ["bryce"], isPrivate: true })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Read", participantIds: ["bryce"], createdById: "x" })));
});

test("habitCreateBody: vocabulary and shapes are enforced", () => {
  const base = { title: "Read", participantIds: ["bryce"] };
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, kind: "task" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, schedule: "yearly" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, weekdays: "monday" })));
  assert.ok(ok(habitCreateBody.safeParse({ ...base, weekdays: "0111110" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, anchorWeek: "2026-02-30" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, icon: "NotAnIcon" })));
  assert.ok(ok(habitCreateBody.safeParse({ ...base, icon: "Dumbbell", lifeArea: "health", timeOfDay: "morning" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...base, weeklyHours: 2.5 })));
});

test("habitPatchBody: at least one field; archived alone is enough; people one way only", () => {
  assert.ok(!ok(habitPatchBody.safeParse({})));
  assert.ok(ok(habitPatchBody.safeParse({ archived: true })));
  assert.ok(ok(habitPatchBody.safeParse({ title: "New" })));
  assert.ok(ok(habitPatchBody.safeParse({ icon: null })));
  assert.ok(!ok(habitPatchBody.safeParse({ participantIds: ["a"], everyone: true })));
  assert.ok(!ok(habitPatchBody.safeParse({ isPrivate: true })));
});

test("query and tap bodies: strict, personId required where a person is named", () => {
  assert.ok(ok(habitListQuery.safeParse({})));
  assert.ok(ok(habitListQuery.safeParse({ personId: "p", includeArchived: "true" })));
  assert.ok(!ok(habitListQuery.safeParse({ includeArchived: "yes" })));
  assert.ok(!ok(habitChartQuery.safeParse({})));
  assert.ok(ok(habitTapBody.safeParse({ personId: "p" })));
  assert.ok(ok(habitTapBody.safeParse({ personId: "p", day: "2026-11-05" })));
  assert.ok(!ok(habitTapBody.safeParse({ personId: "p", day: "yesterday" })));
  assert.ok(!ok(habitTapBody.safeParse({ day: "2026-11-05" })));
  assert.ok(!ok(habitTapQuery.safeParse({ personId: "p", extra: "1" })));
});

test("habitHoursBody: minutes need only be a whole number here (the shared rule gives the words)", () => {
  assert.ok(ok(habitHoursBody.safeParse({ personId: "p", minutes: 45 })));
  assert.ok(ok(habitHoursBody.safeParse({ personId: "p", minutes: 600 })));
  assert.ok(!ok(habitHoursBody.safeParse({ personId: "p", minutes: 45.5 })));
  assert.ok(!ok(habitHoursBody.safeParse({ personId: "p", minutes: "60" })));
  assert.ok(!ok(habitHoursBody.safeParse({ personId: "p" })));
});

const create = (body: unknown, owner = "bryce") => {
  const input = newHabitInput(habitCreateBody.parse(body), HOUSEHOLD, owner);
  return { input, checked: checkHabitInput(input, HOUSEHOLD) };
};

test("newHabitInput: the defaults make a daily build habit, side by side, checks, no carry-over", () => {
  const { input, checked } = create({ title: " Read ", participantIds: ["bryce", "emily"] });
  assert.deepEqual(
    { kind: input.kind, mode: input.mode, schedule: input.schedule, sharing: input.sharing, track: input.track, carryOver: input.carryOver, isPrivate: input.isPrivate },
    { kind: "habit", mode: "build", schedule: "daily", sharing: "each", track: "checks", carryOver: false, isPrivate: false },
  );
  assert.ok(!("error" in checked));
  if (!("error" in checked)) assert.equal(checked.fields.title, "Read");
});

test("newHabitInput: weekly and monthly take times 1; a chore defaults to weekdays and needs the days", () => {
  assert.equal(create({ title: "Run", participantIds: ["bryce"], schedule: "weekly" }).input.times, 1);
  assert.equal(create({ title: "Bills", participantIds: ["bryce"], schedule: "monthly" }).input.times, 1);
  const chore = create({ title: "Trash", kind: "chore", participantIds: ["emily"] });
  assert.equal(chore.input.schedule, "weekdays");
  assert.deepEqual(chore.checked, { error: "Pick at least one day." });
  const withDays = create({ title: "Trash", kind: "chore", participantIds: ["emily"], weekdays: "0100000" });
  assert.ok(!("error" in withDays.checked));
});

test("newHabitInput: biweekly needs a Monday anchor week, in the app's words", () => {
  assert.deepEqual(create({ title: "Car", participantIds: ["bryce"], schedule: "biweekly" }).checked, { error: "Pick which week it starts." });
  assert.ok(!("error" in create({ title: "Car", participantIds: ["bryce"], schedule: "biweekly", anchorWeek: "2026-11-02" }).checked));
  assert.deepEqual(create({ title: "Car", participantIds: ["bryce"], schedule: "biweekly", anchorWeek: "2026-11-03" }).checked, { error: "Pick which week it starts." });
});

test("newHabitInput: hours needs weeklyHours, counts monsat, and only the owner's one-person one is private", () => {
  assert.deepEqual(create({ title: "Study", participantIds: ["bryce"], track: "hours" }).checked, { error: "Pick 1 to 80 hours a week." });
  const mine = create({ title: "Study", participantIds: ["bryce"], track: "hours", weeklyHours: 10 });
  assert.equal(mine.input.paceDays, "monsat");
  assert.equal(mine.input.isPrivate, true);
  assert.ok(!("error" in mine.checked));
  // Private only for the owner: for anyone else (or no owner set) she could not see it again.
  assert.equal(create({ title: "Study", participantIds: ["emily"], track: "hours", weeklyHours: 10 }).input.isPrivate, false);
  assert.equal(create({ title: "Study", participantIds: ["bryce"], track: "hours", weeklyHours: 10 }, "").input.isPrivate, false);
  const two = create({ title: "Study", participantIds: ["bryce", "emily"], track: "hours", weeklyHours: 10 });
  assert.equal(two.input.isPrivate, false);
  assert.equal(create({ title: "Study", everyone: true, track: "hours", weeklyHours: 10 }).input.isPrivate, false);
  assert.deepEqual(create({ title: "Study", participantIds: ["bryce"], track: "hours", weeklyHours: 90 }).checked, { error: "Pick 1 to 80 hours a week." });
  assert.deepEqual(create({ title: "Study", kind: "chore", participantIds: ["bryce"], track: "hours", weeklyHours: 5 }).checked, { error: "Time is for habits, not chores." });
});

test("newHabitInput: everyone takes the whole household and sets the flag; strangers and Together-for-one are refused", () => {
  const all = create({ title: "Pray", everyone: true });
  assert.ok(!("error" in all.checked));
  if (!("error" in all.checked)) {
    assert.deepEqual(all.checked.participantIds, HOUSEHOLD);
    assert.equal(all.checked.everyone, true);
  }
  assert.deepEqual(create({ title: "Pray", participantIds: ["stranger"] }).checked, { error: "Pick who it is for." });
  assert.deepEqual(create({ title: "Pray", participantIds: [] }).checked, { error: "Pick who it is for." });
  assert.deepEqual(create({ title: "Pray", participantIds: ["bryce"], sharing: "together" }).checked, { error: "Pick at least two people, or choose Just me." });
  assert.deepEqual(create({ title: "  ", participantIds: ["bryce"] }).checked, { error: "Give it a name." });
});

const stored = {
  title: "Read",
  kind: "habit",
  mode: "build",
  icon: null,
  picture: null,
  lifeArea: null,
  timeOfDay: null,
  schedule: "daily",
  weekdays: null,
  times: null,
  anchorWeek: null,
  carryOver: false,
  sharing: "each",
  isPrivate: false,
  everyone: false,
  track: "checks",
  weeklyMinutes: null,
  paceDays: null,
};

test("habitInputFromRow then no changes: the form accepts it back unchanged", () => {
  const input = habitInputFromRow(stored, ["bryce", "emily"]);
  const checked = checkHabitInput(patchedHabitInput(input, habitPatchBody.parse({ title: "Read" })), HOUSEHOLD, ["bryce", "emily"]);
  assert.ok(!("error" in checked));
});

test("habitInputFromRow: an hours habit reads back in hours; an anchor week as a date", () => {
  const input = habitInputFromRow(
    { ...stored, track: "hours", schedule: "weekly", times: 1, weeklyMinutes: 600, paceDays: "monsat", anchorWeek: new Date("2026-11-01T00:00:00Z") },
    ["bryce"],
  );
  assert.equal(input.weeklyMinutes, 600);
  assert.equal(input.timeUnit, null);
  assert.equal(input.anchorWeek, "2026-11-01");
});

test("patchedHabitInput: what is left out stays, isPrivate never moves, naming people replaces them", () => {
  const current = habitInputFromRow({ ...stored, isPrivate: true }, ["bryce"]);
  const next = patchedHabitInput(current, habitPatchBody.parse({ title: "Reread", participantIds: ["emily"] }));
  assert.equal(next.title, "Reread");
  assert.equal(next.kind, "habit");
  assert.equal(next.isPrivate, true);
  assert.deepEqual(next.participantIds, ["emily"]);
  assert.equal(next.everyone, false);
  const all = patchedHabitInput(current, habitPatchBody.parse({ everyone: true }));
  assert.equal(all.everyone, true);
  assert.deepEqual(all.participantIds, []);
  assert.equal(patchedHabitInput(current, habitPatchBody.parse({ icon: "Dumbbell" })).icon, "Dumbbell");
  assert.equal(patchedHabitInput({ ...current, icon: "Dumbbell" }, habitPatchBody.parse({ icon: null })).icon, null);
});

test("habit pictures: create, patch that changes, patch that leaves, bad id refused", () => {
  const body = { title: "Pray", participantIds: ["bryce"] };
  assert.ok(ok(habitCreateBody.safeParse({ ...body, picture: "morning-prayer" })));
  assert.ok(ok(habitCreateBody.safeParse({ ...body, picture: "none" })));
  assert.ok(!ok(habitCreateBody.safeParse({ ...body, picture: "not-a-picture" })));
  assert.ok(!ok(habitPatchBody.safeParse({ picture: "not-a-picture" })));
  assert.equal(create({ ...body, picture: "morning-prayer" }).input.picture, "morning-prayer");
  assert.equal(create(body).input.picture, null);
  const withPicture = habitInputFromRow({ ...stored, picture: "morning-prayer" }, ["bryce"]);
  assert.equal(patchedHabitInput(withPicture, habitPatchBody.parse({ picture: "none" })).picture, "none");
  assert.equal(patchedHabitInput(withPicture, habitPatchBody.parse({ picture: null })).picture, null);
  assert.equal(patchedHabitInput(withPicture, habitPatchBody.parse({ title: "New" })).picture, "morning-prayer");
});

test("patchedHabitInput: a private habit given a second person is refused in the app's words", () => {
  const current = habitInputFromRow({ ...stored, isPrivate: true }, ["bryce"]);
  const checked = checkHabitInput(patchedHabitInput(current, habitPatchBody.parse({ participantIds: ["bryce", "emily"] })), HOUSEHOLD, ["bryce"]);
  assert.deepEqual(checked, { error: "Only a habit for one person can be private." });
});

test("patchedHabitInput: a schedule moving to weekly takes times 1; to hours needs weeklyHours", () => {
  const current = habitInputFromRow(stored, ["bryce"]);
  assert.equal(patchedHabitInput(current, habitPatchBody.parse({ schedule: "weekly" })).times, 1);
  assert.deepEqual(
    checkHabitInput(patchedHabitInput(current, habitPatchBody.parse({ track: "hours" })), HOUSEHOLD, ["bryce"]),
    { error: "Pick 1 to 80 hours a week." },
  );
  assert.ok(!("error" in checkHabitInput(patchedHabitInput(current, habitPatchBody.parse({ track: "hours", weeklyHours: 4 })), HOUSEHOLD, ["bryce"])));
});

test("stars: a whole number or null in both bodies; left out is not sent on to the form", () => {
  assert.ok(ok(habitCreateBody.safeParse({ title: "Dishes", everyone: true, stars: 5 })));
  assert.ok(ok(habitCreateBody.safeParse({ title: "Dishes", everyone: true, stars: null })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Dishes", everyone: true, stars: 2.5 })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "Dishes", everyone: true, stars: "5" })));
  assert.ok(ok(habitPatchBody.safeParse({ stars: 10 })));
  assert.ok(ok(habitPatchBody.safeParse({ stars: null })));
  assert.ok(!ok(habitPatchBody.safeParse({ stars: 1.5 })));
  assert.ok(!("stars" in create({ title: "Dishes", everyone: true }).input));
  assert.equal(create({ title: "Dishes", everyone: true, stars: 5 }).input.stars, 5);
  assert.equal(create({ title: "Dishes", everyone: true, stars: null }).input.stars, null);
});

test("stars: a value off the star list is refused in the app's words, a listed one is written", () => {
  const bad = create({ title: "Dishes", everyone: true, stars: 7 }).checked;
  assert.deepEqual(bad, { error: STAR_REFUSAL });
  const good = create({ title: "Dishes", everyone: true, stars: 25 }).checked;
  assert.ok("fields" in good && good.fields.stars === 25);
  const none = create({ title: "Dishes", everyone: true }).checked;
  assert.ok("fields" in none && !("stars" in none.fields));
});

test("patchedHabitInput: stars pass through, and left out the column is left alone", () => {
  const base = create({ title: "Dishes", everyone: true, stars: 5 }).input;
  assert.equal(patchedHabitInput(base, habitPatchBody.parse({ stars: 10 })).stars, 10);
  assert.equal(patchedHabitInput(base, habitPatchBody.parse({ stars: null })).stars, null);
  assert.ok(!("stars" in patchedHabitInput({ ...base, stars: undefined }, habitPatchBody.parse({ title: "Plates" }))));
});

test("habitStarsRefusal: a number of stars on an hours habit is refused, anything else is not", () => {
  const hours = create({ title: "Read", participantIds: ["bryce"], track: "hours", weeklyHours: 5, stars: 5 }).input;
  assert.equal(habitStarsRefusal(hours), "Time habits don't pay stars.");
  assert.equal(habitStarsRefusal({ ...hours, stars: null }), null);
  assert.equal(habitStarsRefusal({ ...hours, stars: undefined }), null);
  assert.equal(habitStarsRefusal({ ...hours, track: "checks" }), null);
});

test("habit pictures: a stored picture no longer in the library reads back as null", () => {
  assert.equal(habitInputFromRow({ ...stored, picture: "removed-picture" }, ["bryce"]).picture, null);
});

test("minutes habit: create takes timeUnit minutes with weeklyMinutes (15 to 600, steps of 15)", () => {
  const made = create({ title: "Guitar", participantIds: ["bryce"], track: "hours", timeUnit: "minutes", weeklyMinutes: 120 });
  assert.equal(made.input.weeklyMinutes, 120);
  assert.equal(made.input.timeUnit, "minutes");
  assert.ok(!("error" in made.checked));
  const odd = create({ title: "Guitar", participantIds: ["bryce"], track: "hours", timeUnit: "minutes", weeklyMinutes: 20 });
  assert.deepEqual(odd.checked, { error: "Pick 15 to 600 minutes a week." });
  assert.deepEqual(
    create({ title: "Guitar", participantIds: ["bryce"], track: "hours", timeUnit: "minutes", weeklyMinutes: 615 }).checked,
    { error: "Pick 15 to 600 minutes a week." },
  );
  // Left out, the unit is hours and weeklyHours behaves as before.
  const hours = create({ title: "Study", participantIds: ["bryce"], track: "hours", weeklyHours: 2 });
  assert.equal(hours.input.timeUnit, "hours");
  assert.equal(hours.input.weeklyMinutes, 120);
  assert.deepEqual(
    create({ title: "Study", participantIds: ["bryce"], track: "hours", weeklyMinutes: 45 }).checked,
    { error: "Pick 1 to 80 hours a week." },
  );
});

test("minutes habit: weeklyHours with weeklyMinutes, or with timeUnit minutes, is refused in plain words", () => {
  const both = habitCreateBody.safeParse({ title: "Guitar", everyone: true, track: "hours", weeklyHours: 2, weeklyMinutes: 120 });
  assert.ok(!both.success);
  assert.equal(both.error.issues[0].message, "Send weeklyHours or weeklyMinutes, not both.");
  const wrong = habitCreateBody.safeParse({ title: "Guitar", everyone: true, track: "hours", timeUnit: "minutes", weeklyHours: 2 });
  assert.ok(!wrong.success);
  assert.equal(wrong.error.issues[0].message, "A minutes habit takes weeklyMinutes, not weeklyHours.");
  assert.ok(!ok(habitPatchBody.safeParse({ weeklyHours: 2, weeklyMinutes: 120 })));
  assert.ok(!ok(habitPatchBody.safeParse({ timeUnit: "minutes", weeklyHours: 2 })));
  assert.ok(!ok(habitCreateBody.safeParse({ title: "x", everyone: true, timeUnit: "days" })));
  // A stored minutes habit refuses a patch in hours too.
  assert.equal(timeGoalRefusal({ weeklyHours: 2 }, "minutes"), "A minutes habit takes weeklyMinutes, not weeklyHours.");
  assert.equal(timeGoalRefusal({ weeklyHours: 2 }, "hours"), null);
  assert.equal(timeGoalRefusal({ weeklyMinutes: 90 }, "minutes"), null);
});

test("patchedHabitInput: a title patch keeps a 75-minute habit's 75 and its unit", () => {
  const current = habitInputFromRow(
    { ...stored, track: "hours", schedule: "weekly", times: 1, weeklyMinutes: 75, paceDays: "monsat", timeUnit: "minutes" },
    ["bryce"],
  );
  const next = patchedHabitInput(current, habitPatchBody.parse({ title: "Guitar" }));
  assert.equal(next.weeklyMinutes, 75);
  assert.equal(next.timeUnit, "minutes");
  assert.ok(!("error" in checkHabitInput(next, HOUSEHOLD, ["bryce"])));
});

test("patchedHabitInput: only timeUnit keeps the minutes when they fit, else refuses with the unit's words", () => {
  const sixty = habitInputFromRow(
    { ...stored, track: "hours", schedule: "weekly", times: 1, weeklyMinutes: 120, paceDays: "monsat", timeUnit: "minutes" },
    ["bryce"],
  );
  const toHours = patchedHabitInput(sixty, habitPatchBody.parse({ timeUnit: "hours" }));
  assert.equal(toHours.weeklyMinutes, 120);
  assert.ok(!("error" in checkHabitInput(toHours, HOUSEHOLD, ["bryce"])));
  const seventyFive = { ...sixty, weeklyMinutes: 75 };
  assert.deepEqual(
    checkHabitInput(patchedHabitInput(seventyFive, habitPatchBody.parse({ timeUnit: "hours" })), HOUSEHOLD, ["bryce"]),
    { error: "Pick 1 to 80 hours a week." },
  );
  const hours = { ...sixty, timeUnit: "hours", weeklyMinutes: 900 };
  assert.deepEqual(
    checkHabitInput(patchedHabitInput(hours, habitPatchBody.parse({ timeUnit: "minutes" })), HOUSEHOLD, ["bryce"]),
    { error: "Pick 15 to 600 minutes a week." },
  );
});

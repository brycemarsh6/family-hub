import type { HabitPictureId } from "./habits/habitPictures";
import { lifeAreaInfo, type LifeArea } from "./goalVocabulary";
import type { HabitIcon, HabitMode, HabitSchedule, TimeOfDay, Weekday } from "./habitVocabulary";

// Habits & Chores' approved idea library for the New form: six habit ideas per
// life area and eight chore ideas. The wording is approved in
// .avengers/plans/habits-ideas.md and changes there first. A test
// (habitIdeas.test.ts) reads that file and fails if this one drifts from it.
// No React, no db.

/** One tappable idea: the words and every field a tap fills in (decision 173). */
export type HabitIdea = {
  title: string;
  icon: HabitIcon;
  /** The habit picture a tap fills in (an explicit library id, always). */
  picture: HabitPictureId;
  schedule: HabitSchedule;
  /** Only for "weekdays". */
  days: readonly Weekday[];
  /** Only for "weekly" and "monthly"; null otherwise. */
  times: number | null;
  /** Null is Anytime. */
  timeOfDay: TimeOfDay | null;
  mode: HabitMode;
};

const MON = 1;
const TUE = 2;
const WED = 3;
const THU = 4;
const FRI = 5;

type Rest = { timeOfDay: TimeOfDay | null; mode?: HabitMode };

function every(title: string, picture: HabitPictureId, icon: HabitIcon, timeOfDay: TimeOfDay | null, mode: HabitMode = "build"): HabitIdea {
  return { title, picture, icon, schedule: "daily", days: [], times: null, timeOfDay, mode };
}

function weekly(title: string, picture: HabitPictureId, icon: HabitIcon, times: number, rest: Rest): HabitIdea {
  return { title, picture, icon, schedule: "weekly", days: [], times, timeOfDay: rest.timeOfDay, mode: rest.mode ?? "build" };
}

function monthly(title: string, picture: HabitPictureId, icon: HabitIcon, times: number, rest: Rest): HabitIdea {
  return { title, picture, icon, schedule: "monthly", days: [], times, timeOfDay: rest.timeOfDay, mode: rest.mode ?? "build" };
}

function onDays(title: string, picture: HabitPictureId, icon: HabitIcon, days: readonly Weekday[], timeOfDay: TimeOfDay | null): HabitIdea {
  return { title, picture, icon, schedule: "weekdays", days, times: null, timeOfDay, mode: "build" };
}

/** Six per life area. */
export const HABIT_IDEAS: Record<LifeArea, readonly HabitIdea[]> = {
  spiritual: [
    every("Scripture study", "study-scriptures", "BookOpen", "morning"),
    every("Family prayer", "family-prayer", "HandHeart", "evening"),
    every("Couple prayer", "couples-prayer", "Heart", "evening"),
    monthly("Go to the temple", "temple", "Church", 1, { timeOfDay: null }),
    monthly("Ministering visit or call", "ministering", "Phone", 1, { timeOfDay: null }),
    onDays("Family home evening", "family-home-evening", "Smile", [MON], "evening"),
  ],
  health: [
    every("Take a walk", "go-for-a-walk", "Footprints", null),
    weekly("Work out", "work-out", "Dumbbell", 4, { timeOfDay: null }),
    every("Drink enough water", "drink-water", "GlassWater", null),
    every("Take my vitamins", "vitamins", "Pill", "morning"),
    every("In bed by 10", "bedtime", "Bed", "evening"),
    every("No phone in bed", "no-phone", "PhoneOff", "evening", "quit"),
  ],
  growth: [
    every("Read for 20 minutes", "reading-time", "BookOpen", null),
    every("Write in my journal", "journal", "PenLine", "evening"),
    weekly("Practice an instrument", "practice-instrument", "Music", 3, { timeOfDay: null }),
    weekly("Work on a skill for 30 minutes", "learn-something", "GraduationCap", 3, { timeOfDay: null }),
    onDays("Wake up at 6", "wake-up", "AlarmClock", [MON, TUE, WED, THU, FRI], "morning"),
    every("Plan tomorrow before bed", "plan-tomorrow", "Brain", "evening"),
  ],
  relationships: [
    weekly("Date night", "date-night", "Heart", 1, { timeOfDay: "evening" }),
    weekly("One on one time with a kid", "one-on-one-time", "Smile", 1, { timeOfDay: null }),
    weekly("Call a parent or sibling", "call-grandparents", "Phone", 1, { timeOfDay: null }),
    every("No screens at dinner", "screen-time-limit", "Utensils", "evening", "quit"),
    every("Say something kind to my spouse", "kind-words", "Flower2", null),
    weekly("Write a thank you note", "thank-you-note", "PenLine", 1, { timeOfDay: null }),
  ],
  financial: [
    weekly("Look over the budget", "budget", "PiggyBank", 1, { timeOfDay: null }),
    monthly("Pay the bills", "pay-bills", "PiggyBank", 1, { timeOfDay: null }),
    every("No impulse buys", "no-spend-day", "ShoppingCart", null, "quit"),
    onDays("Pack a lunch", "pack-lunch", "Salad", [MON, TUE, WED, THU, FRI], "morning"),
    onDays("Plan the work week", "weekly-review", "Briefcase", [MON], "morning"),
    weekly("Home for dinner", "family-dinner", "Car", 4, { timeOfDay: "evening" }),
  ],
  fun: [
    onDays("Family game night", "game-night", "Sparkles", [FRI], "evening"),
    weekly("Play outside with the kids", "play-outside", "Sun", 2, { timeOfDay: "afternoon" }),
    monthly("Go on a family hike", "go-for-a-walk", "Footprints", 1, { timeOfDay: null }),
    weekly("Ride bikes together", "bike-ride", "Bike", 1, { timeOfDay: null }),
    weekly("Try a new recipe", "cook-dinner", "CookingPot", 1, { timeOfDay: null }),
    weekly("Kitchen dance party", "game-night", "Music", 1, { timeOfDay: "evening" }),
  ],
};

/** Eight chores, one list whatever the life area (decision 172). */
export const CHORE_IDEAS: readonly HabitIdea[] = [
  every("Make the bed", "make-bed", "Bed", "morning"),
  every("Tidy my room", "clean-room", "Sparkles", "evening"),
  every("Kitchen reset before bed", "wipe-counters", "CookingPot", "evening"),
  weekly("Take out the trash", "take-out-trash", "Trash2", 1, { timeOfDay: null }),
  weekly("Do a load of laundry", "do-laundry", "WashingMachine", 2, { timeOfDay: null }),
  weekly("Vacuum the floors", "vacuum", "Brush", 1, { timeOfDay: null }),
  weekly("Clean the bathroom", "clean-bathroom", "SprayCan", 1, { timeOfDay: null }),
  every("Feed the pets", "feed-pet", "PawPrint", "morning"),
];

/** The form's words for the idea rows and the Life area line under them. */
export const CHORE_IDEAS_LABEL = "Chore ideas";
export const LIFE_AREA_HINT = "Optional";
export const LIFE_AREA_HINT_PICK = "Optional. Pick one to see ideas.";

export function habitIdeasLabel(area: LifeArea): string {
  return `Ideas for ${lifeAreaInfo(area).short}`;
}

/** The idea with this exact title (titles are unique across every list), else null. */
export function findHabitIdea(title: string): HabitIdea | null {
  for (const list of [...Object.values(HABIT_IDEAS), CHORE_IDEAS]) {
    const found = list.find((idea) => idea.title === title);
    if (found) return found;
  }
  return null;
}

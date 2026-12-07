"use client";

import { useState } from "react";
import { initialWeeklyMinutes, initialWho, type HoursInitial } from "./HabitHoursFields";
import type { ScheduleValue } from "./HabitScheduleField";
import type { Person } from "./ParticipantPicker";
import type { HabitInput } from "@/lib/habitInput";
import { toLifeArea } from "@/lib/goalVocabulary";
import { toStarValue } from "@/lib/rewardVocabulary";
import { toHabitTrack, toPaceDays, toTimeUnit, type HabitTrack, type PaceDays, type TimeUnit } from "@/lib/habitHoursVocabulary";
import { targetAfterUnitSwitch } from "@/lib/habitTarget";
import {
  HABIT_WHO_CHOICES,
  canBePrivate as canBePrivateWith,
  canCarryOver,
  parseWeekdayMask,
  printWeekdayMask,
  soloWhoChoice,
  toHabitSchedule,
  type HabitKind,
  type HabitMode,
  type HabitWho,
  type TimeOfDay,
} from "@/lib/habitVocabulary";
import { findHabitIdea } from "@/lib/habitIdeas";
import { pictureToSave } from "@/lib/habits/pictureFor";
import type { HabitManagerItem } from "@/lib/habitsRead";
import { soloPersonId } from "@/lib/habitsToday";
import { formatCalendarDate } from "@/lib/householdDate";

/** The habit being edited; its Track fields come from the loader and are left out for a habit that never had them. */
export type HabitFormInitial = HabitManagerItem & HoursInitial & { stars?: number | null };

/**
 * Everything HabitForm holds while it is open: the field values, the few
 * rules that tie them together (who picks hours, who can be private), and
 * `toInput`, the plain object the actions take. Split out of HabitForm to keep
 * that file small; the layout stays there and in HabitFormWhenWho.
 */
export function useHabitFormState({
  people,
  viewerId,
  thisWeekStart,
  initial,
  canSetStars,
  forPersonId,
  defaultLifeArea,
  privateHidden = false,
  startTogetherWith,
}: {
  people: Person[];
  viewerId: string;
  thisWeekStart: string;
  initial?: HabitFormInitial;
  canSetStars: boolean;
  forPersonId?: string;
  defaultLifeArea?: string | null;
  /** Never private (a Together topic's link refuses a private habit): the Private switch is hidden and a save sends not private. */
  privateHidden?: boolean;
  /** New only (ignored with `initial`): other people's ids. Ids not on `people` are dropped (a topic keeps a deactivated person's id, the `weeklyPlanSchedule.ts` seed rule). When any are left, Who starts on Together with them and the solo person picked. */
  startTogetherWith?: string[];
}) {
  const [kind, setKind] = useState<HabitKind>(initial?.kind ?? "habit");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [icon, setIcon] = useState<string | null>(initial?.icon ?? null);
  // null follows the name, an id is picked, "none" keeps the outline icon.
  const [picture, setPicture] = useState<string | null>(initial?.picture ?? null);
  const [mode, setMode] = useState<HabitMode>(initial?.mode ?? "build");
  // "Just me" means the item's own one person: a parent editing a kid's chore keeps it the kid's.
  const soloId = soloPersonId(initial?.participantIds ?? (forPersonId ? [forPersonId] : undefined), viewerId);
  const solo = soloWhoChoice(soloId === viewerId ? null : (people.find((person) => person.id === soloId)?.displayName ?? null));
  const together = (startTogetherWith ?? []).filter((id) => id !== soloId && people.some((person) => person.id === id));
  const [who, setWho] = useState<HabitWho>(!initial && together.length > 0 ? "together" : initialWho(initial));
  const whoChoices = HABIT_WHO_CHOICES.map((choice) => (choice.key === "me" ? { ...choice, ...solo } : choice));
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initial?.participantIds ?? [soloId, ...together],
  );
  const [everyone, setEveryone] = useState(initial?.everyone ?? false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay | null>(initial?.timeOfDay ?? null);
  const [lifeArea, setLifeArea] = useState<string | null>(initial ? toLifeArea(initial.lifeArea) : (defaultLifeArea ?? null));
  const [carryOver, setCarryOver] = useState(initial?.carryOver ?? false);
  const [isPrivate, setIsPrivate] = useState(initial?.isPrivate ?? false);
  const [stars, setStars] = useState<number | null>(toStarValue(initial?.stars));
  const [track, setTrack] = useState<HabitTrack>(toHabitTrack(initial?.track));
  const [weeklyMinutes, setWeeklyMinutes] = useState(initialWeeklyMinutes(initial));
  const [timeUnit, setTimeUnit] = useState(toTimeUnit(initial?.timeUnit));
  // The goal is the person's own once a time habit is stored with one, or the stepper has been tapped; until then a unit switch starts the new unit at its default.
  const [goalIsOwn, setGoalIsOwn] = useState(toHabitTrack(initial?.track) === "hours" && !!initial?.weeklyMinutes);
  const [paceDays, setPaceDays] = useState<PaceDays>(toPaceDays(initial?.paceDays));
  const [schedule, setSchedule] = useState<ScheduleValue>({
    schedule: toHabitSchedule(initial?.schedule),
    days: parseWeekdayMask(initial?.weekdays) ?? [],
    times: initial?.times ?? 1,
    anchorWeek: initial?.anchorWeek ? formatCalendarDate(initial.anchorWeek) : thisWeekStart,
  });

  const ideaArea = lifeArea ? toLifeArea(lifeArea) : null;
  const peopleCount = who === "me" ? 1 : selectedIds.length;
  const hours = track === "hours";
  const canCarry = !hours && canCarryOver(schedule.schedule, schedule.days);
  const canBePrivate = !privateHidden && (who === "me" ? soloId === viewerId : selectedIds[0] === viewerId) && canBePrivateWith(peopleCount); // only the viewer's own item (mission 89, D6)

  // What a save sends for Private: only a person's own item can be private.
  const savesPrivate = canBePrivate && isPrivate;

  function pickWho(next: HabitWho) {
    setWho(next);
    if (next !== "me" && selectedIds.length === 0) setSelectedIds([soloId]);
    if (hours) setIsPrivate(next === "me" && soloId === viewerId); // decision 194: Just me is private, Side by side is not
  }

  /** Hours is for habits, one person each (decisions 193, 194): Together becomes Side by side, and Just me turns Private on. */
  function pickTrack(next: HabitTrack) {
    setTrack(next);
    if (next !== "hours") return;
    if (who === "together") setWho("each");
    if (who === "me") setIsPrivate(soloId === viewerId);
    if (who === "each") setIsPrivate(false);
  }

  /** "Count in": the person's own goal keeps the same time where it fits (2 hours is 120 min; 75 min is 1 hour); a goal nobody chose starts at the unit's default. */
  function pickTimeUnit(next: TimeUnit) {
    setTimeUnit(next);
    setWeeklyMinutes(targetAfterUnitSwitch(weeklyMinutes, next, goalIsOwn));
  }

  /** A tap on the goal stepper makes the goal the person's own. */
  function tapWeeklyMinutes(next: number) {
    setGoalIsOwn(true);
    setWeeklyMinutes(next);
  }

  function pickKind(next: HabitKind) {
    setKind(next);
    if (next === "chore") setTrack("checks");
  }

  /** One tap fills a whole idea: name, icon, how often, time of day, build or quit (decision 173). */
  function pickIdea(ideaTitle: string) {
    const idea = findHabitIdea(ideaTitle);
    if (!idea) return;
    setTitle(idea.title);
    setIcon(idea.icon);
    setPicture(pictureToSave(idea.title, idea.picture));
    setMode(idea.mode);
    setTimeOfDay(idea.timeOfDay);
    setSchedule({ ...schedule, schedule: idea.schedule, days: [...idea.days], times: idea.times ?? schedule.times });
  }

  function toInput(): HabitInput {
    const s = schedule.schedule;
    const hasDays = s === "weekdays" || (s === "biweekly" && schedule.days.length > 0);
    return {
      title,
      kind,
      mode: hours ? "build" : mode,
      icon,
      picture,
      lifeArea,
      timeOfDay,
      schedule: s,
      weekdays: hasDays ? printWeekdayMask(schedule.days) : null,
      times: s === "weekly" || s === "monthly" ? schedule.times : null,
      anchorWeek: s === "biweekly" ? schedule.anchorWeek : null,
      carryOver: canCarry && carryOver,
      sharing: who === "together" && !hours ? "together" : "each",
      isPrivate: savesPrivate,
      participantIds: who === "me" ? [soloId] : selectedIds,
      everyone: who !== "me" && everyone,
      track,
      weeklyMinutes: hours ? weeklyMinutes : null,
      timeUnit: hours ? timeUnit : null,
      paceDays: hours ? paceDays : null,
      stars: canSetStars ? (hours ? null : stars) : undefined,
    };
  }

  return {
    kind, title, setTitle, icon, picture, setPicture, mode, setMode, who, whoChoices, selectedIds, setSelectedIds,
    everyone, setEveryone, timeOfDay, setTimeOfDay, lifeArea, setLifeArea, carryOver, setCarryOver,
    isPrivate, setIsPrivate, stars, setStars, track, weeklyMinutes, setWeeklyMinutes: tapWeeklyMinutes, timeUnit, pickTimeUnit, paceDays, setPaceDays,
    schedule, setSchedule, ideaArea, peopleCount, hours, canCarry, canBePrivate, savesPrivate,
    pickWho, pickTrack, pickKind, pickIdea, toInput,
  };
}

/** What useHabitFormState hands back; HabitFormWhenWho reads the right-hand column's part of it. */
export type HabitFormState = ReturnType<typeof useHabitFormState>;

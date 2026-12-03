// The words and the three pure rules for the wall tablet's "Who's viewing"
// faces (mission 114). Every word is in this one object so changing them is
// one file.

import type { HouseholdPerson } from "./householdPeople";
import { firstNameOf } from "./personNames";

export const TABLET_FACES_WORDS = {
  title: "Who's viewing",
  help: "Untick anyone who shouldn't get a face on the tablet. New people start ticked.",
  everyone: "Everyone",
  saveError: "Couldn't save. Try again.",
  /** The tablet's Customize save refused because the view changed under it (a retry now works). */
  staleViewSave: "Couldn't save that. Try again.",
  /** The warn line after a face tap that failed, refused or never reached the server. */
  switchFailed: (name: string) => "Couldn't switch to " + name + ". Try again.",
  notAllowed: "Only a parent or the wall tablet can change this.",
  /** The menu buttons' spoken suffix while a face is selected. */
  viewingAs: (name: string) => ", viewing as " + name,
} as const;

/** The people who get a face: the household in its order, minus the hidden ones. */
export function facesFor(people: readonly HouseholdPerson[], hiddenIds: readonly string[]): HouseholdPerson[] {
  const hidden = new Set(hiddenIds);
  return people.filter((person) => !hidden.has(person.id));
}

/**
 * What a save may store: an array of strings, each a known person, with
 * repeats dropped. Anything else is null (the action refuses it).
 */
export function cleanHiddenFaceIds(input: unknown, peopleIds: readonly string[]): string[] | null {
  if (!Array.isArray(input)) return null;
  const known = new Set(peopleIds);
  const out: string[] = [];
  for (const id of input) {
    if (typeof id !== "string" || !known.has(id)) return null;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/**
 * The stored hidden ids that still belong to a household person, in stored
 * order. A person who has since gone never reaches the setting, so the strict
 * save check (`cleanHiddenFaceIds`) can never be tripped by an id nobody can untick.
 */
export function hiddenAmong(people: readonly HouseholdPerson[], hiddenIds: readonly string[]): string[] {
  const known = new Set(people.map((person) => person.id));
  return hiddenIds.filter((id) => known.has(id));
}

/**
 * The warn line for a face tap that failed: the tapped face's first name, or
 * "Everyone" for null. An id that is not among the faces gets the plain save error.
 */
export function faceSwitchFailed(personId: string | null, faces: readonly HouseholdPerson[]): string {
  if (personId === null) return TABLET_FACES_WORDS.switchFailed(TABLET_FACES_WORDS.everyone);
  const face = faces.find((f) => f.id === personId);
  return face ? TABLET_FACES_WORDS.switchFailed(firstNameOf(face.displayName)) : TABLET_FACES_WORDS.saveError;
}

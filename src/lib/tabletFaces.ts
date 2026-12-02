// The words and the two pure rules for the wall tablet's "Who's viewing"
// faces (mission 114). Every word is in this one object so changing them is
// one file.

import type { HouseholdPerson } from "./householdPeople";

export const TABLET_FACES_WORDS = {
  title: "Who's viewing",
  help: "Untick anyone who shouldn't get a face on the tablet. New people start ticked.",
  everyone: "Everyone",
  saveError: "Couldn't save. Try again.",
  notAllowed: "Only a parent or the wall tablet can change this.",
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

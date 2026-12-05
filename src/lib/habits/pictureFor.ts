import {
  HABIT_NO_PICTURE,
  HABIT_PICTURES,
  isHabitPicture,
  type HabitPictureId,
} from "./habitPictures";

// Which picture a habit shows. A saved picture wins, "none" keeps the outline
// icon, and anything else is matched from the habit's name: a picture scores
// the word count of its longest phrase (its label or a keyword) whose words
// all appear in the name. Pure: no db, no React, safe in client components.

const STOP_WORDS = new Set([
  "a", "an", "the", "my", "your", "our", "his", "her", "their", "to", "of",
  "and", "for", "with", "at", "by", "be", "some",
]);

// Lower case, letters and digits only, no stop words or single letters, and
// a light stemmer ("teeth" stays, "dishes" becomes "dishe" and "dish" stays,
// "brushing" and "brush" meet). Phrases and titles go through the same function, so the two
// sides always agree.
export function normalizeWords(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (!raw || STOP_WORDS.has(raw)) continue;
    if (raw.length === 1 && /\p{L}/u.test(raw)) continue;
    let word = raw;
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) {
      word = word.slice(0, -1);
    }
    if (word.length > 5 && word.endsWith("ing")) word = word.slice(0, -3);
    out.push(word);
  }
  return out;
}

type IndexEntry = { id: HabitPictureId; phrases: string[][] };

let index: IndexEntry[] | null = null;

function buildIndex(): IndexEntry[] {
  return HABIT_PICTURES.map((p) => {
    const phrases: string[][] = [];
    for (const text of [p.label, ...p.keywords]) {
      const words = [...new Set(normalizeWords(text))];
      if (words.length > 0) phrases.push(words);
    }
    return { id: p.id, phrases };
  });
}

// The best picture for a name, or null when no phrase matches. A tie goes to
// the picture earlier in HABIT_PICTURES.
export function matchPicture(title: string): HabitPictureId | null {
  const words = new Set(normalizeWords(title));
  if (words.size === 0) return null;
  index ??= buildIndex();
  let best: HabitPictureId | null = null;
  let bestScore = 0;
  for (const entry of index) {
    for (const phrase of entry.phrases) {
      if (phrase.length > bestScore && phrase.every((w) => words.has(w))) {
        best = entry.id;
        bestScore = phrase.length;
      }
    }
  }
  return best;
}

// Null means "draw the outline icon".
export function pictureFor(habit: {
  picture: string | null;
  title: string;
}): HabitPictureId | null {
  if (habit.picture === HABIT_NO_PICTURE) return null;
  if (isHabitPicture(habit.picture)) return habit.picture;
  return matchPicture(habit.title);
}

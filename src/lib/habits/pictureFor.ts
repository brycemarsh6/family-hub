import {
  HABIT_NO_PICTURE,
  HABIT_PICTURE_GROUPS,
  HABIT_PICTURES,
  HABIT_QUIT_PICTURES,
  habitPictureLabel,
  toHabitPicture,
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

// Words that, beside "run", still mean a run ("Run 5k", "Trail run", "Run a
// half marathon"; Bryce, 2026-12-05). Normalized form. A number on its own
// ("Run 3 miles") counts too, see runOnly in matchPicture.
const RUN_DISTANCE_WORDS = new Set([
  "5k", "10k", "mile", "km", "marathon", "half", "trail", "long", "daily", "minute", "lap",
]);

const QUIT_WORDS = new Set(["skip", "stop", "quit", "don't", "dont", "avoid", "no"]);
const QUIT_PICTURES: ReadonlySet<string> = new Set(HABIT_QUIT_PICTURES);

// True when the raw title's first word says the habit is something to give up.
function startsWithQuitWord(title: string): boolean {
  const first = title.toLowerCase().split(/[^\p{L}'\u2019]+/u).find((w) => w !== "");
  return first !== undefined && QUIT_WORDS.has(first.replace("\u2019", "'"));
}

// The best picture for a name, or null when no phrase matches. A tie goes to
// the picture earlier in HABIT_PICTURES. A name that starts with a quit word
// may only match the "No ..." pictures (HABIT_QUIT_PICTURES).
export function matchPicture(title: string): HabitPictureId | null {
  const words = new Set(normalizeWords(title));
  if (words.size === 0) return null;
  index ??= buildIndex();
  const quitting = startsWithQuitWord(title);
  // The lone "run" phrase counts only when the whole name is about running, so
  // "Run the washer" and "Costco run" keep the plain icon. Words may be "run",
  // a distance word or a bare number ("Run 3 miles", "Run 2 km").
  const runOnly = [...words].every(
    (w) => w === "run" || RUN_DISTANCE_WORDS.has(w) || /^\p{N}+$/u.test(w),
  );
  let best: HabitPictureId | null = null;
  let bestScore = 0;
  for (const entry of index) {
    if (quitting && !QUIT_PICTURES.has(entry.id)) continue;
    for (const phrase of entry.phrases) {
      if (phrase.length === 1 && phrase[0] === "run" && !runOnly) continue;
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
  const saved = toHabitPicture(habit.picture);
  if (saved === HABIT_NO_PICTURE) return null;
  return saved ?? matchPicture(habit.title);
}

// The label of the picture a habit shows, or null when the outline icon shows.
export function shownPictureLabel(habit: { picture: string | null; title: string }): string | null {
  const id = pictureFor(habit);
  return id === null ? null : habitPictureLabel(id);
}

// The value to save for a pick: null (follow the name) when the pick equals the
// name's own match, so a rename keeps following the name; otherwise the pick.
export function pictureToSave(title: string, id: HabitPictureId | typeof HABIT_NO_PICTURE): string | null {
  return id === matchPicture(title) ? null : id;
}

type SearchWords = { id: HabitPictureId; words: string[] };

let searchWords: SearchWords[] | null = null;

// Every word a picture can be found by: those of its label and keywords, as
// typed (lower case) and as normalized, so "dishes" and "dishe" both work.
function buildSearchWords(): SearchWords[] {
  return HABIT_PICTURES.map((p) => {
    const words = new Set<string>();
    for (const text of [p.label, ...p.keywords]) {
      for (const w of text.toLowerCase().split(/[^\p{L}\p{N}]+/u)) if (w) words.add(w);
      for (const w of normalizeWords(text)) words.add(w);
    }
    return { id: p.id, words: [...words] };
  });
}

// The picker's search: the library grouped in HABIT_PICTURE_GROUPS order,
// empty groups dropped. Every word typed must start some word of a picture's
// label or keywords ("tee" finds Brush teeth); an empty query is everything.
export function searchHabitPictures(
  query: string,
): { group: (typeof HABIT_PICTURE_GROUPS)[number]; pictures: (typeof HABIT_PICTURES)[number][] }[] {
  const typed = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w !== "" && !STOP_WORDS.has(w));
  searchWords ??= buildSearchWords();
  const hits = new Set<string>();
  for (const entry of searchWords) {
    const ok = typed.every((q) => {
      const stem = normalizeWords(q)[0] ?? q;
      return entry.words.some((w) => w.startsWith(q) || w.startsWith(stem));
    });
    if (ok) hits.add(entry.id);
  }
  return HABIT_PICTURE_GROUPS.map((group) => ({
    group,
    pictures: HABIT_PICTURES.filter((p) => p.group === group && hits.has(p.id)),
  })).filter((g) => g.pictures.length > 0);
}

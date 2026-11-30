import type { FilterableRecipe } from "@/lib/recipeFilters";
import { totalRecipeMinutes } from "@/lib/recipeTimeFilter";

export type PickerTag = { id: string; name: string };

// The pure parts of the slot sheet's recipe picker (browse by cookbook, the
// Recipes page's filters, a source line on every row). No database and no
// React: the loader is recipePickerRead.ts, the screen is RecipePicker.tsx.

export type PickerRecipe = FilterableRecipe & { sourceUrl: string | null };

export type PickerCookbook = { id: string; title: string; recipeIds: string[] };

export type RecipePickerData = {
  recipes: PickerRecipe[];
  cookbooks: PickerCookbook[];
  tags: PickerTag[];
};

/** The open-cookbook value that stands for "recipes in no cookbook". */
export const NOT_IN_COOKBOOK_ID = "not-in-a-cookbook";
export const NOT_IN_COOKBOOK_LABEL = "Not in a cookbook";

/** The words for a recipe saved with no link. The one home of this label. */
export const ADDED_BY_HAND_LABEL = "Added by hand";

/**
 * Where a recipe came from, in a few words: the link's website name without a
 * leading "www." ("allrecipes.com"), or "Added by hand" when there is no link
 * or it can't be read.
 */
export function recipeSourceLabel(sourceUrl: string | null): string {
  const trimmed = sourceUrl?.trim();
  if (!trimmed) return ADDED_BY_HAND_LABEL;
  try {
    const host = new URL(trimmed).hostname.replace(/^www\./i, "");
    return host || ADDED_BY_HAND_LABEL;
  } catch {
    return ADDED_BY_HAND_LABEL;
  }
}

/**
 * The tag to start with for a meal slot: the one whose name matches the slot's
 * name (ignoring case and spaces at the ends), or null when no tag does.
 */
export function tagIdForSlot(slot: string, tags: PickerTag[]): string | null {
  const wanted = slot.trim().toLowerCase();
  if (!wanted) return null;
  return tags.find((tag) => tag.name.trim().toLowerCase() === wanted)?.id ?? null;
}

/**
 * The tags for the chip row with the slot's tag first (so it sits right after
 * "All" and its lit chip is on screen). The rest keep their order; a new array
 * either way.
 */
export function tagsWithSlotFirst(slot: string, tags: PickerTag[]): PickerTag[] {
  const slotTagId = tagIdForSlot(slot, tags);
  if (slotTagId === null) return [...tags];
  return [...tags.filter((tag) => tag.id === slotTagId), ...tags.filter((tag) => tag.id !== slotTagId)];
}

/** Cookbooks with at least one recipe, A to Z. Empty ones have nothing to pick. */
export function pickableCookbooks(cookbooks: PickerCookbook[]): PickerCookbook[] {
  return cookbooks
    .filter((cookbook) => cookbook.recipeIds.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** The recipes filed in no cookbook at all. */
export function recipesInNoCookbook(
  recipes: PickerRecipe[],
  cookbooks: PickerCookbook[],
): PickerRecipe[] {
  const filed = new Set(cookbooks.flatMap((cookbook) => cookbook.recipeIds));
  return recipes.filter((recipe) => !filed.has(recipe.id));
}

/** The recipes in one cookbook. */
export function recipesInCookbook(
  recipes: PickerRecipe[],
  cookbook: PickerCookbook,
): PickerRecipe[] {
  const ids = new Set(cookbook.recipeIds);
  return recipes.filter((recipe) => ids.has(recipe.id));
}

/** "25 min", "1 hr", "1 hr 15 min", or null when neither time can be read. */
export function totalTimeLabel(prepTime: string | null, cookTime: string | null): string | null {
  const minutes = totalRecipeMinutes(prepTime, cookTime);
  if (minutes === null || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

/** The slot sheet's header words for the open cookbook, or null when none is open. */
export function openCookbookTitle(openId: string | null, cookbooks: PickerCookbook[]): string | null {
  if (openId === null) return null;
  if (openId === NOT_IN_COOKBOOK_ID) return NOT_IN_COOKBOOK_LABEL;
  return cookbooks.find((cookbook) => cookbook.id === openId)?.title ?? null;
}

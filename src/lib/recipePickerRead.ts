import "server-only";

import { db } from "@/lib/db";
import type { RecipePickerData } from "@/lib/recipePicker";

// The one reader behind the slot sheet's recipe picker: the Meal Plan page and
// Weekly Planning's Meals step both call this, so they can never disagree about
// what the picker shows. Plain data only (Dates are fine for the client).

export async function loadRecipePickerData(): Promise<RecipePickerData> {
  const [recipes, cookbooks, tags] = await Promise.all([
    db.recipe.findMany({
      select: {
        id: true,
        title: true,
        ingredients: true,
        prepTime: true,
        cookTime: true,
        rating: true,
        lastCookedAt: true,
        sourceUrl: true,
        tags: { select: { tagId: true } },
      },
    }),
    db.cookbook.findMany({
      select: { id: true, title: true, recipes: { select: { recipeId: true } } },
    }),
    db.tag.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return {
    recipes: recipes.map(({ tags: recipeTags, ...recipe }) => ({
      ...recipe,
      tagIds: recipeTags.map((tag) => tag.tagId),
    })),
    cookbooks: cookbooks.map((cookbook) => ({
      id: cookbook.id,
      title: cookbook.title,
      recipeIds: cookbook.recipes.map((entry) => entry.recipeId),
    })),
    tags,
  };
}

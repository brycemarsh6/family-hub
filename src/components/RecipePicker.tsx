"use client";

import { useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Search, Star } from "lucide-react";
import { RecipeFilterBar } from "./RecipeFilterBar";
import {
  applyRecipeFilters,
  DEFAULT_RECIPE_FILTERS,
  type RecipeFilterState,
} from "@/lib/recipeFilters";
import {
  NOT_IN_COOKBOOK_ID,
  NOT_IN_COOKBOOK_LABEL,
  pickableCookbooks,
  recipeSourceLabel,
  recipesInCookbook,
  recipesInNoCookbook,
  tagIdForSlot,
  tagsWithSlotFirst,
  totalTimeLabel,
  type PickerRecipe,
  type RecipePickerData,
} from "@/lib/recipePicker";

type Tab = "cookbooks" | "all";

const TABS: { value: Tab; label: string }[] = [
  { value: "cookbooks", label: "Cookbooks" },
  { value: "all", label: "All recipes" },
];

/**
 * The slot sheet's recipe browser: Cookbooks and All recipes tabs, a cookbook
 * drill-down, the Recipes page's filter bar, and a source line on every row.
 * Which cookbook is open is controlled by the sheet (so its header can show
 * the title and a back step); everything else lives here. One filter state is
 * shared by the tabs and cookbooks so a chosen filter sticks while browsing.
 */
export function RecipePicker({
  picker,
  slot,
  openCookbookId,
  onOpenCookbook,
  onPick,
}: {
  picker: RecipePickerData;
  slot: string;
  openCookbookId: string | null;
  onOpenCookbook: (id: string | null) => void;
  onPick: (title: string, recipeId: string) => void;
}) {
  const { recipes, cookbooks, tags } = picker;
  const [tab, setTab] = useState<Tab>("cookbooks");
  const [filters, setFilters] = useState<RecipeFilterState>(() => ({
    ...DEFAULT_RECIPE_FILTERS,
    tagId: tagIdForSlot(slot, tags),
  }));
  const [topQuery, setTopQuery] = useState("");

  const books = pickableCookbooks(cookbooks);
  const unfiled = recipesInNoCookbook(recipes, cookbooks);

  // The list the filter bar works on: one cookbook, the unfiled ones, or all.
  const openBook = cookbooks.find((cookbook) => cookbook.id === openCookbookId) ?? null;
  const browsing: PickerRecipe[] | null =
    tab === "all"
      ? recipes
      : openCookbookId === NOT_IN_COOKBOOK_ID
        ? unfiled
        : openBook
          ? recipesInCookbook(recipes, openBook)
          : null;

  function changeTab(next: Tab) {
    setTab(next);
    onOpenCookbook(null);
  }

  return (
    <div className="@container flex flex-col gap-3">
      <div role="tablist" className="flex gap-1 rounded-xl bg-surface-2 p-1">
        {TABS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={tab === option.value}
            onClick={() => changeTab(option.value)}
            className={`min-h-12 flex-1 rounded-lg text-sm font-semibold transition-colors ${
              tab === option.value ? "bg-surface text-fg shadow-sm" : "text-muted"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {browsing ? (
        <>
          <RecipeFilterBar
            filters={filters}
            onFiltersChange={setFilters}
            tags={tagsWithSlotFirst(slot, tags)}
            totalCount={browsing.length}
            tagCountFor={(tagId) => browsing.filter((recipe) => recipe.tagIds.includes(tagId)).length}
          />
          <RecipeRows
            recipes={applyRecipeFilters(browsing, filters)}
            emptyText={
              browsing.length === 0
                ? "No recipes saved yet."
                : filters.query.trim()
                  ? "No recipes match that search."
                  : "No recipes match these filters."
            }
            onPick={onPick}
          />
        </>
      ) : (
        <>
          <label className="relative block">
            <Search
              aria-hidden="true"
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={topQuery}
              onChange={(event) => setTopQuery(event.target.value)}
              placeholder="Search all recipes…"
              autoComplete="off"
              className="min-h-12 w-full rounded-xl bg-surface-2 pl-10 pr-4 text-base outline-none placeholder:text-muted"
            />
          </label>

          {topQuery.trim() ? (
            <RecipeRows
              recipes={applyRecipeFilters(recipes, { ...DEFAULT_RECIPE_FILTERS, query: topQuery })}
              emptyText="No recipes match that search."
              onPick={onPick}
            />
          ) : books.length === 0 && unfiled.length === 0 ? (
            <p className="px-1 py-6 text-center text-sm text-muted">No recipes saved yet.</p>
          ) : (
            <div className="flex flex-col gap-1">
              {books.map((cookbook) => (
                <CookbookRow
                  key={cookbook.id}
                  title={cookbook.title}
                  count={cookbook.recipeIds.length}
                  onClick={() => onOpenCookbook(cookbook.id)}
                />
              ))}
              {unfiled.length > 0 && (
                <CookbookRow
                  title={NOT_IN_COOKBOOK_LABEL}
                  count={unfiled.length}
                  onClick={() => onOpenCookbook(NOT_IN_COOKBOOK_ID)}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CookbookRow({ title, count, onClick }: { title: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 items-center gap-3 rounded-xl px-3 text-left transition-colors active:bg-surface-2"
    >
      <BookOpen aria-hidden="true" size={18} className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-fg">{title}</span>
      <span className="shrink-0 text-sm text-muted">{count}</span>
      <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
    </button>
  );
}

function RecipeRows({
  recipes,
  emptyText,
  onPick,
}: {
  recipes: PickerRecipe[];
  emptyText: string;
  onPick: (title: string, recipeId: string) => void;
}) {
  if (recipes.length === 0) {
    return <p className="px-1 py-6 text-center text-sm text-muted">{emptyText}</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-1 @min-[36rem]:grid-cols-2">
      {recipes.map((recipe) => (
        <button
          key={recipe.id}
          type="button"
          onClick={() => onPick(recipe.title, recipe.id)}
          className="flex min-h-14 flex-col justify-center rounded-xl px-3 py-2 text-left transition-colors active:bg-surface-2"
        >
          <span className="truncate text-sm font-semibold text-fg">{recipe.title}</span>
          <span className="flex items-center gap-1 truncate text-xs text-muted">{detailParts(recipe)}</span>
        </button>
      ))}
    </div>
  );
}

/** Source, then total time if any, then the rating if rated, joined by a middle dot. */
function detailParts(recipe: PickerRecipe): ReactNode[] {
  const parts: ReactNode[] = [recipeSourceLabel(recipe.sourceUrl)];
  const time = totalTimeLabel(recipe.prepTime, recipe.cookTime);
  if (time) parts.push(time);
  if (recipe.rating) {
    parts.push(
      <span key="rating" className="inline-flex items-center gap-0.5">
        <Star aria-hidden="true" size={12} className="fill-star text-star" />
        {recipe.rating}
      </span>,
    );
  }
  return parts.flatMap((part, index) => (index === 0 ? [part] : [" · ", part]));
}

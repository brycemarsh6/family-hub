import "server-only";

import { db } from "@/lib/db";
import { HOUSEHOLD_TIME_ZONE, isLow } from "@/lib/constants";
import { addDays } from "@/lib/mealPlanDates";
import { addCalendarDays, utcMidnightInstant, zoneMidnightInstant, type CalendarDate } from "@/lib/householdDate";
import { getCalendarEventsInRange } from "@/lib/calendarEventQuery";
import { getTasksInDueRange } from "@/lib/calendarTaskQuery";
import { loadPlannedHabitDays } from "@/lib/habitsStatsRead";
import type { CalendarWidgetData } from "@/lib/calendarWidget";
import type { HabitActor } from "@/lib/habits/types";
import { isExpiringWithin, type Urgency } from "@/lib/expiring";
import { buildExpiringList } from "@/lib/expiringList";
import { readToBuy, type ToBuyRow } from "@/lib/shoppingRead";
import { householdStores } from "@/lib/householdSettingsRead";
import { storeBreakdown, urgentLowItems, type StoreCount, type UrgentLowItems } from "@/lib/dashboard";
import type { Category, Location } from "@/lib/constants";
import type { MealPlanView } from "@/lib/types";
import { loadListsForViewer, loadListTileItems, type ListSummary } from "@/lib/listsRead";
import { loadTodoForViewer, type TodoScreen } from "@/lib/todoRead";
import { resolveTileList, TODO_CHOICE } from "@/lib/lists/listsTile";

// The dashboard's kitchen reads, one function per widget kind, so the page can
// load only the kinds a person's layout actually has. A kind with two widgets
// is read once and shared. The Habits and Goals reads live in habitsRead.ts and
// goalsRead.ts (no second habit reader). `now` is the server clock, used only
// to bound queries and the expiring-soon count, never to decide which day it is.

// "Expiring soon" on the Inventory tile means today/tomorrow plus one extra
// day of runway. The number is kept here rather than in a shared constant:
// expiring.ts doesn't export one, and this tile is its only caller. If a
// second caller ever needs it, that's the time to make the shared constant.
const EXPIRING_SOON_WINDOW_DAYS = 3;

// How many of the most-urgent low items to name on the Inventory tile
// before folding the rest into "+N more": a dashboard tile is a glance,
// not a list, so this stays small on purpose.
const MAX_URGENT_LOW_ITEMS = 3;

export type InventorySummary = {
  stocked: number;
  lowCount: number;
  /** Rows with nothing left (quantity 0 or less); they are also counted in `lowCount`. */
  outCount: number;
  expiringSoonCount: number;
  urgent: UrgentLowItems;
};

export async function loadInventorySummary(now: Date): Promise<InventorySummary> {
  const pantryItems = await db.pantryItem.findMany({
    select: {
      name: true,
      quantity: true,
      lowThreshold: true,
      category: true,
      location: true,
      expiresAt: true,
      restockedAt: true,
    },
  });

  // Postgres can't compare two columns of the same row to each other inside
  // a `where`, so the low check happens here instead (the Inventory page
  // does the same). Fine at
  // family scale (hundreds of rows, not thousands).
  const lowItems = pantryItems.filter((item) => isLow(item.quantity, item.lowThreshold));

  const expiringSoonCount = pantryItems.filter((item) => {
    return isExpiringWithin(
      {
        name: item.name,
        category: item.category as Category,
        location: item.location as Location,
        expiresAt: item.expiresAt,
        restockedAt: item.restockedAt,
      },
      EXPIRING_SOON_WINDOW_DAYS,
      now,
    );
  }).length;

  return {
    stocked: pantryItems.length,
    lowCount: lowItems.length,
    outCount: pantryItems.filter((item) => item.quantity <= 0).length,
    expiringSoonCount,
    urgent: urgentLowItems(lowItems, MAX_URGENT_LOW_ITEMS),
  };
}

// How many rows the Shopping widget's Large size draws before "+N more".
const SHOPPING_WIDGET_ROWS = 6;

export type GrocerySummary = {
  toBuy: number;
  breakdown: StoreCount[];
  /** The first rows of the to-buy list, in the Shopping page's aisle order (the Large size); `toBuy` is the total. */
  list: ToBuyRow[];
};

export async function loadGrocerySummary(): Promise<GrocerySummary> {
  const [groceryItems, stores, list] = await Promise.all([
    db.groceryItem.findMany({ where: { checked: false }, select: { store: true } }),
    householdStores(),
    readToBuy(SHOPPING_WIDGET_ROWS),
  ]);
  return { toBuy: groceryItems.length, breakdown: storeBreakdown(groceryItems, stores), list: list.rows };
}

// What the Expiring widget looks at: the same 14 days as the Expiring page,
// and how many rows its Large size draws before "+N more".
const EXPIRING_WIDGET_WINDOW_DAYS = 14;
const EXPIRING_WIDGET_ROWS = 6;

export type ExpiringWidgetRow = { id: string; name: string; daysLeft: number; isEstimate: boolean; urgency: Urgency };
export type ExpiringWidgetData = {
  /** Everything inside the window. */
  count: number;
  /** How many of those are "now" (today, tomorrow or overdue). */
  eatNow: number;
  rows: ExpiringWidgetRow[];
};

/** `today` is the household's calendar date (the page decides it), never the server clock. */
export async function loadExpiringWidget(today: CalendarDate): Promise<ExpiringWidgetData> {
  const pantryItems = await db.pantryItem.findMany({
    select: { id: true, name: true, category: true, location: true, expiresAt: true, restockedAt: true },
  });
  const list = buildExpiringList(pantryItems, today, HOUSEHOLD_TIME_ZONE, EXPIRING_WIDGET_WINDOW_DAYS);
  return {
    count: list.length,
    eatNow: list.filter((entry) => entry.urgency === "now").length,
    rows: list.slice(0, EXPIRING_WIDGET_ROWS).map(({ row, daysLeft, isEstimate, urgency }) => ({
      id: row.id,
      name: row.name,
      daysLeft,
      isEstimate,
      urgency,
    })),
  };
}

export type RecipesSummary = { count: number; newestTitle: string | null };

export async function loadRecipesSummary(): Promise<RecipesSummary> {
  const [count, newest] = await Promise.all([
    db.recipe.count(),
    db.recipe.findFirst({
      orderBy: { createdAt: "desc" },
      select: { title: true },
    }),
  ]);
  return { count, newestTitle: newest?.title ?? null };
}

/**
 * The meal plans near now, for the Today's meals tile. The window is a wide
 * tolerance, not a "what day is it" decision: Vercel's server clock runs UTC
 * while this household runs Mountain, so nothing that actually decides which
 * week is "current" may use `now`. That decision happens entirely client-side,
 * in TodayMealsTile, against the browser's own clock (see src/lib/useToday.ts).
 * ±8 days comfortably contains the real current week no matter how far the two
 * clocks disagree.
 */
export async function loadMealPlans(now: Date): Promise<MealPlanView[]> {
  const mealPlans = await db.mealPlan.findMany({
    where: { weekStart: { gte: addDays(now, -8), lte: addDays(now, 8) } },
    include: {
      entries: {
        select: { id: true, dayOffset: true, slot: true, title: true, recipeId: true },
      },
    },
  });

  // Same shape as meal-plan/page.tsx's own view mapping: kept in sync by
  // hand, since MealPlanView is a plain browser-facing type, not something
  // Prisma produces directly.
  return mealPlans.map((plan) => ({
    id: plan.id,
    weekStart: plan.weekStart,
    entries: plan.entries.map((entry) => ({
      id: entry.id,
      dayOffset: entry.dayOffset,
      slot: entry.slot,
      title: entry.title,
      recipeId: entry.recipeId,
    })),
  }));
}

/**
 * What the Calendar widget draws: events, tasks and planned habit days from
 * the household's (Denver) yesterday through nine days after today. The range
 * is padded on purpose. The BROWSER decides which day is "today" (the server
 * is UTC on Vercel), and a viewer's local day can differ from Denver's by a
 * day, so the widget needs a day of slack before and after its own 7-day
 * look-ahead / 7-day column view. Events are bounded by Denver midnights;
 * tasks and habit days are stored at UTC midnight, so they use UTC-midnight
 * bounds for the same calendar dates (the Calendar page's convention). Ends
 * are exclusive, so the end is the start of the day after today + 9.
 * Every Calendar widget on the layout shares this one read.
 */
export async function loadCalendarWidget(viewer: HabitActor, today: CalendarDate): Promise<CalendarWidgetData> {
  const first = addCalendarDays(today, -1);
  const after = addCalendarDays(today, 10);
  const [events, tasks, habitDays] = await Promise.all([
    getCalendarEventsInRange(zoneMidnightInstant(first, HOUSEHOLD_TIME_ZONE), zoneMidnightInstant(after, HOUSEHOLD_TIME_ZONE), viewer.userId),
    getTasksInDueRange(utcMidnightInstant(first), utcMidnightInstant(after), viewer.userId),
    loadPlannedHabitDays(viewer, utcMidnightInstant(first), utcMidnightInstant(after)),
  ]);
  return { events, tasks, habitDays };
}

/**
 * What the Lists widgets draw. `lists` is every list the viewer may see (the
 * tiles' summaries and the Customize picker's choices); the To-do screen is read
 * only when some widget shows To-do; `items` holds the open items of the lists
 * the widgets show. `choices` is each Lists widget's saved choice. Visibility
 * comes only from listsRead.ts, so a hidden list never reaches the page.
 */
export async function loadListsWidget(
  viewer: { userId: string; role: string },
  choices: string[],
): Promise<{ lists: ListSummary[]; todo: TodoScreen | null; items: Awaited<ReturnType<typeof loadListTileItems>> }> {
  const lists = await loadListsForViewer(viewer);
  const resolved = choices.map((choice) => resolveTileList(choice, lists.map((list) => list.id)));
  const [todo, items] = await Promise.all([
    resolved.includes(TODO_CHOICE) ? loadTodoForViewer(viewer) : null,
    loadListTileItems(viewer, [...new Set(resolved.filter((id) => id !== TODO_CHOICE))]),
  ]);
  return { lists, todo, items };
}

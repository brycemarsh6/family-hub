"use client";

import { BookOpen, UtensilsCrossed } from "lucide-react";
import DashboardTile from "./DashboardTile";
import { useToday } from "@/lib/useToday";
import { useNowMinute } from "@/lib/useNowMinute";
import { MEAL_SLOTS, type MealSlot } from "@/lib/constants";
import { TRACKING_WEEKDAYS } from "@/lib/householdDate";
import { mondayWeekViews } from "@/lib/mealPlanMondayWeeks";
import { slotsForDay, todaysMeals, type TodaySlot } from "@/lib/dashboard";
import { nextMeal } from "@/lib/nextMeal";
import { addDays, isSameDay, mondayOf, SHORT_DAY_NAMES } from "@/lib/mealPlanDates";
import { DASHBOARD_WIDGETS, KITCHEN_WIDGET_WORDS as WORDS } from "@/lib/dashboardWidgets";
import type { WidgetSize, WidgetStyle } from "@/lib/dashboardWidgets";
import type { MealPlanView } from "@/lib/types";

/**
 * The dashboard's Meal plan widget at Small, Large (Today or Week) and Extra
 * large (Medium is TodayMealsTile). Like that tile it decides the day in the
 * BROWSER (useToday), because the server's clock is UTC: `plans` is the
 * server's wide fetch and this file turns it into today, tomorrow and the
 * week. Small also needs the time of day (decision 298), read the same way.
 * On the server and the first client render nothing is known, so every body
 * draws inert placeholders of its own height, never a guess.
 *
 * WeekCard (the Meal Plan page's card) is not reused: it is the editing
 * card, every slot a tap that opens an edit sheet; this tile is read-only
 * and its whole card is one link.
 */

const HREF = "/kitchen/cooking/meal-plan";

/** A planned-or-empty day: the four slots, or null when no plan covers the day's week. */
type Day = TodaySlot[] | null;

/**
 * The week's seven days, Monday first (the Meal Plan page's week, mission 99:
 * a Sunday belongs to the week before it), from the Monday week containing
 * `today`, or null when no plan covers it. Index 0 is Monday, 6 is Sunday.
 */
function weekOf(plans: MealPlanView[], today: Date): TodaySlot[][] | null {
  const monday = mondayOf(today);
  const view = mondayWeekViews(plans).find((v) => isSameDay(v.weekStart, monday));
  if (!view) return null;
  return Array.from({ length: 7 }, (_, offset) => slotsForDay(view.entries, offset));
}

/** The three main meals (Snacks are never shown in a short list). */
const MAIN_MEALS: readonly MealSlot[] = MEAL_SLOTS.filter((slot) => slot !== "Snacks");

function slotOf(day: Day, name: MealSlot): TodaySlot | undefined {
  return day?.find((s) => s.slot === name);
}

function RecipeMark() {
  return <BookOpen aria-hidden="true" size={13} className="shrink-0 text-accent" />;
}

/** An inert bar standing in for text until the browser's day is known. */
function Bar({ className = "w-28" }: { className?: string }) {
  return <span aria-hidden="true" className={`block h-4 rounded bg-surface-2 ${className}`} />;
}

/** One meal line: its name on the left, the title (or a muted dash) on the right. */
function MealRow({ name, slot }: { name: MealSlot; slot: TodaySlot | undefined }) {
  return (
    <div className="flex h-6 items-center gap-2">
      <span className="w-20 shrink-0 text-xs font-medium uppercase tracking-wide text-muted">{name}</span>
      <span className={`flex min-w-0 flex-1 items-center gap-1.5 text-sm ${slot?.title ? "font-medium text-fg" : "text-muted"}`}>
        {slot?.recipeId && <RecipeMark />}
        <span className="truncate">{slot?.title ?? "—"}</span>
      </span>
    </div>
  );
}

function DayLabel({ children }: { children: string }) {
  return <p className="pt-1 text-xs font-semibold text-muted">{children}</p>;
}

/** Large, Today: today's four slots, then tomorrow's meals (no Snacks: they would not fit the tile). */
function TodayBody({ today, tomorrow }: { today: Day; tomorrow: Day }) {
  return (
    <div className="flex flex-col">
      <DayLabel>{WORDS.mealsToday}</DayLabel>
      {MEAL_SLOTS.map((name) => (
        <MealRow key={name} name={name} slot={slotOf(today, name)} />
      ))}
      <DayLabel>{WORDS.mealsTomorrow}</DayLabel>
      {MAIN_MEALS.map((name) => (
        <MealRow key={name} name={name} slot={slotOf(tomorrow, name)} />
      ))}
    </div>
  );
}

/** One dinner line of the week list; today's day name is picked out in the accent color. */
function DinnerRow({ dayName, slot, isToday }: { dayName: string; slot: TodaySlot | undefined; isToday: boolean }) {
  return (
    <div className="grid h-7 grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-2 border-b border-line text-sm last:border-0">
      <span className={`text-xs font-semibold ${isToday ? "text-accent" : "text-muted"}`}>{dayName}</span>
      <span className={`flex min-w-0 items-center gap-1.5 ${slot?.title ? (isToday ? "font-semibold" : "") : "text-muted"}`}>
        {slot?.recipeId && <RecipeMark />}
        <span className="truncate">{slot?.title ?? "—"}</span>
      </span>
    </div>
  );
}

/** Large, Week (also Extra large on a phone): Monday to Sunday dinners. */
function DinnersBody({ week, todayWeekday }: { week: TodaySlot[][] | null; todayWeekday: number }) {
  return (
    <div className="flex flex-col">
      {TRACKING_WEEKDAYS.map((weekday, i) => (
        <DinnerRow key={weekday} dayName={SHORT_DAY_NAMES[weekday]} slot={slotOf(week?.[i] ?? null, "Dinner")} isToday={weekday === todayWeekday} />
      ))}
    </div>
  );
}

/** Extra large on the iPad: seven day columns, the three meals each, today lifted. */
function StripBody({ week, todayWeekday }: { week: TodaySlot[][] | null; todayWeekday: number }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-7 gap-1.5">
      {TRACKING_WEEKDAYS.map((weekday, i) => {
        const isToday = weekday === todayWeekday;
        const dayName = SHORT_DAY_NAMES[weekday];
        return (
          <div
            key={weekday}
            className={`flex min-w-0 flex-col gap-0.5 rounded-xl p-1.5 text-xs leading-tight ${isToday ? "bg-accent-soft ring-2 ring-accent" : "bg-surface-2"}`}
          >
            <b className={isToday ? "text-accent" : "text-muted-strong"}>{dayName}</b>
            {MAIN_MEALS.map((name) => {
              const title = slotOf(week?.[i] ?? null, name)?.title;
              return (
                <span key={name} className={`truncate ${title ? "" : "text-muted-strong"}`}>
                  {title ?? "—"}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function SmallBody({ today, tomorrow, minute }: { today: Day; tomorrow: Day; minute: number }) {
  const next = nextMeal(today, tomorrow, Math.floor(minute / 60), minute % 60);
  if (!next) return <p className="text-sm text-muted">{WORDS.mealsNothingPlanned}</p>;
  const when =
    next.day === "tomorrow"
      ? `${next.slot} ${WORDS.mealsAfterTomorrowName}`
      : next.slot === "Dinner"
        ? WORDS.mealsDinnerTonight
        : `${next.slot} ${WORDS.mealsAfterTodayName}`;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-accent">{when}</span>
      <span className="line-clamp-2 text-base font-bold leading-tight">{next.title}</span>
      {next.recipeId && (
        <span className="flex items-center gap-1 text-sm text-muted">
          <RecipeMark />
          {WORDS.mealsRecipe}
        </span>
      )}
    </div>
  );
}

/** Placeholder rows for the moment before the browser's day is known; each body keeps its resolved height. */
function Waiting({ size, style }: { size: WidgetSize; style: WidgetStyle | undefined }) {
  if (size === "s") return <Bar className="w-24" />;
  const rows = size === "l" && style !== "week" ? 9 : 7;
  return (
    <div className="flex flex-col gap-1" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="h-5 w-full rounded bg-surface-2" />
      ))}
    </div>
  );
}

export default function KitchenMealPlanTile({
  plans,
  size,
  style,
}: {
  plans: MealPlanView[];
  size: WidgetSize;
  style: WidgetStyle | undefined;
}) {
  const today = useToday();
  const now = useNowMinute();
  const ready = today !== null && now !== null;

  const isWeekLook = size === "xl" || (size === "l" && style === "week");
  const week = today === null ? null : weekOf(plans, today);
  const todayWeekday = today === null ? -1 : today.getDay();
  const todayDay: Day = today === null ? null : todaysMeals(plans, today);
  const tomorrowDay: Day = today === null ? null : todaysMeals(plans, addDays(today, 1));

  let body;
  if (!ready) body = <Waiting size={size} style={style} />;
  else if (size === "s") body = <SmallBody today={todayDay} tomorrow={tomorrowDay} minute={now.getHours() * 60 + now.getMinutes()} />;
  else if (size === "xl") {
    // One wide strip when the grid has four columns; at two columns the cell is Large's 2 by 2 and draws the Week list.
    body = (
      <>
        <div className="hidden min-h-0 flex-1 flex-col @min-[45rem]:flex">
          <StripBody week={week} todayWeekday={todayWeekday} />
        </div>
        <div className="@min-[45rem]:hidden">
          <DinnersBody week={week} todayWeekday={todayWeekday} />
        </div>
      </>
    );
  } else if (isWeekLook) body = <DinnersBody week={week} todayWeekday={todayWeekday} />;
  else body = <TodayBody today={todayDay} tomorrow={tomorrowDay} />;

  const aside = isWeekLook ? (
    <span className="text-xs font-medium text-muted">
      {size === "xl" ? (
        <>
          <span className="@min-[45rem]:hidden">{WORDS.mealsDinners}</span>
          <span className="hidden @min-[45rem]:inline">{WORDS.mealsThisWeek}</span>
        </>
      ) : (
        WORDS.mealsDinners
      )}
    </span>
  ) : undefined;

  return (
    <DashboardTile
      href={HREF}
      icon={<UtensilsCrossed aria-hidden="true" size={20} className="text-muted" />}
      title={DASHBOARD_WIDGETS.todayMeals.label}
      aside={aside}
    >
      {body}
    </DashboardTile>
  );
}

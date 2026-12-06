import type { ReactNode } from "react";
import { Package, ShoppingCart, BookOpen, UtensilsCrossed } from "lucide-react";
import DashboardTile from "@/components/DashboardTile";
import ChoresTile from "@/components/ChoresTile";
import { ChoreShoutOutCard } from "@/components/ChoreShoutOutCard";
import GoalsTile from "@/components/GoalsTile";
import ListsWidgetTile from "@/components/ListsWidgetTile";
import { NudgeCards } from "@/components/NudgeCard";
import { PlanDayCard } from "@/components/PlanDayCard";
import { PlannedTodayCard } from "@/components/PlannedTodayCard";
import TodayMealsTile from "@/components/TodayMealsTile";
import CalendarWidgetTile from "@/components/CalendarWidgetTile";
import DashboardWidgetList from "@/components/DashboardWidgetList";
import HabitsWidgetTile from "./HabitsWidgetTile";
import { SetupChecklistCard } from "@/components/SetupChecklistCard";
import { requireVerifiedUser } from "@/lib/dal";
import { widgetStyleOf, type DashboardWidget } from "@/lib/dashboardLayout";
import { calendarOptionsOf, listsOptionsOf } from "@/lib/dashboardWidgetOptions";
import { kindsForViewer, layoutFromStore, picksOf } from "@/lib/dashboardPicks";
import { saveDashboardLayout } from "@/app/actions/preferences";
import { saveTabletLayout } from "@/app/actions/tabletLayout";
import { dashboardReaders } from "@/lib/tabletLens";
import { readTabletLens } from "@/lib/tabletLensRead";
import { loadCustomizeGate, loadDashboardLayoutText } from "@/lib/dashboardViewRead";
import { dashboardWordsFor } from "@/lib/dashboardAudienceWords";
import {
  loadCalendarWidget,
  loadGrocerySummary,
  loadListsWidget,
  loadInventorySummary,
  loadMealPlans,
  loadRecipesSummary,
} from "@/lib/dashboardLoaders";
import { DASHBOARD_WIDGETS, DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import { householdToday } from "@/lib/assistant/today";
import { goalsTileFor, loadGoalsTile } from "@/lib/goalsRead";
import { loadDashboardHabits } from "@/lib/habitsRead";
import { loadHouseholdPersonLook } from "@/lib/householdPeople";
import { tilePictureSize } from "@/lib/habits/habitLook";
import { HABITS_TILE_DEFAULT_LIMIT } from "@/lib/habitVocabulary";
import { parseReportParams } from "@/lib/habitsReportScope";
import { loadHabitReport } from "@/lib/habitsStatsRead";
import { loadLateStars } from "@/lib/rewardSettingsRead";
import { loadSetupChecklist } from "@/lib/setupChecklistRead";
import { resolveTileList } from "@/lib/lists/listsTile";
import { tabletMayCompleteAnyTask } from "@/lib/tabletRules";
import { MANAGER_ROLES } from "@/lib/constants";

// "force-dynamic" tells Next.js: never serve a cached copy of this page,
// always rebuild it from the database. Without it, Next would happily show
// a snapshot taken at build time, and every count below would silently go
// stale: same rule every other page in this app already follows.
export const dynamic = "force-dynamic";

/**
 * The family's front door: the widgets this person laid out (by default the
 * whole Kitchen branch plus Habits, Chores and Goals), each a tap straight into
 * its page. Nothing here is role-gated (the login gate is this page's own
 * requireVerifiedUser() below; proxy.ts is only redirect UX), and the
 * session is also read to find the saved widget layout: this person's own, or,
 * for a device login (the wall tablet), the one shared "Everyone" layout. Both
 * can customize; the tablet's Add list and Reset never include Habits or Chores.
 */
export default async function DashboardPage() {
  // Used only to bound the kitchen reads in dashboardLoaders.ts (a wide
  // tolerance window and an expiring-soon count, not a "what day is it"
  // decision); see loadMealPlans for why the server clock may not decide the week.
  const serverNow = new Date();

  // First, before any read: a signed-out visitor is sent to /login here, not
  // shown the tablet's dashboard (pageGuards.test.ts fails a page without it).
  const user = await requireVerifiedUser();
  const isDevice = user.isDevice;

  // The Goals and Habits reads are the server-side "what day is it" decisions
  // on this page, so they use the household (Denver) date, the same helper the
  // Plans pages use, never serverNow.
  const goalsToday = householdToday(new Date())!;

  // Who is shown: the Tablet under a face (the lens, null for every other login) or the login itself.
  // dashboardReaders builds the one viewer each loader below gets (tabletLens.ts says why each is safe).
  const lens = await readTabletLens(user);
  const readers = dashboardReaders(user, lens);
  // Only the Tablet's Everyone view (no face) leaves out Habits and Chores
  // (decision 138); a person's phone view and a face keep them.
  const view = isDevice && !lens ? "everyone" : "person";

  // Whatever is stored is a claim, never a type: parse, don't cast (which row is read: dashboardViewRead.ts).
  // The layout is read first because it decides which kinds are loaded below: no Recipes widget, no recipe count.
  const layout = layoutFromStore(await loadDashboardLayoutText(user, lens), view);
  const kinds = new Set(layout.widgets.map((widget) => widget.kind));
  // The Week and Week report styles read the Report's own week; load it only when one is on the layout.
  const needsWeek = layout.widgets.some((widget) => widget.kind === "habits" && ["week", "weekReport"].includes(widgetStyleOf(widget) ?? ""));

  // Each Lists widget's saved choice (To-do or a list id); the loader reads only what they show.
  const listsChoices = layout.widgets.filter((widget) => widget.kind === "lists").map((widget) => listsOptionsOf(widget).list);

  // A kind with two widgets is read once; each widget applies its own picks
  // below. Goals load for every signed-in viewer, so the Goals
  // picker has its list even before a Goals widget is on the layout. Habits & Chores read the same rows Today does and have no widget on
  // the tablet's Everyone view; the cards above the tiles (nudges and the rest) need them
  // for a person, with or without a Habits widget. Under a face the habits load
  // as the lens person with the Tablet's rights, and no card acts as them.
  const [mealPlans, inventory, grocery, recipes, goalsData, habitsData, calendarData, lateStars, checklist, habitReport, listsData, customizeGate, shownLook] = await Promise.all([
    kinds.has("todayMeals") ? loadMealPlans(serverNow) : null,
    kinds.has("inventory") ? loadInventorySummary(serverNow) : null,
    kinds.has("grocery") ? loadGrocerySummary() : null,
    kinds.has("recipes") ? loadRecipesSummary() : null,
    loadGoalsTile(readers.goals, goalsToday),
    readers.habits ? loadDashboardHabits(readers.habits, goalsToday) : null,
    // Every Calendar widget shares this one padded read; the browser decides today (see loadCalendarWidget).
    kinds.has("calendar") ? loadCalendarWidget(readers.calendar, goalsToday) : null,
    loadLateStars(),
    // Null unless an admin on a set-up copy still has the card (the loader checks everything else).
    readers.personNotes ? loadSetupChecklist(user.role) : null,
    needsWeek && readers.personNotes && readers.habits ? loadHabitReport(readers.habits, parseReportParams({}, goalsToday), goalsToday) : null,
    // Every Lists widget shares this read; the Tablet with no face reads it only when its layout has a Lists widget (its tile never shows a private list, nor does a face's).
    readers.habits || kinds.has("lists") ? loadListsWidget(readers.lists, listsChoices) : null,
    // Only the tablet's Customize can be asked for the parent PIN (mission 113); undefined for everyone else.
    loadCustomizeGate(user),
    // The shown person's Habits look: a face's own under a face, else the login's.
    lens ? loadHouseholdPersonLook(lens.id) : user.habitLook,
  ]);

  // One tile per widget, keyed by its uid. A widget whose data is missing
  // (nothing is loaded for it) gets no tile and is dropped from the layout below.
  function tileFor(widget: DashboardWidget): ReactNode {
    const picks = picksOf(widget);
    // A Medium Habits or Chores tile lists three rows and counts the rest; Large lists them all.
    const limit = widget.size === "m" ? HABITS_TILE_DEFAULT_LIMIT : undefined;
    switch (widget.kind) {
      case "habits":
        if (!habitsData) return null;
        return <HabitsWidgetTile widget={widget} habitsData={habitsData} habitReport={habitReport} showStreaks={user.showStreaks} lateStars={lateStars} limit={limit} logFor={readers.logFor} pictureSize={tilePictureSize(shownLook.pictureSize)} />;
      case "chores":
        if (!habitsData) return null;
        return (
          <ChoresTile
            rows={habitsData.chores.rows}
            todayRows={habitsData.choresToday}
            empty={habitsData.chores.empty}
            choreStreak={habitsData.choreStreak}
            showStreaks={user.showStreaks}
            limit={limit}
            lateStars={lateStars}
            logFor={readers.logFor}
            pictureSize={tilePictureSize(shownLook.pictureSize)}
          />
        );
      case "lists": {
        if (!listsData) return null;
        const choice = resolveTileList(listsOptionsOf(widget).list, listsData.lists.map((l) => l.id));
        const list = listsData.lists.find((l) => l.id === choice) ?? null;
        const props = { size: widget.size, canManage: MANAGER_ROLES.includes(user.role), isTablet: tabletMayCompleteAnyTask(user.role) };
        if (list) {
          const { id, name, color, icon, itemsLeft } = list;
          return <ListsWidgetTile {...props} list={{ id, name, color, icon, itemsLeft }} today={null} groups={[]} done={[]} items={listsData.items[id] ?? []} />;
        }
        if (!listsData.todo) return null;
        return <ListsWidgetTile {...props} list={null} today={listsData.todo.today} groups={listsData.todo.groups} done={listsData.todo.done} items={[]} />;
      }
      case "todayMeals":
        if (!mealPlans) return null;
        return (
          <TodayMealsTile
            href="/kitchen/cooking/meal-plan"
            icon={<UtensilsCrossed size={20} className="text-muted" />}
            title={DASHBOARD_WIDGETS.todayMeals.label}
            plans={mealPlans}
          />
        );
      case "calendar":
        if (!calendarData) return null;
        return <CalendarWidgetTile data={calendarData} size={widget.size} options={calendarOptionsOf(widget)} />;
      case "goals": {
        if (!goalsData) return null;
        const tile = goalsTileFor(goalsData, picks);
        return <GoalsTile done={tile.done} total={tile.total} todo={tile.todo} picked={tile.picked} />;
      }
      case "inventory":
        if (!inventory) return null;
        return (
          <DashboardTile
            href="/kitchen/inventory"
            icon={<Package size={20} className="text-muted" />}
            title={DASHBOARD_WIDGETS.inventory.label}
            badge={inventory.lowCount > 0 ? `${inventory.lowCount} low` : undefined}
          >
            <p className="text-lg font-semibold tabular-nums">
              {inventory.stocked} stocked
            </p>
            {inventory.expiringSoonCount > 0 && (
              <p className="text-sm text-muted">{inventory.expiringSoonCount} expiring</p>
            )}
            {inventory.urgent.names.length > 0 && (
              <p className="mt-1 line-clamp-2 text-sm text-muted">
                {inventory.urgent.names.join(", ")}
                {inventory.urgent.more > 0 && ` ${DASHBOARD_WIDGET_WORDS.moreRows(inventory.urgent.more)}`}
              </p>
            )}
          </DashboardTile>
        );
      case "grocery":
        if (!grocery) return null;
        return (
          <DashboardTile
            href="/kitchen/shopping"
            icon={<ShoppingCart size={20} className="text-muted" />}
            title={DASHBOARD_WIDGETS.grocery.label}
            badge={grocery.toBuy > 0 ? `${grocery.toBuy} to buy` : undefined}
          >
            {grocery.toBuy === 0 ? (
              <p className="text-sm text-muted">Nothing to buy</p>
            ) : (
              <p className="line-clamp-2 text-sm text-muted">
                {/* Non-breaking space: a plain one let "Amazon 2" wrap between the
                    store and its count, orphaning a bare "2" on the next line. */}
                {grocery.breakdown.map((store) => `${store.label}\u00A0${store.count}`).join(" · ")}
              </p>
            )}
          </DashboardTile>
        );
      case "recipes":
        if (!recipes) return null;
        return (
          <DashboardTile
            href="/kitchen/cooking/recipes"
            icon={<BookOpen size={20} className="text-muted" />}
            title={DASHBOARD_WIDGETS.recipes.label}
          >
            <p className="text-sm text-muted">
              {recipes.count} {recipes.count === 1 ? "recipe" : "recipes"}
            </p>
            {recipes.newestTitle && (
              // Its own line rather than appended after the count: real recipe
              // titles ("Copycat Cracker Barrel Meatloaf") ran past the tile
              // and truncated mid-word when the two shared one.
              <p className="mt-0.5 truncate text-sm text-muted">
                Newest: {recipes.newestTitle}
              </p>
            )}
          </DashboardTile>
        );
    }
  }

  const tiles: Record<string, ReactNode> = {};
  for (const widget of layout.widgets) {
    const tile = tileFor(widget);
    if (tile) tiles[widget.uid] = tile;
  }
  // The client saves this filtered list when a person customizes. That is safe:
  // a widget loses its tile only when its data is missing (Habits and Chores
  // are loaded for a person and for a face, and the tablet's Everyone layout
  // never holds them), so today nothing is dropped from a layout that can be saved.
  const renderable = { ...layout, widgets: layout.widgets.filter((widget) => widget.uid in tiles) };

  // The nudge and Sunday cards sit under the heading row, above the tiles,
  // nudges first (decision 139), then Planned today and the Pick a day cards
  // (decisions 141, 145). They are not widgets. Under a Tablet face only
  // Planned today shows (taps log via `logFor`; a planned habit leaves the
  // Habits tile); the cards that act as the person stay off the tablet.
  const showNotes = readers.personNotes;
  const showPlanned = showNotes || readers.logFor !== null;
  const hasNotes =
    showNotes && habitsData && (habitsData.nudges.length > 0 || habitsData.shoutOut || habitsData.prompts.length > 0);
  const notes =
    habitsData && (hasNotes || (showPlanned && habitsData.plannedToday.length > 0)) ? (
      <>
        {showNotes && <NudgeCards nudges={habitsData.nudges} />}
        {showNotes && habitsData.shoutOut && <ChoreShoutOutCard />}
        {showPlanned && <PlannedTodayCard rows={habitsData.plannedToday} showStreaks={user.showStreaks} lateStars={lateStars} logFor={readers.logFor} />}
        {showNotes && <PlanDayCard prompts={habitsData.prompts} />}
      </>
    ) : null;

  return (
    <>
      {/* Pinned above the widgets, outside Customize: it is temporary, and saved layouts never gain new kinds. */}
      {checklist && (
        <div data-page-width="wide" className="pt-4">
          <SetupChecklistCard items={checklist.items} allRequiredDone={checklist.allRequiredDone} />
        </div>
      )}
      <DashboardWidgetList
        layout={renderable}
        tiles={tiles}
        notes={notes}
        pickable={{ habits: habitsData?.pickable ?? [], goals: goalsData?.pickable ?? [] }}
        listChoices={(listsData?.lists ?? []).map(({ id, name, color, icon }) => ({ id, name, color, icon }))}
        save={isDevice ? saveTabletLayout : saveDashboardLayout}
        addableKinds={kindsForViewer(view)}
        defaultLayout={layoutFromStore(null, view)}
        customizeGate={customizeGate}
        words={dashboardWordsFor(isDevice ? { tablet: true, personName: lens?.displayName ?? null } : { tablet: false })}
        // The view this page rendered (the lens id, null for Everyone), sent with every tablet save; undefined on a phone.
        viewLensId={isDevice ? (lens?.id ?? null) : undefined}
      />
    </>
  );
}

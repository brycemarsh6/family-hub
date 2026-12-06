import type { ReactNode } from "react";
import { Package, UtensilsCrossed } from "lucide-react";
import DashboardTile from "@/components/DashboardTile";
import KitchenExpiringTile from "@/components/KitchenExpiringTile";
import KitchenMealPlanTile from "@/components/KitchenMealPlanTile";
import KitchenShoppingTile from "@/components/KitchenShoppingTile";
import TodayMealsTile from "@/components/TodayMealsTile";
import { widgetStyleOf, type DashboardWidget } from "@/lib/dashboardLayout";
import { DASHBOARD_WIDGETS, KITCHEN_WIDGET_WORDS as WORDS } from "@/lib/dashboardWidgets";
import type { ExpiringWidgetData, GrocerySummary, InventorySummary } from "@/lib/dashboardLoaders";
import type { MealPlanView } from "@/lib/types";

/** What the page loaded for the Kitchen kinds; each is null when no widget of that kind is on the layout. */
export type KitchenData = {
  mealPlans: MealPlanView[] | null;
  inventory: InventorySummary | null;
  grocery: GrocerySummary | null;
  expiring: ExpiringWidgetData | null;
};

function InventoryTile({ size, data }: { size: DashboardWidget["size"]; data: InventorySummary }) {
  const icon = <Package aria-hidden="true" size={20} className="text-muted" />;
  const title = DASHBOARD_WIDGETS.inventory.label;
  if (size === "m") {
    const stats = [
      { label: WORDS.statLow, value: data.lowCount, color: "text-warn" },
      { label: WORDS.statOut, value: data.outCount, color: "text-danger" },
      { label: WORDS.statExpiring, value: data.expiringSoonCount, color: "" },
    ];
    return (
      <DashboardTile
        href="/kitchen/inventory"
        icon={icon}
        title={title}
        aside={
          <span className="text-xs font-medium text-muted">
            {data.stocked} {WORDS.stocked}
          </span>
        }
      >
        <div className="grid grid-cols-3 gap-2">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col rounded-xl bg-surface-2 px-2.5 py-2">
              <b className={`text-xl font-bold leading-tight tabular-nums ${stat.value > 0 ? stat.color : ""}`}>{stat.value}</b>
              <span className="text-xs text-muted">{stat.label}</span>
            </div>
          ))}
        </div>
        {data.urgent.names.length > 0 && (
          <p className="mt-2 truncate text-sm text-muted">
            {WORDS.lowNames} {data.urgent.names.join(", ")}
          </p>
        )}
      </DashboardTile>
    );
  }
  return (
    <DashboardTile href="/kitchen/inventory" icon={icon} title={title} badge={data.lowCount > 0 ? WORDS.lowBadge(data.lowCount) : undefined}>
      <p className="text-3xl font-bold leading-none tabular-nums">{data.stocked}</p>
      <p className="mt-1 text-sm text-muted">{WORDS.stocked}</p>
    </DashboardTile>
  );
}

/**
 * The tile for a Kitchen widget (Meal plan, Shopping, Inventory, Expiring) at
 * its size and style, or null when its data was not loaded or the kind is
 * another one. Recipes is not here: it has one look and stays on the page.
 */
export function kitchenTileFor(widget: DashboardWidget, data: KitchenData): ReactNode {
  const { size } = widget;
  switch (widget.kind) {
    case "todayMeals":
      if (!data.mealPlans) return null;
      // Medium is the original tile: today's four slots.
      if (size === "m") {
        return (
          <TodayMealsTile
            href="/kitchen/cooking/meal-plan"
            icon={<UtensilsCrossed size={20} className="text-muted" />}
            title={DASHBOARD_WIDGETS.todayMeals.label}
            plans={data.mealPlans}
          />
        );
      }
      return <KitchenMealPlanTile plans={data.mealPlans} size={size} style={widgetStyleOf(widget)} />;
    case "grocery":
      if (!data.grocery) return null;
      return <KitchenShoppingTile size={size} toBuy={data.grocery.toBuy} breakdown={data.grocery.breakdown} list={data.grocery.list} />;
    case "inventory":
      if (!data.inventory) return null;
      return <InventoryTile size={size} data={data.inventory} />;
    case "expiring":
      if (!data.expiring) return null;
      return <KitchenExpiringTile size={size} data={data.expiring} />;
    default:
      return null;
  }
}

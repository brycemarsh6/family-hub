import { assistantRoute } from "@/lib/assistant/assistantRoute";
import { expiringQuery } from "@/lib/assistant/schemas";
import { requireHouseholdToday } from "@/lib/assistant/today";
import { toInventoryItem } from "@/lib/assistant/serialize";
import { HOUSEHOLD_TIME_ZONE } from "@/lib/constants";
import { buildExpiringList } from "@/lib/expiringList";
import { formatCalendarDate } from "@/lib/householdDate";
import { onShoppingListIds } from "@/lib/assistant/inventoryReads";
import { db } from "@/lib/db";

export const GET = assistantRoute({
  action: "inventory.expiring",
  query: expiringQuery,
  handler: async ({ query, now }) => {
    const today = requireHouseholdToday(now, query.date);

    const [rows, onList] = await Promise.all([
      db.pantryItem.findMany(),
      onShoppingListIds(),
    ]);

    // Sorted by days left, then name, by the shared list; `toInventoryItem`
    // recomputes the same `expiry` block, so the JSON keeps its fields and order.
    const items = buildExpiringList(rows, today, HOUSEHOLD_TIME_ZONE, query.withinDays).map(({ row, urgency }) => ({
      ...toInventoryItem(row, { onList: onList.has(row.id), today, timeZone: HOUSEHOLD_TIME_ZONE }),
      urgency,
    }));

    return { data: { items, today: formatCalendarDate(today) } };
  },
});

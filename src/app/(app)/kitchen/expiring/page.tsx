import { db } from "@/lib/db";
import { buildExpiringList } from "@/lib/expiringList";
import { calendarDateInZone } from "@/lib/householdDate";
import { ExpiringList, type ExpiringEntry } from "@/components/ExpiringList";
import { LogLeftoverButton } from "@/components/LogLeftoverButton";
import { requireVerifiedUser } from "@/lib/dal";
import { householdStores } from "@/lib/householdSettingsRead";
import { HOUSEHOLD_TIME_ZONE, MANAGER_ROLES } from "@/lib/constants";
import type { PantryItemView } from "@/lib/types";

export const dynamic = "force-dynamic";

// Only things inside this window show up at all. Without a cutoff, flour's
// six-month estimate and canned olives' two-year one would bury the page —
// this is meant to answer "what needs eating soon", not "list every item
// with any date attached."
const WINDOW_DAYS = 14;

function labelFor(daysLeft: number): string {
  if (daysLeft < 0) {
    return `${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? "day" : "days"} overdue`;
  }
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "1 day left";
  return `${daysLeft} days left`;
}

export default async function ExpiringPage() {
  // Same purpose as Inventory's own copy of this check (including the
  // sign-in redirect that src/lib/pageGuards.test.ts enforces), see that
  // page's comment. deletePantryItem is the real, server-side gate.
  const user = await requireVerifiedUser();
  const canManage = MANAGER_ROLES.includes(user.role);

  const [pantryItems, openGroceryLinks, stores] = await Promise.all([
    db.pantryItem.findMany({
      select: {
        id: true,
        name: true,
        location: true,
        quantity: true,
        unit: true,
        category: true,
        lowThreshold: true,
        expiresAt: true,
        restockedAt: true,
      },
    }),
    // Same pattern as the Inventory page: one query for every "already on
    // the list?" check instead of one query per row.
    db.groceryItem.findMany({
      where: { checked: false, pantryItemId: { not: null } },
      select: { pantryItemId: true },
    }),
    householdStores(),
  ]);

  const onListIds = new Set(
    openGroceryLinks.map((link) => link.pantryItemId).filter(Boolean),
  );

  // Days left count against the household's calendar date, not the server's
  // clock (UTC on Vercel), the same list the Assistant API and the dashboard use.
  const today = calendarDateInZone(new Date(), HOUSEHOLD_TIME_ZONE);

  const entries: ExpiringEntry[] = buildExpiringList(pantryItems, today, HOUSEHOLD_TIME_ZONE, WINDOW_DAYS).map(
    ({ row, daysLeft, urgency, isEstimate }) => ({
      item: {
        id: row.id,
        name: row.name,
        location: row.location,
        quantity: row.quantity,
        unit: row.unit,
        category: row.category,
        lowThreshold: row.lowThreshold,
        expiresAt: row.expiresAt,
        onList: onListIds.has(row.id),
      } satisfies PantryItemView,
      label: labelFor(daysLeft),
      urgency,
      isEstimate,
    }),
  );

  return (
    <div className="py-2" data-page-width="wide">
      {/* From md the button sits right of the title and hugs its text
          (decision 264); on phones it is the full-width button under it. */}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Expiring</h1>
          <p className="mt-1 text-sm text-muted">
            {entries.length === 0
              ? "Nothing needs eating soon"
              : `${entries.length} ${entries.length === 1 ? "thing needs" : "things need"} eating soon`}
          </p>
        </div>

        <LogLeftoverButton />
      </div>

      <ExpiringList entries={entries} canManage={canManage} stores={stores} />
    </div>
  );
}

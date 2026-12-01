import Link from "next/link";
import { ChevronRight } from "lucide-react";

type TileProps =
  | {
      href: string;
      icon: React.ReactNode;
      title: string;
      badge?: string;
      /** Extra header content after the title (the chores flame). */
      aside?: React.ReactNode;
      /** "link": the whole card is the link. "panel": only the header row is. "plain": no header, children only. */
      shape?: "link" | "panel";
      children: React.ReactNode;
    }
  | { shape: "plain"; children: React.ReactNode };

/**
 * The shared shell behind all four dashboard tiles: a header row (icon,
 * title, an optional "go look at this" badge) and a body of whatever
 * content that tile wants to show. The whole tile is the tap target, same
 * rule as the old landing-page tiles: no smaller link or button living
 * inside it, so a tap anywhere on the card always does the one obvious thing.
 *
 * How big a tile is no longer its own business: DashboardWidgetList wraps
 * each tile in a grid cell sized from the person's layout (Small to Extra
 * large), so the tile just fills its cell (`h-full`, which also keeps tiles
 * on the same row the same height).
 *
 * The second shape, `shape="panel"`, is for a tile with controls inside (the
 * Habits and Chores today tiles, decision 132): the card is a plain div, only
 * its header row (icon, title) is the link to `href`, and the children keep
 * their own taps. Same shell and header, one prop; never a link around a button.
 * The panel header ends in a chevron so it reads as a link (decision 148).
 *
 * The third shape, `shape="plain"`, is the same card with no header and no
 * link: children only, centered (the Small Habits ring, whose own controls sit
 * inside it). It takes no `href`, `icon` or `title`.
 *
 * `icon` takes an already-rendered element (`<Package size={20} .../>`),
 * never a bare component reference. This is the landing-page tile
 * (PlanWeekTile) lesson again: TodayMealsTile is a Client Component, and a function
 * (a bare component reference) can't cross the Server-to-Client boundary
 * as a prop — only an already-rendered element can. Every caller on the
 * dashboard page renders its icon the same way, so nobody "fixes" one
 * tile back into that bug later.
 */
export default function DashboardTile(props: TileProps) {
  const cardClass = "flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-4";
  if (props.shape === "plain") {
    return <div className={`${cardClass} items-center justify-center`}>{props.children}</div>;
  }
  const { href, icon, title, badge, aside, shape = "link", children } = props;
  if (shape === "panel") {
    // Only the header row links; the rows below keep their own taps.
    return (
      <div className={`${cardClass} overflow-hidden`}>
        <Link
          href={href}
          className="-m-1 flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 rounded-xl p-1 transition-colors active:bg-surface-2"
        >
          <span className="flex shrink-0 items-center">{icon}</span>
          <span className="text-base font-semibold">{title}</span>
          {aside}
          {badge && (
            <span className="inline-block shrink-0 rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">
              {badge}
            </span>
          )}
          <ChevronRight aria-hidden="true" size={18} className="ml-auto shrink-0 text-muted" />
        </Link>
        <div className="min-w-0">{children}</div>
      </div>
    );
  }
  return (
    <Link
      href={href}
      className={`${cardClass} transition-colors hover:border-accent active:bg-surface-2`}
    >
      {/*
        `flex-wrap` and the `shrink-0` icon slot together are load-bearing at
        375px, not tidiness. A half-width tile's header has ~131px of room,
        and icon + title + badge want ~161px — without wrap the badge won
        the fight and flex crushed the icon to *zero width*, so Inventory
        and Grocery silently lost their icons on the exact screen this app
        is designed for, while looking fine on a laptop. Now the badge drops
        to its own line when it doesn't fit and the icon always survives.

        One consequence to know before adding a badge to a *wide* tile
        (Meals and Recipes have none today): this row dropped the `ml-auto`
        that used to pin the badge right. On a narrow tile that's what lets
        it wrap; on a wide one there's room to spare and no wrap to save it,
        so a badge would sit inline right after the title rather than at the
        far edge. Decide which you want then — don't just re-add `ml-auto`,
        or the narrow tiles go back to eating their own icons.
      */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="flex shrink-0 items-center">{icon}</span>
        <span className="text-base font-semibold">{title}</span>
        {aside}
        {badge && (
          <span className="inline-block shrink-0 rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-medium text-warn">
            {badge}
          </span>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </Link>
  );
}

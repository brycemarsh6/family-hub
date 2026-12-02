"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FeedbackSheet } from "@/components/FeedbackSheet";
import { HamburgerButton } from "@/components/HamburgerButton";
import type { DrawerUser } from "@/components/NavList";
import { MarsheeWordmark } from "@/components/MarsheeWordmark";
import { PinnedNav } from "@/components/PinnedNav";
import { ScreensaverHost } from "@/components/ScreensaverHost";
import { TabletFaces } from "@/components/TabletFaces";
import { TabletViewingProvider } from "@/components/TabletViewingProvider";
import {
  HAMBURGER_ROW_HEIGHT,
  NAV_RAIL_WIDTH,
  pinnedNavWidth,
  WORDMARK_HEADER_ACTIONS_ID,
  hidesMenu,
  showsWordmarkHeader,
} from "@/lib/appChrome";
import type { HouseholdPerson } from "@/lib/householdPeople";
import type { NavMode } from "@/lib/navMode";
import type { ScreensaverSettings } from "@/lib/screensaver";

/**
 * Everything around a page: the chrome the root layout used to inline. The
 * dashboard and /login get the Marshee wordmark header (with the hamburger
 * beside it when signed in); every other page gets only the floating
 * hamburger, and `<main>` reserves a row for it so the button never covers
 * page content (DESIGN.md "unoccluded targets"). A client component because
 * which of the two it renders depends on `usePathname()`.
 *
 * `user` is null on /login (nobody to open a menu for), so no drawer exists
 * there.
 *
 * `navMode` is the person's Menu style. When it is "rail" or "sidebar" the
 * whole page sits beside a `PinnedNav` at `lg` and up, and `--app-nav-width`
 * (that menu's width, from `pinnedNavWidth`) is set at `lg` only, for the
 * fixed bars to use as their left edge: HamburgerButton's floating wrapper,
 * AddItemBar and FloatingAddButton. Below `lg` the variable is unset (their
 * fallback is 0), so phones and upright tablets are unchanged. The floating
 * hamburger stays rendered when pinned (`lg:invisible`) so its reserved row
 * and `useHamburgerRowHeight` keep working.
 */
export function AppChrome({
  user,
  navMode,
  screensaver = null,
  tabletFaces = null,
  startPage,
  forwardsToOwner = false,
  showAdultsOnly = false,
  children,
}: {
  user: DrawerUser | null;
  navMode: NavMode;
  /** The wall tablet's screensaver settings; null for every login but a device login, which mounts no screensaver. */
  screensaver?: ScreensaverSettings | null;
  /** The Tablet's "Who's viewing" faces and who is selected; null for every other login, which renders nothing new. */
  tabletFaces?: { faces: HouseholdPerson[]; viewingId: string | null } | null;
  /** The device login's start page, where a tap on the screensaver goes; unused for every other login. */
  startPage?: string;
  /** True when feedback from this copy also reaches Bryce; the sheet then words itself to match. */
  forwardsToOwner?: boolean;
  /** True when the menu shows the adults-only rows (Weekly Planning); the layout decides. */
  showAdultsOnly?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Held here, above both menus, so one sheet serves the drawer and the rail.
  // The menu closes in the same update that sets this, and the sheet captures
  // only <main>, which the drawer (portaled to body) is never part of.
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const openFeedback = () => setFeedbackOpen(true);
  const wordmark = showsWordmarkHeader(pathname);
  // /welcome shows no menu at all, so the menu parts see no user there.
  const menuUser = hidesMenu(pathname) ? null : user;
  const pinnedMode = menuUser && navMode !== "hamburger" ? navMode : null;
  // With every face unticked nothing new renders (no provider, no row).
  const hasFaces = !!menuUser && !!tabletFaces && tabletFaces.faces.length > 0;
  const withFaces = (node: React.ReactNode) =>
    hasFaces ? (
      <TabletViewingProvider faces={tabletFaces.faces} viewingId={tabletFaces.viewingId}>
        {node}
      </TabletViewingProvider>
    ) : (
      node
    );

  const page = (
    <>
      {wordmark ? (
        /*
          This header only exists on the dashboard and /login. What other
          files position against is the floating hamburger's row,
          `HAMBURGER_ROW_HEIGHT` / `useHamburgerRowHeight` in
          `src/lib/appChrome.ts`, which carries the dependents list.
        */
        <header className="print:hidden sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
          <div className={`mx-auto flex w-full max-w-3xl items-center gap-2 px-4 py-3 ${hasFaces ? "flex-wrap md:flex-nowrap " : ""}md:[body:has([data-page-width=wide])_&]:max-w-none`}>
            {menuUser && <HamburgerButton onSendFeedback={openFeedback} showAdultsOnly={showAdultsOnly} pinned={pinnedMode !== null} />}
            {/* The wordmark alone, in brand Sage — no icon tile beside it.
                The mark and the word say the same thing, so showing both in
                a 48px-tall bar just crowds it; the tile still carries the
                brand on the home screen and the browser tab, where there's
                no room for a word. */}
            <Link href="/" className="flex min-h-12 items-center">
              <MarsheeWordmark className="h-10 w-auto text-brand-sage" />
            </Link>
            {/* The Tablet's faces, between the wordmark and the Customize slot (under md they wrap onto their own row). */}
            {hasFaces && <TabletFaces look="header" />}
            {/* Empty slot: a wide page portals its action here (the
                dashboard's Customize button). */}
            <div id={WORDMARK_HEADER_ACTIONS_ID} className={`ml-auto flex items-center${hasFaces ? " md:ml-0" : ""}`} />
          </div>
        </header>
      ) : (
        menuUser && <HamburgerButton onSendFeedback={openFeedback} showAdultsOnly={showAdultsOnly} floating pinned={pinnedMode !== null} />
      )}

      {/* The bottom padding keeps the last row of a page clear of the home
          indicator and any fixed bottom control. The top padding on
          non-wordmark pages is the hamburger row: the safe-area inset (a
          device fact the constant can't know) plus the button and its gap. A page
          holding a `data-fills-viewport` element (the calendar's hour
          timeline, which already ends at the viewport bottom) drops the
          bottom padding so the document doesn't scroll past it. A page holding
          a `data-fills-width` element (Whole family's columns on an iPad) lifts
          the width cap and fills exactly one screen from `md` up. A page whose root
          carries `data-page-width="wide"` lifts only the width cap from `md`
          up (the wordmark header row and the floating hamburger row lift
          theirs to match) and scrolls as usual. The pages that are wide are
          listed in STRUCTURE.md, "Wide pages", not here. */}
      <main
        className={`mx-auto w-full max-w-3xl flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] has-[[data-fills-viewport]]:pb-0 has-[[data-fills-width]]:md:h-dvh has-[[data-fills-width]]:md:max-w-none has-[[data-fills-width]]:md:flex-none has-[[data-fills-width]]:md:flex-col has-[[data-fills-width]]:md:pb-3 has-[[data-fills-width]]:md:flex has-[[data-page-width=wide]]:md:max-w-none print:pb-0 ${
          wordmark ? "pt-4" : ""
        }`}
        style={
          wordmark
            ? undefined
            : {
                paddingTop: `calc(env(safe-area-inset-top) + ${HAMBURGER_ROW_HEIGHT})`,
              }
        }
      >
        {children}
      </main>
      {user && (
        <FeedbackSheet
          open={feedbackOpen}
          pagePath={pathname}
          forwardsToOwner={forwardsToOwner}
          onClose={() => setFeedbackOpen(false)}
        />
      )}
      {user && screensaver && <ScreensaverHost initialSettings={screensaver} initialStartPage={startPage} />}
    </>
  );

  if (!user || !pinnedMode) return withFaces(page);

  return withFaces(
    // `--app-nav-width-lg` carries the number; the `lg:` class turns it into
    // `--app-nav-width` only at 1024px and up. Below that the variable stays
    // unset and the fixed bars fall back to 0. mission-72: in sidebar mode,
    // while a page holds `data-month-panel="open"`, the last class swaps the
    // number for the rail's, so PinnedNav's aside and every fixed bar move
    // together. The `!` is the chrome's one !important: it must beat the
    // inline variable below. docs/structure/layout.md, "The month panel marker".
    <div
      className={`flex flex-1 flex-col lg:flex-row lg:[--app-nav-width:var(--app-nav-width-lg)] ${
        pinnedMode === "sidebar"
          ? "lg:[body:has([data-month-panel=open])_&]:[--app-nav-width-lg:var(--app-nav-rail-width)]!"
          : ""
      }`}
      style={
        {
          "--app-nav-width-lg": pinnedNavWidth(pinnedMode),
          "--app-nav-rail-width": NAV_RAIL_WIDTH,
        } as React.CSSProperties
      }
    >
      <PinnedNav mode={pinnedMode} onSendFeedback={openFeedback} showAdultsOnly={showAdultsOnly} />
      <div className="flex min-w-0 flex-1 flex-col">{page}</div>
    </div>
  );
}

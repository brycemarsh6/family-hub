"use client";

import { createContext, useContext, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTabletViewing } from "@/app/actions/tabletViewing";
import type { HouseholdPerson } from "@/lib/householdPeople";
import { settleFaceTap } from "@/lib/tabletFaceTap";
import { useUndoBar } from "@/lib/useUndoBar";
import { UndoBar } from "./UndoBar";
import { addBarIsShowing } from "./AddItemBar";
import { useScreensaverCount } from "@/lib/screensaverSignal";

type TabletViewing = {
  /** The people who get a face, in the household order. */
  faces: HouseholdPerson[];
  /** Whose face is selected; null is Everyone. Optimistic while a tap is saving. */
  viewingId: string | null;
  /** Select a face (or null for Everyone): every face and badge agrees at once. */
  choose: (personId: string | null) => void;
};

const TabletViewingContext = createContext<TabletViewing | null>(null);

/**
 * The Tablet's "Who's viewing" state (mission 114), for the header faces, the
 * menu's face grid and the badge on the menu buttons. Display only: the lens
 * itself is a cookie that every server read re-checks, so a wrong value here
 * can show the wrong highlight but never the wrong person's things.
 *
 * `viewingId` is the server's value plus an optimistic override held only for
 * the length of a tap's transition, so it snaps to the server's value when the
 * refresh lands (or when the save fails) with no state set in an effect.
 *
 * A tap that fails (refused, or the call never reached the server) shows a
 * warn UndoBar here, "Couldn't switch to Emily. Try again.", because a tap from
 * the side menu closes the drawer and works on any page. The refresh still runs.
 *
 * The screensaver coming on goes back to Everyone (`useScreensaverCount()`,
 * src/lib/screensaverSignal.ts): the count moving past the one last handled
 * while a person is selected calls `choose(null)`.
 */
export function TabletViewingProvider({
  faces,
  viewingId: serverViewingId,
  children,
}: {
  faces: HouseholdPerson[];
  viewingId: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [viewingId, setViewingId] = useOptimistic(serverViewingId);
  const { bar, showBar, closeBar } = useUndoBar();
  // Whether a pinned add bar was showing when the tap failed, so the bar sits above it.
  const [aboveAddBar, setAboveAddBar] = useState(false);

  function choose(personId: string | null) {
    if (personId === viewingId) return;
    startTransition(async () => {
      setViewingId(personId);
      // A thrown network failure or a refusal ends the same way: say so, then refresh so the faces snap back to the server's view.
      const failed = await settleFaceTap(personId, faces, () => setTabletViewing(personId));
      if (failed) {
        setAboveAddBar(addBarIsShowing());
        showBar({ message: failed, tone: "warn" });
      }
      router.refresh();
    });
  }

  // The count this page has already answered; a later count means the screensaver has come on since.
  const screensaverCount = useScreensaverCount();
  const handledCount = useRef(screensaverCount);
  useEffect(() => {
    if (screensaverCount === handledCount.current) return;
    handledCount.current = screensaverCount;
    if (viewingId !== null) choose(null);
    // choose is recreated each render; only a new count or a new person should rerun this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screensaverCount, viewingId]);

  return (
    <TabletViewingContext.Provider value={{ faces, viewingId, choose }}>
      {children}
      {bar && <UndoBar key={bar.id} message={bar.message} tone={bar.tone} abovePinnedBar={aboveAddBar} onClose={closeBar} />}
    </TabletViewingContext.Provider>
  );
}

/** The Tablet's faces state, or null outside the provider (every other login), so a consumer renders nothing extra. */
export function useTabletViewing(): TabletViewing | null {
  return useContext(TabletViewingContext);
}

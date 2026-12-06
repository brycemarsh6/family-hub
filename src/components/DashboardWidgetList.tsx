"use client";

import { useOptimistic, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import DashboardCustomizeSheet from "./DashboardCustomizeSheet";
import type { PickItem } from "./DashboardItemPicker";
import { EmptyState } from "./EmptyState";
import { SkeletonBlock } from "./Skeleton";
import { TabletPinSheet } from "./TabletPinSheet";
import {
  addWidget,
  removeWidget,
  reorderWidgets,
  setWidgetItems,
  setWidgetLook,
  setWidgetOptions,
} from "@/lib/dashboardLayout";
import { DASHBOARD_CELL_CLASSES, DASHBOARD_GRID_CLASSES, gridAreaVars } from "@/lib/dashboardGrid";
import { useWordmarkHeaderActionsTarget } from "@/lib/appChrome";
import type { DashboardWords } from "@/lib/dashboardAudienceWords";
import { DASHBOARD_WIDGET_WORDS } from "@/lib/dashboardWidgets";
import type { PinRefusal } from "@/lib/parentPinGate";
import { pinRejected } from "@/lib/rewards/pinPolicy";
import type { Gate } from "@/lib/rewardGates";
import { useScreensaverCount } from "@/lib/screensaverSignal";
import { useTabletViewing } from "./TabletViewingProvider";
import { TABLET_PERMISSIONS_WORDS } from "@/lib/tabletPermissions";
import { unlockedPin, type TabletUnlock } from "@/lib/tabletUnlock";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import type { DashboardLayout } from "@/lib/dashboardLayout";
import type { DashboardWidgetKind } from "@/lib/dashboardWidgets";
import type { ListChoice } from "@/lib/lists/listsTile";

/**
 * The dashboard's widget grid and Customize sheet. The page
 * renders every tile on the server and hands them in as `tiles`, keyed by
 * widget uid; this decides which show, in what order and how big, from the
 * person's layout. `layout` must already have been through parseDashboardLayout.
 *
 * The page is wide (`data-page-width="wide"`, see AppChrome.tsx), with no
 * title of its own (decision 221). The grid is 2 columns, and 4 from a 45rem
 * container width (`DASHBOARD_GRID_CLASSES`, shared with the home skeleton), not a screen breakpoint, so the Sidebar menu or a
 * different iPad shrinks it correctly. The notes cards above the grid (planned
 * today, pick a day, nudges) sit two across from the same container width, so
 * a row never stretches across the iPad (decision 224). The `@container`
 * element wraps only columns: older engines made a container the positioning
 * parent of fixed descendants, so the Customize sheet stays outside it, as
 * its sibling. The Customize
 * button is portaled into the wordmark header's right end
 * (WORDMARK_HEADER_ACTIONS_ID); with no slot it renders nowhere. The DOM stays in the
 * person's list order; each cell gets its row and column from the packer
 * (dashboardGrid.ts) through CSS custom properties, one pair per column count,
 * and rows are `auto` with a 9.5rem minimum per cell, so a tile is never cut and a lone Large fits its content (decision 209).
 *
 * Every Customize change (add, remove, size and style, drag, picks, options, reset) is
 * optimistic through useOptimisticRun: it shows at once and saves in the
 * background, and a failed save puts the old layout back and says so in the
 * sheet. A widget added a moment ago has no tile until the server answers, so
 * it shows a skeleton block in its cell. The page hands in which action
 * saves (`save`: a person's own layout, or the wall tablet's shared one), the
 * kinds the Add list offers (`addableKinds`) and what Reset goes back to
 * (`defaultLayout`), so the wall tablet gets the button too without ever being
 * offered Habits or Chores.
 *
 * The parent PIN step (mission 113): `customizeGate` (from tabletCustomizeGate,
 * decided on the page; default "open", so phones are unchanged) puts a PIN pad
 * in front of the Customize sheet. The right PIN is held in memory with the
 * screensaver count it was typed at and sent with every save; closing the sheet
 * or the screensaver coming on forgets it, and a save the server refuses for the
 * PIN (a parent turned the switch on after this page loaded) drops it and asks again.
 *
 * The words (`words`, from dashboardAudienceWords: "this dashboard" on the
 * tablet, the person's name under a face) come from the page. On the tablet
 * `viewLensId` is the view the page rendered (a person's id, null for
 * Everyone; undefined on a phone): every save sends it so the server can
 * refuse a layout edited under another view, and the sheet is not shown while
 * the faces say a different person is being viewed (derived, no effect).
 */
export default function DashboardWidgetList({
  layout,
  tiles,
  notes = null,
  pickable = { habits: [], goals: [] },
  listChoices = [],
  save,
  addableKinds,
  defaultLayout,
  customizeGate = "open",
  words,
  viewLensId,
}: {
  layout: DashboardLayout;
  /** One tile per widget uid. A widget with no tile yet (just added) shows a skeleton until the server sends it. */
  tiles: Record<string, React.ReactNode>;
  /** Cards between the heading row and the grid (the nudge and Sunday cards, decision 139). */
  notes?: React.ReactNode;
  /** What the Habits and Goals pickers list (decision 137); Habits is empty for the tablet, which has no habits. */
  pickable?: { habits: PickItem[]; goals: PickItem[] };
  /** The lists this person can see, for a Lists widget's "Shows" in Customize. */
  listChoices?: ListChoice[];
  /** Stores a changed layout: the person's own action, or the tablet's. */
  save: (layout: DashboardLayout, pin?: string, viewId?: string | null) => Promise<{ error?: string; pin?: PinRefusal["pin"]; lockMs?: number; staleView?: true }>;
  /** The kinds the Add list offers. */
  addableKinds: readonly DashboardWidgetKind[];
  /** What Reset goes back to. */
  defaultLayout: DashboardLayout;
  /** Whether Customize asks for the parent PIN first: only the wall tablet is ever not "open". */
  customizeGate?: Gate;
  /** The words that depend on who is looking. */
  words: DashboardWords;
  /** The view this page rendered, sent with every tablet save; undefined on a phone. */
  viewLensId?: string | null;
}) {
  const [optimisticLayout, setOptimisticLayout] = useOptimistic(layout);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { run, error, setError } = useOptimisticRun(setOptimisticLayout);
  // The held PIN and whether the server has asked for one since this page loaded (the switch may be turned on later).
  const [unlock, setUnlock] = useState<TabletUnlock | null>(null);
  const [pinAsked, setPinAsked] = useState(false);
  // A held unlock is good only while the screensaver has not come on since (derived here, never cleared in an effect).
  const screensaverCount = useScreensaverCount();
  const heldPin = unlockedPin(unlock, screensaverCount);
  // The faces may have moved on to another person before the page followed: that view's layout must not be edited here.
  const viewing = useTabletViewing();
  const staleView = viewing !== null && viewLensId !== undefined && viewing.viewingId !== viewLensId;
  const askForPin = (customizeGate === "pin" || pinAsked) && heldPin === null;

  function change(next: DashboardLayout) {
    run(next, async () => {
      // The tablet always names its view; a phone's call is unchanged.
      const result =
        viewLensId !== undefined
          ? await save(next, heldPin ?? undefined, viewLensId)
          : heldPin === null
            ? await save(next)
            : await save(next, heldPin);
      // The server wants the PIN (or did not accept it): forget ours, and the sheet falls back to the pad.
      if (pinRejected(result.pin)) {
        setPinAsked(true);
        setUnlock(null);
      }
      // The server holds another view now: follow it, so the page shows what the next save will write.
      if (result.staleView) router.refresh();
      return result;
    });
  }

  function closeSheet() {
    setOpen(false);
    setUnlock(null);
    setError(null);
  }

  const { widgets } = optimisticLayout;
  const areas = gridAreaVars(widgets.map((widget) => ({ kind: widget.kind, size: widget.size })));

  const headerSlot = useWordmarkHeaderActionsTarget();

  const customizeButton = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line px-3 text-sm font-medium text-fg transition-colors hover:border-accent active:bg-surface-2"
    >
      <SlidersHorizontal aria-hidden="true" size={18} />
      Customize
    </button>
  );

  return (
    <div data-page-width="wide" className="py-4">
      {headerSlot && createPortal(customizeButton, headerSlot)}
      {notes && (
        <div className="@container mb-1">
          <div className="grid grid-cols-1 items-start gap-x-4 @min-[45rem]:grid-cols-2">
            {notes}
          </div>
        </div>
      )}

      <div className="@container">
        {widgets.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              emoji="🧩"
              title={words.emptyTitle}
              hint={DASHBOARD_WIDGET_WORDS.emptyHint}
            />
          </div>
        ) : (
          <div className={DASHBOARD_GRID_CLASSES}>
            {widgets.map((widget, i) => (
              <div
                key={widget.uid}
                style={areas[i] as React.CSSProperties}
                className={DASHBOARD_CELL_CLASSES}
              >
                {tiles[widget.uid] ?? <SkeletonBlock className="h-full w-full" />}
              </div>
            ))}
          </div>
        )}
      </div>

      {open && !staleView && customizeGate === "noPin" && (
        <TabletPinSheet prompt={TABLET_PERMISSIONS_WORDS.customizePinPrompt} purpose="customize" notSet onUnlocked={() => {}} onClose={closeSheet} />
      )}
      {open && !staleView && customizeGate !== "noPin" && askForPin && (
        <TabletPinSheet
          prompt={TABLET_PERMISSIONS_WORDS.customizePinPrompt}
          purpose="customize"
          onUnlocked={(pin) => {
            // A refusal from before the pad must not show under the list now the right PIN is in.
            setError(null);
            setUnlock({ pin, count: screensaverCount });
          }}
          onClose={closeSheet}
        />
      )}
      {open && !staleView && customizeGate !== "noPin" && !askForPin && (
        <DashboardCustomizeSheet
          layout={optimisticLayout}
          pickable={pickable}
          addableKinds={addableKinds}
          listChoices={listChoices}
          words={words}
          error={error}
          onAdd={(kind, size, style) => change(addWidget(optimisticLayout, kind, size, style))}
          onRemove={(uid) => change(removeWidget(optimisticLayout, uid))}
          onLook={(uid, size, style) => change(setWidgetLook(optimisticLayout, uid, size, style))}
          onReorder={(uids) => change(reorderWidgets(optimisticLayout, uids))}
          onPicks={(uid, ids) => change(setWidgetItems(optimisticLayout, uid, ids))}
          onOptions={(uid, patch) => change(setWidgetOptions(optimisticLayout, uid, patch))}
          onReset={() => change(defaultLayout)}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}

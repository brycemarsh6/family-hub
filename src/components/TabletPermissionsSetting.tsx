"use client";

import { useOptimistic, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { SetPinSheet } from "./SetPinSheet";
import { TabletPinSheet } from "./TabletPinSheet";
import { ToggleSwitch } from "./ToggleSwitch";
import { saveTabletCustomizeNeedsPin } from "@/app/actions/tabletSettings";
import type { Gate } from "@/lib/rewardGates";
import { pinRejected } from "@/lib/rewards/pinPolicy";
import { PIN_CHANGE_LABEL, PIN_IS_SET, PIN_SAVED, PIN_SET_LABEL } from "@/lib/rewardVocabulary";
import { useScreensaverCount } from "@/lib/screensaverSignal";
import { TABLET_PERMISSIONS_WORDS as WORDS } from "@/lib/tabletPermissions";
import { unlockedPin, type TabletUnlock } from "@/lib/tabletUnlock";
import { useOptimisticRun } from "@/lib/useOptimisticRun";

const BUTTON = "flex min-h-12 items-center justify-center rounded-xl border border-line bg-surface px-4 text-base font-medium transition-colors active:bg-surface-2";

/**
 * The "Permissions" section at the bottom of /settings/wall-tablet (mission
 * 113): the "Ask for a parent PIN to customize" switch. `gate` comes from
 * `tabletPermissionsGate` (the page decides, never this file): `open` shows the
 * switch, `pin` (the tablet) shows a Locked row until the right PIN opens a
 * TabletPinSheet. The PIN is held in memory with the screensaver count it was
 * typed at, so leaving the page or the screensaver coming on forgets it, and is
 * sent with each save; a refusal about the PIN puts the page back to Locked. With
 * no PIN set the switch is greyed (it may still be turned off): a parent's phone
 * (`canSetPin`) gets Set PIN, the tablet only the hint. Once a PIN exists a
 * parent's phone also gets Change PIN. Both open SetPinSheet and refresh the
 * page, which has to learn the PIN is set.
 */
export function TabletPermissionsSetting({
  customizeNeedsPin,
  pinSet,
  gate,
  canSetPin,
}: {
  customizeNeedsPin: boolean;
  pinSet: boolean;
  gate: Gate;
  canSetPin: boolean;
}) {
  const router = useRouter();
  const [optimisticOn, setOptimisticOn] = useOptimistic(customizeNeedsPin);
  const { run, error, setError } = useOptimisticRun<boolean>(setOptimisticOn);
  const [unlock, setUnlock] = useState<TabletUnlock | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [pinSheetOpen, setPinSheetOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  // A held unlock is good only while the screensaver has not come on since (derived here, never cleared in an effect).
  const count = useScreensaverCount();
  const heldPin = unlockedPin(unlock, count);
  const locked = gate === "pin" && heldPin === null;

  function toggle(next: boolean) {
    setSaved(false);
    run(next, async () => {
      const result = await saveTabletCustomizeNeedsPin(next, heldPin ?? undefined);
      // The server did not accept the PIN: forget it (the page goes back to Locked) and let the error show.
      if ("pin" in result && pinRejected(result.pin)) setUnlock(null);
      return result;
    });
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{WORDS.section}</h2>

      <div className="mt-3 rounded-xl border border-line bg-surface p-4">
        {locked ? (
          <div className="flex items-center gap-3">
            <Lock aria-hidden="true" size={22} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <div className="text-base font-medium">{WORDS.lockedTitle}</div>
              <p className="text-sm text-muted">{WORDS.lockedSub}</p>
            </div>
            <button type="button" onClick={() => setUnlockOpen(true)} className="flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-accent px-4 text-base font-semibold text-accent-fg transition-opacity active:opacity-80">
              {WORDS.unlockLabel}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-3 text-base">
                <Lock aria-hidden="true" size={22} className="shrink-0 text-muted" />
                {WORDS.customizeLabel}
              </span>
              <ToggleSwitch checked={optimisticOn} onChange={toggle} label={WORDS.customizeLabel} disabled={!pinSet && !optimisticOn} />
            </div>
            <p className="pl-[2.125rem] text-sm text-muted">{optimisticOn ? WORDS.customizeOn : WORDS.customizeOff}</p>
            {!pinSet && (
              <div className="mt-3">
                <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
                  {canSetPin ? WORDS.noPinHint : WORDS.noPinHintTablet}
                </p>
                {canSetPin && (
                  <button
                    type="button"
                    onClick={() => {
                      setSaved(false);
                      setPinSheetOpen(true);
                    }}
                    className={`${BUTTON} mt-3`}
                  >
                    {PIN_SET_LABEL}
                  </button>
                )}
              </div>
            )}
            {pinSet && canSetPin && (
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-base font-semibold">{PIN_IS_SET}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSaved(false);
                    setPinSheetOpen(true);
                  }}
                  className={BUTTON}
                >
                  {PIN_CHANGE_LABEL}
                </button>
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm text-warn">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="mt-2 text-sm text-muted">
            {PIN_SAVED}
          </p>
        )}
      </div>

      {unlockOpen && (
        <TabletPinSheet
          prompt={WORDS.permissionsPinPrompt}
          purpose="permissions"
          onUnlocked={(pin) => {
            setError(null);
            setUnlock({ pin, count });
            setUnlockOpen(false);
          }}
          onClose={() => setUnlockOpen(false)}
        />
      )}
      {pinSheetOpen && (
        <SetPinSheet
          onClose={() => setPinSheetOpen(false)}
          onSaved={() => {
            setPinSheetOpen(false);
            setSaved(true);
            // setRewardPin revalidates /settings, not this page, so ask for fresh data (it holds pinSet).
            router.refresh();
          }}
        />
      )}
    </section>
  );
}

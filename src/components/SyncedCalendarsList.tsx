"use client";

import { LinkedAccountCard } from "@/components/LinkedAccountCard";
import { EmptyState } from "@/components/EmptyState";
import { SyncNowButton } from "@/components/SyncNowButton";
import { startGoogleLink } from "@/app/actions/linkedCalendars";
import { useState } from "react";
import { GoogleLinkGuideSheet } from "@/components/GoogleLinkGuideSheet";
import { useOptimisticRun } from "@/lib/useOptimisticRun";
import { SYNCED_CALENDARS_EXTRA_WORDS, SYNCED_CALENDARS_WORDS } from "@/lib/calendarSyncVocabulary";
import { GUIDE_WORDS, shouldAutoOpenGuide } from "@/lib/googleLinkGuide";
import type { SyncedAccountRow } from "@/lib/linkedCalendarsRead";

/**
 * The Synced calendars page body: one card per linked account, then the
 * "Link a Google account" button. Linking is a full-page trip to Google, so
 * the button waits for the server's URL and then leaves; it isn't optimistic.
 * When Google sync isn't set up on the server, the button is replaced by a
 * plain line saying so.
 */
export function SyncedCalendarsList({
  accounts,
  viewerId,
  configured,
  address,
}: {
  accounts: SyncedAccountRow[];
  viewerId: string;
  configured: boolean;
  /** This copy's web address, as the guide names it in Google's warning. */
  address: string;
}) {
  const [guideOpen, setGuideOpen] = useState(false);
  const link = useOptimisticRun<never>(() => {});
  // The button shows only when Google is set up and some "Both ways" calendar sits on an account that still
  // works (the pull skips the rest); its time is the newest good pull of those.
  const twoWay = accounts
    .filter((account) => account.status === "ok")
    .flatMap((account) => account.calendars)
    .filter((calendar) => calendar.direction === "twoWay");
  const lastSyncedAt = twoWay.reduce<Date | null>(
    (newest, calendar) =>
      calendar.lastPulledOkAt && (!newest || calendar.lastPulledOkAt > newest) ? calendar.lastPulledOkAt : newest,
    null,
  );

  function startLink() {
    link.run(null, async () => {
      const result = await startGoogleLink();
      if ("error" in result) return result;
      window.location.href = result.url;
      return {};
    });
  }

  // Until this person has linked an account of their own, the button opens the guide first.
  function handleLinkTap() {
    if (shouldAutoOpenGuide(accounts, viewerId)) setGuideOpen(true);
    else startLink();
  }

  return (
    <div className="mt-4">
      {/* On top (Bryce, 2026-11-12: "Move it"), grey so "Link a Google account" stays the page's one accent button. */}
      {configured && twoWay.length > 0 && <SyncNowButton lastSyncedAt={lastSyncedAt} />}

      {accounts.length === 0 ? (
        <EmptyState
          emoji="📅"
          title={SYNCED_CALENDARS_EXTRA_WORDS.emptyTitle}
          hint={SYNCED_CALENDARS_EXTRA_WORDS.emptyHint}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {accounts.map((account) => (
            <LinkedAccountCard key={account.id} account={account} viewerId={viewerId} />
          ))}
        </div>
      )}

      {configured ? (
        <button
          type="button"
          onClick={handleLinkTap}
          disabled={link.pending}
          className="mt-4 min-h-12 w-full rounded-xl bg-accent text-base font-semibold text-accent-fg transition-opacity active:opacity-80 disabled:opacity-50"
        >
          {SYNCED_CALENDARS_WORDS.linkButton}
        </button>
      ) : (
        <p className="mt-4 text-sm text-muted">{SYNCED_CALENDARS_WORDS.notConfigured}</p>
      )}
      {configured && (
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="mt-1 flex min-h-11 w-full items-center justify-center text-base font-semibold text-accent"
        >
          {GUIDE_WORDS.howLinkingWorks}
        </button>
      )}
      {link.error && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {link.error}
        </p>
      )}

      {accounts.length > 0 && (
        <p className="mt-3 text-sm text-muted">{SYNCED_CALENDARS_EXTRA_WORDS.syncHowItWorks}</p>
      )}
      <p className="mt-3 text-sm text-muted">{SYNCED_CALENDARS_EXTRA_WORDS.ownerOnlyNote}</p>

      {guideOpen && (
        <GoogleLinkGuideSheet
          address={address}
          onClose={() => setGuideOpen(false)}
          onGoToGoogle={startLink}
          pending={link.pending}
          error={link.error}
        />
      )}
    </div>
  );
}

import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { allowanceCents, loadAiMonthSummary } from "@/lib/aiMeter";
import { isOwnerCopy } from "@/lib/copyConfig";
import { HOUSEHOLD_TIME_ZONE, MANAGER_ROLES } from "@/lib/constants";
import { db } from "@/lib/db";
import { familyName } from "@/lib/feedbackForward";
import { loadHouseholdPersonInfos } from "@/lib/householdPeople";
import { savedFamilyName, setupFinishedAt } from "@/lib/householdSettingsRead";
import { countActiveLinkedCalendars } from "@/lib/linkedCalendarsRead";
import { newestSuccessfulSignIns } from "@/lib/loginRateLimit";
import { PERSON_SELECT, toPersonInfo } from "@/lib/personInfo";
import {
  buildAccountsAnswer,
  activeThenTurnedOff,
  buildStatusAnswer,
  microUsdToCents,
  shortVersion,
  type AccountAdult,
  type AccountsAnswer,
  type StatusAnswer,
} from "./answers";
import { dayInZone, pruneStamps, rateLimited, refusalStatus, usableSupportKey } from "./rules";

// The read-only support door (owner console PR A): what Bryce's copy asks of a
// relative's copy. Accounts only, never family data. This file is the only
// reader of OWNER_SUPPORT_KEY, the only key check, the only rate counter, and
// home of the one gate both routes call first. Rules: docs/structure/owner-support.md.
// Env is read at call time. The key and the header are never logged.

/** Stamps of requests that passed the key check, per running server instance. */
let stamps: number[] = [];

/** Constant-time check of "Bearer <key>" against the configured key. */
function supportKeyMatches(key: string, header: string | null): boolean {
  if (!header) return false;
  const a = createHash("sha256").update(header).digest();
  const b = createHash("sha256").update(`Bearer ${key}`).digest();
  return timingSafeEqual(a, b);
}

/**
 * The first step of both routes: a Response to send, or null to go on. Does no
 * database work. The order lives in refusalStatus (rules.ts); only a request
 * that passed the key check is counted toward the rate limit.
 */
export function supportDoorGate(request: Request): Response | null {
  const key = usableSupportKey(process.env.OWNER_SUPPORT_KEY);
  const ownerCopy = isOwnerCopy();
  const keyUsable = key !== null;
  const keyMatches = !ownerCopy && key !== null && supportKeyMatches(key, request.headers.get("authorization"));

  let limited = false;
  if (!ownerCopy && keyMatches) {
    const now = Date.now();
    stamps = pruneStamps(stamps, now);
    limited = rateLimited(stamps, now);
    if (!limited) stamps.push(now);
  }

  const status = refusalStatus({ ownerCopy, keyUsable, keyMatches, limited });
  return status === null ? null : new Response(null, { status });
}

export async function loadStatusAnswer(now: Date = new Date()): Promise<StatusAnswer> {
  const [saved, finishedAt, signIns, ai, calendars, family] = await Promise.all([
    savedFamilyName(),
    setupFinishedAt(),
    newestSuccessfulSignIns(),
    loadAiMonthSummary(now),
    countActiveLinkedCalendars(),
    loadHouseholdPersonInfos(),
  ]);
  return buildStatusAnswer({
    familyName: familyName(saved ?? process.env.FAMILY_NAME),
    version: shortVersion(process.env.VERCEL_GIT_COMMIT_SHA),
    setupFinished: finishedAt !== null,
    setupFinishedDay: dayInZone(finishedAt, HOUSEHOLD_TIME_ZONE),
    lastSignInDay: dayInZone(signIns.overall, HOUSEHOLD_TIME_ZONE),
    ai: { spentCents: microUsdToCents(ai.usedMicroUsd), allowanceCents: allowanceCents() },
    googleCalendarsLinked: calendars,
    adults: family.filter((person) => MANAGER_ROLES.includes(person.role)).length,
    kids: family.filter((person) => person.role === "kid").length,
  });
}

/** Active adults in the household order, then turned-off adults (oldest first), and the active kids as a count. */
export async function loadAccountsAnswer(): Promise<AccountsAnswer> {
  const [signIns, family, turnedOffRows] = await Promise.all([
    newestSuccessfulSignIns(),
    loadHouseholdPersonInfos(),
    db.user.findMany({
      where: { role: { in: [...MANAGER_ROLES] }, deactivatedAt: { not: null } },
      orderBy: { createdAt: "asc" },
      select: PERSON_SELECT,
    }),
  ]);
  const active = family.filter((person) => MANAGER_ROLES.includes(person.role));
  const turnedOff = turnedOffRows.map(toPersonInfo);
  const adults: AccountAdult[] = activeThenTurnedOff(active, turnedOff).map((person) => ({
    name: person.displayName,
    role: person.role as "admin" | "parent",
    hasPassword: person.hasAccount,
    turnedOff: person.deactivatedAt !== null,
    lastSignInDay: dayInZone(signIns.byUser.get(person.id) ?? null, HOUSEHOLD_TIME_ZONE),
  }));
  const kids = family.filter((person) => person.role === "kid").length;
  return buildAccountsAnswer({ adults, kids });
}

import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { allowanceCents, loadAiMonthSummary } from "@/lib/aiMeter";
import { isOwnerCopy } from "@/lib/copyConfig";
import { HOUSEHOLD_TIME_ZONE } from "@/lib/constants";
import { db } from "@/lib/db";
import { familyName } from "@/lib/feedbackForward";
import { savedFamilyName, setupFinishedAt } from "@/lib/householdSettingsRead";
import { countActiveLinkedCalendars } from "@/lib/linkedCalendarsRead";
import { newestSuccessfulSignIns } from "@/lib/loginRateLimit";
import {
  buildAccountsAnswer,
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

type PersonRow = {
  id: string;
  displayName: string;
  role: string;
  hasPassword: boolean;
  turnedOff: boolean;
};

/** Adults and kids (never the Tablet), with the password hash turned into a yes or no right here. */
async function loadPeople(): Promise<PersonRow[]> {
  const rows = await db.user.findMany({
    where: { role: { in: ["admin", "parent", "kid"] } },
    orderBy: { createdAt: "asc" },
    select: { id: true, displayName: true, role: true, passwordHash: true, deactivatedAt: true },
  });
  return rows.map((row) => ({
    id: row.id,
    displayName: row.displayName,
    role: row.role,
    hasPassword: row.passwordHash !== null && row.passwordHash !== "",
    turnedOff: row.deactivatedAt !== null,
  }));
}

export async function loadStatusAnswer(now: Date = new Date()): Promise<StatusAnswer> {
  const [saved, finishedAt, signIns, ai, calendars, people] = await Promise.all([
    savedFamilyName(),
    setupFinishedAt(),
    newestSuccessfulSignIns(),
    loadAiMonthSummary(now),
    countActiveLinkedCalendars(),
    loadPeople(),
  ]);
  const active = people.filter((person) => !person.turnedOff);
  return buildStatusAnswer({
    familyName: familyName(saved ?? process.env.FAMILY_NAME),
    version: shortVersion(process.env.VERCEL_GIT_COMMIT_SHA),
    setupFinished: finishedAt !== null,
    setupFinishedDay: dayInZone(finishedAt, HOUSEHOLD_TIME_ZONE),
    lastSignInDay: dayInZone(signIns.overall, HOUSEHOLD_TIME_ZONE),
    ai: { spentCents: microUsdToCents(ai.usedMicroUsd), allowanceCents: allowanceCents() },
    googleCalendarsLinked: calendars,
    adults: active.filter((person) => person.role !== "kid").length,
    kids: active.filter((person) => person.role === "kid").length,
  });
}

export async function loadAccountsAnswer(): Promise<AccountsAnswer> {
  const [signIns, people] = await Promise.all([newestSuccessfulSignIns(), loadPeople()]);
  const adults: AccountAdult[] = people
    .filter((person) => person.role === "admin" || person.role === "parent")
    .map((person) => ({
      name: person.displayName,
      role: person.role as "admin" | "parent",
      hasPassword: person.hasPassword,
      turnedOff: person.turnedOff,
      lastSignInDay: dayInZone(signIns.byUser.get(person.id) ?? null, HOUSEHOLD_TIME_ZONE),
    }));
  const kids = people.filter((person) => person.role === "kid" && !person.turnedOff).length;
  return buildAccountsAnswer({ adults, kids });
}

// The two answers the support door gives, and nothing else. Each builder copies
// fields one by one into a fresh object and never spreads its input, so a
// field added to a row later cannot slip into an answer. The allowed lists
// below are what answers.test.ts pins the output to.

import { MICRO_USD_PER_CENT } from "../aiMeterPolicy";

export const STATUS_FIELDS = [
  "familyName",
  "version",
  "setupFinished",
  "setupFinishedDay",
  "lastSignInDay",
  "ai",
  "googleCalendarsLinked",
  "adults",
  "kids",
] as const;
export const STATUS_AI_FIELDS = ["spentCents", "allowanceCents"] as const;
export const ACCOUNTS_FIELDS = ["adults", "kids"] as const;
export const ACCOUNT_ADULT_FIELDS = ["name", "role", "hasPassword", "turnedOff", "lastSignInDay"] as const;

export type StatusAnswer = {
  familyName: string;
  version: string | null;
  setupFinished: boolean;
  setupFinishedDay: string | null;
  lastSignInDay: string | null;
  ai: { spentCents: number; allowanceCents: number };
  googleCalendarsLinked: number;
  adults: number;
  kids: number;
};

export type AccountAdult = {
  name: string;
  role: "admin" | "parent";
  hasPassword: boolean;
  turnedOff: boolean;
  lastSignInDay: string | null;
};

export type AccountsAnswer = { adults: AccountAdult[]; kids: number };

/** The adults as listed: the active ones in the order given, then the turned-off ones in theirs. */
export function activeThenTurnedOff<T>(active: readonly T[], turnedOff: readonly T[]): T[] {
  return [...active, ...turnedOff];
}

/** The first 7 characters of the deployed commit, or null. */
export function shortVersion(sha: string | undefined): string | null {
  const text = sha?.trim() ?? "";
  return text ? text.slice(0, 7) : null;
}

/** Micro-dollars as whole cents, rounded. */
export function microUsdToCents(micro: number): number {
  return Math.round(micro / MICRO_USD_PER_CENT);
}

export function buildStatusAnswer(input: StatusAnswer): StatusAnswer {
  return {
    familyName: input.familyName,
    version: input.version,
    setupFinished: input.setupFinished,
    setupFinishedDay: input.setupFinishedDay,
    lastSignInDay: input.lastSignInDay,
    ai: { spentCents: input.ai.spentCents, allowanceCents: input.ai.allowanceCents },
    googleCalendarsLinked: input.googleCalendarsLinked,
    adults: input.adults,
    kids: input.kids,
  };
}

export function buildAccountsAnswer(input: AccountsAnswer): AccountsAnswer {
  return {
    adults: input.adults.map((adult) => ({
      name: adult.name,
      role: adult.role,
      hasPassword: adult.hasPassword,
      turnedOff: adult.turnedOff,
      lastSignInDay: adult.lastSignInDay,
    })),
    kids: input.kids,
  };
}

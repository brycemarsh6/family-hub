/**
 * Words and tiny rules for the "Linking Google, step by step" sheet on
 * Settings, Synced calendars (family copies PR 8, mission 93). Pure: no React,
 * no Prisma. The wording is Bryce's, signed off in the mock.
 */

export const GUIDE_STEP_COUNT = 4;

export const GUIDE_WORDS = {
  introTitle: "Linking Google, step by step",
  introBody:
    "Google will show you three screens. One of them looks like a warning. That's expected, and this guide shows you what to tap.",
  introTime: "It takes about a minute.",
  showMe: "Show me how",
  skip: "I've done this, go to Google",
  back: "Back",
  next: "Next",
  goToGoogle: "Go to Google",
  howLinkingWorks: "How linking works",
  closeLabel: "Close",
  /** The small label at the top of each drawn Google screen. */
  frameLabel: "Google",
} as const;

/** "Step 1 of 4" for the zero-based step index. */
export function guideStepOf(step: number): string {
  return `Step ${step + 1} of ${GUIDE_STEP_COUNT}`;
}

/** `action`, when present, is the bold "what to tap" line under the body (the mock's step 2). */
export type GuideStepWords = { title: string; body: string; action?: string };

export function guideStepWords(address: string): GuideStepWords[] {
  return [
    {
      title: "Pick your Google account",
      body: "Choose the account whose calendar you use every day, usually the one on your phone. A personal Gmail works best: some work accounts block apps like this.",
    },
    {
      title: "Google says it hasn't checked Marshee",
      body: `That's expected. Marshee is your family's private app, not one in an app store, so Google has never reviewed it. "Unsafe" is the word Google uses for any app it hasn't reviewed. Your calendar only goes to your family's Marshee.`,
      action: `Tap Advanced, then Go to ${address} (unsafe).`,
    },
    {
      title: "Tick every box",
      body: "Google asks what Marshee may see. Make sure every box is ticked, then tap Continue. If a box is empty, Marshee can't see your calendars.",
    },
    {
      title: "Choose how each calendar syncs",
      body: "Google sends you back here. Every calendar starts as Not synced. Tap one and pick Both ways to see its events in Marshee, or Marshee to Google only.",
    },
  ];
}

/** The words drawn inside the pictures (placeholder people only). */
export function guidePictureWords(address: string) {
  return {
    chooseAccount: "Choose an account",
    accountName: "Jane Smith",
    accountEmail: "jane@example.com",
    workName: "Jane (work)",
    workEmail: "jane@work.example",
    another: "Use another account",
    tap: "Tap",
    tapContinue: "Tap Continue",
    warnTitle: "Google hasn't verified this app",
    warnBody: "The app is asking for access to your Google Account...",
    advanced: "Advanced",
    backToSafety: "Back to safety",
    goUnsafe: `Go to ${address} (unsafe)`,
    wantsAccess: `${address} wants access to your Google Account`,
    boxCalendars: "See the list of your calendars",
    boxEvents: "See, add, change and delete events on calendars you own",
    continueLabel: "Continue",
    notSynced: "Not synced",
    calendarOne: "Jane",
    calendarTwo: "Family",
  };
}

/** What step 2 and 3 call this copy: its Host header without a port, lowercased. */
export function guideAddress(host: string | null): string {
  const trimmed = (host ?? "").trim().toLowerCase();
  if (!trimmed) return "Marshee";
  // An IPv6 literal like [::1]:3000 keeps its brackets; otherwise drop ":port".
  const withoutPort = trimmed.startsWith("[") ? trimmed.replace(/\]:\d+$/, "]") : trimmed.replace(/:\d+$/, "");
  return withoutPort || "Marshee";
}

/** The guide opens by itself until this person has linked an account of their own. */
export function shouldAutoOpenGuide(accounts: { userId: string }[], viewerId: string): boolean {
  return !accounts.some((account) => account.userId === viewerId);
}

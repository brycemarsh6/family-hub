import { NextResponse, type NextRequest } from "next/server";
import { decrypt, COOKIE_NAME } from "@/lib/session";

// Bounces signed-out visitors to the login page before a protected page ever
// renders. In Next 16 this file is called `proxy.ts` — it was `middleware.ts`
// in earlier versions, so older tutorials will name it differently.
//
// IMPORTANT: this is NOT what secures the data. It's an optimistic check for
// the sake of the experience — it reads the cookie and nothing else. The real
// protection is getVerifiedSession() inside every Server Action (see
// src/lib/dal.ts), because a Server Action is a public POST endpoint that can
// be called directly without ever loading a page. The Next.js auth guide is
// blunt about it: proxy "should not be your only line of defense".
//
// Deliberately inverted from the shape the docs use. Their example lists the
// PROTECTED routes; this lists the PUBLIC ones and protects everything else.
// With an allowlist of protected routes, every new page added later is public
// until someone remembers to list it — a page gets forgotten and quietly
// leaks. This way forgetting means a page is locked, which is the failure you
// notice immediately instead of the one you never find out about.

// "Public" here means "not gated by the family-password cookie" — NOT
// "unauthenticated". /api/voice is in this list because Alexa and Siri have no
// way to sign in and hold a session cookie; it authenticates itself with a
// separate shared token, checked as the first thing it does (see
// src/app/api/voice/route.ts). Without this entry the proxy would bounce every
// voice request to /login and the endpoint could never run.
//
// /api/alexa is the same story with a stronger gate: Amazon's own request
// signature, timestamp, and skill-ID checks (src/app/api/alexa/route.ts) —
// strictly stronger than /api/voice's shared token, since it can't be copied
// out of a screenshot the way that token once nearly was. It doesn't check
// x-voice-token at all; the signature is the real gate, run before anything
// is parsed or written.
//
// /api/cron/briefing, /api/cron/calendar-pull and /api/cron/api-announce are Vercel's cron calling in
// with no session cookie. Each route's own CRON_SECRET bearer check, its very
// first step, is the gate; proxy is only UX.
//
// /api/google/callback is Google sending the browser back after a person links
// a calendar. It is public only so the proxy does not bounce it to /login
// first; the route checks the signed-in manager and the one-time state cookie
// itself, and sends everything else to /settings/calendars?error=.
//
// /api/feedback-inbox is a relative's copy sending feedback to Bryce's copy
// with no session cookie. The route's own isOwnerCopy and FEEDBACK_INBOX_KEY
// bearer checks, its first steps, are the gate; proxy is only UX. Exact match.
//
// /api/owner/v1/status and /api/owner/v1/accounts are Bryce's copy asking a
// relative's copy how its accounts are doing, with no session cookie. Each
// route's own gate (supportDoorGate, src/lib/ownerSupport/door.ts: owner-copy
// and OWNER_SUPPORT_KEY check, bearer check, rate limit), its first step, is
// the gate; proxy is only UX. Two exact matches, never a prefix.
//
// /privacy is the public privacy policy page Google's consent screen links to.
// Static text, no data; an exact match so nothing else opens with it.
//
// /setup is a relative's first visit to their new copy, before any account
// exists. The page 404s unless setup is open (not Bryce's copy, a setup code
// is configured, no user yet), the code rides after the `#` so it never
// reaches the server's logs, and each action rechecks all of that itself;
// proxy is only UX. Exact match.
const PUBLIC_ROUTES = ["/login", "/privacy", "/setup", "/api/voice", "/api/alexa", "/api/cron/briefing", "/api/cron/calendar-pull", "/api/cron/api-announce", "/api/google/callback", "/api/feedback-inbox", "/api/owner/v1/status", "/api/owner/v1/accounts"];

// Shared recipes and cookbooks are the cases that can't be an exact match:
// the URL carries a per-item token (/share/recipe/<token>,
// /share/cookbook/<token>), so the path is different every time. Same
// principle as /api/voice — the route is reachable without a session cookie
// because the people it's for don't have one, and the token itself is the
// gate (256 bits of crypto randomness; see shareRecipe in
// src/app/actions/recipes.ts and shareCookbook in
// src/app/actions/cookbooks.ts). An unknown or revoked token 404s at the
// page.
//
// Deliberately specific prefixes rather than a broad startsWith("/share"):
// each entry opens exactly one sharing subtree and nothing else, so a
// future /share/... route isn't silently public the moment someone adds it.
// This isn't hypothetical caution — the R4 proxy-misconfiguration drill
// measured it: with the sloppy "/share" prefix, /shareX/recipe/abc and
// /share-secrets both bypassed the login gate entirely.
//
// "/api/assistant/v1/" is the one prefix that isn't a token-in-the-path case:
// it is a versioned API subtree for Bryce's bot, which has no session cookie.
// A prefix is right here because every handler under it is built from the same
// assistantRoute wrapper (src/lib/assistant/assistantRoute.ts), whose first steps are
// the owner-copy check, the env-hash switch and the bearer check — that wrapper is the gate, proxy
// is only UX. The trailing slash matters for the same R4 reason: without it,
// "/api/assistantX/..." would bypass the login gate. A /v2/ subtree must be
// added deliberately, not inherited.
const PUBLIC_ROUTE_PREFIXES = [
  "/share/recipe/",
  "/share/cookbook/",
  "/api/assistant/v1/",
];

export default async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (PUBLIC_ROUTES.includes(path)) {
    return NextResponse.next();
  }

  if (PUBLIC_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return NextResponse.next();
  }

  // Only reads and verifies the signed cookie — no database call. Proxy runs
  // on every request including prefetches, so anything heavier here would
  // slow the whole app down.
  const session = await decrypt(request.cookies.get(COOKIE_NAME)?.value);

  if (!session?.userId) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  // Skips Next's build output and any static asset, so the login page keeps
  // its styling and the home-screen icons still load for someone who isn't
  // signed in. Without the image exclusions, a phone adding this to its home
  // screen would be redirected while fetching the icon and get nothing.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};

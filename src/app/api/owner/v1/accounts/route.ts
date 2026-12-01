import { loadAccountsAnswer, supportDoorGate } from "@/lib/ownerSupport/door";

// The read-only support door (owner console PR A). Gate first, then one
// loader; the gate answers 404, 401 or 429 before any database work.
// GET only. Rules: docs/structure/owner-support.md.

const empty = (status: number) => new Response(null, { status });

export async function GET(request: Request) {
  const refused = supportDoorGate(request);
  if (refused) return refused;

  try {
    return Response.json(await loadAccountsAnswer(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return empty(500);
  }
}

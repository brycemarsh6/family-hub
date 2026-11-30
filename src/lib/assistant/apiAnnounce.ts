// Pure rules for telling Winnie which Assistant API endpoints are new or gone.
// No database, clock or env here: the cron route does the reading and sending.
// Words are Bryce's, approved 2026-11-30 (mission 104).

export const API_UPDATED_EVENT_TYPE = "api.updated";

const OPENAPI_PATH = "/api/assistant/v1/openapi.json";

/** "METHOD /path" for each registry row, registry order, later duplicates dropped. */
export function endpointList(ops: readonly { method: string; path: string }[]): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const op of ops) {
    const line = `${op.method} ${op.path}`;
    if (seen.has(line)) continue;
    seen.add(line);
    list.push(line);
  }
  return list;
}

/** What was added (in `current` order) and removed (in `previous` order). Order itself is ignored. */
export function diffEndpoints(
  previous: readonly string[],
  current: readonly string[],
): { added: string[]; removed: string[] } {
  const before = new Set(previous);
  const now = new Set(current);
  return {
    added: current.filter((line) => !before.has(line)),
    removed: previous.filter((line) => !now.has(line)),
  };
}

/** The event's title and body, or null when nothing changed. */
export function buildApiAnnouncement(diff: {
  added: readonly string[];
  removed: readonly string[];
}): { title: string; body: string } | null {
  const { added, removed } = diff;
  if (added.length === 0 && removed.length === 0) return null;

  const hasNew = added.length > 0;
  const title = hasNew ? "Marshee has new things you can do" : "Some Marshee calls were removed";
  const lines = [
    hasNew
      ? `Re-read ${OPENAPI_PATH} before you use these.`
      : `Re-read ${OPENAPI_PATH}.`,
  ];
  if (hasNew) {
    lines.push(`New (${added.length}):`, ...added);
  }
  if (removed.length > 0) {
    const them = removed.length === 1 ? "it" : "them";
    lines.push(`No longer available (${removed.length}), stop using ${them}:`, ...removed);
  }
  return { title, body: lines.join("\n") };
}

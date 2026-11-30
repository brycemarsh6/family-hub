// The "Back to Weekly Planning" link on the Calendar page (mission 103, C3).
// Weekly Planning opens `/calendar?date=...&back=<path>`; this decides whether
// `<path>` is safe to link to. The value comes from the URL, so anyone can type
// anything: only a relative path to the planning session, with at most a
// `week` and a `topic`, is ever accepted. Pure, so it runs on the server (the
// page reads it) and in the browser (paging keeps it in the URL).

export const CALENDAR_BACK_LABEL = "Back to Weekly Planning";

export const SESSION_PATH = "/weekly-planning/session";
const WEEK_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TOPIC_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * The safe href for a `back` value, or `null` when there is none or it is not
 * exactly the planning session path. Rebuilt from the checked parts, so the
 * returned string is never the raw input. Anything percent-encoded, with a
 * backslash, a fragment, spaces or control characters, or with a repeated or
 * unknown query key is refused.
 */
export function calendarBackHref(raw: string | string[] | null | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string" || value.length > 200) return null;
  if (!value.startsWith(SESSION_PATH)) return null;
  const rest = value.slice(SESSION_PATH.length);
  if (rest === "") return SESSION_PATH;
  if (!rest.startsWith("?")) return null;
  if (!/^[A-Za-z0-9_\-=&?]*$/.test(rest)) return null;
  const params = new URLSearchParams();
  for (const pair of rest.slice(1).split("&")) {
    const [key, val, ...extra] = pair.split("=");
    if (extra.length > 0 || val === undefined) return null;
    if (params.has(key)) return null;
    if (key === "week" && WEEK_PATTERN.test(val)) params.set(key, val);
    else if (key === "topic" && TOPIC_PATTERN.test(val)) params.set(key, val);
    else return null;
  }
  const query = params.toString();
  return query === "" ? SESSION_PATH : `${SESSION_PATH}?${query}`;
}

/** `search` with the validated back link carried along, so paging keeps it. */
export function withCalendarBack(search: string, raw: string | null): string {
  const href = calendarBackHref(raw);
  return href === null ? search : `${search}&back=${encodeURIComponent(href)}`;
}

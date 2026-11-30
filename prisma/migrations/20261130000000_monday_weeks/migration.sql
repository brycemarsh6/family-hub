-- Monday weeks (mission 99). Marshee counts and plans every week Monday to
-- Sunday now (src/lib/householdDate.ts `startOfTrackingWeek`). Two columns
-- stored a week as its SUNDAY, so they are re-keyed to the Monday week that
-- holds the same days. This is a data move, not DDL: no column, type, index
-- or constraint changes, and nothing is deleted. It never touches "User".
--
-- Both columns are TIMESTAMP(3) WITHOUT TIME ZONE holding UTC midnight, so
-- EXTRACT(DOW ...) (0 = Sunday) and `+ INTERVAL 'n days'` are exact calendar
-- arithmetic here: no DST, no zone conversion.
--
-- 1. "Habit"."anchorWeek" (every-other-week habits). A Sunday S becomes the
--    Monday after it (S + 1 day). Monday to Saturday keep exactly the same
--    on and off weeks; the Sunday itself now belongs to the week before, so
--    it flips (decided by Bryce, pick 1).
--
-- 2. "ChoreWeekOverride"."weekStart" (one-week chore changes), keyed to a
--    Sunday S. By the day the turn is taken FROM ("fromWeekday", 0 = Sunday):
--      fromWeekday 1 to 6 -> S + 1 day (the Monday week that holds that day)
--      fromWeekday 0      -> S - 6 days (that Sunday ends the previous
--                            Monday week)
--    "toWeekday" is unchanged: a move to Sunday now means the new week's
--    Sunday (pick 2).
--
-- Why no unique key can collide: every new key is a Monday and every old key
-- is a Sunday, and before this migration no row is keyed to a Monday. Within
-- the move, rows differing in "fromWeekday" stay distinct under
-- ("habitId", "weekStart", "fromWeekday"), and rows with the same
-- "fromWeekday" and different old Sundays map to different Mondays.
--
-- Idempotent: each UPDATE only matches Sunday-keyed rows (DOW = 0), and
-- after it no row is a Sunday, so a second run changes nothing.
--
-- Dry-run SELECTs (run first, on dev; expect to see what will move):
--   SELECT id, "anchorWeek", "anchorWeek" + INTERVAL '1 day' AS new_anchor
--     FROM "Habit" WHERE "anchorWeek" IS NOT NULL
--      AND EXTRACT(DOW FROM "anchorWeek") = 0;
--   SELECT id, "habitId", "weekStart", "fromWeekday",
--          CASE WHEN "fromWeekday" = 0 THEN "weekStart" - INTERVAL '6 days'
--               ELSE "weekStart" + INTERVAL '1 day' END AS new_week_start
--     FROM "ChoreWeekOverride" WHERE EXTRACT(DOW FROM "weekStart") = 0;
-- After applying, both SELECTs must return 0 rows (no Sunday-keyed rows left).

UPDATE "Habit"
SET "anchorWeek" = "anchorWeek" + INTERVAL '1 day'
WHERE "anchorWeek" IS NOT NULL
  AND EXTRACT(DOW FROM "anchorWeek") = 0;

UPDATE "ChoreWeekOverride"
SET "weekStart" = CASE
      WHEN "fromWeekday" = 0 THEN "weekStart" - INTERVAL '6 days'
      ELSE "weekStart" + INTERVAL '1 day'
    END
WHERE EXTRACT(DOW FROM "weekStart") = 0;

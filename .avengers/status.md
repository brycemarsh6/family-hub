# Status, Bryce's checklist and open items

Moved out of CLAUDE.md on 2026-11-08 so the always-loaded file stays short.
Nothing here blocks work. Add a line when something needs Bryce, delete it when
it is done. The pre-cleanup text is in
`docs/history/claude-md-archive-2026-11-08.md`.

**Bryce's checklist (never blocks work):**
- **Time habits in minutes (mission 127)**, about 5 minutes, on your
  iPhone, once Vercel has deployed it. Habits, Manage, add a habit: Track
  now reads "Checks | Time". Pick Time, then "Count in: Minutes". The
  goal ("Minutes a week", further down under Who) starts at 60 min and
  moves 15 at a time, 15 to 600. Save "Guitar, 120 min". On Today, tap its
  + : the sheet starts on 30 min, − and + move 5, chips 15/30/45/60 min.
  The row then reads like "30 of 120 min this week". Open one of your
  goals, add a plan item linked to the minutes habit, and check its sheet
  reads minutes (the one screen the design check couldn't see). Your old
  hours habits should look exactly as before. Two small things to judge:
  on a phone the "60 min" chip wraps to its own line, and Count in sits
  at the top while the goal it changes is lower down. Say if either
  bothers you and a small fix follows.
- **Goals widgets (Dashboard W5, mission 126)**, about 5 minutes, on your
  iPhone, then the iPad and the wall tablet, once Vercel has deployed it.
  Your Goals tile looks the same (it is now the Medium size of "Goals").
  Customize, Add widget, Goals: add a Small (one goal as a ring: a goal
  with a number shows its percent, one without shows this week's
  check-offs; behind pace turns it butter yellow and says "behind"; tap it
  to open that goal) and a Large (up to 5 goals with bars, "+N more" past
  that; tap a row to open the goal, the header opens Goals). Use Pick on
  the Small to choose which goal it shows. The wall tablet shows every
  goal that isn't private (you said keep it, 2026-12-06). Pick's hint
  still says "The tile shows up to three habits left this week", which
  is only true for Medium: while you test, note what Small and Large
  should say, and a small fix follows. Large rows came out a bit taller than the mock (56px, like Lists
  and Shopping), and a Small goal with no number and no habits this week
  says "No habits" (the longer words got cut off on a phone).
- **Kitchen widgets (Dashboard W4, mission 125)**, about 8 minutes, on
  your iPhone, then the wall tablet, once Vercel has deployed it. On your
  iPhone, the dashboard: "Today's meals" now says Meal plan and "Grocery"
  says Shopping; nothing else moved. Customize, Add widget: add Meal plan
  Small (it names the next meal: Breakfast until 10 AM, Lunch until 2 PM,
  Dinner until 8 PM, then tomorrow's Breakfast), Meal plan Large (try Today,
  then Week: the week runs Monday to Sunday, like the Meal Plan page, not
  Sunday to Saturday as the mock drew), Shopping Large (tap an item: it
  checks off at once and the count drops; tap again to undo; it drops off
  the tile after a reload), Inventory Medium (Low, Out, Expiring) and the
  new Expiring widget, Small and Large. Remove the ones you don't want.
  Tile headers have no little arrow (same as every other dashboard tile).
  Look at Expiring's count: on the dev copy it said "125 soon", mostly
  guessed dates already past; tell me if "soon" is the wrong word for
  those. Log a leftover "good 1 day": Expiring says Tomorrow, not Today. On
  the tablet held sideways, Meal plan Extra large is one wide, short strip
  of the week's meals.
- **Big tiles (mission 124)**, about 3 minutes, on the wall tablet, then
  your iPhone, once Vercel has deployed it. On the tablet: Settings, Habits
  look, tap Ledger, pick Tiles (keep Large). Held sideways, Habits & Chores,
  Whole family, Filter to Ledger only: his chores show as big squares, four
  across, picture on top, name and stars under it, the check circle in each
  square's top right corner. Tap a square anywhere: it checks; tap again:
  it undoes. Turn the iPad upright: three across. Filter back to everyone:
  his column shows two across, like before. On your iPhone, pick Tiles for
  yourself and open Today: two across, sections one above another. Pick
  List again after if you prefer it.
- **Pictures everywhere else (habit pictures PR 5, mission 123)**, about 4
  minutes, on your iPhone, then the wall tablet, once Vercel has deployed it.
  On your iPhone, the dashboard: the Habits and Chores tiles show each
  picture in a small rounded square (a little bigger than before). If your
  Habits tile uses the Rings style, the pictures fill the middle of each
  ring. Habits & Chores, chore chart: each chore has a bigger picture. Open
  the Report: each habit's picture sits in a bigger square. Tap a habit's
  name: the picture at the top of its page is bigger. On the tablet, tap
  Ledger's face, then the dashboard: his Habits and Chores tiles show
  medium-size pictures (his Large size, drawn as Medium so the tile fits).
  Turn the iPad sideways and open the chore chart: long chore names wrap
  onto a second line instead of being cut short, and a chore with no
  picture lines up with the rest.
- **Celebration sizes (habit pictures PR 4, mission 122)**, about 5 minutes,
  on your iPhone, then the wall tablet, once Vercel has deployed it. On your
  iPhone: Settings, Habits look. Tap Ledger: Celebration when done says Big;
  you say Small. The line under it changes as you tap (Big: "Confetti, a big
  star and the stars earned, then the stars fly to the star bank."). Settings,
  Habits & Chores: the old Celebrations switch is gone. Check one of Ledger's
  chores on your phone: confetti, a big gold star, "+N" in plain black or
  white text and "Great job, Ledger!" in the middle, gone in 2 seconds, and
  his star bank bumps when the stars land. Check one of yours: just the
  flying stars. Untick Ledger's chore during the card: the card goes at
  once. On the tablet, Whole family: check Ledger's chore and the card sits
  over his column only. Then Settings, Wall tablet, turn "Celebrations on
  this tablet" off: checks show only the green check; turn it back on.
  If you like, try the biggest Text size on the iPad: the star and words
  grow together. On a light screen the big star is a little faint against
  its glow; tell Claude if it bothers you (a one-word fix).
- **Pick a picture (habit pictures PR 2, mission 120)**, about 4 minutes,
  on your iPhone, once Vercel has deployed it. Habits & Chores, Manage,
  add a habit. Type "Brush teeth": the Picture row shows the toothbrush and
  says it matched the name. Tap Change: the picker opens with Brush teeth
  (Suggested) and No picture at the top, then 16 groups. Search "dish":
  the picker stays put while you type. Pick Wash dishes, tap Done: the row
  says "You picked this". Open Change again and tap No picture: the row
  keeps the outline icon. Pick Health as the life area: each idea chip
  shows its picture. Check a few names: "Skip breakfast" and "Stop
  snacking" show the outline icon, "Load the dishes" shows the dishwasher,
  "Run", "Run 3 miles" and "Trail run" show the runner, "Run the
  vacuum" shows the vacuum, and "Run the washer", "Run the sprinklers", "Run the Roomba" and
  "Costco run" keep the outline icon (mission 121). In the picker, search
  "zzz": No picture shows under the "Try another word" message. Pick a
  picture from deep in the list (say Feed fish on "Brush teeth"),
  tap Done, open Change again: it shows at the top as Current, between
  Suggested and No picture (mission 121). Pick Go for a run on "Brush teeth",
  rename it "Run", open Change: the Suggested tile is ringed. For a name with no match
  ("Zebra time"), scroll down and pick a picture: watch whether the list
  jumps down a little as Current appears; tell Claude if it does. Then
  in Plans, Weekly
  Planning, add a habit from a step: Change opens the picker inside the
  same sheet, and Done (or Escape) goes back to the form.
- **Habits look (habit pictures PR 3, mission 119)**, about 6 minutes, on
  your iPhone, then the wall tablet, once Vercel has deployed it. On your
  iPhone: Settings, Habits look. Tap Ledger: he starts on Big list with
  Large pictures, you start on List with Small. The Preview changes as you
  tap. Give yourself Tiles for a minute, open Habits & Chores: your Today is
  two tiles across, each one big tap to check off. Set yourself back to List.
  The round checks are smaller now (a 24px circle) but still easy to hit.
  On the tablet, open Whole family: Ledger's column shows his big pictures.
  With four people on screen, his Big list becomes one tile per row, so long
  names like "Empty the dishwasher" stay readable. On a phone it never does.
  Known gap to judge (your point 6): Tiles has no way to undo a skip; switch
  to List or Big list and swipe. Then the real test: can Ledger check off his
  own chores from the tablet without help?
- **Habit pictures show up (habit pictures PR 1, mission 118)**, about
  3 minutes, on your iPhone, then the wall tablet, once Vercel has deployed
  PR 207. Open Habits & Chores: most habits and chores now show a colorful
  picture where the small outline icon was (Brush teeth, Make bed, Morning
  prayers and so on), at the same small size. A habit whose name matches
  nothing keeps its outline icon. Check one off: its picture fades with the
  row. Look at Whole family, Manage, the chore chart and the dashboard
  Habits tile: the same pictures. On the tablet, set Text size to its
  largest in Settings: the pictures grow with the words. Then the real
  test: can Ledger find "brush teeth" without help? Bigger pictures: see
  the Habits look check above.
- **To-do by person (Who's viewing build 6, mission 117)**, about
  4 minutes, on your iPhone, then the wall tablet. On your iPhone: Lists,
  To-do. Tap Filter beside the title and untick everyone but Emily: the
  button reads "Filter · 1", a line under the title says "Showing Emily"
  with "Show everyone", and only tasks with Emily on them (or nobody on
  them) show. Go back to Lists: both cards count only those tasks. Open
  To-do again: still filtered. Tap Show everyone. On the tablet, tap
  Emily's face, then open Lists, To-do: it starts as just Emily (plus
  tasks with nobody on them), and the cards match. Tick Bryce back on,
  leave and come back: Emily's view still shows Emily and Bryce. Tap
  Everyone: the full list, unfiltered. Agents never use the Tablet's
  password, so the face part was proven by unit tests and code review only.
- **Filters per face (Who's viewing build 5, mission 116)**, about
  4 minutes, on the wall tablet. On Everyone, open Calendar and Habits &
  Chores: the filters look exactly as before the update. Tap Emily's face,
  then open Calendar: only Emily's things show (plus family events with
  nobody tagged), and the Filter circle is solid with a count. Habits &
  Chores shows only Emily's column and "Filter · 1". Open the Filter on
  Habits and tick Bryce back on. Go to the dashboard and back to Habits:
  Emily's view still shows Emily and Bryce. Tap Everyone: Everyone's filter
  is unchanged. (A full page reload on a widened face may flash narrow, then
  wide, for a moment; that is known.) Agents never use the Tablet's
  password, so this was proven by unit tests only.
- **Who's viewing wording (mission 115)**, about 2 minutes, on the wall
  tablet. Turn the tablet's Wi-Fi off, tap Emily's face: it lights, then
  goes back to the face that was lit, and a yellow line at the bottom says
  "Couldn't switch to Emily. Try again." for about 5 seconds. Turn the Wi-Fi
  back on and tap Emily again: it works. (The Customize line "Couldn't save
  that. Try again." only shows if the view changes while Customize is open,
  which is hard to make happen on purpose; tests cover it.) Agents never use
  the Tablet's password, so this was proven by unit tests only.
- **Who's viewing faces (Who's viewing build 4, mission 114)**, about
  6 minutes, on your iPhone, then the wall tablet. On your iPhone: Settings,
  Wall tablet, the Who's viewing card. Untick Eleanor and Lucy (one tap each).
  On the tablet's dashboard: Everyone, Bryce, Emily and Ledger faces sit to the
  left of Customize, with Everyone lit. Tap Emily: her face lights and the
  dashboard shows her tablet layout (a copy of her phone layout the first
  time), with her Habits and Chores tiles. Anything Emily marked private (a
  habit, a goal, a list) does not show. Check off one of her habits: it works.
  Tap Customize: the title says "Customize Emily's dashboard" with "Only the
  tablet changes. Emily's phone stays the same." Move a tile, Done; then open
  Emily's phone: her phone dashboard is unchanged. Open another page on the
  tablet: the menu button wears a small Emily face, and the menu opens with
  the faces at the top; tap Everyone there. Last, tap a face, leave the tablet
  until the slideshow starts, tap to wake: it is back on Everyone. Agents never
  use the Tablet's password, so the tablet path was proven by unit tests and a
  parent-login check only.
- **Parent PIN for the tablet's Customize (Who's viewing build 3, mission 113)**,
  about 5 minutes, on your iPhone, then the wall tablet. On your iPhone:
  Settings, Wall tablet, scroll to Permissions at the bottom. If you have no
  parent PIN yet, the switch is grey and Set PIN sits under an amber note; set
  one there. Then "PIN is set" shows with Change PIN. Turn on "Ask for a
  parent PIN to customize". On the tablet: tap Customize, the PIN pad comes
  first; a wrong PIN says so, the right one opens Customize. Change something,
  close, tap Customize again: it asks again. Then open Settings, Wall tablet on
  the tablet: Permissions shows Locked; Unlock asks for the PIN and then shows
  the switch. Leave the tablet until the slideshow starts, tap to wake: both
  ask again. Finally turn the switch off from your iPhone (or leave it on, your
  choice); with it off the tablet customizes with no PIN, as before. Agents
  never use the Tablet's password, so the tablet path was proven by unit tests,
  the server's own check and a parent-login check only.
- **Customize on the tablet (Who's viewing build 2, mission 112)**, about
  3 minutes, on the wall tablet, then your iPhone. On the tablet's dashboard
  tap Customize (top right). Tap Add widget: Habits and Chores are not in the
  list. Add a Recipes tile, make the Calendar tile a different size, drag one
  tile to a new spot, close the sheet. Pull down to reload: it all stays.
  The layout is saved on the server, so any browser signed in as the Tablet
  shows the same one. Then on your iPhone, check your own dashboard did not change. Back
  on the tablet, Customize, Reset to default puts the tablet's starting
  layout back (still no Habits or Chores). Agents never use the Tablet's
  password, so this path was proven by unit tests and a parent-login check
  only.
- **Habits filter remembers (Who's viewing build 1, mission 111)**, about
  2 minutes, on the wall tablet, then your iPhone. On the tablet open Habits
  & Chores, tap Filter, untick Eleanor and Lucy, close the sheet. Go to the
  dashboard, come back: they are still hidden and the button reads
  "Filter · 1". Pull down to reload: still hidden. Pick "Evening" in the
  sheet, leave and come back: time of day is back to All (only People is
  remembered). On your iPhone, Whole family view, do the same: your phone
  remembers its own choice, separate from the tablet. On a slow load you may
  see all five columns for a moment before two drop away; say if that bugs
  you.
- **Habits widget styles (Dashboard W3, mission 108)**, about 8 minutes, on
  your iPhone, then the iPad sideways, in light and then dark. Dashboard,
  Customize, Add widget, Habits: the strip reads "Size and style" and offers
  Small Ring; Medium List, Rings, Bars; Large List, Rings, Bars, Week; Extra
  large Bars grid, Week report. Add a Small Ring and a Large Rings. Tap a
  ring: it fills at once (a daily habit fills all the way, a "3 a week" one
  by a third); tap again to undo. An hours habit's ring opens its log
  instead. A habit with a streak shows it under its ring. Add a second
  Habits widget the same size and style as another: its Customize row says
  "Habits 2". Add the Week report on the iPad sideways: two columns, the
  week's dates at the top right. With Settings, Text size bigger, the rings
  grow too. **Check for Hill's call 295:** in dark mode the empty part of a
  ring or bar is faint; say if you want it stronger. Hill also decided while
  you were away (mission 108 file, "Hill's decisions"): the Week report's
  two columns on wide screens (290), a Bars grid cell's order (291), the
  heading "Size and style" (292), the week range on the Week report (293),
  thin bars (294) and the design notes (296). Remove the test widgets after.
- **Grocery Undo (mission grocery-undo-delete)**, about 3 minutes, on your
  iPhone, then the iPad sideways. Kitchen, Shopping. Add "zz test eggs", tap
  + once so it says 2, tap the row and pick a store, save. Swipe it left,
  tap Delete: it goes at once, and "Item deleted" with Undo shows just above
  the add bar. Tap Undo: it comes back in the same spot, still 2, same
  store. Open it again and use the sheet's Delete, then Undo again. Last,
  tap into "Add to the list…" and, with the box still open, swipe-delete the
  eggs: the Undo bar still shows, above the open add bar. Let it go this
  time. (Where the bar sits on Shopping was decided by Hill while you were
  away: just above the add bar, the same width as it. Say if you want it
  moved.)
- **A habit under a shared goal can't turn Private (mission 106)**, about
  2 minutes, on your iPhone. Plans & Goals: open a Together goal that has a
  habit of yours under it (or add one). Habits & Chores, Manage, tap that
  habit: there is no Private switch, and switching to Hours with Just me
  doesn't bring it back. In Weekly Planning, "Edit everything" on the same
  habit: no Private switch either. A habit of yours under no goal still has
  its Private switch.
- **To-do list (Quick Lists L3, mission quick-lists-l3-todo)**, about
  5 minutes, on your iPhone, then the iPad sideways. Open Lists: two cards
  sit on top, "To-do" and "Today and overdue", each with a count. Tap
  To-do: tasks are grouped Overdue, Today, This week (the next six days),
  Later and Anytime, with the person's name under each. Tap "New task": it
  starts with no day; name it "zz test" and save, and it lands under
  Anytime. Make one more with a Hard deadline this Friday: it shows under
  This week with "Due Fri". Tick it: it hides behind "1 done · Show", and
  on the Calendar it is ticked too. Tap Show, then untick it: it comes back
  at once. Tap a task's name: the Calendar's task sheet opens. On the iPad
  sideways, To-do opens in the right pane like a list. If a kid can sign
  in on a device, a parent's task shows a circle they can't tick. Delete
  both test tasks after.
- **Lists (Quick Lists L1)**, about 10 minutes, on your iPhone, then the
  iPad in landscape, then Emily's phone. Open the menu, tap Lists. Tap "Add
  list": name it "Hardware store", pick Blue and the wrench, leave Private
  off, tap Done. Open it: type "Wood screws", press return, type "Sandpaper",
  press return (the line stays ready). Tap "Wood screws" to add a note, save.
  Tick both circles: they hide behind "2 done · Show · Clear". Tap Show, then
  Clear: both go, with Undo; tap Undo, they come back. Make a second list,
  turn Private on (you see a lock). On Emily's phone: she sees Hardware
  store, not your private list. On the iPad turned sideways: lists on the
  left, the open list on the right; swipe the open list's row left, tap
  Delete: you land on Lists with Undo, tap Undo. On the wall tablet: tick an
  item off a shared list. Settings, "Open Marshee on": Lists is a choice.
- **Tasks with optional days (Quick Lists L2, mission quick-lists-l2-tasks)**,
  about 5 minutes, on your iPhone, then the iPad. Calendar, + Task: the day
  field is now two switch rows, "Do it on" (on, today) and "Hard deadline"
  (off). Make three tasks: (1) turn Do it on off and Hard deadline on, pick
  Friday; (2) both on; (3) both off. Task 1 shows on Friday with a small
  flag before its name on the phone's Month view, and with the word "Due" in
  front on Schedule, the day view and the iPad's Month. Task 2 shows on its
  "Do it on" day only. Task 3 is on no day: find it with Calendar's Search
  (magnifier), under "Anytime" (its real home, the to-do list, comes in L3).
  Open each one: the sheet reads "Do it on ...", "Hard deadline ...", or
  "Anytime". Edit task 2 and move its Do it on day: it moves. Check an old
  task still sits on the same day as before. Next morning, a deadline-only
  task due that day comes in the briefing as "Due: name". Delete the three.
- **Lists dashboard tile (Quick Lists L4, mission 109)**, about 5 minutes,
  on your iPhone, then the iPad, then the wall tablet. The dashboard has a
  new Large "To-do" tile right after Calendar. Tick a task on it: it stays,
  struck through, until you reload; tap it again to untick. Customize, tap
  the To-do tile, under "Shows" pick your Hardware store list and make it
  Extra large: the row reads "Extra large, Hardware store". On the tile,
  type an item in "New item", press return, type a second: both stay on
  the tile, and "N left" goes up. Tick one off: it stays struck through
  and "N left" goes down; tap it again: it unticks in the same spot and the
  number goes back up. Try Small (just the count) and Medium (three rows,
  read only). Make a list Private and show it on one of your tiles: on
  Emily's phone her Customize never offers it under "Shows", and the wall
  tablet never shows it (its tile shows To-do).
- **Lists tile tweaks (mission 110)**, about 3 minutes, on your iPhone,
  then the iPad sideways. Make a Lists tile Extra large (To-do, then a list
  with more than 12 items): it shows 12 rows, then "+N more"; on the iPad
  they sit in two columns and nothing scrolls inside the tile. Make a To-do
  tile Medium while a task is overdue: a small amber "1 overdue" badge sits
  next to the title. Tick that task off on the To-do page: the badge is
  gone when you come back to the dashboard.
- **Security fixes 1, 2, 4 (mission 105)**, about 5 minutes, on your
  iPhone, then the iPad. Ask Winnie something that reads Marshee (for
  example "what's on the grocery list?"): she still answers. Tap through
  the side menu and the calendar: after each tap the new page opens at the
  top and nothing jumps oddly (Next.js 16.4 changed scrolling after a tap).
  Open a recipe, its print view and a cookbook: all load as before.
- **Family copies dress rehearsal (PR 10, mission 95)**, about 45 minutes on
  your laptop and phone, before inviting any family: follow
  `docs/new-family-copy.md` to make a throwaway "Rehearsal family" copy, tick
  its "Dress rehearsal" list, then retire it. First do the runbook's "Once,
  before the first family" steps (a fresh feedback key).
- **Winnie hears about new API endpoints (mission 104)**, about 1 minute,
  in Winnie's chat, on 2026-12-01 after noon Denver (the cron runs once a
  day between 11 AM and 1 PM). Winnie has one new message titled "Marshee
  has new things you can do", starting "Re-read
  /api/assistant/v1/openapi.json before you use these." and listing 7
  Rewards calls (GET /rewards through POST /rewards/adjustments). Ask her
  what she can do with Rewards now. To see it sooner, Vercel, Settings,
  Cron Jobs, Run on /api/cron/api-announce. If nothing came, tell Claude:
  a run that sent or failed leaves a log line `api-announce sent ...` or
  `api-announce failed reason=...`; a run with no such line found nothing
  new (or it was already sent).
- **Weekly Planning Goal / Plan / Notes step (build 9, mission 103)**,
  about 10 minutes, on your iPhone, then the iPad. Open the session. A step
  reads: Goal (your linked goals, no plans under them), Plan (one list with
  Habit, Chore, Task and Event tags, then Habit or chore / Task / Event
  buttons, "Add one you already have", "View calendar ›"), Notes (one box,
  your old Review and Plan text joined), Last week's check-in, Recommit.
  Tap "Habit or chore": the full Habits form, Goal chips with the first
  goal picked; turn Private on and the Goal row hides. Save one: it shows
  in Plan and under the goal on Plans & Goals. Tap the pencil: rename,
  then turn Goal off and back on. Turn Recommit off on a sync-only topic:
  the "N of M" count drops it. Tap "View calendar ›", flip a month, tap
  "← Back to Weekly Planning": same step. Send feedback from a scrolled
  step: Back/Next sits at the bottom of the picture. Check the overview
  shows your notes and History says "Notes: …".
- **Recipe stars are Rewards gold (mission recipe-stars-polish)**, about 1
  minute, on your iPhone in light mode. Open a recipe: its filled rating
  stars are the same gold as a Rewards star, not the darker amber. Open a
  cookbook and tap a rating star in the filter row: same gold. Tap "A to Z"
  beside it: the sort sheet opens easily.
- **Recipe picker browses like Recipes (mission recipe-picker-browse)**,
  about 5 minutes, on Emily's phone, then the iPad. Meal Plan: tap a Dinner
  slot, "Pick from your recipes". It opens on Cookbooks: each cookbook with
  its count, plus "Not in a cookbook" if any recipe has none. Tap a
  cookbook: its recipes, with the filter chips, and "Dinner" lit right after
  "All". Tap All: every recipe in that cookbook shows. Each row has a second
  line: the website name (or "Added by hand"), the time and the rating. Try
  the All recipes tab and the "Search all recipes" box. Tap a recipe: it
  fills the slot as before. Back arrow steps cookbook, then list, then the
  slot. Then do the same in Weekly Planning's Meal plan step (not checked on
  screen before merge: the test data had no meals topic).
- **Monday weeks (Weekly Planning build 8, mission 99)**, about 10 minutes,
  on your iPhone, then the iPad. First, right after it goes live, an admin
  taps Settings, Recompute streaks once. Habits & Chores: a "3 times a week"
  habit counts Monday to Sunday. The chore chart says "This week, Nov 30 to
  Dec 6" style dates, Monday first and Sunday last. Report and a habit's
  month calendar read M T W T F S S. A habit set to every other week still
  falls on the same days it did before. Meal Plan weeks run Monday to Sunday
  and every saved meal is on the day it was. On a Sunday night "This week"
  is the week ending tonight, and the week starting tomorrow is under Coming
  up: that is on purpose. Weekly Planning's "Last week" lines cover Monday to
  Sunday. Calendar still starts on Sunday. Also read the new "tracking week"
  rule in STRUCTURE.md (added on Captain's call, waiting for your OK).
- **Weekly Planning spouse feedback (build 6, mission 102)**, about 10
  minutes, on your iPhone and Emily's phone, then the iPad. First turn it on
  (it is off on your real topic): Weekly Planning, Edit topics, Marriage
  improvement, turn on "Spouse feedback", Save. Start a session and go to
  Marriage improvement: under the boxes, "Feedback for Emily" has five
  numbered boxes and "1 thing Emily can improve this week". Fill in three:
  it says "3 of 6 filled in", and below it "Emily wrote about you" says it
  stays hidden until you fill in yours. Fill all six: it says "Waiting for
  Emily". On Emily's phone, her step says "Feedback for Bryce"; she can't
  see a word of yours. When she fills her six in, both of you see the
  other's right away (pull the page down on yours to refresh). Empty one of
  your boxes: hers hides again. On the iPad (sideways) yours and hers sit
  side by side. Next week, History shows that week's feedback once both
  were complete.
- **Weekly Planning make and change in a step (build 4, mission 100)**,
  about 10 minutes, on your iPhone, then the iPad. Start a session and go to
  a notes topic such as Goals & Habits. Tap "Add goal": your goals show, with
  "+ New goal" at the bottom. Tap it, make a goal with a number, tap "Add
  goal": you're back on the step and it's linked. Tap "Log" on it, change the
  number, Save. Tap the goal's name, change it, Save. Tap "+ Plan for this
  goal", make a habit 3 times a week: it shows inside the goal card with "New
  this week". Tap that habit, step it to 4, Save. Tap "Add plan", "+ New
  plan", pick "On its own", make one: it links on its own. Check Plans &
  Goals and Habits & Chores show all of it with the new numbers. On a
  Together topic (Marriage improvement), "+ New goal" starts on Together
  with no Keep private. On the iPad, after a sheet closes the page may
  scroll a little: say if it bothers you. Delete your test goal and habits
  in Plans & Goals and Habits after.
- **Weekly Planning schedule from a step (build 5, mission 101)**, about 5
  minutes, on your iPhone, then the iPad. Start a session and go to any
  notes topic. Under "Plan to do better" tap "+ Task": the sheet says "Add
  to this week", starts on Task, due Monday when you plan next week. Save:
  you stay on the step and it shows under "Scheduled this week". Tap "+
  Event", type a title, Save: it shows there too, and tapping it opens the
  event in Calendar. On a Fun or Relationships topic, tap "Text someone": the
  title reads "Text " ready for a name. On a Together topic both of you start
  ticked. Back on the main page, This week's plan lists what you scheduled
  under each topic. Add an event from a step with a Google calendar ticked
  under Sync to, then check it shows up in Google Calendar (delete it after).
  On Emily's phone: what you scheduled on a Together topic shows with "Added
  by Bryce"; a Separate topic's never shows.
- **Weekly Planning goals and plans (build 3, mission 97)**, about 5
  minutes, on your iPhone, then the iPad. Start a session, go to a notes
  topic such as Goals & Habits. Tap "Add goal": your goals list with this
  topic's area first. Pick one: its card shows its date (or "Ongoing"), its
  number and its habits with "Last week" and this week. Tap "Add plan" and
  pick a habit: it shows its weekly target and last week's result. Swipe a
  card left and tap Remove: it goes, and the goal or habit is still in Plans
  & Goals. On a Together topic, a private goal is not in the list. Back on
  the main page, the week that holds today shows a progress line under each
  plan. A goal that goes down (a weight) reads like its Plans & Goals card,
  "180 lb · now 190 lb". On Emily's phone: your Separate links never show.
- **Weekly Planning meals step (build 7, mission 98)**, about 5 minutes, on
  your iPhone, then the iPad. Your Meal Plan topic stays a notes topic until
  you switch it: Weekly Planning, Edit topics, Meal Plan, turn on "Meal
  plan", Save. Add yourself to it for this test. Start a session and go to
  Meal Plan: the week runs Monday to Sunday and shows the same meals as the
  Meal Plan page. Add a meal, tap Next then Back: it is still there. Tap
  "Plan when to prep", tick two meals, Next: the event form says "Prep: ..."
  on the first meal's day at 2 PM. Add it: the step lists it, and "Open"
  lands on that event in Calendar. On the iPad sideways the week is a grid
  with the tools beside the boxes. Take yourself off the topic after.
- **For Emily (build 7)**, on her phone, about 5 minutes: in her Weekly
  Planning session, the Meal Plan step shows the week's meals. She adds or
  changes a meal there, plans a prep time for a couple of meals, and checks
  the prep shows in Calendar. Ask her if the words read plainly and if
  anything felt slow or confusing.
- **Weekly Planning session (build 2, mission 96)**, about 10 minutes, on
  your iPhone, then the iPad, then Emily's phone. Open Weekly Planning: on a
  Sunday it opens on Next week, other days on This week. Tap Start, type a
  review and a plan on one topic, tap Next, tick Recommit on another, then
  tap an area section to jump. Type in a box and tap "Weekly Planning" at the
  top with the keyboard still up; open it again on the iPad: you land on the
  same step and the words are there. Turn on Airplane mode, type, tap Next:
  a warning shows and your words stay; turn it off, tap Next again: the
  warning clears. Finish, then "See the week's plan". On Emily's phone: your
  Separate notes (Prayers) never show; a Together note (Marriage
  improvement) does, and her Recommit tick is her own. History fills in from
  next week. Kid and Tablet logins: no row, and `/weekly-planning/session`
  goes to the dashboard.
- **Weekly Planning topics (build 1, mission 95)**, about 5 minutes, on your
  iPhone and the iPad. Side menu: "Weekly Planning" sits under Plans &
  Goals. Tap it, then "Set up with the suggested list": "Who's on these?"
  lists the 10 one-person topics; tap Emily on Meal Plan, Kids activities,
  Kids development and Returns, and yourself on the six work ones, then
  Done. The list shows 37 topics in six areas. "Edit topics": tap one, change
  Who or Together/Separate, Save; drag one inside its area; swipe one left
  to Archive, then Restore it from Archived. Ask Emily to check the row shows
  on her login too. On the Tablet and a kid's login there is no Weekly
  Planning row, and typing `/weekly-planning` goes to the dashboard.
- **Install help (family copies PR 7, mission 94)**, about 2 minutes, on your
  iPhone and iPad. Settings: a new "Install on your phone" row under "Open
  Marshee on". Tap it: three steps for Safari, with an iPhone / iPad switch
  that starts on the device you're holding. Your dashboard must NOT show a
  "Finish setting up" card, and `/welcome` should open for you (admin) but
  nothing there needs doing. The welcome steps and the checklist card get
  tried end to end on the throwaway copy before the first family (PR 10).
- **Recovery code on your copy (family copies PR 6, mission 91)**, about 3
  minutes, on your iPhone. Settings: a "Recovery code" card sits under
  Feedback, showing "No code yet". Tap "Make a code": "Save your recovery
  code" with a 16-character code, Copy, and Continue greyed out until you tick
  "I saved my code". Save the code somewhere safe, tick, Done: the card says
  "Saved". On the sign-in page, pick your name: "Forgot password?" sits under
  Sign in (you don't need to use it). Open `/setup` on your copy: "page not
  found". The setup steps themselves get tried end to end on the throwaway
  copy before the first family (plan's Verification).
- **Manage other people's habits (mission 89)**, about 5 minutes, on
  your iPhone and the iPad, light and dark. Habits & Chores, Manage: a row
  of person chips sits at the top, you first. Tap Ledger: his habits and
  chores show, drag one to a new place, reload, it stays. Tap a row: the
  edit page opens, and Back returns to Ledger's list. Tap your wife's chip:
  no drag handles, "Tap a row to edit.", no settings card. Add from
  Ledger's list starts with Ledger picked. Open a habit's page: an Edit
  link sits by See stats. On the Chore chart, tap a chore day: "Edit
  chore" sits under "Skip this week". On the edit page for Ledger's chore,
  there is no Private switch.
- **Edit a kid's chore (Rewards bug fix, 2026-11-26)**, about 2 minutes, on
  your iPhone. Habits & Chores, Manage, Chore chart, Ledger, Default week,
  tap one of his chores: the edit page opens (it used to say 404). Who
  reads "Just Ledger". Set Stars, Save, then check Whole family: the chore
  shows its gold stars and is still Ledger's, not yours.
- **Winnie changes Rewards (mission 85, W2)**, about 5 minutes, in Winnie's
  chat and then the app on your iPhone. First ask her to refresh what she
  knows about the Marshee API (`GET /openapi.json`). Then: "Give Ledger 5
  stars for a great attitude" (his bank goes up 5; his star history says
  "Bonus from Winnie" with the note under it, and Manage's Recent says
  "+5 from Winnie"), "undo that" (bank back). "Add a Lego set to Ledger's
  wishes" (a dashed wish card appears), "make it cost 150" (now a reward
  with a cost), "undo that" twice (back to a wish, then gone). "Make Dishes
  worth 5 stars" (the chore shows 5 stars), "undo that". Ask her to delete a
  reward you made in the app: she should say she can only delete her own.
  Ask her to redeem: she should say that happens in the app.
- **Winnie reads Rewards (mission 84, W1)**, about 3 minutes, in Winnie's
  chat. First ask her to refresh what she knows about the Marshee API (she
  reads `GET /openapi.json`). Then ask: "How many stars does everyone have?"
  (matches the banks on the Rewards page), "What is (a kid) saving for?"
  (each reward with "45 of 50" style progress, ready, or a wish), "What did
  (a kid) earn this week?" (their star history; a private habit of someone
  else reads "A private habit"), "Any wishes waiting for a cost?" and "Who
  redeemed something lately?". She cannot redeem and never sees the PIN:
  ask her to redeem something and she should say it happens in the app.
- **AI meter (mission 92, family copies PR 5)**, about 2 minutes, on your
  iPhone. Settings: an "AI features" card shows "$0.00 used this month,
  0 requests. No limit on your copy." (no Upgrade button). Then use one AI
  feature you'd use anyway (for example Meal Plan, Ask AI what to make):
  it works as before, and the card now shows a few cents, 1 request and a
  "Meal ideas" line. Your copy is never blocked.
- **Stores (family copies PR 4)**, about 3 minutes, on your iPhone and the
  iPad. Before touching anything: Shopping chips, the add bar's Store list,
  an item's edit sheet and Inventory's cart sheet still read Walmart, Costco,
  Amazon, Target, Maceys, Other. Then Settings, Stores (under Wall tablet):
  add a test store, rename it (an item tagged with it moves to the new name),
  drag it, swipe left and tap the gray Remove (an item keeps its chip until
  bought). On the iPad the list stays phone-width. Remove the test store.
- **Parent PIN, kid and tablet redeem, wishes (mission 82, R4)**, about
  6 minutes, on the iPad (as the Tablet) and your iPhone, light and dark.
  As a parent: Settings, Rewards, Parent PIN, set a 4-digit PIN. Sign the
  iPad in as the Tablet and open Rewards: Redeem asks for the PIN; a wrong
  PIN says so, five wrong locks it for 5 minutes (a parent's phone never
  asks). Add a wish for a kid: it shows with a dashed edge and no cost;
  as a parent tap Set cost on Manage. As the Tablet, add a reward: the
  PIN is asked to save. Turn the PIN switch off in Settings: the Tablet
  redeems with no PIN. Check the words: "Enter the PIN.", "Pick on or
  off." and the undo refusal "Only a parent can undo this now." Delete
  your test wish and undo test redeems when done.
- **Manage rewards and star history (mission 83, R5)**, about 5 minutes,
  on your iPhone and the iPad, light and dark. On Rewards (as a parent) tap
  Manage at the top. Give or take stars: pick a person, Give, step to 10,
  type "zz test" as the note, tap "Give (name) 10 stars"; their bank goes
  up 10. Take 5 the same way. Both show in Recent with Undo; Undo one and
  the bank goes back. A wish (a reward with no cost) shows with Set cost.
  Back on Rewards: on the iPad tap a person's star bank, on the phone the
  "(name)'s star history" link under the chips. The sheet lists the last
  30 days by day: checks with their stars, "Late" under a late one, your
  bonus and take-away with the note, redeems with the picture. Sign in as
  a kid: no Manage button, and a private habit of yours reads "A private
  habit" in your history. Undo your test lines when done.
- **Rewards page (mission 81, R3)**, about 5 minutes, on your iPhone and
  the iPad, light and dark. Open Rewards in the side menu. As a parent,
  tap Add reward under your name: pick a picture (or Any emoji for your
  keyboard), a name, a cost from the steps, One time or Repeatable, Save.
  Give a chore enough stars and check it, then tap Redeem on the reward:
  the sheet says what it spends, Redeem, then "Great work!" with gold stars
  falling; try Undo redeem once. A repeatable reward's bar starts over; a
  one-time one turns Earned and moves to the end. Turn on Hide earned. On
  the iPad every person gets a column (it swipes sideways if they do not
  all fit); on the phone tap a person's chip. A kid or the Tablet sees
  "Ask a parent" instead of Redeem until R4.
- **Flying stars (mission 80, R2)**, about 4 minutes, on your iPhone and
  the iPad, light and dark. Give a chore 5 stars, then check it on Mine: a
  ring of 8 gold stars pops out round the check, flies into your star bank
  and the number counts up. Un-check it: the number drops at once, no
  stars. On the iPad's Whole family view, check a Together habit: each
  person gets their own ring into their own bank. On a dashboard Habits
  tile the ring pops in place. Check off everything for the day: confetti
  falls behind a dark pill, "You did it! All done today.", gone in 3
  seconds. **Hill chose that pill's look (dark, the Undo bar style): check
  it in dark mode first and say if you want it changed.** Settings, Habits
  & Chores: switch Celebrations off; checks no longer fly and there is no
  confetti. Wall tablet settings has its own Celebrations switch.
- **Decided by Hill in mission 80, for your review:** (1) a save that fails
  stops any stars still flying; (2) the design rule now says each person
  whose bank is on screen gets their own ring, and everyone else shares one
  ring that pops where you tapped; (3) the all-done pill is dark with light
  text (the Undo bar look). Details: the mission 80 file's handoff log.
- **Rewards stars (mission 79, R1)**, about 4 minutes, on your iPhone and
  the iPad, light and dark. Edit a chore: under Icon there is a Stars
  field; tap + and it walks None, 1, 2, 3, 4, 5, 10, 15, 20, 25, 50. Give
  it 5 and save. Switch it to an Hours habit: the Stars field goes away.
  On Habits & Chores, Mine, the line reads "2 of 5 done" (no "Mine") with
  a gold star and your bank on the right (on the iPad it sits just after
  the count). The chore shows a small gold 5. Tap it: the bank goes up 5
  at once and is still right after a refresh. Un-check it: back down 5.
  Whole family: each person's header shows their bank. Settings, after
  Vacation mode: a Rewards section with Late checks (Full, Half, None).
  Pick Half; a carried-over starred chore now shows half its stars,
  rounded up, and pays that. Set it back to Full. Check circles are a
  little smaller but just as easy to tap.
- **Calendar filter (mission 78)**, about 3 minutes, on your iPhone and the
  iPad, light and dark. Top right of the Calendar there are now four
  circles: Today, View, Search and Filter, and the month reads "Nov" on
  the phone. Tap Filter: People (everyone) and Calendars ("Made in
  Marshee", then each Google account with its calendars under it). Untick
  Emily: her events leave Month, Week, Day and Schedule at once, and the
  Filter circle turns solid green with a "1" and reads "Filtered". Close
  the app and reopen it: still filtered on this phone, but not on Emily's
  phone or the tablet. Untick one Google calendar: its events go. Search
  still finds a hidden event. Tap Filter, then Show all: everything comes
  back and the circle is plain again. Try the tablet at its large text.
- **Calendar person colours (mission 77)**, about 2 minutes, on your iPhone
  and the iPad, in light and dark. Month, Day and Week: each person's events
  are a solid colour with white text, and you can tell people apart at a
  glance. Yesterday's events (all-day ones too) are pale with a coloured
  stripe on the left. The red "now" line stands out across any block. Check
  the dashboard Calendar widget, Schedule, and an avatar circle or two
  (login, menu, Manage family). Say if any colour looks too close to
  another, or if amber reads too brown.
- **Calendar delete rule (mission 76)**, about 2 minutes, on your iPhone,
  light and dark. Open an event that has only Emily on it, tap the three
  dots: an amber note says "Only Emily can delete this." and there is no
  Delete. Open one with only a kid (or nobody) on it: Delete is there and
  works in one tap. Open date night (you both on it): Delete works. Try the
  same with a task. Emily should see the same from her side.
- **Calendar Task completed, Undo (mission 74, PR 8 of 9)**, about 3
  minutes, on your iPhone, as a parent and then as a kid login, plus the
  kitchen tablet. Use a throwaway task (add one for today and put the kid
  on it). Open it and tap Mark complete: the sheet closes, the task is
  crossed out straight away, and a dark "Task completed, Undo" bar shows
  left of the + for 5 seconds. Tap Undo: the task is un-crossed straight
  away and stays that way. Complete it again and let the bar go: it stays
  done. **As the kid:** the same, then complete it, wait over a minute,
  and open it: there is no "Mark not complete" (only parents have it).
  **On the tablet:** the task sheet now has Mark complete, and Undo works
  the same. Try it in Schedule and in Week (the all-day row). Say if
  anything flickers between crossed and not crossed.
- **Calendar all-day row and zooming text (mission 73, PR 7 of 9)**, about
  3 minutes, on your iPhone and the iPad. Pick a day with four all-day
  items (add two throwaway all-day events if needed). In 3 Day or Week:
  two rows show, then "+2" under that day, and a down arrow sits at the
  left. Tap "+2": every all-day item shows and the arrow points up; tap
  the up arrow: back to two rows. Open it again and swipe to the next
  page: it comes back closed. In Day the same day says "2 more" and the
  arrow sits under the date. Pinch in on the hours: event titles and the
  all-day items grow (up to one and a half times); pinch out: back to
  today's size, never smaller. Long event names wrap onto more lines when
  the event is tall enough, and no letter is ever cut in half. A 15
  minute event shows only its title at the normal zoom (zoom in or tap it
  to see the time). **iPad at Largest text:** "10 AM" stays on one line.
  Narrow Week columns may break a long word across lines; say if Safari
  makes that look odd.
- **Calendar month dropdown and iPad side panel (mission 72, PR 6 of
  9)**, about 4 minutes. **iPhone:** in Day, tap "November": chips and a
  little month drop down and push the calendar down, the arrow turns up.
  Swipe the little month to January and tap a day: the calendar jumps
  there in Day and the dropdown closes. In Month, tap the title: only the
  chip row drops down; tap a chip and the month changes. In Schedule,
  scroll down a week, tap the title: the dropdown appears under the top
  bar and the list does not jump; tap a day and it lands right under the
  bar. Close and reopen the Calendar: the dropdown starts closed.
  **iPad held sideways:** in Week, tap the title: a panel opens on the
  left and the week moves over; with your menu set to "Always open" it
  squeezes to icons while the panel is open and comes back when it
  closes. Tap a day: the week jumps, the panel stays. In Schedule, scroll
  into next month: the little month follows and rings the day you are
  reading. Close Marshee and reopen: the panel is still open (it is
  remembered for you on this iPad). Turn the iPad upright, then close
  the panel. If you use a bigger Text size, upright the panel drops down
  instead of sitting beside. At Largest held sideways, event names in
  Week get short while the panel is open (your call to keep).
- **Calendar repeating events, "This one" or "All of them" (mission 71,
  PR 5 of 9)**, about 5 minutes, signed in as yourself (a parent). **Start
  on a throwaway event, never a real one.** In Google Calendar make an
  event that repeats every day at 7 AM for two weeks, called "Test
  repeat". Open
  Calendar in Marshee and tap Refresh until it shows. Its blocks show a
  small repeat mark. Drag one day to 7:30 AM: the sheet
  asks "This one", "All of them" or Cancel. Cancel: it goes back, nothing
  saved. Drag again, pick "This one": only that day moves, in Marshee and
  in Google. Drag a different day to 8 AM and pick "All of them": every
  day moves to 8 AM in Marshee and in Google, and the bar says "Moved
  every Test repeat to 8 AM" with Undo. **Write down what happened to
  the day you moved first** (did it stay at 7:30 or jump to 8?): Google's
  documents don't say, and the mission file needs the answer. Tap Undo:
  every day goes back to 7 AM. Drag one onto another day: only "This one"
  is offered, with a line saying why. On the iPad the sheet sits at the
  bottom. Only after all that, try it on a real repeating event.
- **Calendar drag to reschedule (mission 70, PR 4 of 9)**, about 5
  minutes, with a screen recording, on your iPhone and then the iPad,
  signed in as yourself (a parent). Use a throwaway event for the moves.
  Tap an event: it opens. Start a scroll on an event: the hours scroll.
  Swipe sideways starting on an event: the page turns. Hold an event about
  half a second: it lifts (bigger, outlined) with a small green time in
  the hours column (the top of the block sits right on that time); drag it to a new time and let go: it stays, and
  "Moved to ..." shows with Undo for 5 seconds. Tap Undo: it goes back.
  On Week, drag one to another day. Drag one to the bottom edge and hold:
  the hours scroll. Reload: the moved event is still there. Drag one day
  of a repeating Google event (like "Wake Up") and check in Google
  Calendar that only that day moved. Then sign in as a kid and as the
  Tablet: holding an event lifts nothing and a tap still opens it. Last,
  the old September bug: after all of that, swipe the page once more and
  make sure it still turns. Watch for the hours scrolling under a lifted
  event (that is the one thing no tool here can prove on a real iPhone).
- **Calendar sliding swipe (mission 69, PR 3 of 9)**, about 3 minutes,
  with a screen recording, on your iPhone and then the iPad. On 3 Day:
  drag slowly sideways and let go early (it springs back); drag slowly
  past halfway (it glides to the next 3 days); a quick flick (it turns);
  a diagonal drag (it scrolls the hours, never turns the page); swipe then
  pinch straight away (it springs back and zooms). Scroll to the
  afternoon, then swipe: the hours stay where they were. On Day the whole
  day slides with its own hours and date, like Google. Do the same on
  Week, Month and Year, and once with Reduce Motion on (pages turn
  instantly). Send the recording if anything sticks, flashes or lags.
- **Calendar + bubbles (mission 68, PR 2 of 9)**, about 1 minute, on
  your phone: open Calendar, tap the + (bottom right). The page dims, Task
  and Event pop up above it and the + turns into an X. Tap Task: the task
  form opens for the day you were on. Come back, tap + again, then tap the
  dark area: it closes. Check the bubbles look clear in dark mode too
  (Strange noted they are faint against the dim in dark; the words are
  crisp).
- **Calendar full screen layout (mission 67, PR 1 of 9)**, about 4
  minutes on your iPhone and the iPad. Open Calendar: no box and no side
  margins, "November" at the top left (no < > arrows), Today, View and
  Refresh at the top right. Tap + at the bottom right: the Event or Task
  sheet opens. Tap "November": the month sheet still opens. Today works,
  swiping still changes the day, pinch still zooms. Day view: the weekday
  and date sit in the corner above the hours. On the iPad held sideways
  the six views sit in a row at the top; held upright, or at a bigger Text
  size, the View circle comes back instead (say if you want the row
  upright too). On the kitchen tablet signed in as Tablet there is no +.
  At Largest text on the iPad, "10 AM" now stays on one line (fixed in
  PR 7, mission 73).
- **Calendar pinch to zoom (mission 65)**, about 5 minutes on your iPhone
  and the iPad. The 8 steps are in the mission file's "Phone test for
  Bryce": pinch on 2 PM and it stays under your fingers; in to about 3.5
  hours, out to about 21; pinching never changes the day; Day, 3 Day and
  Week share the zoom; on the iPad, fully zoomed out fills the screen with
  no blank band.
- **Wall tablet screensaver (mission 62)**, on the real kitchen tablet
  signed in as Tablet: leave it alone 30 minutes and see the slideshow
  (clock readable on bright photos?); tap it and land on the dashboard
  without pressing anything; after 10 PM see it go black, tap, and see it
  go black again after 2 minutes. Add a photo in Slideshow photos and see
  it join a running slideshow within the hour. If the clock is hard to read
  on a bright photo, say so: the shade can go one step darker.
- **Open Marshee on (mission 64)**, about 3 minutes: on your phone,
  Settings, "Open Marshee on", pick a page, sign out and back in: you land
  there. On the kitchen tablet signed in as Tablet: Settings shows a Wall
  tablet row (no "Open Marshee on" row of its own); open it, check the
  Slideshow card looks right without the Slideshow photos row, set "Open
  Marshee on" to Calendar, then let the slideshow start and tap it: it
  opens Calendar. Set it back if you like.
- **On this day (mission 66)**, whenever a photo's anniversary comes up:
  on the kitchen tablet, a photo taken on today's date in an earlier year
  shows soon after the slideshow starts, with "2 years ago today" (or "A
  year ago today") in yellow where the date usually is. Say if the yellow
  is too loud or too quiet.
- **Neon usage watch (mission 62), until 2026-11-17:** glance at the Neon
  Usage chart once or twice. Compute should stay well under the free 100
  CU-hours a month with the tablet on all day. If it climbs fast, tell
  Claude (the photo cache on iPad Safari is the suspect).
- **Text size on the kitchen iPad (mission 58)**, about 3 minutes: sign in
  as Tablet, Settings: four "Aa" tiles. In landscape, Large should show the
  whole dashboard with nothing cut off, Larger the same layout bigger,
  Largest one widget per row. The side menu stays small and never scrolls.
  Your phone must look unchanged.
- **Morning briefing check (mission 48), 2026-11-08:** between 9 and 10
  AM Denver, did you and Emily each get "Good morning, ..." from Winnie?
  If not, see the mission file's Delivery, step 2.
- **Winnie and private habits (mission 47):** in Vercel add
  `ASSISTANT_OWNER_USER_ID` = your own id (from `GET /family`) to
  Production and redeploy. Until then Winnie sees non-private habits
  only. Then review Hill's H8 (a one-person hours habit she makes is
  private only when that person is you) and H6 (quarter-hour time entries).
- **PR C phone check** (about 5 minutes): on Today, a streak flame on a
  habit done 2+ days running; tap a habit name to open its stats; check
  the last habit of the day and see confetti once. On the iPad, open
  Whole family. Have Emily nudge you on a shared habit, then tap "Got it".
- **PR D phone check** (about 5 minutes): Manage, Chore chart; add a chore
  to a day, then on This week move one and skip one. In Settings add a
  short vacation and see Today say "You're on vacation", then delete it.
  On a Sunday, look for "You finished every chore last week" if you did.
- **PR E1 phone check** (about 5 minutes): on the dashboard, check a
  habit on the Habits tile and undo it; Customize, drag a tile by its grip
  on the iPad; tap Pick on Habits, turn two on and drag them into order.
- **PR E2 phone check** (about 5 minutes, on a Friday): the "Pick a day"
  card on Today and the dashboard; tap "Other day" on the iPhone and pick a
  date (the card leaves once; browsing the picker plans nothing). On the
  planned day, the habit sits in "Planned today" on the dashboard. On the
  Calendar, Week and Schedule show it with its icon; a check on a later
  planned day can mean "this week's goal is done" (decision 160).
- **PR F phone check** (about 5 minutes): Habits & Chores, the Report
  card at the bottom; flip Week, Month and Year, and the arrows. On the
  iPad, check the small Month squares are easy to read. As a parent, tap
  Emily's chip. New habit: pick a life area and tap an idea chip; for a
  chore, the Chore ideas under Name. Look for the new "No phone in bed"
  icon. Try Together with only yourself and see "Pick at least two
  people, or choose Just me."
- **Hours tracker phone check** (about 5 minutes): New habit, Track:
  Hours, 10 hours a week. On Today tap + and add 1 hour; see the bar and
  "9 hours left, about N a day". Open its stats page and delete that
  entry. Under a goal, add an hours plan and log from This week. On the
  iPad, look at Whole family.
- **Ongoing goals phone check** (about 3 minutes): New goal, tap Ongoing
  and see the date box grey out; save and see the "Ongoing" tag on the
  card and "Ongoing" on its page. Scroll the Goals list to the very
  bottom: if the + still covers a card, screenshot it where it happens.
- **Whole family iPad check** (about 5 minutes): Settings, Manage family,
  drag the Family order into Bryce, Emily, Ledger, Eleanor, Lucy. Open
  Habits & Chores, Whole family, in portrait and landscape: swipe sideways
  with a finger, scroll one column, tap a check, try Filter.
- **Slideshow photos phone check (mission 57)** (about 5 minutes): on your
  iPhone, Settings, Slideshow photos, Add photos, and pick 3 or 4 real
  photos from your camera roll (include one taken in portrait). Watch
  "Adding N of M photos". Tap one: is the "Taken" date right? Add a
  caption, tap Done, reopen it. Delete one. This is the first real test of
  iPhone (HEIC) photos and their dates.
- **Tablet login setup** (about 5 minutes): on your phone, Settings, Manage
  family, "Set up a tablet login", choose the Tablet password, Create. On the
  tablet: Settings, Sign out (it is still Emily, so one tap), tap the
  "Tablet" chip at the bottom, enter that password. Then on the tablet try
  Settings, Sign out: a wrong admin password is refused, yours signs it out.
- **L5 iPad check** (about 5 minutes): sideways, Plans & Goals: This
  week two across; Goals three columns with "No goals here yet" under an
  empty area; Vision three across; a goal page as two panels. Upright:
  Goals two columns; tap Done and check two or three areas still use both
  columns. Open a recipe: icon tile by the title, Ingredients beside the
  Steps; tap Recalculate under Nutrition, Edit under Cookbooks and Tags,
  and check each sheet opens on screen (iPad Safari is the unproven
  browser for sheets inside a container). On your phone, a recipe reads
  Ingredients, Instructions, Notes, Rating, Nutrition, Cookbooks, Tags.
  Glance at Hill's 248 (circles, not pills), 249 (Cooked today in the
  Rating card) and 251 (that phone order).
- **Landscape Calendar check** (about 3 minutes): on the kitchen iPad
  sideways, open Calendar, Schedule: a month card on the left; tap a day
  and the list jumps there; scroll and the ring follows. Month: 4 events
  a day you can read. Week: titles and times readable. Year: 4 across.
  Upright, Schedule is the list alone as before.
- **Landscape Habits check** (about 5 minutes, mission 53): on the
  kitchen iPad sideways, open Habits & Chores. Mine shows four time-of-day
  columns; tap ‹ to yesterday and see "Looking back. Past days are view
  only." with no check buttons, then Today. Open Whole family: all five
  of you appear at once (they should appear right away, not after a few
  seconds). Tap Filter, hide one person. Open Manage, Chore chart, the
  Report icon and one habit's stats. On your phone, Whole family shows a
  shared habit once in each person's card. Look at Hill's 259 to 263.
- **Landscape dashboard check** (about 2 minutes): turn the kitchen iPad
  sideways and reload the dashboard: the tiles fill the screen in 4
  columns, there is no "Dashboard" title, and Customize sits in the top
  bar next to the Marshee wordmark. Open Customize, change a size, reload. On a day with Planned today or Pick a day, the cards
  sit two across. On the Habits tile, open an hours habit's log sheet and
  check it covers the whole screen (iPad Safari is unproven).
- **Landscape forms and Settings check** (about 5 minutes, L6): on the
  kitchen iPad sideways, open New habit: two columns, with Save small at
  the bottom right. Edit a habit: Archive and Delete are small and on the
  right under Save. Open New task and Profile: centered, not full width.
  Settings: two columns. Tap Menu style and, on the tablet login, Sign out:
  each sheet should cover the whole screen (iPad Safari is unproven, and
  Sign out was never tested because the test copy has no active tablet
  login). Manage family: drag the Family order and put it back. Feedback:
  tap a report and read it on the right, switch New and Done and see
  nothing open by itself. Paste a recipe, or use a photo, and see the full
  form go two columns. Upright, Feedback opens as a sheet. If any Hill call
  bothers you, the ten are 274 to 283 in
  `.avengers/missions/mission-54-ipad-landscape-l6-forms-settings.md`.
- **Calendar widget check** (about 5 minutes): on the iPad, Customize,
  Add widget, Calendar; try each size. Extra large with 7 days: days wrap
  onto a second row and titles stay readable. Tap "+N more" and land on
  that day's Schedule. Turn on Tasks only, then Whole day, reload. On the
  phone, Extra large stacks the days. Look at Hill's 240 (the wrapped
  7 days) and 241 (done items sink) while you're there.
- **Dashboard widgets iPad check** (about 5 minutes): on the iPad, see the
  4-column dashboard; check the Small Inventory tile isn't cut off. Open
  Customize, tap Chores today, switch it to Large and back; add a second
  Habits widget, then Remove it.
- **Review Hill's dashboard calls:** 200, 201 (amended by 209), 203 and
  212 in `.avengers/missions/mission-43-dashboard-widgets-w1.md`.
- **Delete the commented production `DATABASE_URL` line in `.env`**
  (host `ep-hidden-surf-`). It isn't used, but AGENTS.md says no dev
  machine should hold it. No agent edits `.env`.
- **Delete `FAMILY_PASSWORD` from `.env` and from Vercel.** Nothing in the
  code reads it, and its rollback window has passed. (Details moved to
  `docs/history/structure-rationale.md` in mission 54.)
- **Kids and chores:** once a kid profile exists, a kid tapping a shared
  chore on the chart should see "Ask a parent to change a shared chore."
- **Review Hill's medium calls:** 94, 95, 104, 110, 111 (PR C); 117, 121,
  122, 123 and 127 (PR D; 130 goes with 127); 135, 136, 137 and 149
  (PR E1); 156, 159, 160 and 161 (PR E2); 163, 167, 170, 172, 179 and 181
  (PR F); 188, 191, 192, 197 and 198 (hours tracker). Plan:
  `.avengers/plans/habits-chores-v1.md`.
- **Optional:** confirm the family-hub origin in the desktop app (Help,
  Troubleshooting, Review Pinned Git Origins) so the app's merge button
  works. Delete the "zz m31" to "zz m35" test habits, the four
  "zz m37" habits, the "zz m37 Commissions" goal, the four "zz m38"
  goals, the deactivated "zz m41 test renamed" profile and the deactivated
  "zz m39 Tablet" device on dev whenever.

**Waiting on Bryce:**
- **Google copy test (mission 56, about 5 minutes):** follow "Bryce's test"
  in `.avengers/missions/mission-56-calendar-sync-pr2.md`: add "Marshee
  test" tomorrow with your main calendar ticked, check Google; edit the
  title, check again; delete it, check it leaves Google. If all good, switch
  the main calendar to "Both ways".
- **Google to Marshee test (mission 60, about 5 minutes, after the PR 2
  test):** follow "Bryce's test" in
  `.avengers/missions/mission-60-calendar-sync-pr3.md`: switch your main
  calendar to "Both ways", open Calendar, see your Google events appear;
  add, rename and delete a test event on each side and watch it follow.
- **Mission 61 structure note to review:** `docs/structure/calendar-sync.md`
  was widened on Captain's ruling (the `turnedOnAt` single writer, the
  pull-run test harness, `EVENT_SYNC_SELECT` wording), marked "for Bryce to
  review". Say yes and the next chat changes it to "Bryce approved".
- **Dev database:** apply mission 61's `turnedOnAt` column to the dev branch
  with `npx prisma migrate deploy` (the auto mode safety check refused it for
  Claude). Production gets it on merge. Until then a local dev server breaks
  on Synced calendars.
- **Google link from the home-screen app:** on your
  phone open the installed Marshee icon, Settings, Synced calendars, and link
  an account. Check you land back on the page signed in. This has only been
  checked in a normal browser, and the real Link button has never been seen
  with live Google keys.
- **PR A is live:** press Recompute streaks once (Settings). The production
  counts are checked (all 0: no habits existed yet; mission 30 file).
- **Look at the Sunday recap** on the first Sunday after 2026-11-04. It has
  only been tested, never seen on a real Sunday.
- **Eaten tap after a swipe**: the fix landed in mission 27 (F3). Sixty seconds
  on a phone: swipe a Shopping row a little, let go, tap it; then swipe one
  open, tap an action, tap the row. Both taps should work.
- **Touch vs. scroll** for swipe inside the calendar's timeline scroller: only
  testable on a real device.
- **Assistant API production setup** (after PR #28): put the token hash in Vercel
  as `ASSISTANT_API_TOKEN_HASH`, paste the token into Home Hub, then change
  Bryce's own Marshee password.
- **Kid logins are Bryce's call.** P3's role gates are live (above), so a
  kid profile (no password) is safe to create from Settings, Manage family.
  Giving a kid a password is a separate decision.

**Open, not scheduled:**
- **Habits look follow-ups (mission 119 gate NOTEs)**, all small:
  1. Scale `FIT_COLUMN_MIN` with Text size: at Largest, 220 to 240px
     Whole family tiles let the streak and star chip spill a few px, and a
     330 strip column switches to tiles from about 104% Text size. The
     one-child streak wrapper F3 added in `HabitLookItem` tiles does nothing
     (Strange); remove it or give `StreakFlame` a wrap mode.
  2. A pure "which skip actions" helper with a test (the hours-row guard in
     `habitSkipActions.tsx` has no committed test).
  3. No Undo skip from Tiles (Bryce's point 6; his phone check decides).
  4. List titles break mid-word in 220 to 256px columns (`hyphens-auto`).
  5. Split a `habits-look.md` companion out of `docs/structure/habits.md`
     (399 lines); STRUCTURE.md slimming; rename `habitSkipActions.tsx` to
     PascalCase; the Tablet block heading literal on the Settings page; the
     two hand-drawn flame copies in the family columns lack nowrap.
- **Habit pictures follow-ups (missions 118 and 120 gate NOTEs).** (1)
  A and B (No picture under an empty search, a Current tile) and the
  tighter "Run" were built in mission 121. (2) The matcher ignores Kind = Quit ("Sleeping in" as a Quit
  habit shows sleep-8-hours). (3) Code, small: `pictureToSave` could
  return a narrower type; `HabitPictureField`'s why line reads the raw
  stored value, so a removed library id would say "You picked this";
  search icon gap at Largest is 7px (`pl-12` would make it 12); the
  picker's `scrollIntoView` on the page sheet is unchecked on iOS Safari;
  the Ministering idea chip picture is faint in light mode.
- **To-do by person follow-ups (mission 117 gate NOTEs)**, all small:
  merge the three "Emily, Sam and Alex" name joiners (`briefing.ts`,
  `calendarDeleteRules.ts`, `weeklyPlanSessionVocabulary.ts`) into one
  neutral `src/lib/joinNames.ts` (Lists now borrows Weekly Planning's);
  `PeopleFilterSection.tsx` draws each chip with its own
  `!hiddenPeople.includes` (could take `isPersonShown`); `taskPasses` in
  `calendarFilter.ts` could take `{ people: { userId }[] }` so
  `todoFilter.ts` drops its cast; `loadTodoCounts` and the `todoCounts`
  prop now carry more than counts (rename to `loadTodoCardsData`);
  `CalendarFilterSheet.tsx` keeps its own copy of the group heading class
  (`FILTER_GROUP_LABEL`); the shared filter words still live in
  `habitVocabulary.ts`. A saved Everyone filter paints the whole list for
  a moment before narrowing, as Habits does (a cookie would cure both).
- **Feedback forwarding (mission 90, family copies PR 9).** Setup steps are
  in `docs/new-family-copy.md` (mission 95). If forwarding fails (your copy
  down, or the 10 per family / 30 total per hour cap), the family still sees
  "Sent" and keeps their own copy; you just don't get it. Wording to decide
  some day: the inbox subtitle "What the family sent from
  Send feedback." now also covers relatives' reports. A family name saved in
  `HouseholdSettings` wins over `FAMILY_NAME`; when the setup wizard (PR 6)
  saves one, decide whether the inbox adds "family" after it.
- **Meal Plan follow-ups from mission 99** (small): lock the `MealPlan` row
  before the prune and week delete count it (two phones at the same instant
  could lose a meal); the Add to meal plan "Planned" tag misses a week whose
  only meal is on its Sunday; the delete-week trash button is 36px, under
  the 44px floor (`WeekCard.tsx`, `h-11 w-11`).
- Winnie's shopping store list is still the built-in six
  (`src/lib/assistant/schemasShopping.ts`, `z.enum(STORES)`). If Bryce edits
  his own store list, teach the Assistant API the saved list (family copies
  PR 4 follow-up).
- Store list edits read, change and save with no row lock: two parents
  editing in the same second, the last save wins (Vision, PR 4; rare).
- `SwipeActions` danger buttons are white on a light red in dark mode,
  about 2.4:1, under the 4.5:1 floor, on every danger swipe app-wide
  (Strange, PR 4; pre-existing).
- Parent PIN follow-ups (mission 82 gate NOTEs): the PIN check's catch
  logs nothing; the lock panel is taller, so the keys drop 8px when a lock
  starts; RewardSheet's plain refusal branch does not clear the PIN error;
  a stale "no PIN set" lasts until reload; mock D's "Parent PIN" heading
  is missing on the Add-reward version; the settings page fallback copies
  `loadPinStatus`'s default; the words-with-numbers rule could go
  app-wide (Bryce's call); tablet habit star values are parked (plan).
- Rewards page follow-ups (mission 81 Delivery): a refused redeem can
  show a stale bank (the board keeps its own copy); Done and Undo redeem
  look disabled for about a second after a redeem; the star rain is per
  frame (120Hz gets double) and ignores the Celebrations switch (Reduce
  Motion only); the Repeats tag moves after a redeem; Hide earned slides on
  reload; the app never sets `color-scheme: dark`; `briefingDateLabel`
  could join `householdDate.ts`; STRUCTURE.md's calendar doc sizes are
  stale since mission 70; RewardSheet's "Save", "Add", "Delete" are inline.
- Star flight follow-ups (mission 80 gate NOTEs): two overlapping checks
  for one person where one fails cancel both rings (the number stays
  right); the all-done pill now looks like the Undo bar if both show at
  once; the Settings switch row is copied in two components; the confetti's
  particle numbers are still typed in `HabitConfetti.tsx`; rewards.md's
  "reading the preference any other way" sentence should except the two
  Settings switch rows; `HoursLogButton`'s onClick type is loose.
- Rewards follow-ups (mission 79 Delivery): checking a carried row on
  Today makes it vanish with no on-screen Undo (the habit's stats page
  can still undo it for 7 days); a past day shows today's star bank; a
  done chip shows the habit's current value, not what was paid; the chip
  sits in three different spots (Mine subtitle, family title line, wide
  card); Captain proposes a STRUCTURE.md line that split test files name
  their siblings whatever forced the split (needs Bryce's yes);
  `habitsToday.ts` is 361 lines, split it before the next stars field;
  dashboard reads Late checks even for the Tablet login.
- Calendar Search keyboard (mission 75 phone test, 2026-11-12). Bryce:
  "The keyboard doesn't automatically appear I have to click into the
  box." Everything else in the PR 9 test passed ("2 is good. 3 is good.
  4,5&6 are good."). iOS Safari only opens the keyboard inside a tap, and
  the search box appears after the tap has ended. The PR 9 chat
  recommended leaving it (one extra tap); the fix would be opening search
  as an overlay inside the same tap. Bryce hasn't decided.
- Calendar person colours follow-ups (mission 77 Delivery): fade
  earlier-today events in Schedule, Search, the widget and Month once over
  (Bryce said yes, own PR); EventCard comment still says "background
  shorthand"; AllDayEventBar calls `useToday()` itself (could take `today`
  as a prop); all-day `isPast` is exact only west of UTC; the now-line may
  clip 5px at 00:00.
- Calendar all-day row follow-ups (mission 73 Delivery): one-line and
  two-line titles can still end "pre-..." (a hyphen before the ...) in
  some columns; Month still says "+3 more" (decision 13 wants "3 more",
  words go in `calendarViewVocabulary.ts`); `TimelineGrid.tsx` is at 400
  lines (next feature moves the all-day open state to
  `src/lib/useAllDayExpand.ts`); `appChrome.ts` should use
  `readRootFontPx`.
- Calendar drag follow-ups (mission 70 Delivery): `usePagedSwipe.ts` and
  `useTimelineDrag.ts` are over the soft cap (split on next touch).
- Calendar repeating follow-ups (mission 71 Delivery): the Largest
  15-minute overlap was fixed in PR 7 (mission 73). On the iPad held sideways at Largest, the docked
  sheet can cover a block dropped low on screen (the sheet's line still
  says the time). `useEventMoves.ts` splits its series half into
  `useSeriesMove.ts` on its next feature. Still to decide later: "This one
  or All of them" in the edit form and on delete, and "This and following".
- **Calendar zoom first-frame flicker (mission 65, Strange pass 3 NOTE):**
  on a fresh iPad load the hour lines may jump once. Fix: move the
  `useTimelineZoom` call in `TimelineGrid.tsx` below its sizing layout
  effect, or `flushSync` the ResizeObserver callback. (Short titles losing
  letter tails at Largest was fixed in PR 7, mission 73.)
- Dev only, fixed 2026-11-08: the "X is not defined" crash from a type
  re-exported in a "use server" file (`PersonInfo`, `HabitInput`, then
  `RecipeIngredientSuggestion` and the put-away types). None are left, and
  `src/lib/useServerExports.test.ts` now fails the Gauntlet if one comes
  back. Components import such types from their `src/lib/` home.
- STRUCTURE.md is 1,064 lines after mission 59 moved 13 long
  single-feature entries into `docs/structure/` companion files (stories
  were already in `docs/history/structure-rationale.md`, mission 54). The
  next pass is due at 1,264 lines.
- Hours tracker follow-ups (mission 37 Delivery): a page left open over
  Saturday night shows last week's total in the sheet until reloaded; the
  Who hint says "checks" on an hours habit.
- The Edit screen says "Edit habit" for a chore and doesn't light the
  house icon (found by Strange in PR F, older than it).
- Inventory collapse state doesn't persist across reloads; Shopping has no
  collapsible groups; no per-item "usual store".
- Google copy follow-ups (mission 56 Delivery): a copy that fails is only
  visible on the event's sheet, not right after Save (a small marker later);
  Try again does nothing on a calendar switched off since; a calendar linked
  before PR 2 shows no "Read only" until it is relinked.
- Google to Marshee follow-ups (mission 60 Delivery; the code ones were
  fixed in mission 61). Both need Bryce's wording first: "Up to date" can
  sit beside the reconnect banner; the locked "Already synced through" row
  gives no reason when the other link needs reconnecting. From mission 61:
  a handover that drops a "Marshee to Google" twin row leaves that twin on
  Google (deleting it needs a Google call), so the next full pull can bring
  it back in once; a failed handover whose turn-back-off write also fails
  stays on (two failures in a row).
- **Structured ingredients tripwire is at 3 of 4.** If a fourth feature needs
  them, stop working around it and build them.
- Untracked `.agents/skills/avengers/` and `.codex/` in the main checkout were made
  by Bryce's Grok bot. Left uncommitted on purpose.
- Calendar full screen PR 1 follow-ups (mission 67 Delivery): Day view's
  all-day habit pills are 26px beside 24px event bars (`HabitDayPill.tsx`,
  a small code fix). (iPad Largest hour labels: fixed in PR 7, mission 73.)

# Making a new family copy of Marshee

This is the checklist for giving one relative's family their own private
Marshee. Follow it top to bottom, one family at a time. It takes about
15 minutes once you've done it once. No Claude needed.

**What a "copy" is.** The same app and the same GitHub repo, but its own web
address, its own database (Neon), its own photo store (Vercel Blob) and its
own secrets. Their data can't mix with yours, because it lives somewhere
else entirely. When you merge a change to `main`, every copy rebuilds itself.

**Words used below.**

- **Secret**: a long random value that unlocks something. It goes straight
  from your clipboard into Vercel and nowhere else: never in a chat, a text,
  an email or git.
- **Sensitive** (in Vercel): a switch on an environment variable. Once saved,
  even you can't read it back. Turn it on for every secret.
- **Redeploy**: Vercel only picks up a changed setting when it builds again.
  Every time this page says "redeploy": Vercel, the copy's project,
  **Deployments**, the top deployment, the **⋯** menu, **Redeploy**, then
  **Redeploy** again in the box.

Plan and background: `.avengers/plans/family-copies-v1.md`. Rules for the
setup code and checklist: `docs/structure/family-copies.md`.

---

## Once, before the first family (10 minutes)

Do this once, not per copy.

1. **Vercel plan.** Your team, Marsh Team, is already on **Pro**. Copies
   need Pro: Hobby forbids charging anyone, and on Hobby every copy shares
   one monthly allowance with your own. Keep it on Pro.
2. **A fresh feedback key.** You don't know if your current
   `FEEDBACK_INBOX_KEY` is saved anywhere, and Vercel won't show it again.
   No family copy uses it yet, so replace it now:
   1. In Terminal, run this. It copies a new key to your clipboard and
      shows nothing:

      ```bash
      openssl rand -base64 32 | tr -d '\n' | pbcopy
      ```

   2. Paste it into a new password manager note called **"Marshee
      feedback key"**. Save.
   3. Vercel, your own `family-hub` project, **Settings**, **Environment
      Variables**, find `FEEDBACK_INBOX_KEY`, click **⋯**, **Edit**, paste
      the key over the old value, keep it **Production** only and
      **Sensitive**, **Save**. Then redeploy your copy.
   4. Every family copy gets this same key as `FEEDBACK_FORWARD_KEY`
      (section 2, the shared table).
3. Do the **Dress rehearsal** at the end of this page.

---

## 0. Before you start (2 minutes)

1. Decide these five things and write them in a new note in your password
   manager called **"Marshee copy: Smith family"** (use the real name). This
   note is your **copy ledger**: one per family, and it is how you'll keep
   the copies apart later.
   - **Family name, written in full**, the way you want it in your feedback
     inbox: "Smith family", not "Smith".
   - **Short name**, lowercase, no spaces: `smiths`. It is used for the web
     address and the project names below.
   - **Web address**: `smiths.themarshandco.com`. Your own copy is
     `marshee.themarshandco.com`, so never use `marshee` for a relative.
   - **Time zone**: where the family lives. Common ones:
     `America/Los_Angeles` (Pacific), `America/Denver` (Mountain),
     `America/Phoenix` (Arizona), `America/Chicago` (Central),
     `America/New_York` (Eastern). This can't be changed safely once the
     family has added anything, because saved dates depend on it.
   - **AI and price**: free with AI on (`AI_ALLOWANCE_CENTS=300`), your
     current choice. Section 9 has the other options.
2. Have the three shared values open in your password manager (the same
   for every copy): your Google sign-in **client ID** and **client secret**,
   and the **Marshee feedback key** from "Once, before the first family".

---

## 1. The database: a new Neon project (3 minutes)

1. Go to **console.neon.tech** and sign in.
2. Click **New Project**.
3. **Project name**: `marshee-smiths`. Every relative's project starts with
   `marshee-` and the short name, so yours (and anything you might delete
   later) is easy to tell apart.
4. **Region**: **AWS US West 2 (Oregon)**. Marshee's server runs in Oregon
   (`pdx1` in `vercel.json`), so the database should sit next to it.
5. Leave everything else as it is. Click **Create**.
6. On the new project's page, click **Connect**.
7. In the box that opens, check the top: the **project** name says
   `marshee-smiths`. Branch, database and role can stay as they are.
8. Turn **Connection pooling off**. Your own copy uses the direct
   (not pooled) address, and the database update step that runs on every
   deploy needs the direct one.
9. Look at the connection string it shows. It looks like
   `postgresql://neondb_owner:••••@ep-quiet-river-a1b2c3d4.us-west-2.aws.neon.tech/neondb?sslmode=require`.
   The part from `ep-` up to the first dot (`ep-quiet-river-a1b2c3d4` in the
   example) is this database's **endpoint name**.
10. Write the **endpoint name** (only that part, never the whole string) in
    the copy ledger. Check it is **not** the endpoint name of any other
    family's ledger note. Section 7 uses it again.
11. Leave this tab open. You'll copy the whole string in section 2.

---

## 2. The app: a new Vercel project (6 minutes)

### Create the project

1. Go to **vercel.com**, open the **Marsh Team** account (the same place as
   your `family-hub` project).
2. Click **Add New…**, then **Project**.
3. Find the `family-hub` repository in the list and click **Import**.
4. **Project Name**: `marshee-smiths` (the same as the Neon project).
5. Leave Framework (Next.js), Root Directory and the build settings alone.
   The build command comes from `vercel.json`.
6. **Don't add any environment variables on this screen.** Click **Deploy**.
7. The first build **fails**. That's expected: it has no database yet.
   Click **Continue to Dashboard** (or open the project from the dashboard).

### Production builds only (no previews)

A copy must build only from `main`. Preview builds would just cost build
time, since every relative's settings are set for Production only.

8. In the project, open **Settings**, then **Build and Deployment** (on
   some screens it's under **Git**; search the settings for "Ignored").
9. Find **Ignored Build Step**. If it offers a choice, pick **Custom** (or
   "Run my Bash script"), then paste this exactly:

   ```bash
   if [ "$VERCEL_ENV" == "production" ]; then exit 1; else exit 0; fi
   ```

   It is Vercel's own example and means "build only for production, skip
   everything else" (in this box, exit 0 means skip). Click **Save**.
   This lives in each copy's settings, never in `vercel.json`: that file is
   shared by every copy and your own, and your own project still builds
   previews for pull requests.
10. On **Settings**, **Environment Variables**, check that **Automatically
    expose System Environment Variables** is ticked (it is by default). The
    line above needs it to know which kind of build it is.

### Environment variables

11. Open **Settings**, then **Environment Variables**.
12. Add each setting in the three tables below, one at a time:
    - Type the **Key** exactly as written (capitals and underscores matter).
    - Paste the **Value**.
    - **Environments**: tick **Production only**. Untick Preview and
      Development.
    - **Sensitive**: on for every row marked "secret".
    - Click **Save**.

For each secret you make yourself, run this in Terminal. It makes a new
random value and puts it on your clipboard without showing it, then you
paste it straight into Vercel:

```bash
openssl rand -hex 32 | tr -d '\n' | pbcopy
```

`TOKEN_ENCRYPTION_KEY` is the one exception: it must be a different shape
(32 bytes written as base64), so it has its own command:

```bash
openssl rand -base64 32 | tr -d '\n' | pbcopy
```

**Fresh for every copy** (never copy these from your own project or another
family's):

| Key | Value | Secret? |
|---|---|---|
| `DATABASE_URL` | The whole connection string from section 1, step 9 (click the copy button in Neon). Do the check in section 7, step 1 **before** you click Save. | secret |
| `SESSION_SECRET` | `openssl rand -hex 32 …` | secret |
| `CRON_SECRET` | `openssl rand -hex 32 …` | secret |
| `TOKEN_ENCRYPTION_KEY` | `openssl rand -base64 32 …` (the base64 command) | secret |
| `SETUP_CODE` | `openssl rand -hex 32 …`. **Before saving**, also paste it into the copy ledger: you need it in section 8 to build the setup link. | secret |
| `ANTHROPIC_API_KEY` | The family's own Anthropic key, made in its own workspace with a spend limit. See "The family's Anthropic key" below. | secret |
| `OWNER_SUPPORT_KEY` | **Optional for now.** `openssl rand -hex 32 …`, a different one for each family, and never set on your own copy. It opens the read-only support door your Owner console will use. Leave it out and the door stays off. The full step comes with the console. | secret |

**Set for this family** (plain values, not secret):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE` | The time zone from section 0, for example `America/Los_Angeles`. A typo makes the build fail on purpose, so you'll know. |
| `FAMILY_NAME` | The family name in full, for example `Smith family`. Shown beside their feedback in your inbox only until they finish setup; after that, the name they type in the setup wizard is used instead. |
| `AI_ALLOWANCE_CENTS` | `300` ($3 of AI a month) if AI is on. Leave it out (or `0`) to start with AI locked. See section 9. |
| `STRIPE_PAYMENT_LINK_URL` | **Required.** Your $5 a month Stripe payment link (starts with `https://`). Without it an admin whose AI is locked or used up has no next step. |

**Shared** (the same value in every copy, from your password manager):

| Key | Value | Secret? |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Your Google sign-in client ID | secret |
| `GOOGLE_CLIENT_SECRET` | Your Google sign-in client secret, pasted from your password manager | secret |
| `FEEDBACK_FORWARD_URL` | `https://marshee.themarshandco.com/api/feedback-inbox` | no |
| `FEEDBACK_FORWARD_KEY` | The **same** value as `FEEDBACK_INBOX_KEY` in your own project (at least 32 characters) | secret |

**Never set on a relative's copy.** These belong to your copy only. Setting
one by mistake would switch on your features (or switch off their setup):

- `MARSHEE_OWNER_COPY` (this one makes `/setup` disappear and turns on
  Winnie and unlimited AI)
- `FEEDBACK_INBOX_KEY`
- `WINNIE_WEBHOOK_URL`, `WINNIE_WEBHOOK_KEY`
- `VOICE_API_TOKEN`, `ALEXA_SKILL_ID`
- `ASSISTANT_API_TOKEN_HASH`, `ASSISTANT_OWNER_USER_ID`
- `BLOB_READ_WRITE_TOKEN` (a laptop-only setting; section 3 connects the
  photo store instead)
- `FAMILY_PASSWORD` (an old setting nothing reads any more)

13. When all of them are in, scroll the list once and compare it to the
    tables: every row of the three tables is there (one fewer if you left
    out `AI_ALLOWANCE_CENTS`), each marked **Production**. (`BLOB_STORE_ID`
    joins them in section 3.)

### The family's Anthropic key

Each family gets its own key, so its AI spend is separate from yours and has
its own hard limit. Marshee's monthly allowance is the soft limit; the
Anthropic limit is the one that can't be passed.

14. Go to the Anthropic console (**platform.claude.com**, the same place as
    your own key), open **Settings**, then **Workspaces**.
15. Click **Create Workspace**. Name it `marshee-smiths`.
16. Open **Settings**, **Spend limits**, find the `marshee-smiths`
    workspace and set its **Monthly spend limit** to **$5**. (The app
    stops at $3 with the allowance; the extra room covers the last call
    before the app notices.)
17. Still in that workspace, open **API Keys**, click **Create Key**, name it
    `marshee-smiths`. Click the copy button and paste it straight into
    Vercel as `ANTHROPIC_API_KEY`. Anthropic shows it only once.

### If you lose the feedback key later

Make a new one the same way as "Once, before the first family", step 2,
then put it in your own `FEEDBACK_INBOX_KEY` **and** in `FEEDBACK_FORWARD_KEY`
on **every** relative's copy, redeploying each. Until both sides match,
feedback still works for the family; you just don't receive it.

---

## 3. The photo store: a private Vercel Blob store (1 minute)

The wall tablet's slideshow photos live here. Each copy has its own.

1. In the `marshee-smiths` project, open the **Storage** tab.
2. Click **Create Database** (or **Create**), pick **Blob**, click
   **Continue**.
3. **Name**: `marshee-smiths-photos`. **Access**: **Private**.
4. Click **Create**. When it asks which environments to connect, tick
   **Production only**. If it offers "Add a read-write token env var to
   this connection", leave that **unticked**. Click **Connect**.
5. Back in **Settings**, **Environment Variables**: you should now see
   `BLOB_STORE_ID` (and `BLOB_WEBHOOK_PUBLIC_KEY`) for Production. Vercel
   added them; you paste nothing. The app signs in to the store on its own,
   so there is no Blob password to keep.

---

## 4. The web address (2 minutes, then a short wait)

1. In the project, open **Settings**, then **Domains**.
2. Click **Add Domain**, type `smiths.themarshandco.com`, click **Add**. If
   it asks, pick "Connect to an environment: Production".
3. Vercel says the address isn't set up yet and shows a **CNAME** record:
   a **Name** (`smiths`) and a **Value** (something ending in
   `vercel-dns.com`). Click the copy button next to the value.
4. In a new tab, go to **dash.cloudflare.com** (themarshandco.com's DNS
   lives at Cloudflare) and open **themarshandco.com**.
5. Open **DNS**, then **Records**, click **Add record**.
6. **Type**: CNAME. **Name**: `smiths`. **Target**: paste the value from
   Vercel. **Proxy status**: click the orange cloud so it turns grey
   (**DNS only**). Vercel handles the secure connection itself, and the
   orange cloud gets in its way.
7. Click **Save**.
8. Back in Vercel's **Domains** page, wait until the address shows
   **Valid Configuration** (usually a minute or two; refresh the page).

---

## 5. Google Calendar: register the new address (2 minutes)

All copies share your one Google sign-in client. Google only sends people
back to addresses on its list, so every new copy's address goes on it.

1. Go to **console.cloud.google.com** and pick the project that holds
   Marshee's Google sign-in.
2. Open **Google Auth Platform** (older screens call it **APIs & Services**),
   then **Clients** (or **Credentials**).
3. Click Marshee's **Web client** (the one already listing
   `https://marshee.themarshandco.com/api/google/callback`).
4. Under **Authorized redirect URIs**, click **Add URI** and type exactly:
   `https://smiths.themarshandco.com/api/google/callback`
5. Click **Save**. Google says a change can take from 5 minutes to a few
   hours to start working, so do this step early (it's fine to do it right
   after section 4).
6. **Check the publishing status.** Open **Audience** (older screens: **OAuth
   consent screen**). It must say **In production**. Never switch it back to
   **Testing**: in testing mode Google throws away calendar links after 7
   days, so every family would have to re-link every week. Because the app
   is in production but not verified by Google, each person sees a "Google
   hasn't verified this app" screen once and taps **Advanced**, then
   **Go to smiths.themarshandco.com (unsafe)**. The app explains this
   itself: on **Settings**, **Synced calendars** (`/settings/calendars`),
   until a person has linked an account, **Link a Google account** opens a
   four-step guide, "Linking Google, step by step", with pictures of the
   screens they'll see (steps 2 and 3 show their copy's own address). Anyone can reopen it with
   **How linking works** on the same page. You don't need to explain it.
7. Leave the **Test users** list alone. It only matters in testing mode.
8. **The 100-person limit.** An unverified app can be used by at most 100
   Google accounts in total, across every copy, for its whole life. Write
   the number of Google accounts each family links in their ledger note, so
   you can see it coming.

---

## 6. Deploy and check it built (3 minutes)

1. Redeploy (Deployments, top deployment, **⋯**, **Redeploy**).
2. Click the new deployment to watch it. When it says **Ready**, open the
   **Build Logs** and use the search box to find `migrate-on-production`.
   You should see:
   - a `migrate-on-production` line that ends with `running prisma migrate deploy`
     (inside backticks in the log)
   - a few lines later, Prisma's `All migrations have been successfully applied.`

   That proves the build set up the new, empty database. If the build
   failed instead, the log says why; the most common ones are a typo in a
   setting name or the time zone, or a pooled `DATABASE_URL`.
3. Open `https://smiths.themarshandco.com` on your phone.
4. The sign-in page must say: **"This Marshee isn't set up yet. Open the
   setup link you were sent to create your family."** It lists nobody.

---

## 7. The safety check: this copy's database is its own (2 minutes)

This proves the copy can't see your family's data or another family's.
Do all three parts. If any part fails, stop and don't send the setup link.

1. **Before you saved `DATABASE_URL`** (section 2): the endpoint name in the
   string you pasted (the `ep-…` part, before the first dot) matched the one
   in the `marshee-smiths` copy ledger, and matched no other family's ledger.
   If you aren't sure you checked, delete `DATABASE_URL` in Vercel, copy it
   again from the `marshee-smiths` project in Neon, check, save, redeploy.
2. **The sign-in page is empty** (section 6, step 4). Your database and
   every family that has finished setup have people in them, so an empty
   sign-in page means this copy isn't pointed at any of those.
3. **The tables landed in the right Neon project.** In Neon, open
   `marshee-smiths`, then **Tables**. You should now see Marshee's tables
   (for example `User`, `GroceryItem` and `_prisma_migrations`). Before the
   deploy that list was empty. That proves the build wrote to this project
   and not another one.

Part 2 alone can't tell two brand-new empty copies apart, which is why
part 1 (the ledger) and part 3 exist. Prepare one family at a time.

---

## 8. The setup link (2 minutes, then later 1 minute)

1. Build the link: `https://smiths.themarshandco.com/setup#` followed by the
   `SETUP_CODE` from the copy ledger, with nothing in between. For example
   `https://smiths.themarshandco.com/setup#4f9c…`. (Everything after `#`
   stays on the phone; it never reaches a server log.)
2. Test it yourself: open it. You should see **"Welcome to Marshee"**. Close
   it without filling anything in. Opening the link doesn't use it up; only
   **Create my family** does.
3. Send the link to the family's first admin (one adult), by text or email,
   with a line like: "Here's your family's Marshee. Open this link on your
   phone and follow the steps. It shows you a recovery code at the end:
   save it somewhere safe." If you're charging a setup fee, send that link in
   the same message (section 9).
4. Tell them the link is only for them, once. Whoever uses it first becomes
   the admin.
5. Only ever send the `themarshandco.com` address, never the
   `….vercel.app` one Vercel also shows. Google Calendar linking works only
   from the address registered in section 5.
6. **After they've finished setup** (they tell you, or the sign-in page now
   lists their name): in Vercel, **Settings**, **Environment Variables**,
   find `SETUP_CODE`, click **⋯**, **Remove**, confirm. Then redeploy.
   Setup already closed itself the moment their first account existed;
   removing the code is a second lock.
7. Delete the setup code from the copy ledger too.
8. Check: open the setup link again. It should show a "page not found"
   screen.

---

## 9. Price and AI (whenever you decide)

Nothing about money is in the app. You send Stripe links yourself and switch
AI on or off with one setting. Pick one of these per family:

- **Free, AI on.** `AI_ALLOWANCE_CENTS=300`. You pay their AI bill (at most
  $3 a month through the app, $5 at the Anthropic workspace limit).
- **$5 a month for AI.** In Stripe, make a **Payment Link** for a $5
  monthly subscription. That link is the `STRIPE_PAYMENT_LINK_URL` (every
  copy needs one anyway). Start them with AI locked (no
  `AI_ALLOWANCE_CENTS`), and when Stripe tells you they've paid, switch AI
  on.
- **A one-time setup fee (about $10).** A separate **one-time** Stripe
  Payment Link, sent with the setup link in section 8. It doesn't go in
  Vercel.

**Switch AI on by hand:** Vercel, the copy's project, **Settings**,
**Environment Variables**, add (or edit) `AI_ALLOWANCE_CENTS` with `300`,
Production only, Save, redeploy. Their Settings page shows a usage bar in
percent, and it resets on the 1st of each month.

**Switch AI off by hand:** edit `AI_ALLOWANCE_CENTS` to `0` (or remove it),
Save, redeploy. AI features then show "locked". Admins see an Upgrade
button that opens the Stripe link; everyone else is told to ask an admin.

**Keep an eye on cost:** each family's spend shows under its own workspace
in the Anthropic console (**Usage** or **Cost**, filtered to
`marshee-smiths`).

**Your choice for now (2026-11-26):** start every family free with AI on
(`AI_ALLOWANCE_CENTS=300`) and no setup fee. Still make the $5 a month
Stripe Payment Link once, because every copy needs a
`STRIPE_PAYMENT_LINK_URL` for its Upgrade button. Charging is fine because
Marsh Team is on Pro ("Checked before the first family", item 1).

---

## 10. Undoing or retiring a copy

**Deleting is permanent.** Before every delete, read the name on the
screen twice. Your own projects are `family-hub` (Vercel) and your Neon
project; a relative's always starts with `marshee-`. Never delete one that
doesn't.

**Undo a copy you were still preparing** (no family has used it yet):

1. Vercel: the `marshee-smiths` project, **Settings**, **General** (or
   **Advanced**), scroll to **Delete Project**, type its name, delete. This
   also removes its settings and its domain entry.
2. Vercel: **Storage**, `marshee-smiths-photos`, **Settings**, **Delete**.
3. Neon: `marshee-smiths`, **Settings**, **Delete project**.
4. Cloudflare: themarshandco.com, **DNS**, delete the `smiths` record.
5. Google: remove the `smiths` redirect URI from the web client (section 5).
6. Anthropic: delete the `marshee-smiths` key and archive the workspace.
7. Delete the copy ledger note.

**Retire a copy a family has been using:**

1. Tell the family first and give them a date. There's no export button yet,
   so anything they want to keep, they copy out by hand.
2. On the date, Anthropic: delete the family's API key (this stops any AI
   cost straight away).
3. Stripe: cancel their subscription, if they have one.
4. Vercel: delete the `marshee-smiths` project (step 1 above). The address
   stops working.
5. Keep the Neon project for 30 days in case they change their mind, then
   delete it (step 3 above), then the Blob store, DNS record and Google
   redirect URI (steps 2, 4 and 5 above).
6. Mark the ledger note "retired" with the date. Keep their Google account
   count in your total (the 100 limit never goes back down).

**A copy's update failed** (a merge to `main` rebuilt it and its build went
red): the copy keeps running the last version that worked, and the other
copies aren't affected. Open its failed deployment's build log to see why.
Fix the cause (usually a setting), then redeploy.

---

## Dress rehearsal (before inviting any family)

Do this once, on a throwaway copy, before the first real family. It runs the
whole plan end to end, including the attacks. About 45 minutes.

**Make the copy.** Follow sections 0 to 7 with the name **Rehearsal family**,
short name `rehearsal`, address `rehearsal.themarshandco.com`, time zone
`America/New_York` (a zone different from yours, so a wrong date stands
out), and `AI_ALLOWANCE_CENTS` **left out** (AI locked, for check 14).

Tick each one off:

**Attacks (do these first, before real setup):**

1. Open `https://rehearsal.themarshandco.com/setup#wrong-code`. It must say
   **"This setup link doesn't work"**.
2. Pull down to reload that page five more times (opening the same link
   again in the same tab doesn't count). It then says **"Too many tries.
   Wait about 15 minutes, then open your link again."**
3. Open `https://marshee.themarshandco.com/setup` (your own copy, with or
   without a code). It must be a "page not found" screen.
4. Voice belongs to your copy only. In Terminal, run:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" -X POST https://rehearsal.themarshandco.com/api/voice
   ```

   It must print `404`. The same command with `marshee.themarshandco.com`
   prints `401` (the door exists on yours, it just wants a password), which
   proves the `404` comes from the rehearsal copy not being yours. (Opening
   `/api/voice` in Safari doesn't work as a check: it shows the same error
   page on both copies.)

**Setup and first steps:**

5. Wait out the 15 minutes from check 2, then open the real setup link
   (section 8). Family name **Rehearsal family**, your name, a test
   password. Save the recovery code it shows.
6. Continue lands on the welcome steps. Add a kid. Step 2 shows the
   **Add to Home Screen** help.
7. **Setup after a person exists:** open the real setup link again. It must
   be "page not found", even though `SETUP_CODE` is still set.
8. Remove `SETUP_CODE` and redeploy (section 8, step 6). The link stays
   "page not found".
9. The dashboard shows the **Finish setting up** card. Do each row (add a
   person, save Stores, add a pantry item, make the Tablet login, link
   Google) and watch it tick. When it says **You're all set**, tap Done and
   it goes away.
10. **Stores:** save a store list in Settings, then check the Shopping list
    offers exactly those stores.
11. **Time zone:** add a calendar event for 9 AM tomorrow and check it shows
    9 AM, and that "today" is New York's today.
12. **Recovery code:** sign out, tap **Forgot password?**, enter the code and
    a new password. It shows you a new recovery code (save it), and then
    signing in with the new password works.

**Photos:**

13. At `/settings/slideshow` on the rehearsal copy, add one photo. It
    appears in the list (this proves the Blob store from section 3 is
    connected).

**AI:**

14. With AI locked, try a recipe import (paste text). You see the locked
    notice and an **Upgrade** button, and Upgrade opens your Stripe link.
15. Switch AI on (`AI_ALLOWANCE_CENTS=300`, redeploy). The same import now
    works, and Settings shows the AI usage bar. One import costs about 2
    cents, under 1% of $3, so the bar can still say 0%. Do three or four
    more imports (or one photo import) and it should reach at least 1%.

**Feedback reaches you:**

16. On the rehearsal copy, **Send feedback** with "Share screenshot with
    Bryce" left off. In your own copy, `/settings/feedback` shows it, labeled
    **Rehearsal family**, with no screenshot.
17. Send another with the switch on. Yours shows the screenshot.

**Link import can't reach inside the server:**

18. On the rehearsal copy, import a recipe from the link
    `http://169.254.169.254/latest/meta-data/`. It must refuse with
    **"That link points somewhere Marshee can't open. Try a regular recipe
    website."** Try `http://localhost:3000/` too: same answer.

**Google Calendar:**

19. On the rehearsal copy, **Settings**, **Synced calendars**, tap **Link a
    Google account**. The guide **"Linking Google, step by step"** opens
    instead of Google. Tap **Show me how** and read the four steps: steps 2
    and 3 name `rehearsal.themarshandco.com`. Tap **Go to Google**, pick
    an account, on "Google hasn't verified this app" tap **Advanced**, then
    **Go to rehearsal.themarshandco.com (unsafe)**, tick every box,
    **Continue**. Back in Marshee the calendars show as Not synced: set one
    to **Both ways**. Make an event in Marshee synced to Google and check
    it appears in Google. Tap **Link a Google account** again: this time it
    goes straight to Google (the guide opens by itself only until you've
    linked an account); **How linking works** still opens it.

**Your own copy is untouched:**

20. Open your own Marshee. Your family, pantry and calendar are all there,
    the Settings page still has Winnie, and nothing from the rehearsal
    appears anywhere except the two feedback reports.

**A bad setting fails safely:**

21. Change the rehearsal copy's `NEXT_PUBLIC_HOUSEHOLD_TIME_ZONE` to
    `America/Nowhere` and redeploy. The build fails with a message naming the
    time zone, and the rehearsal copy keeps working on the old version. Put
    it back to `America/New_York`.

**Retire it:**

22. Retire the rehearsal copy with section 10 ("Undo a copy you were still
    preparing" is fine). That rehearses the clean-up too. Unlink its Google
    account first.

If every box is ticked, the runbook works and the first family can be
invited. Anything that didn't match this page: note what you saw, and fix
the page (or the app) before the first family.

---

## Checked before the first family

The plan listed four things to check rather than assume. What was found,
and where it came from:

**1. Vercel plan (Hobby or Pro).**

- Hobby is for personal, non-commercial use only. Vercel's terms say you may
  "only use the Services under a Hobby plan for your personal or
  non-commercial use" ([Vercel terms](https://vercel.com/legal/terms),
  section 4). Charging relatives, even $5 a month or a one-time $10, is
  money changing hands, so treat it as commercial: **charging needs Pro.**
- Pro is $20 a month, which includes one seat that can deploy and $20 of
  usage ([Pro plan](https://vercel.com/docs/plans/pro-plan)). Extra seats
  cost $20 each, so keep it to just you. Watch the "Auto Approval" setting
  under **Settings**, **Members**: it can add someone who commits to the
  repo as a paid seat.
- **The bigger risk, even when free:** Hobby's monthly allowance (1 million
  function calls, 4 hours of server CPU) belongs to the plan, so every copy
  on the account draws from the same pot as your own family's copy
  ([Hobby plan](https://vercel.com/docs/plans/hobby); the docs list it per
  plan, not per project). Going over doesn't send a bill: the feature stops
  for everyone until 30 days have passed. On Pro, going over is billed
  instead of stopped.
- **Marsh Team is already on Pro** (Bryce, 2026-11-26), so both points are
  covered. Keep it there while any family copy exists.

**2. Google sign-in in "testing" mode.**

- Yes, testing mode expires links. An app in Testing gets "a refresh token
  expiring in 7 days" for anything beyond name, email and profile
  ([Google OAuth](https://developers.google.com/identity/protocols/oauth2)).
  Calendar counts, so testing mode would break every family's link weekly.
  Your app is already **In production**; keep it there (section 5).
- In production but not verified, Google allows "100 new users in total"
  once the unverified screen is shown
  ([Google Cloud help](https://support.google.com/cloud/answer/7454865)).
  That is Google accounts, across all copies, ever.
- Calendar access is a "sensitive" scope, not "restricted"
  ([sensitive scopes](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)),
  so people can click past the warning.
- New redirect addresses can take "5 minutes to a few hours" to work
  ([Google Cloud help](https://support.google.com/cloud/answer/15549257)).

**3. Claude prices for the cost table.** Every AI feature in Marshee calls
Claude Sonnet 5.5 (not Haiku, as the plan first guessed). The AI meter's
price table lives in `src/lib/aiMeterPolicy.ts` and was set in mission 92;
it wasn't re-checked here. The Anthropic workspace spend limit (section 2) is the hard stop
whatever the table says. Workspace keys and a "Monthly spend limit" per
workspace are both supported
([Anthropic workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces)).

**4. Cron and Blob limits with several projects.**

- Cron: Hobby allows 100 cron jobs per project, at most once a day each,
  and each runs somewhere within its hour (`0 15 * * *` can fire any time
  from 3:00 to 3:59 UTC)
  ([cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing)).
  Marshee's three daily crons (`vercel.json`) fit, on every copy. On a
  relative's copy the morning briefing cron stops straight away (it's yours
  only); the calendar pull runs for any linked Google calendars.
- Blob: there's no limit on the number of stores ("You can create as many
  Blob stores as you need"). Hobby includes 1 GB of storage and 10 GB of
  transfer a month, and going over turns Blob off for 30 days
  ([Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing)).
  Slideshow photos are the only files, so this matters only for a family
  that uploads hundreds of photos.
- Neon (the databases): the free plan allows up to 100 projects, 1 GB per
  project, and 100 compute hours per project per month; an idle database
  sleeps after 5 minutes and wakes in well under a second
  ([Neon pricing](https://neon.com/pricing)). Plenty for a family. Neon's
  docs also confirm migrations need the direct (not pooled) address
  ([Neon and Prisma](https://neon.com/docs/guides/prisma)), which is why
  section 1 turns pooling off.

**Stripe**: a Payment Link can be a monthly subscription or a one-time
payment ([Payment Links](https://docs.stripe.com/payment-links/create)).
To stop a subscription: Stripe, **Subscriptions**, the customer, **⋯**,
**Cancel subscription** ([cancelling](https://docs.stripe.com/billing/subscriptions/cancel)).
A cancelled subscription can't be restarted; they would pay through the
link again.

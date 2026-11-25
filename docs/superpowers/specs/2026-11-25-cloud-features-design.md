# Cloud features: Forms, Polls, Landing Page, Trip Planner, Games

Status: for approval. Nothing is built until this is approved.

## Why
Banao Buzz tools run entirely in the browser and keep nothing. Supabase's free tier lets us add a few things that need a shared place: a form someone else answers, a poll many people vote in, a page on our site, a trip several friends edit, a game two or more people play. The promise stays the same in spirit: **we keep as little as possible, for as short as possible, and delete it ourselves** so the free 500 MB never fills.

## Goals
- Eight features: Forms, Polls, Landing Page, Trip Planner, Tic-tac-toe, Snakes & Ladders, Ludo, Chess.
- Everything auto-deletes (times below). Owners can delete it any time. Deleting an account deletes all of it.
- No breakage: every rule is enforced in the database, not only in the screen; two-browser tests prove it.
- Works well on a phone. Same cartoon look as the rest of the app.

## Non-goals
- No email sending, no analytics on visitors, no files stored (the one landing-page image is a small compressed picture inside its row).
- No chess clock, chat, accounts for visitors of a landing page, or computer opponents.
- Not a place to keep things long term. Landing pages are the one exception.

## Approaches considered
| | What | Verdict |
|---|---|---|
| **A. The database enforces the rules** (chosen) | The browser talks to Supabase with the person's own login. Tables have Row Level Security; writes that need rules go through database functions (vote once, join room, roll dice, add move). No secret keys in the app, no extra server. | Fits free tier, fewest moving parts. |
| B. Our own server routes with a secret key | Next.js API routes check everything. | Needs a secret on the host, cold starts, a second place for rules. |
| C. Supabase Edge Functions | Rules in Deno functions. | A separate deploy path to keep working. |

Games use an **append-only move log**: each move is a row; every browser replays the log with the same rules code and gets the same board. An illegal or out-of-turn entry is ignored by every honest browser, so cheating does nothing. Dice come from the database (`roll_dice`), so nobody can choose their roll.

## Rules that apply to everything (decisions already made)
- **Sign-in required for everyone**, creators and respondents. Exception: a landing page can be viewed and its contact buttons used with no account.
- **Auto-delete** (daily cleanup job, plus at once when the owner deletes or turns off):
  forms and answers 14 days after creation; polls 7 days; trip plans 60 days after last edit; game rooms 24 hours after last move; **landing pages stay** until the owner hides or deletes them (or deletes the account).
- **Limits per account** (protect the free tier): 3 open forms, 3 open polls, 2 trips, 1 game room you host at a time, 1 landing page.
- **Limits per item:** form 100 answers; poll 500 votes; trip 10 people; room 2 to 4 players.
- **Privacy:** an owner sees answers and counts, never who gave them. Who answered is stored only so nobody answers twice. The database function that reads answers returns no names.
- **Live updates (as built):** no live connections at all. Games ask for new moves every 1.5 s (`get_moves(code, after)`), trips every 4 s (`get_trip(code, since)` answers "unchanged" in a few bytes), polls every 5 s, only while the tab is visible. This stays far inside the free tier and has nothing to keep alive.
- Delete-everything button for the signed-in person (`delete_my_cloud_data`).

## Features

### Forms (`/share/forms` to make, `/f/<id>` to answer)
Up to **10 questions**, text only. Each question is **short** (up to 100 characters) or **paragraph** (up to 50 words and 400 characters). Question text up to 140 characters; form title 80. One answer per person, no editing. Owner can close it, see answers in a table, copy or download them as CSV (made in the browser), delete it.

### Polls (`/share/polls`, `/v/<id>`)
One question (140), **2 to 6 options** (60 each), single choice. One vote per person; they may change it until the poll is closed. Results show to the owner any time and to a voter after they vote. Refreshes every 5 seconds.

### Landing Page (`/share/landing` to edit, `/s/<slug>` public, and `<slug>.<our domain>`)
One per account. Fields: business name (60), tagline (100), description (600), **one image** (shrunk in the browser to WebP, 1000 px wide, about 120 KB, stored in the row), owner email, owner WhatsApp number, slug (3 to 30 letters, numbers, dashes; reserved words blocked).
**Contact form** (visitor, no account, nothing sent to us): name, how to reach them, message (500). Two buttons build a structured message and open the visitor's own app: **WhatsApp** (`wa.me` link) and **Email** (`mailto:`). Both carry the same lines: page name, name, contact, message.
Owner can **Hide** (keeps text, page shows "not found") or **Delete** (erases everything including the image).
Subdomains: the site reads the host name, so `shop.<domain>` shows `/s/shop` once wildcard DNS points at the host. Until then `/s/shop` works. Locally, `shop.localhost:3200` works.

### Trip Planner (`/share/trips`, `/t/<code>`)
One shared trip. Dates (up to 10 days), a day-by-day list (time, place 80, note 200; up to 15 a day), a packing checklist (up to 40), and a simple **expense split** (up to 30 expenses, equal split, shows who owes whom with the fewest payments). Invite by link (10 people). Everyone edits; each item is its own row so two people never overwrite each other, and the other phones see a change within about 4 seconds. Built as: 2 trips per person, a trip is deleted 60 days after its last change, only members read it (a stranger with the code sees the title only), whole-number amounts up to 9,999,999,999 shared equally among the people on the trip when the expense was added (odd units rotate between expenses), nobody who paid for or shares an expense can leave until it is deleted, only the maker edits the details (days cannot shrink below a day with plans) or deletes the trip.

### Games (`/share/games` to host, `/g/<code>` to join)
Host picks a game, shares the link, players sign in and join, the host starts. Rooms hold 2 to 4 (Tic-tac-toe and Chess exactly 2). Moves and dice are log entries (see above). Reload and rejoin replays the log. Resign works everywhere.
- **Tic-tac-toe:** 3 by 3, host plays X. "Play again" makes a new room.
- **Snakes & Ladders:** 10 by 10, classic snake and ladder set, exact roll to finish, no extra turn for a six.
- **Ludo:** 4 tokens each; a 6 brings a token out and gives another roll; three sixes in a row lose the turn; landing on an opponent sends them home unless they stand on a safe square; exact roll to reach home; first to bring all four home wins; no legal move passes the turn automatically.
- **Chess:** full rules from the tested `chess.js` library (castling, en passant, promotion with a picker, check, checkmate, stalemate, insufficient material, threefold, fifty-move); resign; draw offer and accept; legal-move dots, last move, check highlight, board flips for black. Pieces are Unicode glyphs coloured with CSS, so there are no image licences.

## Where it lives
New header link **Share & Play** to a hub of cards. Owner pages under `/share/...`; short public links `/f /v /s /t /g`. When Supabase is not connected the hub says so plainly instead of failing. Studio phone Home gets the same entry later.

## Data and cleanup
One migration file per phase under `supabase/migrations`. Tables carry `expires_at`; a `purge_expired()` function runs daily through `pg_cron` and each feature also deletes on demand. Every cloud table references `auth.users` with `on delete cascade`. RLS is on for all of them; the public landing page is read through one function that returns only published fields.

## Tests (how "no breakage" is proved)
- Pure rules code (tic-tac-toe, snakes, ludo, expense split, form and poll limits) gets exhaustive unit tests offline.
- A real **test Supabase project** with two signed-in browsers: creating, answering, voting twice (must fail), reading someone else's answers (must fail), exceeding limits (must fail), moving out of turn (must be ignored), a full game each, reload mid-game, cleanup deleting expired rows.
- Landing page: contact buttons produce the exact structured text; oversize or wrong image refused; reserved slug refused.
- Existing 1170 unit and 154 browser tests keep passing. Legal and privacy pages are updated truthfully (tests already guard that copy).
- Phone checks on the iPhone-sized project.

## Order of work
0 Foundation (hub, shared helpers, base migration, test harness, legal copy) → 1 Forms → 2 Polls → 3 Landing page → 4 Game room + Tic-tac-toe → 5 Snakes & Ladders → 6 Ludo → 7 Chess → 8 Trip planner. After each phase the work is committed and shown on localhost.

## Calls I made (change any)
Both "Hide" and "Delete" for landing pages; owner never sees who answered; poll votes can be changed; no one-tap rematch; whole-trip equal split only; WhatsApp number required or email required (at least one); Ludo house rules above.

## Built differently from the plan
A local backend (`pnpm dev:cloud`, a real Postgres in-process behind Supabase's web calls) was added so every screen is tested end to end without the Supabase company; the app allows a plain-http backend only for localhost, and the page security policy opens exactly that one address. Browser tests: `pnpm build:cloud` then `pnpm test:cloud`.

## Needed from you
1. Create a **separate free Supabase test project**. 2. Authentication → Providers → Email: turn **Confirm email off** (test only). 3. Database → Extensions: enable **pg_cron**. 4. Put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `apps/web/.env.local`. 5. Paste the SQL file I give you into its SQL editor after each phase.

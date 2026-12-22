# Repertoire

A personal chess opening repertoire tool. Positions are stored as a
**transposition-aware graph** (keyed by EPD — FEN minus the move counters),
not as flat lines, so the same position reached through different move
orders is always one node.

## Features

- Board + Lichess cloud eval bar + masters database explorer
- Position-centric editing: your repertoire move (gold), expected replies,
  per-position annotations
- White and Black repertoires, separate files
- **Course** mode: the repertoire as an opening course — packets of 15–30
  related lines, each with an overview of both sides' ideas (shown on example
  positions with arrows), tactics ("why not this natural move?"), "punish the
  mistake" puzzles built from moves club players actually play, the lines with
  a note and arrows in every final position, and a spaced-repetition drill
  (SM-2; training state kept separate from repertoire data). The old drill by
  label is still there as "Free drill".
  Packets that hold several openings are split into **sections** (the Alapin,
  the French and the Caro-Kann in the c3/d4 packet; Accelerated Dragon,
  Rossolimo, 3.Bc4, 3.Nc3 and 3.c3 against 2.Nf3 Nc6; …). Pick a section to see
  only its ideas, examples and lines, and to drill it with its own first pass and
  repetitions. A line belongs to the opening it starts as — its first moves pick
  its packet and section, and a transposition stays where it started (1.e4 c5
  2.c3 e6 3.d4 d5 4.e5 is an Alapin line, 1.c4 Nf6 2.Nc3 g6 3.e4 an English one);
  editor lines are sorted in the same way. The rules are in
  `frontend/src/components/course/sections.js`; `node tools/regroup-lines.mjs`
  moves existing course lines (and their puzzles) to the packet they start in.
- **Plan** mode: a study planner for the course. Packets are split into study
  parts that follow the sections (small neighbouring sections share a part, up
  to 21 lines; a big one is split without separating lines that share a
  tactical motif), and each part is seen 8 times at Anand's milestones (Mind
  Master, 2019): learn, +1 day, +3 days, ~1 week, ~2 weeks, +1 month, +3 months,
  ~1 year — then a refresher every six months. You set **lessons per week** and
  minutes per lesson, not study days: do the lessons whenever it suits you. A
  lesson is what's due when you start it — reviews first (most overdue first),
  then new material in lessons of 30+ minutes — and stays fixed until it's done
  (or you end it early; what's left comes back next time). The week view shows
  the lessons done, the next one and a suggested spacing (about 7/N days after
  your last lesson, squeezed into the days left when you're behind); the review
  gaps count from the days you actually studied. A review counts at 80% or
  better. Sessions run in the planner itself, but a lesson's tasks are goals
  wherever you reach them: practice in the Course tab, a session left before
  its end or another device counts once it covers a task — a part is learned
  when you've played all its lines and traps to the end, and a review is done
  when you've played every line since it became due, scored from your first try
  at each line that day (hints count as missed). The credit goes to the lesson
  that asked for it, or to the lesson you'd have got that day; a note ("Counts
  for your study plan — lesson complete ✓") says so, and the reminders count it
  too. The state (including the lessons) lives in `data/study-plan.json`.
- PGN export (graph → spanning tree with variations, transpositions marked)
- PGN import (graph merge; conflicting repertoire moves are flagged, never
  silently overwritten)
- One-click git commit of the data directory
- **Insights**: imports your chess.com games and analyses them with Stockfish
  to show where you lose points (see below)

## Lichess API token (required for the masters explorer)

Since the February 2026 DDoS, Lichess requires being logged in to use the
opening explorer — anonymous API requests get `401 Authorization Required`.
Create a free personal access token at
<https://lichess.org/account/oauth/token> (no scopes needed) and provide it
to the backend:

```bash
# docker: put it in .env next to docker-compose.yml
echo "LICHESS_TOKEN=lip_yourtoken" > .env

# dev: export it before starting the backend
LICHESS_TOKEN=lip_yourtoken npm start
```

The eval bar / cloud eval works without a token; the masters database and
the gap finder need one.

## Insights (chess.com game analysis)

Enter your chess.com username in the **Insights** tab. The backend imports
your games from chess.com's public archive (no login needed; re-synced when
the tab is opened and the last sync is over an hour old) and analyses them in
the background with the bundled Stockfish 19 (lite) WASM build, newest games first.
At the default depth that's roughly 900 games an hour on 3 cores; pausing
and resuming is safe, and analysis continues after a restart.

What the dashboard shows, filterable by period and time control:

- Results by color per time control, with a check for whether a gap is bigger
  than chance.
- White vs Black broken down into *the opening* (engine's expected score after
  move 12) and *the rest of the game* (score from equal positions), plus
  accuracy, blunders, clock use and time losses.
- Mistakes (Lichess thresholds): rate per game phase vs. your opponents, by
  clock left and time spent, what kind (lost material, missed tactic, allowed
  / missed mate, positional), tactical motif (fork, undefended piece, check),
  piece moved, converting winning positions, punishing opponent errors.
- Your biggest mistakes and every game in a review board: your move in red,
  the engine's in green, with an eval graph.
- Openings by chess.com name, and **your repertoire in practice**: where games
  leave your stored lines (setups and transpositions count), which opponent
  moves you haven't prepared and where you deviate from your own prep. Each
  links straight to that position in the editor.

Data lives in `data/chesscom/` (`games.json`, `analysis.json`, `state.json`)
and is listed in `data/.gitignore`: it's large and can be re-created, so it
stays out of the repertoire's git history.

## Run with Docker

```bash
docker compose up --build
# open http://localhost:3001
```

Data lives in `./data` (mounted as a volume). It is **not** part of this
repo: your repertoire, course and study progress live in a private data repo
(`chess-repertoire-data`) that the apps sync with — see below. The backend
also keeps a local git history in `data/` (the **Commit** button).

## Middlegame plans

At the end of every course line (and on the phone's Board tab for any
position) the app explains the middlegame the structure asks for — computed
from the position itself (`frontend/src/plans/structure.js`), after the usual
reply and your next move:

- **weaknesses** to pressure — isolated, backward and doubled pawns, the base
  of a pawn chain — and where to blockade or put your rooks;
- **pawn breaks** — where your chain points, the lever against theirs
  (…c5 against d4, f4–f5 against e6, …f5 in the King's Indian), what has to
  move first; breaks onto squares two enemy pawns cover are left out;
- **piece trades** — bad bishops (trade yours, keep theirs on the board), the
  fianchetto bishop that guards the king, keep pieces with more space, trade
  them when cramped;
- **outposts** with a knight route, opposite-side castling races, majorities;
- the same from the **opponent's side** ("What your opponent wants").

Tap a plan to see it on the board (break, route, target square). It works for
lines added in the editor too, since nothing is stored.

## Phone app and sync

The phone app is the study part of this app — **Today** (the study plan),
**Course** (overview, tactics, punish the mistake, lines, drill) and **Board**
— as an installable web app that works offline:
**https://yannikstahl.github.io/chess-repertoire/**

How it fits together:

- **Private data repo** (`chess-repertoire-data` on GitHub) holds
  `repertoire-*.json`, `course-*.json`, `training.json` and `study-plan.json`.
- **Desktop** (this app, `localhost:3001`): **Sync** in the top bar. Your lines
  and course go up; progress goes both ways. It syncs on start, ~15 s after
  you study, and when you press *Sync now*.
- **Phone**: same, from its own offline copy (localStorage). Studying offline
  is fine — progress uploads when you're back online.
- **Merging**: each position's review state keeps the version with more
  reviews; study-plan sessions are a log and are merged. Two devices studying
  offline never lose a review.

**Board** (phone): play any moves; gold arrows show your repertoire move
(or set-up move), blue arrows the replies you've prepared, and the course's
end-of-line ideas appear where a line ends. Leaving your repertoire is
flagged with a jump back. Stockfish 19 runs on the phone (offline after the
first ~2 MB download) or via Lichess cloud eval; the explorer shows the
masters database (no token needed) and Lichess club games 1600–2000
(blitz/rapid — needs a free Lichess token, entered once on the phone).
"Open on board" in a course line takes you there.

Set up once:

1. Create a fine-grained GitHub token
   (github.com → Settings → Developer settings → Fine-grained tokens → *Generate*):
   repository access *Only select repositories* → `chess-repertoire-data`;
   permissions → *Contents: Read and write*.
2. Desktop: **Sync** → *Connect this device* → paste the token → *Save & sync*.
3. Phone: desktop **Sync** → scan the QR code (it carries the repo and token,
   so there's nothing to type) → add the page to your home screen
   (iPhone: Share → *Add to Home Screen*; Android: ⋮ → *Install app*).

**Changing lines**: edit them in the desktop editor as usual, then open
**Course** — a banner shows what changed ("2 new lines, 1 removed …");
*Update course* applies it (new lines go to the packet and spot they share the
most moves with; lines you removed leave the course; puzzles that rely on a
move you no longer play are dropped) and syncs it to the phone. New lines
have no notes (end-of-line ideas, arrows); those come from the course builder.

**Publishing a new phone-app version** (only needed when the app code
changes, not for new lines): `./frontend/deploy-phone.sh` builds
`frontend/dist-phone` and pushes it to the `gh-pages` branch.

### Study reminders (push notifications)

On the phone, **Week → Study reminders** turns on a notification at a time you
pick (07:00–22:00) on the days the plan suggests a lesson — about every 7/N days
until the week's N lessons are done, or when a lesson you started is unfinished
— listing what the lesson holds ("Lesson 2 of 3 this week: ~45 min · Look 2/8 ·
c3/d4 structures · Alapin"). Nothing is sent on a day you've already had a
lesson or when nothing is due. On iPhone it works in the home-screen app (Share → Add
to Home Screen, iOS 16.4+); on Android in Chrome or the installed app.

How it works: the phone subscribes to Web Push and stores its subscription, hour
and time zone in `reminders.json`, which syncs to the data repo. A GitHub
Actions workflow there (`.github/workflows/study-reminder.yml`) runs hourly from
05:17 to 21:17 UTC, asks the app's own planner whether a lesson is due and
sends the notification; turning reminders on (or changing the time) triggers a
confirmation push. The workflow uses about 17 Actions minutes a day (~520 a
month), within a free account's 2,000 for private repos; narrow the `cron`
hours in `tools/reminder/study-reminder.yml` to use fewer.

Install or update the workflow (again after changing the planner, so reminders
match the app) with `tools/deploy-reminder.sh`. It needs the VAPID private key
once, as the data repo secret `VAPID_PRIVATE_KEY`; the public half is
`VITE_VAPID_PUBLIC_KEY` in `frontend/.env.phone`. With a new key pair, phones
re-subscribe by themselves the next time the app opens. To send a test now:
`gh workflow run study-reminder.yml -R YannikStahl/chess-repertoire-data`.

### If the masters database or chess.com stop working

When the browser is online but the app says it "can't reach Lichess /
chess.com", Docker's network for this app has lost its route to the internet
(seen after a reboot with ufw active). Recreate it:

```bash
docker compose down && docker compose up -d
```

## Tools

`tools/deepen-main-lines.mjs` extends the main lines of every opening and marks
them as main lines (the course and the study plan teach those first):

```bash
set -a; . ./.env; set +a          # LICHESS_TOKEN
node tools/deepen-main-lines.mjs plan    # pick + extend, writes tools/.cache/deepen-plan.json
node tools/deepen-main-lines.mjs apply   # writes repertoire + course through the app (localhost:3001)
```

Openings are the repertoire's labels; per opening the 2 lines (3 for openings
with 8+ lines) that the most club games reach (Lichess 1600–2000, bullet +
blitz) are extended by up to 3 of your moves: their most common reply, your
move = the most popular strong-player move (2200+) if Stockfish rates it within
0.4 pawns of its best, else Stockfish's. Explorer and engine results are cached
in `tools/.cache/`.

## Run for development

```bash
# terminal 1
cd backend && npm install && npm start        # API on :3001

# terminal 2
cd frontend && npm install && npm run dev     # UI on :5173, proxies /api
```

## Data model

`data/repertoire-white.json` / `data/repertoire-black.json`:

```json
{
  "version": 1,
  "color": "white",
  "positions": {
    "<epd>": {
      "annotation": "text",
      "moves": [
        { "san": "e4", "uci": "e2e4", "target": "<epd>", "mine": true }
      ]
    }
  }
}
```

`data/course-white.json` / `data/course-black.json` — the generated course
(packets, ideas, tactics, punishments, lines). Optional: the Course tab shows
"no course file yet" without them.

`data/training.json` — SRS state, keyed `"<color>:<epd>"`. Safe to delete;
it only resets drill scheduling, never chess content.

## Notes & roadmap ideas

- Promotion is auto-queen for now (fine for opening theory).
- Conflicted positions (two "mine" moves) show a red badge — resolve by
  deleting the move you don't want.
- Ideas: variation-tree overview (reuse the PGN export walk), Lichess game
  import for Insights (chess.com only so far), puzzles from your own
  blunders, per-line tags
  (e.g. "Alapin", "KID Mar del Plata"), local Stockfish via stockfish.wasm
  instead of cloud eval.

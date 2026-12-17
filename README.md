# Daily Six

Six daily puzzle games in the spirit of LinkedIn's, built to play with friends.
One new set of puzzles every day, the same for everyone, with a shared
leaderboard and a spoiler-free result you can paste into a group chat.

| Game | Status | Rules in one line |
| --- | --- | --- |
| 👑 Queens | **live** | One crown per row, column and colour region; no two crowns touching. |
| 🔗 Zip | **live** | Draw one path from 1 to the last number, filling every square. |
| 🌗 Tango | planned | Balance suns and moons; obey the `=` and `×` signs. |
| 🔢 Mini Sudoku | planned | 6×6, no repeats in any row, column or box. |
| 🎯 Pinpoint | planned | Guess the category from as few clues as possible. |
| 🔤 Word Hunt | planned | Find the hidden word in six tries. |

## Running it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build into dist/
```

The app works with no backend at all. Without Supabase credentials it generates
each day's puzzle locally from a date-derived seed — so every player still gets
the identical board — and keeps results on the device.

## How difficulty works

This is the part worth understanding, because it is what makes the daily puzzle
feel curated rather than random.

Difficulty is **measured, not guessed**. Every generated board is handed to a
solver that only applies human deduction techniques, never brute force, and the
board is graded by *which techniques it needs*:

- **Queens** — 1: naked singles alone. 2: needs region/line confinement once or
  twice. 3: needs it repeatedly. 4: needs the "every candidate of this unit
  touches that cell" rule. 5: pure logic is not enough, so there is guesswork.
- **Zip** — graded mainly on how many waypoints the board gives you (ten on a
  36-square board leaves nearly-forced hops; five leaves long stretches to
  reason out), then nudged up or down by measured search effort.

Those grades are then scheduled onto a weekday curve in `src/lib/difficulty.js`:
Monday opens gently and the week builds to a hard Saturday, with Sunday
mid-pack. Change that one array to retune the whole week.

Every puzzle is also verified to have **exactly one solution**. Rather than
generating boards and throwing away the non-unique ones — which turns out to
reject over 90% of Queens boards, and keeps only the trivially easy survivors —
the generators *repair* a board toward uniqueness:

> Any unwanted second solution must differ from the intended one somewhere.
> Queens moves one of those differing cells into a neighbouring region, so the
> rival ends up with two crowns in one region. Zip walls off an edge the rival
> uses and the intended path does not. Either way the rival dies, the intended
> solution is untouched, and each step makes guaranteed progress.

## Playing with friends (optional Supabase setup)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and fill in the project URL and the
   **anon** key from Project Settings → API.
4. Restart `npm run dev`. Everyone enters a display name once, and the home
   screen grows a board showing who has solved what today, and how fast.

The anon key is safe in the browser: row-level security lets it read puzzles and
scores, and insert a score for a recent day — nothing else. There are no
accounts, so anyone could submit under any name; for a group of friends that is
a feature, not a hole.

### Pre-generating puzzles

Optional, but it is how you get hand-checked puzzles rather than
browser-generated ones, and it lets you fix a bad puzzle without redeploying.

```bash
npm run generate -- --days 180            # writes puzzles.json
SUPABASE_URL=... SUPABASE_SERVICE_KEY=... npm run seed
```

The service role key bypasses row-level security — keep it out of the repo and
out of the browser; run the seed script from your own machine only.

## Deploying free

Any static host works. The app uses hash routing specifically so no server
rewrite rules are needed and deep links survive a refresh.

**Vercel** (recommended):

1. Push this folder to a GitHub repository.
2. Import it at [vercel.com/new](https://vercel.com/new). Vercel detects Vite on
   its own — build `npm run build`, output `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Settings →
   Environment Variables, if you are using the leaderboard.
4. Deploy, then send your friends the URL.

Cloudflare Pages and Netlify work identically (`npm run build` → `dist`), and
GitHub Pages needs only `base: './'` adding to `vite.config.js`.

## Layout

```
src/lib/          seeded RNG, dates, local stats, Supabase client, routing
src/components/   app shell, home screen, result modal, leaderboards
src/games/<id>/   logic.js — generator, solvers, difficulty rater (no React)
                  <Game>.jsx — the board
tools/            offline generator CLI and Supabase seeder
supabase/         schema and row-level security policies
```

Each game's `logic.js` deliberately imports nothing from React or the browser,
so the same code generates puzzles in Node and plays them in the browser.

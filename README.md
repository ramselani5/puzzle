# Daily Six

Seven daily puzzle games in the spirit of LinkedIn's, built to play with friends.
One new set of puzzles every day, the same for everyone, with a shared
leaderboard and a spoiler-free result you can paste into a group chat.

| Game | Rules in one line |
| --- | --- |
| 👑 Queens | One crown per row, column and colour region; no two crowns touching. |
| 🔗 Zip | Draw one path from 1 to the last number, filling every square. |
| 🌗 Tango | Balance suns and moons; obey the `=` and `×` signs. |
| 🔢 Mini Sudoku | 6×6, no repeats in any row, column or 2×3 box. |
| 🎯 Pinpoint | Guess the category from as few clues as possible. |
| 🔤 Word Hunt | Find the hidden word in six tries. |
| 🧩 Wend | Unscramble six letters into one word; shorter words count as bonus finds. |

## Running it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # production build into dist/
npm test             # 402 checks across all seven game engines
npm run check        # validate the word and category data
```

The app works with no backend at all. Without Supabase credentials it generates
each day's puzzle locally from a date-derived seed — so every player still gets
the identical board — and keeps results on the device.

## How difficulty works

This is the part worth understanding, because it is what makes the daily puzzle
feel curated rather than random.

Difficulty is **measured, not guessed**, wherever it can be. Each generated
board is handed to a solver that only applies human deduction techniques, never
brute force, and is graded by what it actually demands. Crucially, every
threshold below was set by sampling hundreds of boards and reading the real
distribution — in two cases the measurement overturned the obvious design:

- **Queens** — one level per technique. 1: naked singles alone. 2–3: needs
  region/line confinement, once or repeatedly. 4: needs the "every candidate of
  this unit touches that cell" rule. 5: pure logic is not enough.
- **Tango** — genuinely has three tiers (basic rules → enumerating a line's
  legal completions → assuming a value to find a contradiction), so the first
  two are split by how much of that work a board needs and level 5 is reserved
  for boards requiring an assumption.
- **Zip** — graded mainly on how many waypoints the board gives you (ten on a
  36-square board leaves nearly-forced hops; five leaves long stretches to
  reason out), then nudged by measured search effort.
- **Mini Sudoku** — *the technique ladder does not exist at this size.* A 6×6
  grid is constrained enough that naked singles cascade through nearly every
  board: sampling 1,000 carve-downs found locked candidates and naked pairs to
  be **never** required. So clue count is the lever here, with the ladder kept
  only to catch the boards that do demand more.
- **Word Hunt** — no solver applies, since there is nothing to deduce. Instead
  words are scored on what genuinely makes them hard to corner: repeated
  letters, rare letters, few vowels, and the size of the word's
  "neighbourhood" — how many real words differ in a single position. That last
  one is the `-IGHT` trap, and it is why `think`, `trick` and `folly` rate hard
  while `uncle` and `earth` rate easy. Bands are the measured quintiles of the
  answer list.
- **Wend** — scored on what hides an anagram: how many distinct letters there
  are to arrange, whether the word has a familiar start or ending (-ER, -LY,
  -ING, RE-) to anchor on, an unusual vowel count, and awkward letters. Bands
  are the quintiles of the target list, computed when the module loads.
- **Pinpoint** — hand-assigned, and the only honest option: no program can tell
  you how obvious `Pomelo → Yuzu → Kumquat` is.

Those grades are then scheduled onto a weekday curve in `src/lib/difficulty.js`:
Monday opens gently and the week builds to a hard Saturday, with Sunday
mid-pack. Change that one array to retune the whole week.

Every grid puzzle is also verified to have **exactly one solution**. Rather than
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

See **[DEPLOY.md](DEPLOY.md)** for step-by-step instructions. The short version:
push to GitHub, import at [vercel.com/new](https://vercel.com/new), deploy. Vercel
detects Vite on its own (`npm run build` → `dist`), and the app uses hash routing
specifically so no host needs rewrite rules and deep links survive a refresh.

Cloudflare Pages and Netlify are identical; GitHub Pages needs only `base: './'`
adding to `vite.config.js`.

## Layout

```
src/lib/          seeded RNG, dates, local stats, Supabase client, routing
src/components/   app shell, home screen, result modal, leaderboards
src/games/<id>/   logic.js — generator, solvers, difficulty rater (no React)
                  <Game>.jsx — the board
tools/            generator CLI, Supabase seeder, word list builder, tests
supabase/         schema and row-level security policies
```

Each game's `logic.js` deliberately imports nothing from React or the browser,
so the same code generates puzzles in Node and plays them in the browser — which
is also what lets `npm test` exercise the real gameplay functions without a
browser or a test framework.

### Word and category data

- `src/games/wordhunt/allowed.js` is generated by `npm run words` from
  [dwyl/english-words](https://github.com/dwyl/english-words) (Unlicense /
  public domain): 15,921 five-letter words, used **only** to validate guesses.
  It is deliberately generous, because wrongly rejecting a real word annoys a
  player far more than accepting an obscure one. If the network is blocked,
  download the source file and pass `--from <path>`.
- `src/games/wordhunt/answers.js` is a hand-curated list of 1,050 common words —
  about three years of puzzles. Answers never come from the big dictionary.
- `src/games/pinpoint/categories.js` holds 76 categories, 15–16 per difficulty.
  Add your own freely; `npm run check` verifies every category accepts its own
  name and the phrasings players actually type ("clouds", "types of cloud") and
  rejects nonsense.
- src/games/wend/words.js holds 619 six-letter targets and 1,421 three- and
  four-letter bonus words; five-letter bonus words reuse Word Hunt's answer
  list. All curated, so a bonus find is always a word a friend would know.

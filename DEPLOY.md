# Deploying Daily Six

Everything here is free at the scale of a group of friends. Two stages:
get the site online (10 minutes, no account beyond GitHub and Vercel), then
optionally add the shared leaderboard.

The site works fully without the leaderboard — it just keeps scores on each
person's own device.

---

## Stage 1 — put it online

### 1. Push to GitHub

The repository is already initialised with three commits. Create an empty repo
on GitHub (no README, no .gitignore — this repo has both), then:

```bash
git remote add origin https://github.com/<your-username>/daily-six.git
git branch -M main
git push -u origin main
```

If `git push` asks for a password, use a personal access token, or install the
[GitHub CLI](https://cli.github.com) and run `gh auth login` first — with `gh`
installed you can skip creating the repo by hand:

```bash
gh repo create daily-six --private --source=. --push
```

### 2. Import into Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Pick the `daily-six` repository and press **Import**.
3. Vercel detects Vite automatically. Confirm the settings are:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
4. Press **Deploy**.

About a minute later you get a URL like `daily-six-xyz.vercel.app`. Send it to
your friends — that is the whole game, playable, with puzzles generated from
the date so everyone gets the same board.

Every later `git push` to `main` redeploys automatically.

> **Cloudflare Pages or Netlify instead?** Identical: connect the repo, build
> command `npm run build`, output directory `dist`.
>
> **GitHub Pages?** Add `base: './'` to `vite.config.js` first, because Pages
> serves from a subpath. The app already uses hash routing, so no redirect
> rules are needed anywhere.

---

## Stage 2 — the shared leaderboard (optional)

This is what turns six single-player puzzles into something you do *together*:
a board on the home screen showing who has solved what today, and how fast.

### 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) and create a new project.
   The free tier is far beyond what a friend group will ever use.
2. Wait for it to finish provisioning (a minute or two).

### 2. Create the tables

Open the **SQL Editor**, paste the entire contents of
[`supabase/schema.sql`](supabase/schema.sql), and run it. This creates the
`puzzles` and `scores` tables and their row-level security policies.

### 3. Wire up the keys

In Supabase, go to **Project Settings → API** and copy:

- the **Project URL**
- the **anon public** key (*not* `service_role`)

Locally:

```bash
cp .env.example .env.local
# paste both values in, then restart npm run dev
```

On Vercel, go to **Settings → Environment Variables** and add the same two:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | your Project URL |
| `VITE_SUPABASE_ANON_KEY` | your anon public key |

Then **Deployments → ⋯ → Redeploy**, because Vite bakes these into the bundle
at build time; adding them does not affect an existing build.

Everyone enters a display name once, on first play, and today's board appears
on the home screen.

### Is the anon key safe in the browser?

Yes — that is what it is for. Row-level security restricts it to exactly three
things: read puzzles, read scores, and insert a score dated within a day or two
of today. It cannot update or delete anything.

What it does *not* do is prove identity. There are no accounts, so in principle
a friend could submit a time under someone else's name. For a group of friends
that is a social problem, not a security one, and the alternative — real logins
— is a lot of machinery for a game you play over breakfast. The unique
constraint on `(game, date, player)` plus insert-only permission does mean
nobody can quietly improve a time by replaying a puzzle: the first submission
for a day is the one that stands.

---

## Stage 3 — pre-generated puzzles (optional)

Without this, each browser generates the day's puzzle locally from a
date-derived seed. That is deterministic, so everyone still gets the same
board, and it needs no backend at all.

Pre-generating instead lets you inspect puzzles before anyone sees them, retune
the difficulty curve, hand-author a special puzzle for a birthday, or replace a
bad one — all without redeploying.

```bash
npm run generate -- --days 180        # writes puzzles.json
SUPABASE_URL=... SUPABASE_SERVICE_KEY=... npm run seed
```

`SUPABASE_SERVICE_KEY` is the `service_role` key from the same API settings
page. **It bypasses row-level security entirely.** Never put it in `.env.local`,
never commit it, never add it to Vercel — run the seed script from your own
machine only.

To check what you are about to publish:

```bash
npm run generate -- --days 7
node -e "const p=require('./puzzles.json');console.table(p.map(r=>({game:r.game,date:r.date,difficulty:r.difficulty})))"
```

---

## Keeping it healthy

```bash
npm test          # 402 checks across all seven engines
npm run check     # validates the word and category data
```

Run both before pushing. They catch the failures that actually ruin a game — a
puzzle with no unique solution, a legal move being rejected, a difficulty level
that cannot be reached, or an answer the game would reject as a guess.

### Adding puzzles and content

- **More Word Hunt answers** — append to `src/games/wordhunt/answers.js`, then
  `npm run check`.
- **More Pinpoint categories** — append to `src/games/pinpoint/categories.js`,
  keeping five clues ordered vaguest-first, then `npm run check`.
- **Retune the week** — edit the `CURVE` array in `src/lib/difficulty.js`. It is
  Sunday-first, values 1–5.

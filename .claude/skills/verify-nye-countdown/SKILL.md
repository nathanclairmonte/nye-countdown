---
name: verify-nye-countdown
description: Launch and drive the real NYE Countdown web app (Next.js, Pages Router) in an isolated browser with a fake clock and timezone, then capture proof. Use to verify countdown, progress bar, midnight celebration, or share/OG image behavior, before and after any dependency upgrade or UI change.
---

# Verify NYE Countdown

NYE Countdown is a single-page Next.js app. The user-facing surface is the web page at `/`. It shows a countdown to the next new year and a progress bar, and in the last 59 seconds it shows large pixel numbers on a canvas. At local midnight and for all of Jan 1 it shows HAPPY NEW YEAR, the year in foil balloons, and fireworks. A secondary surface is `GET /api/og?progress=<n>`, the share image that social sites fetch.

Almost every behavior depends on the **browser's clock and timezone**. The real date rarely shows the interesting states, so the helper starts each browser session with a chosen timezone and a fake clock that keeps ticking. This is the only sanctioned way to reach those states.

Helper: `.claude/skills/verify-nye-countdown/scripts/nyev` (bash, executable). Run all commands from the repo root. Below, `nyev` means that path.

```bash
NYEV=.claude/skills/verify-nye-countdown/scripts/nyev
```

Requires `node` 24.x (see `package.json` engines), `npm`, `agent-browser` (0.39+), `curl`, `lsof`.

## Launch

```bash
$NYEV launch            # production build + next start (default, use this for proofs)
$NYEV launch --dev      # next dev, only when you need hot reload while iterating
```

What it does:

1. Refuses to start if any other Next.js process has this checkout as its cwd. They would share `.next/`.
2. Creates `.claude/verify-runs/<run-id>/` with `state/` and `evidence/`.
3. Runs `npm ci` if `node_modules` is missing or older than `package-lock.json`. Log: `evidence/install.log`.
4. Prod mode runs `next build`. Log: `evidence/build.log`. A build failure is a verification failure: report the tail of the log.
5. Starts `next start` (or `next dev`) on `127.0.0.1`, first free port from 3917, in its own process group. Log: `evidence/server.log`.
6. Ready means `GET /` returns server-rendered HTML whose `<title>` is `NYE Countdown` (Next 16 adds a `data-next-head` attribute). It waits up to 120 s.

It prints `RUN_ID=...`, `URL=...`, `MODE=...`, `EVIDENCE=...`. Keep the `RUN_ID`. There is no database, seed data, auth, or env var. `nyev list` shows runs if you lose the id.

A prod build is a snapshot of the source at launch. After you edit code, `nyev stop` and `nyev launch` again. `nyev doctor` fails when the source changed under a prod run.

## Doctor

```bash
$NYEV doctor <run-id>
```

Read-only. Run it first and whenever something looks off. It checks: server pid alive, port listener in our process tree, `/` renders the title, the meta description matches `NN.N% of the way to YYYY!`, `/api/og` returns `image/png`, installed `next` matches the version at launch, source unchanged since launch, and for each browser session its timezone, current fake time, and fake-clock marker. It ends with `doctor: healthy` or `doctor: NOT healthy` (exit 1).

## Drive

Open one browser session per scenario. Each session has its own Chrome, so timezone and clock never leak between scenarios.

```bash
$NYEV browser <run-id> <label> --tz <IANA zone> [--at <ISO 8601 with offset>|now] [--viewport WxH]
# example: 10 s before midnight in Toronto
$NYEV browser <run-id> midnight --tz America/Toronto --at 2026-12-31T23:59:50-05:00
```

- `--tz` is required. It sets the timezone the page sees (`Intl.DateTimeFormat().resolvedOptions().timeZone`). The helper checks it took effect and fails if not.
- `--at` sets the page clock at the first navigation. The clock then keeps running in real time. It must carry an explicit offset (`Z` or `+hh:mm`). Write the offset that matches `--tz` on that date, or the local time will not be what you meant. Default `now` leaves the real clock.
- `--viewport` defaults to `1280x800`. Use `390x844` for a phone.
- The session name is `nyev-<run-id>-<label>`. Labels must be new per run. The helper refuses to reuse an active session because a reused browser ignores the new timezone.

Then drive with plain `agent-browser`:

```bash
S=nyev-<run-id>-<label>
agent-browser --session $S get text 'main > div'          # countdown area text (progress line + countdown, or celebration)
agent-browser --session $S wait --text "of the way to"      # countdown view has rendered (client-only)
agent-browser --session $S wait --text "Happy New Year"     # celebration has started (screen reader text)
agent-browser --session $S eval 'document.querySelectorAll("canvas").length'   # 2 in the last 59 seconds and on Jan 1 (sky + stage), 0 otherwise
agent-browser --session $S eval 'document.querySelectorAll("[data-bar] [data-cell]").length'   # progress bar cells: 20, or 0 on Jan 1
agent-browser --session $S snapshot                         # ARIA tree
```

Stable handles. Use text first: `of the way to`, `N seconds left`, `Happy New Year YYYY!`, the footer link named `Nathan`. The numbers and the celebration are drawn on canvases, so their text exists only for screen readers. Text proves the state, a screenshot proves the picture. Use `main > div` for the countdown region and `[data-bar] [data-cell]` for the progress bar cells. The reflection under the bar has a second, hidden set of cells outside `[data-bar]`.

The countdown and progress bar render only on the client, after mount. Server HTML has no countdown text. Always `wait` for text before you read it.

The server clock is real and cannot be faked with this harness. Only the SSR meta description and `og:image` URL use it (in UTC).

## Evidence

```bash
$NYEV capture <run-id> <label> <step>     # e.g. 01-final-seconds, 02-celebration
$NYEV og <run-id> <progress>              # e.g. 97.5
```

`capture` writes to `.claude/verify-runs/<run-id>/evidence/<label>/<step>.*`:

- `.png` screenshot. Open it with the Read tool and look at it.
- `.aria.txt` ARIA snapshot.
- `.txt` URL, browser timezone, browser time, fake-clock origin, canvas count, body text.
- `.console.txt`, `.errors.txt`, `.network.txt`.

`og` writes `evidence/og/og-<progress>.png` and the response headers. Expect `PNG image data, 1200 x 630`. Read the PNG to check it.

Proof standards:

- Drive the real page through the browser at a chosen clock and timezone. Never flip React state or call `src/lib/year.js` directly to prove a behavior.
- Capture the action and the result. For time transitions that means one capture before the boundary and one after, with `browser_now` in each `.txt` showing the boundary was crossed.
- Check side effects too. This app has no data writes. Its outbound effects are analytics: in a healthy run, `.network.txt` contains only `127.0.0.1` requests, and `/stats/script.js` and `/_vercel/insights/script.js` return 404 (the Umami rewrite lives only in `vercel.json` on Vercel). Any request to another host is a finding.
- Known baseline noise: one console log `[Vercel Web Analytics] Failed to load script ...`. Anything else in `.console.txt` or `.errors.txt` (hydration warnings, React errors) is a finding.
- For an upgrade, run the same journeys on the old code and the new code and compare the evidence side by side.
- A proof covers every entry point the feature map lists for the feature. Say which you skipped and why.

## Cleanup

```bash
$NYEV stop <run-id>
```

Closes every browser session the run opened, sends TERM to the server's process group (KILL after 10 s), checks the port is free, and deletes `state/`. `run.env` moves to the run root with `STOPPED_AT`. `evidence/` is never deleted. Run `stop` after every run, including failed ones.

Never kill Next.js by process name. If `launch` refuses because of a foreign Next.js process, report it. Do not kill it: it may be the user's own dev server.

Old run folders accumulate in `.claude/verify-runs/`. They are gitignored. Delete them only when the user asks.

## Isolation

- Several runs can exist at once only in different checkouts. One checkout has one `.next/`, so `launch` allows one server per checkout.
- Browser sessions are fully isolated per label.
- This skill is tracked in git (the rest of `.claude/` is ignored), so every branch and worktree has it. Update it in the same commit as the app change it describes.

## Feature map

Read [`features/README.md`](features/README.md) before driving. It lists each user-facing feature with its entry points, exact drive steps, and the observable end state that proves it.

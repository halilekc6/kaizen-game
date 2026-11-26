# Tests

## Unit (Vitest, Node)
    npm test            # tests/unit: XP curve, combat math, quest engine, save migration, net protocol, economy, seeded region
    npm run typecheck   # tsc --noEmit (strict)

## Browser (Playwright + headless Chrome)
Requirements: Python `playwright`, Chrome at `/usr/bin/google-chrome` (override with `KAIZEN_CHROME`),
and for co-op a local MQTT-over-websocket broker script (`KAIZEN_BROKER`, default `/tmp/pj/broker.js`,
an aedes + websocket-stream server listening on 127.0.0.1:9100).

    python3 tests/e2e/run_all.py     # builds dist/ once, then runs all four tests

or individually after `npm run build`:

| test | what it checks |
|---|---|
| `test_solo.py` (+ `questline.js`) | full questline q1..q7 with all three styles, gate, boss, win screen, death + 5% gold loss + respawn, save/load round-trip (continue), 6000 frames of input fuzz, no console/page errors |
| `test_regions.py` (+ `testkamer.js`) | injects the test-only region `testkamer` (ASCII layout), travel + entry point, lever (flag + per-region persisted state), portal back, GPU geometry count does not grow, save/continue inside a region |
| `test_coop.py` | two browser contexts, lobby code over the local broker (`window.__brokers` hook), see each other, one enemy host, shared kill + shared credit, players in different regions do not see each other and each region gets its own host, back together |
| `test_shots.py` | screenshots into `tests/shots/` (title, village, forest, ruins, boss) for visual review |

The served build lives under `/kaizen-game/` (GitHub Pages base). Fonts are stubbed (no internet needed).
Tests drive the game through the debug handle `window.K` and the hooks `window.__noRaf` / `window.__noRender`
(call `K.frame(ts)` manually).

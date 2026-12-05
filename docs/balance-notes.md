# Balance notes

`npm run sim-report [hours] [runs]` plays a headless "average player" (`tools/bot.ts`) on the real simulation and configs and writes `docs/sim-report.txt`. `npm run check` runs the acceptance checks (tick determinism at 60/144/165 Hz, saves, timings, genetics probabilities, prices, offline, quests, streak).

## Tuned away from the spec's starting values (all in config, no code)

| Config | Spec | Now | Why |
|---|---|---|---|
| game.json start.coins | 40 | 60 | tuning guide: faster first minute |
| species.json hatch, grow, cooldown | table in C.3 | x0.6 (rounded) | breeding supply was the limit: one den made about one pet a minute against 5 to 6 customers a minute |
| customers.json intervals | 12, 10, 8.5, 7, 6, 5 | 9, 8, 7, 6, 5.5, 5 | customer flow capped sales; sales per minute had to reach the pace in C.7 |
| reputation.json thresholds | 0, 15, 40, 90, 180, 330, 560, 900, 1400, 2100 | 0, 9, 24, 54, 108, 198, 336, 540, 840, 1260 (x0.6) | rep pace |
| upgrades.json costs | habitat 100, den 600/3500, hatchery 300/2000, counter 150, assistant 400/1500/6000/20000, quick 250, marketing 300 | habitat 70, den 450/2800, hatchery 200/1400, counter 100 x2.0, assistant 300/1200/5000/16000, quick 180 x2.0, marketing 220 x2.2 | cheaper first upgrades (tuning guide) |

## Pace versus C.7 (median of 5 bot runs)

First sale 0:08, first hatch 0:16, 6 sales 1:37 (target 2:00); rep 2 at 2:04 (5:00, early); rep 3 at 5:05 and rep 4 at 13:38 (10:00 and 15:00); Assistant 1 at 15:25 (10:00); den 2 at 11:02 (10:00); rep 5 at 31:30 (20:00, late); rep 8 at 2.9 h; rep 9 at 3.8 h in one of five runs; rep 10 and all 18 decor are not reached inside 4 h by the bot. The bot is a weak stand-in for a person (it does not plan breeding for rare variants, never plays the Market for profit, has no sense of what customers are about to ask for), so this is a floor: a human walk should say which way to move the numbers.

Hamsters only: rep 1 to 2 in four of five runs (stalls, as required); one run reached rep 6 in 2 h by luck with Spotted hamsters.

## Known design hazard

A pet species nobody asks for keeps its habitat slot until a matching customer arrives (there is no release). The shop's rescue rule (a Hamster arrives as a gift when fewer than two pets, eggs or den eggs remain and coins cannot buy a pair) prevents a dead end, but a full shop of the wrong kinds slows a player down. If the live numbers show it, add a "Sell to the market" button at half price.

# Lady Elaine's 7s

A sassy Vegas slot machine game built around the number 7, hosted by Lady Elaine. Made for Mom.

Live at **https://ladyelainesevens.pages.dev/**. The concept art and game design are at `/concept/`.

Play chips only: no real money, no purchases, no cash value.

## The seven machines

| Machine | Unlocks | Layout | Special |
|---|---|---|---|
| Lucky Lady Classic | level 1 | 3x3, 7 lines | Hat wild on the middle reel |
| Pipestone Main Street | level 7 | 5x3, 77 lines | Blizzards melt snowed cells into matches; 3 glow golf balls start **Glow Putt** (7 holes of blacklight mini golf) |
| Junk Store Jackpot | level 17 | 5x4, 177 lines | Price tags multiply a win from x2 to x77 |
| Elaine's Easel | level 27 | 5x3, 77 lines | Elaine paints 2 to 5 wild hats onto the reels |
| Heavy Metal Mama | level 37 | 7x7 clusters | Winners smash, symbols fall, every encore adds x1 |
| Double Bacon Diner | level 57 | 5x5, 777 lines | 3 burgers serve **Bottomless Appetite**: 7 free spins, each burger eaten adds x1 |
| Elaine's Jukebox | level 77 | 7 reels of 2 to 5 rows, up to 78,125 ways | Collect 7 jukebox parts (kept per bet) for 7 encore spins at x7 |

Every machine:

- Every 7th spin is a Lucky Spin (best of two draws).
- Pig cookie jars open **the Cookie Jar**, a pick game for four shared progressive jackpots:
  - Mini;
  - Minor, which leads to the **Yard Sale** mini-game;
  - Major, which leads to the **Junk Store** mini-game;
  - Grand, which leads to the **Fix the Jukebox** mini-game.

Every machine is tuned to about 96% return.

## Daily hooks

- **Cookie jar allowance**: paid each morning. Seven-day streak, with 77,777 chips on day seven.
- **Candy dish**: one candy every 77 minutes, holds 3.
- **Daily challenges**: three a day. Finish all three for a free Cookie Jar.
- **Family tree**: 49 fictional relatives in 7 branches, found on wins and bonuses. Completing a branch pays out.
- **Sevens Showdown**: a weekly biggest-win board against the regulars, with prizes when the week ends.
- **Begging**: when you're broke, Elaine pays for one of seven mundane chores, each once a day:
  - glue the cookie jar;
  - sort stickers;
  - unwrap candy;
  - watch paint dry for 77 seconds;
  - dust glassware;
  - copy the family tree;
  - wash the burger dishes.

  The pay drops with each beg.
- **The 10-minute nag**: after every 10 minutes of active play, Elaine stops the reels, scolds you for playing too long and hands you a random chore. No spins until it's done; it pays chips and resets the clock.
- **Name and global leaderboard**: new players enter a name before they play. The **Richest Players** board (lobby and Menu) shows the top 10 chip balances worldwide, plus your own rank.
- Music per machine, sound effects, and an optional spoken Elaine voice (Menu).

## Temporary test setup

- All machines and bets are unlocked (`unlockAll: true` in the saved state, set in `public/core.js`).
- **Test menu** (lobby button, or Menu > Test menu): pick a machine, then trigger things on it:
  - any Cookie Jar tier, through a forced spin;
  - any machine feature;
  - big, mega and Seventastic wins;
  - a direct run of any mini-game or chore;
  - chips, going broke, allowance, candy, challenges, relatives, levels and showdown results.

To remove it later, delete `devMenu` and the `devBtn` button, and set `unlockAll` to false in `fresh()`.

## Layout

```
public/            Everything Cloudflare Pages serves (output directory)
  index.html       Page shell and the inline SVG art (Elaine, all symbols, pig jar, jukebox)
  style.css        All styles
  logic.js         Slot math for all machines (pure, no DOM; also used by tools/sim.js)
  audio.js         Synth sound effects, music per machine, Elaine's voice
  core.js          State, saving, Elaine's lines, coins and fireworks, dialogs, levels, allowance, Cookie Jar
  extras.js        Candy dish, challenges, family tree, Sevens Showdown
  machine.js       The reel engine: spins, features, free spins, encores, pay tables
  minigames.js     Yard Sale, Junk Store, Fix the Jukebox, Glow Putt
  chores.js        The seven begging chores
  main.js          Lobby, menus, test menu, start-up
  concept/         The concept document
tools/sim.js       Payout simulator
functions/api/leaderboard.js  Leaderboard API (Cloudflare Pages Function, D1 database bound as DB)
```

The leaderboard uses the D1 database `ladyelainesevens-scores` (table `players`: id, name, credits, level, updated), bound to the Pages project as `DB` in its settings.

No build step. Open `public/index.html` in a browser to play locally.

## Tuning the math

```
node tools/sim.js            # every machine
node tools/sim.js tune       # also prints the pay scale for a 96% return
node tools/sim.js diner 200000
```

The simulator prints, for each machine:

- the return to player;
- the hit rate;
- how often big wins, the Cookie Jar and bonuses happen.

To change the math:

1. Change the machine in `public/logic.js`.
2. Run `tune`.
3. Paste the new value into `SCALES`.

## Deploying

Cloudflare Pages builds from `main`: framework preset None, no build command, output directory `public`. Every push to `main` goes live.

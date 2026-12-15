# Lady Elaine's 7s

A sassy Vegas slot machine game built around the number 7, hosted by Lady Elaine. Made for Mom.

Live at **https://ladyelainesevens.pages.dev/**. The concept art and game design are at `/concept/`.

Play chips only: no real money, no purchases, no cash value.

## The ten machines

Every machine has at most 4 reels, except Nanny's Toy Chest (5).

| Machine | Unlocks | Layout | Special |
|---|---|---|---|
| Nanny's Only 7s | level 1 | 4x3, 27 lines | Nothing but 7s. **Super 7** is wild. Rainbow 7s on reels 2 and 3 start **7s From the Sky**: 7s fall fast, tap them for free spins |
| Nanny's Toy Chest | level 2 | 5x3, 25 lines | Toys on the reels (play dough, toy cars, peg people, toy tools, race track), teddy bear wild. Toy chests on reels 2 to 4 open **Nanny's Toy Chest**: pick 4 of 12 toys, then 5 free spins. **Nanny's Nudge**: Nanny (Lady Elaine) sometimes flies in and pushes a reel one notch to a real winning position |
| Lucky Lady Classic | level 1 | 3x3, 7 lines | Hat wild on the middle reel |
| Elaine's Simple 7s | level 2 | 3x3, 5 lines | Old school: BARs, red, white and blue 7s, blanks, no wilds; one cherry pays, BARs and 7s pay in any mix |
| Pipestone Main Street | level 7 | 4x3, 27 lines | Blizzards melt snowed cells into matches; glow golf balls on reels 1 to 3 start **Glow Putt** (7 holes of blacklight mini golf) |
| Junk Store Jackpot | level 17 | 4x4, 77 lines | Price tags multiply a win from x2 to x77 |
| Elaine's Easel | level 27 | 4x3, 27 lines | Elaine paints 2 to 4 wild hats onto the reels |
| Heavy Metal Mama | level 37 | 4x4 clusters | Clusters of 4 pay; winners smash, symbols fall, every encore adds x1 |
| Double Bacon Diner | level 57 | 4x4, 77 lines | Burgers on reels 2 and 3 serve **Bottomless Appetite**: 7 free spins, each burger eaten adds x1 |
| Elaine's Jukebox | level 77 | 4 reels of 2 to 4 rows, up to 256 ways | Collect 7 jukebox parts (kept per bet) for 7 encore spins at x7 |

Every machine:

- Every 7th spin is a Lucky Spin (best of two draws).
- The jackpot symbol (pig cookie jars, or jackpot 7s on Nanny's) opens **the Cookie Jar** about once every 40 spins. It is a pick game for four shared progressive jackpots, and every tier leads to a mini-game and free spins:

  | Tier | Mini-game | Free spins |
  |---|---|---|
  | Mini | **Elaine's Trunk**: pull three mystery items out of her car (toy, baseball cards, teddy bear, coin book, popcorn popper, dolls) | 3 |
  | Minor | **Yard Sale** | 5 |
  | Major | **Junk Store** | 7 |
  | Grand | **Fix the Jukebox** | 10 |

  Glow Putt also gives 5 free spins.
- **Free spins** pay out at 125% of the bet on average. Each machine's free-spin multiplier (`FREE_MULT` in `logic.js`) is tuned for that.
- **The Roshi Bonus**: about every 100 spins Roshi, the dwarf German Shepherd, dashes onto the reels and dumps out his toy box. Pick 3 of his 10 toys; each is worth 5,000 to 50,000 chips (whatever the bet).
- **Sophie the beagle** visits about every 5 minutes of play. She runs around the reels and barks, then jumps on the reels one by one to set up a Cookie Jar jackpot.

Every machine is tuned to about 98% return, counting the jackpots, mini-games, free spins and Sophie.

## Daily hooks

- **Cookie jar allowance**: paid each morning, over a seven-day streak. It grows with your bankroll: 5% of your chips, never less than 10,000, and about ten times that on day seven.
- **Candy dish**: one candy every 77 minutes, holds 3.
- **Daily challenges**: three a day. Finish all three for a free Cookie Jar.
- **Family tree**: 49 fictional relatives in 7 branches, found on wins and bonuses. Completing a branch pays out.
- **Sevens Showdown**: a weekly biggest-win board against the regulars, with prizes when the week ends.
- **Begging**: when you're broke, Elaine pays for one of eleven mundane chores, each once a day:
  - glue the cookie jar;
  - sort stickers;
  - unwrap candy;
  - watch paint dry for 77 seconds;
  - dust glassware;
  - copy the family tree;
  - wash the burger dishes;
  - ice the Christmas cookies (trace the icing line on 5 cookies);
  - push her cart at the junk store (alternate left and right taps; the cart fills with what she buys);
  - clean your bedroom (drag or tap every toy into the toy chest);
  - wake Nanny up (tap the nudge buttons faster than she dozes off; she says "I'm awake.").

  The pay drops with each beg.
- **The 5-minute nag**: after every 5 minutes of active play, Elaine stops the reels, scolds you for playing too long and hands you a random chore. No spins until it's done; it pays chips and resets the clock.
- **Name and global leaderboard**: new players enter a name before they play. The **Richest Players** board (the trophy button in the top bar, the lobby and the Menu) shows the top 10 chip balances worldwide with each player's level and total time played, plus your own rank.
- Music per machine, sound effects, and an optional spoken Elaine voice (Menu).
- Portrait and landscape layouts. In landscape, Elaine stands beside the cabinet and the controls move to the right of the reels.

## Unlocks

All machines and bets are currently unlocked (`unlockAll: true` in `fresh()` in `public/core.js`). Set it to false to make machines unlock by level again.

## Layout

```
public/            Everything Cloudflare Pages serves (output directory)
  index.html       Page shell and the inline SVG art (Elaine, all symbols, pig jar, jukebox)
  style.css        All styles
  logic.js         Slot math for all machines (pure, no DOM; also used by tools/sim.js)
  audio.js         Synth sound effects, music per machine, Elaine's voice
  core.js          State, saving, Elaine's lines, coins and fireworks, dialogs, levels, allowance, Cookie Jar
  extras.js        Candy dish, challenges, family tree, Sevens Showdown
  machine.js       The reel engine: spins, features, free spins, encores, Sophie the beagle, pay tables
  minigames.js     Elaine's Trunk, Yard Sale, Junk Store, Fix the Jukebox, Glow Putt, 7s From the Sky
  chores.js        The eleven begging chores
  main.js          Lobby, menus, start-up
  concept/         The concept document
tools/sim.js       Payout simulator
functions/api/leaderboard.js  Leaderboard API (Cloudflare Pages Function, D1 database bound as DB)
```

**Restoring a player on a phone** (Menu, Restore my player): make a one-time code for the player's board entry in the `restore_codes` table (code, player_id, created in ms; it lasts 7 days and works once), for example `INSERT INTO restore_codes (code, player_id, created) VALUES ('K7QX4M', '<players.id>', <now in ms>)`. The phone gets that player's id, name, chips, level and play time.

The leaderboard uses the D1 database `ladyelainesevens-scores` (table `players`: id, name, credits, level, updated, played, where played is total play time in ms), bound to the Pages project as `DB` in its settings.

No build step. Open `public/index.html` in a browser to play locally.

## Tuning the math

```
node tools/sim.js            # every machine
node tools/sim.js tune       # solves the jar boost, pay scale and free-spin multiplier for a 98% return
node tools/sim.js diner 200000
```

The simulator prints, for each machine:

- the return to player;
- the hit rate;
- how often big wins, the Cookie Jar and bonuses happen.

To change the math:

1. Change the machine in `public/logic.js`.
2. Run `tune`.
3. Paste the three printed tables (`SCALES`, `FREE_MULT`, `JAR_BOOST`) into `logic.js`.

## Deploying

Cloudflare Pages builds from `main`: framework preset None, no build command, output directory `public`. Every push to `main` goes live.

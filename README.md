# Lady Elaine's 7s

A sassy Vegas slot machine game built around the number 7, hosted by Lady Elaine. Made for Mom.

Live at **https://ladyelainesevens.pages.dev/**. The concept art and game design are at `/concept/`.

Play chips only: no real money, no purchases, no cash value.

## What's in this prototype

- **Lucky Lady Classic**: 3 reels, 7 paylines. Elaine's sun hat is wild on the middle reel. Every 7th spin is a Lucky Spin (best of two draws).
- **The Cookie Jar jackpot**: three pig cookie jars on screen open a pick game. Find three of a kind to win the Mini, Minor, Major or Grand. Jackpots grow with every bet.
- **Win celebrations**: Big Win, Mega Win and Seventastic, with coin showers, fireworks and a heavy metal riff.
- **Daily allowance**: Elaine fills the cookie jar each morning. Seven-day streak, 77,777 chips on day seven.
- **Begging**: broke players glue the broken cookie jar back together, then hold the clamp for 7 seconds. Pay drops each time you beg in a day.
- **Levels**: XP from every chip bet, a level-up bonus, bigger bets at levels 3 and 7, and the other six machines shown locked in the lobby.
- Progress saves in the browser (localStorage). Add to home screen works on phones.

## Layout

```
public/            Everything Cloudflare Pages serves (output directory)
  index.html       Page shell and the inline SVG art (Elaine, symbols, pig jar)
  style.css        All styles
  logic.js         Slot math: reel strips, paylines, pays, jackpots (pure, no DOM)
  game.js          Game: reels, wins, celebrations, mini-games, allowance, sound
  concept/         The concept document
tools/sim.js       Payout simulator for logic.js
```

No build step. Open `public/index.html` in a browser to play locally.

## Tuning the math

```
node tools/sim.js
```

prints the return to player, hit rate and how often each kind of win happens. Current tuning: about 96% return (about 97% with jackpot growth), a win on roughly 1 spin in 3, a Big Win about every 80 spins, and the Cookie Jar about every 220 spins. Change `MAKEUP`, `PAYS` or `JACKPOTS` in `public/logic.js`, then run the simulator again.

## Deploying

Cloudflare Pages builds from `main`: framework preset None, no build command, output directory `public`. Every push to `main` goes live.

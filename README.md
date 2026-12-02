# Wordspire

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1hjhgjsea-wq/makefun-word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1hjhgjsea-wq/makefun-word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wordspire** is a small, original word game for the make.fun bounty
“Build a Word Game People Want to Play”. It runs as plain static files — serve
`game/` with any static server and open `game/index.html` in desktop Chrome.
No install, no network, keyboard and mouse.

## The game

Build a tower of words, six rungs high. The spire starts with a 3-letter word
at its base. Every word you place must:

1. **Start with the last letter** of the word below it, and
2. Be **exactly one letter longer** than the word below it.

So the tower grows 3 → 4 → 5 → 6 → 7 → 8 letters, one rung at a time. Finish
all six rungs to complete the spire.

**The twist:** the tower only grows upward, so every word you pick chooses the
letter the next word must start with. End a word in Z and the next rung gets
hard; end in E and it stays friendly. Word choice is strategy, not just
vocabulary.

Scoring: 10 points per letter placed. A wrong guess costs 5 points, a hint
costs 15 (and shows you a real word that fits). Finishing fast earns a time
bonus of up to 300 points.

## Controls

- Type letters on your keyboard, `Enter` to place the word, `Backspace` to fix it.
- Or click **Hint** and the buttons with your mouse.
- The game itself shows its rules, controls and twist on the title screen, so
  the screenshots carry them.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code
in headless Chromium, taken from deterministic scenes
(`?shot=start|play|hint|end&seed=1`, see `shots.json`): the title screen with
the rules, a round in progress, a hint being used, and the finished spire.

## Files

- `game/` — the playable game: `index.html`, `styles.css`, `src/main.js`
  (bootstrap), `src/game.js` (rules and state), `src/render.js` (the screen),
  `src/shots.js` (deterministic screenshot scenes), `src/words.js` (the
  hand-written dictionary), `src/random.js` (seeded random).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`.
- `screenshots/` — 4 PNG screenshots, the first by name the cover.
- `shots.json` — the four screenshot scenes and their URLs.

## License

MIT — see `LICENSE`.

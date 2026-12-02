// The screenshot scenes behind ?shot=start|play|hint|end. Each one plays the real
// rules forward from a fresh game for a fixed number of moves, so the frame is what
// a short game really looks like — and the same seed always gives the same frame.
import { DEMO_CHAIN } from './words.js';
import { createGame, startGame, submitWord, useHint } from './game.js';

export const SHOT_NAMES = ['start', 'play', 'hint', 'end'];

/** The fixed clock each scene shows, so the time never moves between screenshots. */
const SHOT_CLOCK = { play: 83, hint: 97, end: 161 };

/**
 * The game state a screenshot scene shows: the title screen, a spire three rungs up
 * with "ENG" typed, the same spire with a hint revealed, or the finished tower.
 * The scenes always build on CAT, the demo chain's base word, so every rung is fixed.
 */
export function buildShotState(shot, seed) {
  const state = createGame(seed);
  state.startWord = 'cat';
  if (shot === 'start') return state;
  startGame(state);
  state.frozenSeconds = SHOT_CLOCK[shot] ?? 83;
  if (shot === 'play' || shot === 'hint') {
    submitWord(state, DEMO_CHAIN[1]);
    submitWord(state, DEMO_CHAIN[2]);
    if (shot === 'play') {
      state.input = 'eng';
      return state;
    }
    useHint(state);
    state.input = state.hintWord ? state.hintWord.slice(0, 4) : '';
    return state;
  }
  if (shot === 'end') {
    for (const word of DEMO_CHAIN.slice(1)) submitWord(state, word);
    return state;
  }
  return state;
}

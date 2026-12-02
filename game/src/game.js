// Wordspire's rules and state: a spire of 6 rungs, 3 letters at the base growing to
// 8 at the top. Every new word must start with the last letter of the word below it
// and be exactly one letter longer. A wrong guess costs 5 points, a hint costs 15.
import { START_WORDS, findWord, isWord } from './words.js';
import { makeRng, pick } from './random.js';

export const TOTAL_RUNGS = 6;
export const BASE_LETTERS = 3;
export const HINT_COST = 15;
export const WRONG_COST = 5;
export const POINTS_PER_LETTER = 10;
/** Seconds of play the time bonus forgives: finish faster, keep more of it. */
export const BONUS_SECONDS = 300;

/** A fresh game: title screen, start word picked from the seed. */
export function createGame(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    screen: 'title',
    startWord: pick(START_WORDS, rng),
    chain: [],
    input: '',
    score: 0,
    hintsUsed: 0,
    wrongGuesses: 0,
    feedback: '',
    feedbackKind: 'info',
    hintWord: null,
    startedAt: null,
    /** In shot mode the clock is frozen; in live play it counts from startedAt. */
    frozenSeconds: null,
    finishedSeconds: null,
  };
}

/** How long the current rung's word must be: 3 at the base, one more each rung. */
export function requiredLength(state) {
  return BASE_LETTERS + state.chain.length;
}

/** The letter the next word must start with: the last letter of the word below it. */
export function requiredFirstLetter(state) {
  if (state.chain.length === 0) return null;
  return state.chain[state.chain.length - 1].slice(-1);
}

/** The word the player is building on: the top of the spire, or the start word. */
export function wordBelow(state) {
  return state.chain.length === 0 ? state.startWord : state.chain[state.chain.length - 1];
}

/** Seconds played: frozen in a shot, live from startedAt otherwise. */
export function elapsedSeconds(state) {
  if (state.frozenSeconds !== null) return state.frozenSeconds;
  if (state.startedAt === null) return 0;
  return Math.floor((Date.now() - state.startedAt) / 1000);
}

/** "mm:ss" for a count of seconds. */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** The time bonus: a full BONUS_SECONDS when instant, fading to 0. */
export function timeBonus(seconds) {
  return Math.max(0, BONUS_SECONDS - seconds);
}

/** Begin play from the title screen: the start word becomes the spire's base. */
export function startGame(state) {
  state.screen = 'play';
  state.chain = [state.startWord];
  state.score = state.startWord.length * POINTS_PER_LETTER;
  state.startedAt = Date.now();
  state.feedback = `Base word ${state.startWord.toUpperCase()} is in. Now build up!`;
  state.feedbackKind = 'info';
  return state;
}

/**
 * Judge one submitted word. Returns true when it joins the spire; otherwise the
 * feedback says exactly which rule it broke, and the guess costs WRONG_COST points.
 */
export function submitWord(state, raw) {
  const word = String(raw).trim().toLowerCase();
  const need = requiredLength(state);
  const first = requiredFirstLetter(state);
  const fail = (message) => {
    state.wrongGuesses += 1;
    state.score = Math.max(0, state.score - WRONG_COST);
    state.feedback = message;
    state.feedbackKind = 'bad';
    return false;
  };
  if (word.length === 0) return fail('Type a word first, then press Enter.');
  if (word.length !== need) {
    return fail(`“${word.toUpperCase()}” is ${word.length} letters — this rung needs exactly ${need}. (−${WRONG_COST} pts)`);
  }
  if (first !== null && word[0] !== first) {
    return fail(`“${word.toUpperCase()}” must start with “${first.toUpperCase()}”, the last letter of ${wordBelow(state).toUpperCase()}. (−${WRONG_COST} pts)`);
  }
  if (!isWord(word)) {
    return fail(`“${word.toUpperCase()}” is not in the word list — try a common English word. (−${WRONG_COST} pts)`);
  }
  state.chain.push(word);
  state.input = '';
  state.hintWord = null;
  state.score += word.length * POINTS_PER_LETTER;
  if (state.chain.length === TOTAL_RUNGS) {
    const seconds = elapsedSeconds(state);
    state.finishedSeconds = seconds;
    state.score += timeBonus(seconds);
    state.screen = 'end';
    state.feedback = 'Spire complete!';
    state.feedbackKind = 'good';
    return true;
  }
  const next = requiredLength(state);
  const nextFirst = requiredFirstLetter(state);
  state.feedback = `✓ ${word.toUpperCase()} fits! Next: a ${next}-letter word starting with “${nextFirst.toUpperCase()}”.`;
  state.feedbackKind = 'good';
  return true;
}

/**
 * Reveal one word that fits the current rung. Costs HINT_COST points and counts as a
 * hint used; the word itself is shown, so a hint is a real help, not a riddle.
 */
export function useHint(state) {
  if (state.screen !== 'play' || state.chain.length >= TOTAL_RUNGS) return null;
  const rng = makeRng(state.seed + state.chain.length * 97 + state.hintsUsed * 13);
  const word = findWord(requiredLength(state), requiredFirstLetter(state), rng, new Set(state.chain));
  if (word === null) {
    state.feedback = 'No hint word found for this rung — try any word that fits the rules.';
    state.feedbackKind = 'bad';
    return null;
  }
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintWord = word;
  state.feedback = `Hint: “${word.toUpperCase()}” fits this rung. (−${HINT_COST} pts)`;
  state.feedbackKind = 'info';
  return word;
}

/** Start over with the same seed: same start word, fresh score. */
export function newGame(state) {
  const fresh = createGame(state.seed);
  fresh.screen = 'play';
  fresh.chain = [fresh.startWord];
  fresh.score = fresh.startWord.length * POINTS_PER_LETTER;
  fresh.startedAt = Date.now();
  fresh.feedback = `Fresh spire — base word ${fresh.startWord.toUpperCase()}. Build up!`;
  fresh.feedbackKind = 'info';
  return fresh;
}

// Wordspire's bootstrap: a live game from a fresh seed, or one fixed screenshot
// scene (?shot=start|play|hint|end&seed=N). Shot scenes never run the clock.
import {
  createGame, elapsedSeconds, formatTime, newGame, startGame, submitWord, useHint,
} from './game.js';
import { render } from './render.js';
import { buildShotState } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

let state;
let shotMode = false;
if (shot !== null) {
  state = buildShotState(shot, seed);
  shotMode = true;
} else {
  state = createGame((Date.now() % 100000) | 0);
}
render(state, root);

/** Re-render, and keep the typing focus where the player left it. */
function rerender() {
  const hadFocus = document.activeElement && document.activeElement.id === 'word-input';
  render(state, root);
  if (hadFocus) focusInput();
}

function focusInput() {
  const input = document.getElementById('word-input');
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
}

/** Read the typed word from the input box into the state. */
function readInput() {
  const input = document.getElementById('word-input');
  if (input) state.input = input.value.toLowerCase();
}

/** The live clock: only the time number moves, so typing never loses focus. */
if (!shotMode) {
  window.setInterval(() => {
    if (state.screen !== 'play') return;
    const time = document.querySelector('#stat-time .value');
    if (time) time.textContent = formatTime(elapsedSeconds(state));
  }, 1000);
}

root.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'start') {
    startGame(state);
    rerender();
    focusInput();
  } else if (action === 'submit') {
    readInput();
    submitWord(state, state.input);
    rerender();
  } else if (action === 'hint') {
    readInput();
    useHint(state);
    rerender();
  } else if (action === 'new') {
    state = newGame(state);
    rerender();
    focusInput();
  }
});

root.addEventListener('input', (event) => {
  if (event.target.id !== 'word-input') return;
  state.input = event.target.value.toLowerCase().replace(/[^a-z]/g, '');
  render(state, root);
  focusInput();
});

root.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && state.screen === 'play') {
    readInput();
    submitWord(state, state.input);
    rerender();
  }
});

document.addEventListener('keydown', (event) => {
  if (state.screen !== 'play') return;
  const input = document.getElementById('word-input');
  if (input && document.activeElement !== input && /^[a-zA-Z]$/.test(event.key)) input.focus();
});

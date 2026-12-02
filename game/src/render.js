// Wordspire's screen: builds the whole page from the game state, so the title,
// a round in progress and the finished spire are all plain DOM a screenshot can read.
import {
  TOTAL_RUNGS, BASE_LETTERS, HINT_COST, WRONG_COST, POINTS_PER_LETTER,
  elapsedSeconds, formatTime, requiredFirstLetter, requiredLength, timeBonus, wordBelow,
} from './game.js';

/** A DOM element with a class and optional text. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

/** One letter tile; `kind` is filled, current, next or ghost. */
function tile(letter, kind) {
  return el('div', `tile ${kind}`, letter || '');
}

/** The game's title and tagline, shared by every screen. */
function header() {
  const wrap = el('header');
  const title = el('h1', 'game-title');
  title.innerHTML = 'WORD<span class="spire-mark">▲</span>SPIRE';
  const tag = el('p', 'tagline');
  tag.innerHTML = 'Build a tower of words — each word <strong>one letter taller</strong>, each starting where the last one ended.';
  wrap.append(title, tag);
  return wrap;
}

/** The how-to-play panel: the rules, the twist and the controls, on screen. */
function howToPlay() {
  const box = el('section', 'howto');
  box.append(el('h2', null, 'How to play'));
  const list = el('ol');
  const rules = [
    'Your spire starts with a 3-letter word at its base.',
    'Each new word must START with the LAST letter of the word below it.',
    'Each new word must be EXACTLY ONE LETTER LONGER than the one below it.',
    'Finish all 6 rungs — 3, 4, 5, 6, 7, then 8 letters — to complete the spire.',
    'A word scores 10 points per letter. A wrong guess costs 5, a hint costs 15.',
  ];
  for (const rule of rules) {
    const item = el('li');
    item.textContent = rule;
    list.append(item);
  }
  const twist = el('p', 'twist');
  twist.innerHTML = '<strong>The twist:</strong> the tower only grows upward — every word you pick chooses the letter the next word must start with. Pick a word ending in Z and the next rung gets hard; end in E and it stays friendly.';
  const controls = el('p', 'controls');
  controls.innerHTML = 'Controls: type letters on your keyboard, <kbd>Enter</kbd> to place the word, <kbd>Backspace</kbd> to fix it — or click Hint and the buttons with your mouse.';
  box.append(list, twist, controls);
  return box;
}

/** Score, rung, time and hints, across the top while playing. */
function statsBar(state) {
  const bar = el('div', 'stats');
  const make = (label, value) => {
    const stat = el('div', 'stat');
    stat.append(el('div', 'label', label), el('div', 'value', value));
    return stat;
  };
  bar.append(
    make('Score', String(state.score)),
    make('Rung', `${Math.min(state.chain.length, TOTAL_RUNGS)} / ${TOTAL_RUNGS}`),
    make('Time', formatTime(elapsedSeconds(state))),
  );
  const hints = make('Hints', String(state.hintsUsed));
  hints.id = 'stat-hints';
  bar.append(hints);
  bar.children[2].id = 'stat-time';
  return bar;
}

/**
 * The spire itself: rung 6 on top, rung 1 at the base. Finished rungs show their word,
 * the next rung shows the word being typed, later rungs show empty outlines.
 */
function spire(state) {
  const wrap = el('div', 'spire');
  wrap.append(el('div', 'spire-tip', '▲'));
  for (let rung = TOTAL_RUNGS; rung >= 1; rung -= 1) {
    const length = BASE_LETTERS + rung - 1;
    const row = el('div', 'rung');
    const label = el('div', 'rung-label');
    const word = state.chain[rung - 1];
    if (word) {
      row.classList.add('done');
      label.innerHTML = `<strong>RUNG ${rung}</strong> · ${length} letters`;
      const tiles = el('div', 'tiles');
      for (const ch of word.toUpperCase()) tiles.append(tile(ch, 'filled'));
      row.append(label, tiles, el('div', 'rung-spacer'));
    } else if (rung === state.chain.length + 1 && state.screen === 'play') {
      label.innerHTML = `<strong>RUNG ${rung}</strong> · ${length} letters`;
      const tiles = el('div', 'tiles');
      const typed = state.input.toUpperCase();
      for (let i = 0; i < length; i += 1) {
        tiles.append(tile(typed[i] || '', i < typed.length ? 'current' : 'next'));
      }
      row.append(label, tiles, el('div', 'rung-spacer'));
    } else {
      label.innerHTML = `<strong>RUNG ${rung}</strong> · ${length} letters`;
      const tiles = el('div', 'tiles');
      for (let i = 0; i < length; i += 1) tiles.append(tile('', 'ghost'));
      row.append(label, tiles, el('div', 'rung-spacer'));
    }
    wrap.append(row);
  }
  return wrap;
}

/** The title screen: header, rules, the start word, and the Start button. */
function renderTitle(state, root) {
  root.append(header(), howToPlay());
  const preview = el('p', 'center start-word', 'Your first word: ');
  const tiles = el('span', 'tiles');
  for (const ch of state.startWord.toUpperCase()) tiles.append(tile(ch, 'filled'));
  preview.append(tiles);
  const start = el('button', 'accent', 'Start building ▲');
  start.dataset.action = 'start';
  start.style.cssText = 'font-size:20px;padding:14px 34px;';
  const center = el('div', 'center');
  center.append(start);
  root.append(preview, center);
  root.append(el('p', 'footer-note', 'Wordspire — one small word game, no install, no network. Six rungs, one tower.'));
}

/** A round in progress: stats, spire, input, feedback, hint and buttons. */
function renderPlay(state, root) {
  root.append(header());
  root.append(statsBar(state));
  const details = el('details');
  details.style.cssText = 'max-width:720px;margin:0 auto 12px;';
  const summary = el('summary', null, 'How to play — the rules in one line');
  summary.style.cssText = 'cursor:pointer;color:#6f6455;text-align:center;';
  details.append(summary, howToPlay());
  root.append(details);
  root.append(spire(state));
  const row = el('div', 'input-row');
  const label = el('label', null, `Next word (${requiredLength(state)} letters, starts with “${requiredFirstLetter(state).toUpperCase()}”):`);
  label.htmlFor = 'word-input';
  const input = el('input', 'word-input');
  input.id = 'word-input';
  input.type = 'text';
  input.maxLength = requiredLength(state);
  input.value = state.input;
  input.autocomplete = 'off';
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('spellcheck', 'false');
  const submit = el('button', 'accent', 'Place word ↵');
  submit.dataset.action = 'submit';
  row.append(label, input, submit);
  root.append(row);
  const buttons = el('div', 'input-row');
  const hint = el('button', 'secondary', `Hint (−${HINT_COST} pts)`);
  hint.dataset.action = 'hint';
  const fresh = el('button', 'secondary', 'New spire');
  fresh.dataset.action = 'new';
  buttons.append(hint, fresh);
  root.append(buttons);
  const feedback = el('div', `feedback ${state.feedbackKind || 'info'}`);
  feedback.textContent = state.feedback || `Type a ${requiredLength(state)}-letter word starting with “${requiredFirstLetter(state).toUpperCase()}”, then press Enter.`;
  root.append(feedback);
  if (state.hintWord) {
    const hintBox = el('div', 'hint-box');
    hintBox.innerHTML = `Hint: <strong>${state.hintWord.toUpperCase()}</strong> fits this rung — type it in, or find your own ${requiredLength(state)}-letter word starting with “${requiredFirstLetter(state).toUpperCase()}”.`;
    root.append(hintBox);
  }
  root.append(el('p', 'footer-note', `Wrong guess −${WRONG_COST} pts · Hint −${HINT_COST} pts · 10 pts per letter · Finish fast for a time bonus.`));
}

/** The finished spire: score, breakdown and the whole tower. */
function renderEnd(state, root) {
  root.append(header());
  const card = el('div', 'end-card');
  card.append(el('h2', null, '▲ SPIRE COMPLETE! ▲'));
  const wordPoints = state.chain.reduce((sum, w) => sum + w.length * POINTS_PER_LETTER, 0);
  const bonus = state.finishedSeconds !== null ? timeBonus(state.finishedSeconds) : 0;
  const penalties = wordPoints + bonus - state.score;
  card.append(el('div', 'final-score', `Final score: ${state.score} points`));
  const breakdown = el('p', 'breakdown');
  breakdown.textContent = `Words ${wordPoints} pts · Time bonus +${bonus} (finished in ${formatTime(state.finishedSeconds ?? 0)}) · Hints & misses −${penalties} · ${state.hintsUsed} hint${state.hintsUsed === 1 ? '' : 's'} used, ${state.wrongGuesses} wrong guess${state.wrongGuesses === 1 ? '' : 'es'}`;
  const recap = el('p', 'chain-recap', state.chain.map((w) => w.toUpperCase()).join('  →  '));
  const again = el('button', 'accent', 'Build another spire ↺');
  again.dataset.action = 'new';
  card.append(breakdown, recap, again);
  root.append(card);
  root.append(spire(state));
  root.append(el('p', 'footer-note', 'Wordspire — six rungs, one tower. Thanks for playing!'));
}

/** Render the whole page from `state` into `root`. */
export function render(state, root) {
  root.replaceChildren();
  if (state.screen === 'title') renderTitle(state, root);
  else if (state.screen === 'play') renderPlay(state, root);
  else renderEnd(state, root);
  document.title = state.screen === 'end'
    ? `Wordspire — spire complete! ${state.score} points`
    : 'Wordspire — build a tower of words';
}

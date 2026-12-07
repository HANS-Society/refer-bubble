// RB-3 builds this (tasks/RB-3.md). Keep the exports as they are: the two numbers are the spec's (N1).
// Until it is built, the page says so (demo.js).

import { REFER_WORDS, checkLink, referMarkup } from './words.js';

export const CLOSE_MS = 160;
export const SAID_MS = 2000;

const REDUCED = '(prefers-reduced-motion: reduce)';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function needType(valid, what) {
  if (!valid) throw new TypeError('Invalid type for ' + what);
}

/** Puts the bubble beside the robot (SPEC.md N1 to N11): returns { destroy }. */
export function mountReferBubble(options, env) {
  needType(isRecord(options), 'options');
  const { root, link, login } = options;
  needType(typeof root === 'object' && root !== null, 'root');
  needType(link === null || typeof link === 'string', 'link');
  needType(login === null || typeof login === 'object', 'login');
  if (link !== null) checkLink(link);
  if (link === null && login === null) throw new RangeError('Invalid value for login: a visitor needs the Log in');
  const doc = env && env.document ? env.document : globalThis.document;
  const win = env && env.window ? env.window : globalThis.window;
  const reduced = () => win.matchMedia(REDUCED).matches;

  // N3: one write of markup, under an id the page does not have yet.
  let n = 1;
  while (doc.getElementById(`rfb-${n}`) !== null) n += 1;
  const holder = doc.createElement('div');
  holder.innerHTML = referMarkup(link, { id: `rfb-${n}` });
  const rfb = holder.querySelector('.rfb');
  root.appendChild(rfb);
  const say = rfb.querySelector('.rfb-say');
  const panel = rfb.querySelector('.rfb-panel');
  const copy = rfb.querySelector('.rfb-copy');
  const well = rfb.querySelector('.rfb-link');
  if (link === null) rfb.querySelector('[data-slot="login"]').appendChild(login);

  let state = 'closed';
  let closeTimer = null;
  let saidTimer = null;
  let asked = 0; // the latest copy press, or a close since it: only its answer counts
  let gone = false;

  const stop = (timer) => {
    if (timer !== null) win.clearTimeout(timer);
    return null;
  };
  const setState = (to) => {
    state = to;
    rfb.setAttribute('data-state', to);
  };

  /** N7: the Copy button's own words, with no data-copy and no timer. */
  function wordsBack() {
    saidTimer = stop(saidTimer);
    if (copy === null) return;
    if (copy.textContent !== REFER_WORDS.copy) copy.textContent = REFER_WORDS.copy;
    copy.removeAttribute('data-copy');
  }

  /** N5. */
  function open() {
    closeTimer = stop(closeTimer);
    panel.hidden = false;
    setState('open');
    say.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }

  /** N6. */
  function close() {
    say.setAttribute('aria-expanded', 'false');
    asked += 1;
    wordsBack();
    closeTimer = stop(closeTimer);
    if (reduced()) {
      panel.hidden = true;
      setState('closed');
      return;
    }
    setState('closing');
    closeTimer = win.setTimeout(() => {
      closeTimer = null;
      panel.hidden = true;
      setState('closed');
    }, CLOSE_MS);
  }

  /** N7: the answer to the copy press `press`, when it is still the latest and the panel still open. */
  function answered(press, copied) {
    if (gone || press !== asked || state !== 'open') return;
    if (!copied) {
      const selection = win.getSelection();
      if (selection) selection.selectAllChildren(well);
    }
    copy.textContent = copied ? REFER_WORDS.copied : REFER_WORDS.failed;
    copy.setAttribute('data-copy', copied ? 'done' : 'failed');
    saidTimer = stop(saidTimer);
    saidTimer = win.setTimeout(() => {
      saidTimer = null;
      wordsBack();
    }, SAID_MS);
  }

  function copyLink() {
    asked += 1;
    const press = asked;
    let pending;
    try {
      const board = win.navigator ? win.navigator.clipboard : undefined;
      if (!board) {
        answered(press, false);
        return;
      }
      pending = Promise.resolve(board.writeText(link));
    } catch {
      answered(press, false);
      return;
    }
    pending.then(() => answered(press, true), () => answered(press, false));
  }

  /** N4 to N7, N9: a press, Enter or Space inside the bubble. */
  function heardClick(event) {
    const target = event.target;
    if (say.contains(target)) {
      if (state === 'open') close();
      else open();
    } else if (copy !== null && copy.contains(target) && state === 'open') copyLink();
  }
  function heardKey(event) {
    if (state !== 'open' || event.key !== 'Escape') return;
    event.preventDefault();
    close();
    say.focus();
  }
  function heardOutside(event) {
    if (state === 'open' && !rfb.contains(event.target)) close();
  }

  rfb.addEventListener('click', heardClick);
  doc.addEventListener('keydown', heardKey);
  doc.addEventListener('pointerdown', heardOutside);
  doc.addEventListener('focusin', heardOutside);

  /** N11. */
  function destroy() {
    if (gone) return;
    gone = true;
    rfb.removeEventListener('click', heardClick);
    doc.removeEventListener('keydown', heardKey);
    doc.removeEventListener('pointerdown', heardOutside);
    doc.removeEventListener('focusin', heardOutside);
    closeTimer = stop(closeTimer);
    saidTimer = stop(saidTimer);
    rfb.remove();
  }
  return { destroy };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_MS, SAID_MS, mountReferBubble } from '../../site/refer/mount.js';
import { REFER_WORDS } from '../../site/refer/words.js';
import { makeStage } from '../public/fake-dom.mjs';

// RB-3's own tests of SPEC.md section 5, on the stand-in page (N2): the edges of every close and every copy.
const LINK = 'https://app.joinhans.io/join?ref=ada0demo';

function page({ reduced = false, clipboard = 'ok' } = {}) {
  const { document, window, stage } = makeStage({ reduced, clipboard });
  const stageBox = document.createElement('div');
  const robot = document.createElement('canvas');
  const elsewhere = document.createElement('button');
  stageBox.appendChild(robot);
  document.body.appendChild(stageBox);
  document.body.appendChild(elsewhere);
  const login = document.createElement('a');
  login.setAttribute('href', '/join');
  const env = { document, window };
  const all = (selector) => stage.all(document.body, selector);
  const find = (selector) => all(selector)[0] ?? null;
  return { document, window, stage, stageBox, robot, elsewhere, login, env, all, find };
}
const mount = (p, link = LINK) => mountReferBubble({ root: p.stageBox, link, login: link ? null : p.login }, p.env);
const state = (p) => p.find('.rfb').getAttribute('data-state');
/** Mounted and open, with the Copy button. */
function opened(options) {
  const p = page(options);
  const handle = mount(p);
  p.stage.press(p.find('.rfb-say'));
  return { ...p, handle, copy: p.find('.rfb-copy') };
}
const words = (p) => [p.copy.textContent, p.copy.getAttribute('data-copy')];

test('N1: each option is checked, types first, before anything is added', () => {
  const p = page();
  const listeners = p.stage.listenerCount();
  const r = p.stageBox;
  for (const [options, kind] of [
    [undefined, TypeError], [[], TypeError], [{ root: 'div', link: LINK, login: null }, TypeError],
    [{ root: r, login: null }, TypeError], [{ root: r, link: LINK }, TypeError],
    [{ root: r, link: LINK, login: 5 }, TypeError], [{ root: r, link: new String(LINK), login: null }, TypeError],
    [{ root: r, link: 'bad', login: 'x' }, TypeError], [{ root: null, link: 'bad', login: null }, TypeError],
    [{ root: r, link: `${LINK}/`, login: null }, RangeError], [{ root: r, link: 'bad', login: p.login }, RangeError],
    [{ root: r, link: null, login: null }, RangeError],
  ]) {
    assert.throws(() => mountReferBubble(options, p.env), kind, JSON.stringify(options));
  }
  assert.deepEqual(p.stage.writes, []);
  assert.equal(p.stage.listenerCount(), listeners);
  assert.equal(p.stage.timerCount(), 0);
});

test('N1: a Log in given with a link is not used; without env the page\'s own document and window', () => {
  const p = page();
  mountReferBubble({ root: p.stageBox, link: LINK, login: p.login }, p.env);
  assert.equal(p.login.parentElement, null);
  const q = page();
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const win = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.document = q.document;
  globalThis.window = q.window;
  try {
    mountReferBubble({ root: q.stageBox, link: LINK, login: null });
    assert.equal(q.find('.rfb').parentElement, q.stageBox);
  } finally {
    if (doc) Object.defineProperty(globalThis, 'document', doc);
    else delete globalThis.document;
    if (win) Object.defineProperty(globalThis, 'window', win);
    else delete globalThis.window;
  }
});

test('N1, N3, N4: two bubbles on a page, each with its own id, listeners and life', () => {
  const p = page();
  const before = p.stage.listenerCount();
  const one = mount(p);
  assert.equal(p.stage.listenerCount(), before + 4, 'one on .rfb and three on document');
  const two = mount(p);
  const [a, b] = p.all('.rfb');
  assert.deepEqual(p.all('.rfb-panel').map((x) => x.getAttribute('id')), ['rfb-1', 'rfb-2']);
  p.stage.press(b.querySelector('.rfb-say'));
  assert.deepEqual([a.getAttribute('data-state'), b.getAttribute('data-state')], ['closed', 'open']);
  one.destroy();
  assert.equal(b.parentElement, p.stageBox);
  p.stage.key('Escape');
  assert.equal(b.getAttribute('data-state'), 'closing');
  two.destroy();
  assert.equal(p.stage.listenerCount(), before);
});

test('N5: the words and the tail open it too; reduced motion is asked at each open', () => {
  const p = page();
  mount(p);
  const say = p.find('.rfb-say');
  p.stage.press(say.children[0]);
  assert.equal(state(p), 'open');
  p.stage.press(say);
  p.stage.advance(CLOSE_MS);
  p.stage.reduced = true;
  p.stage.press(say.querySelector('.rfb-tail'));
  assert.equal(state(p), 'open');
  assert.deepEqual(p.stage.scrolls.map((s) => s.options.behavior), ['smooth', 'auto']);
});

test('N6: a press while closing opens it again at once, with no timer left', () => {
  const p = page();
  mount(p);
  const say = p.find('.rfb-say');
  p.stage.press(say);
  p.stage.press(say);
  p.stage.advance(CLOSE_MS - 10);
  p.stage.press(say);
  assert.equal(state(p), 'open');
  assert.equal(p.stage.timerCount(), 0);
  p.stage.advance(CLOSE_MS);
  assert.equal(p.find('.rfb-panel').hidden, false);
  assert.equal(say.getAttribute('aria-expanded'), 'true');
});

test('N6: while closing or closed, Escape, a press and focus outside do nothing', () => {
  const p = page();
  mount(p);
  const say = p.find('.rfb-say');
  for (const step of ['closed', 'closing']) {
    if (step === 'closing') {
      p.stage.press(say);
      p.stage.press(say);
    }
    const timers = p.stage.timerCount();
    p.stage.advance(100);
    assert.equal(p.stage.key('Escape').defaultPrevented, false, step);
    p.stage.pointerDown(p.robot);
    p.stage.tab(p.elsewhere);
    assert.equal(state(p), step);
    assert.equal(p.stage.timerCount(), timers);
  }
  p.stage.advance(CLOSE_MS - 100);
  assert.equal(state(p), 'closed', 'the close timer was not started again');
});

test('N6: a press on nothing closes it; a press or focus outside never moves the focus itself', () => {
  const p = page({ reduced: true });
  mount(p);
  const say = p.find('.rfb-say');
  p.stage.press(say);
  p.stage.pointerDown(p.document);
  assert.equal(state(p), 'closed');
  assert.equal(p.document.activeElement, p.document.body, 'nothing took the focus');
  p.stage.press(say);
  p.stage.tab(p.elsewhere);
  assert.equal(p.document.activeElement, p.elsewhere);
  assert.equal(say.getAttribute('aria-expanded'), 'false');
});

test('N6, N9: presses and focus inside the open panel keep it open; mount adds nothing to the Log in', () => {
  const p = page();
  mountReferBubble({ root: p.stageBox, link: null, login: p.login }, p.env);
  p.stage.press(p.find('.rfb-say'));
  for (const sel of ['.rfb-line', '.rfb-login', '.rfb-panel']) p.stage.press(p.find(sel));
  p.stage.press(p.login);
  assert.equal(state(p), 'open');
  assert.equal(p.stage.html(p.login), '<a href="/join"></a>');
  assert.equal(p.stage.listenerCount(), 4 + 0, 'nothing on the Log in');
});

test('N7: a clipboard that throws, or none at all, selects the link and says so', async () => {
  for (const clipboard of ['throw', 'missing']) {
    const p = opened({ clipboard });
    p.stage.press(p.copy);
    await p.stage.settle();
    assert.equal(p.stage.selected, p.find('.rfb-link'), clipboard);
    assert.deepEqual(words(p), [REFER_WORDS.failed, 'failed']);
    assert.deepEqual(p.stage.writeCalls, clipboard === 'throw' ? [LINK] : []);
    p.stage.advance(SAID_MS);
    assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
  }
});

test('N7: only the latest press counts, and the two seconds count from its answer', async () => {
  const p = opened({ clipboard: 'hold' });
  p.stage.press(p.copy);
  p.stage.press(p.copy);
  assert.deepEqual(p.stage.writeCalls, [LINK, LINK]);
  p.stage.answer('ok', 0);
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.copy, null], 'the earlier answer is ignored');
  p.stage.advance(700);
  p.stage.answer('refuse', 0);
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.failed, 'failed']);
  p.stage.advance(SAID_MS - 1);
  assert.deepEqual(words(p), [REFER_WORDS.failed, 'failed']);
  p.stage.advance(1);
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
});

test('N7, N8: a press changes nothing by itself; one words timer at most', async () => {
  const p = opened({ clipboard: 'hold' });
  p.stage.press(p.copy);
  p.stage.answer('ok');
  await p.stage.settle();
  p.stage.advance(500);
  p.stage.press(p.copy);
  assert.deepEqual(words(p), [REFER_WORDS.copied, 'done']);
  assert.equal(p.stage.timerCount(), 1);
  p.stage.advance(SAID_MS - 500);
  assert.deepEqual(words(p), [REFER_WORDS.copy, null], 'the first answer\'s timer ran on');
  p.stage.answer('ok');
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.copied, 'done']);
  assert.equal(p.stage.timerCount(), 1);
});

test('N6, N7: a close puts the words back at once; a later answer changes nothing, even after a reopen', async () => {
  const p = opened({ clipboard: 'hold' });
  const say = p.find('.rfb-say');
  p.stage.press(p.copy);
  p.stage.answer('ok');
  await p.stage.settle();
  p.stage.press(p.copy);
  p.stage.press(say);
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
  assert.equal(p.stage.timerCount(), 1, 'the close timer only');
  p.stage.press(p.copy);
  assert.equal(p.stage.writeCalls.length, 2, 'no copy while closing');
  p.stage.press(say);
  p.stage.answer('refuse');
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
  assert.equal(p.stage.selected, null);
});

test('N11: destroy mid copy and mid close, without this; a late answer changes nothing; the Log in goes', async () => {
  const p = opened({ clipboard: 'hold' });
  p.stage.press(p.copy);
  p.stage.press(p.find('.rfb-say'));
  p.stage.press(p.find('.rfb-say'));
  p.stage.press(p.copy);
  p.stage.press(p.find('.rfb-say'));
  assert.equal(p.stage.timerCount(), 1);
  const { destroy } = p.handle;
  destroy();
  assert.equal(p.stage.timerCount(), 0);
  p.stage.answer('ok', 1);
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
  destroy();
  const q = page();
  const out = mountReferBubble({ root: q.stageBox, link: null, login: q.login }, q.env);
  out.destroy();
  assert.equal(q.find('.rfb'), null);
  assert.equal(q.login.parentElement.getAttribute('data-slot'), 'login', 'it left with the bubble');
});

test('N6: Escape puts the focus on the bubble, wherever it was', () => {
  const p = opened();
  p.stage.tab(p.elsewhere);
  p.stage.press(p.find('.rfb-say'));
  p.stage.tab(p.copy);
  assert.equal(p.document.activeElement, p.copy);
  p.stage.key('Escape');
  assert.equal(p.document.activeElement, p.find('.rfb-say'));
});

test('N8: two answers in a row leave one words timer, counting from the second', async () => {
  const p = opened({ clipboard: 'hold' });
  p.stage.press(p.copy);
  p.stage.answer('ok');
  await p.stage.settle();
  p.stage.advance(1000);
  p.stage.press(p.copy);
  p.stage.answer('refuse');
  await p.stage.settle();
  assert.equal(p.stage.timerCount(), 1);
  p.stage.advance(1500);
  assert.deepEqual(words(p), [REFER_WORDS.failed, 'failed'], 'the first timer is gone');
  p.stage.advance(500);
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
});

test('N1: the document and window of env are used even when the page has its own', () => {
  const p = page();
  const other = page();
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const win = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.document = other.document;
  globalThis.window = other.window;
  try {
    mount(p);
    p.stage.press(p.find('.rfb-say'));
    p.stage.key('Escape');
    assert.equal(p.find('.rfb').getAttribute('data-state'), 'closing');
    assert.equal(other.stage.timerCount(), 0);
  } finally {
    if (doc) Object.defineProperty(globalThis, 'document', doc);
    else delete globalThis.document;
    if (win) Object.defineProperty(globalThis, 'window', win);
    else delete globalThis.window;
  }
});

test('N11: an answer that comes after destroy, while the panel was open, changes nothing', async () => {
  const p = opened({ clipboard: 'hold' });
  p.stage.press(p.copy);
  p.handle.destroy();
  p.stage.answer('refuse');
  await p.stage.settle();
  assert.deepEqual(words(p), [REFER_WORDS.copy, null]);
  assert.equal(p.stage.selected, null);
  assert.equal(p.stage.timerCount(), 0);
});

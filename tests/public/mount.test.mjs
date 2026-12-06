import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_MS, SAID_MS, mountReferBubble } from '../../site/refer/mount.js';
import { REFER_WORDS, referMarkup } from '../../site/refer/words.js';
import { makeStage } from './fake-dom.mjs';

// SPEC.md section 5, through the stand-in page (tests/public/fake-dom.mjs). The clock starts at 0.
const LINK = 'https://app.joinhans.io/join?ref=ada0demo';

/** A page with the robot's stage, a button elsewhere on the page, and the page's own Log in. */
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
  const find = (selector) => stage.all(document.body, selector)[0] ?? null;
  return { document, window, stage, stageBox, robot, elsewhere, login, env, find };
}
const signedIn = (p) => mountReferBubble({ root: p.stageBox, link: LINK, login: null }, p.env);
const isOpen = (p) => p.find('.rfb').getAttribute('data-state') === 'open' && !p.find('.rfb-panel').hidden;

test('N1: the options are checked before anything is added to the page', () => {
  const p = page();
  const listeners = p.stage.listenerCount();
  const tries = [
    [null, TypeError], [{ root: null, link: LINK, login: null }, TypeError],
    [{ root: p.stageBox, link: 7, login: null }, TypeError], [{ root: p.stageBox, link: LINK, login: 'x' }, TypeError],
    [{ root: p.stageBox, link: 'https://app.joinhans.io/join?ref=bad', login: null }, RangeError],
    [{ root: p.stageBox, link: null, login: null }, RangeError],
  ];
  for (const [options, kind] of tries) assert.throws(() => mountReferBubble(options, p.env), kind);
  assert.equal(p.find('.rfb'), null);
  assert.deepEqual(p.stage.writes, []);
  assert.equal(p.stage.listenerCount(), listeners);
});

test('N3: the markup is written once, as referMarkup writes it, into the stage', () => {
  const p = page();
  const handle = signedIn(p);
  assert.equal(typeof handle.destroy, 'function');
  assert.deepEqual(p.stage.writes, [referMarkup(LINK, { id: 'rfb-1' })]);
  assert.equal(p.find('.rfb').parentElement, p.stageBox);
  assert.equal(p.find('.rfb-panel').hidden, true);
});

test('N3: the id skips one the page already has', () => {
  const p = page();
  p.robot.setAttribute('id', 'rfb-1');
  signedIn(p);
  assert.equal(p.find('.rfb-panel').getAttribute('id'), 'rfb-2');
  assert.equal(p.find('.rfb-say').getAttribute('aria-controls'), 'rfb-2');
});

test('N3: signed out, the page\'s own Log in goes in its place', () => {
  const p = page();
  mountReferBubble({ root: p.stageBox, link: null, login: p.login }, p.env);
  assert.equal(p.login.parentElement, p.find('.rfb-login'));
  assert.equal(p.find('.rfb').getAttribute('data-signed'), 'out');
});

test('N5: a press opens it in place and brings the panel into view', () => {
  const p = page();
  signedIn(p);
  p.stage.press(p.find('.rfb-say').children[0]);
  assert.ok(isOpen(p));
  assert.equal(p.find('.rfb-say').getAttribute('aria-expanded'), 'true');
  assert.deepEqual(p.stage.scrolls.map((s) => [p.stage.label(s.element), s.options]),
    [['div.rfb-panel.hv-glass.solid', { block: 'nearest', behavior: 'smooth' }]]);
});

test('N4, N5: Enter on the focused bubble opens it', () => {
  const p = page();
  signedIn(p);
  p.stage.tab(p.find('.rfb-say'));
  p.stage.key('Enter');
  assert.ok(isOpen(p));
  assert.equal(p.document.activeElement, p.find('.rfb-say'), 'focus stays on the bubble');
});

test('N6: a second press closes it after CLOSE_MS', () => {
  const p = page();
  signedIn(p);
  const say = p.find('.rfb-say');
  p.stage.press(say);
  p.stage.press(say);
  assert.equal(p.find('.rfb').getAttribute('data-state'), 'closing');
  assert.equal(say.getAttribute('aria-expanded'), 'false');
  p.stage.advance(CLOSE_MS - 1);
  assert.equal(p.find('.rfb-panel').hidden, false);
  p.stage.advance(1);
  assert.equal(p.find('.rfb-panel').hidden, true);
  assert.equal(p.find('.rfb').getAttribute('data-state'), 'closed');
});

test('N6: Escape closes it, is prevented, and puts the focus on the bubble', () => {
  const p = page();
  signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  p.stage.tab(p.find('.rfb-copy'));
  const escape = p.stage.key('Escape');
  assert.equal(escape.defaultPrevented, true);
  assert.equal(p.document.activeElement, p.find('.rfb-say'));
  p.stage.advance(CLOSE_MS);
  assert.equal(p.find('.rfb-panel').hidden, true);
  assert.equal(p.stage.key('Escape').defaultPrevented, false, 'closed, Escape is the page\'s');
});

test('N6, N9: a press on the robot closes it; a press inside the panel does not', () => {
  const p = page();
  signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  p.stage.press(p.find('.rfb-link'));
  assert.ok(isOpen(p));
  p.stage.pointerDown(p.robot);
  assert.equal(p.find('.rfb').getAttribute('data-state'), 'closing');
});

test('N6: Tab past it closes it; with reduced motion it is gone at once', () => {
  const p = page({ reduced: true });
  signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  assert.deepEqual(p.stage.scrolls[0].options, { block: 'nearest', behavior: 'auto' });
  p.stage.tab(p.elsewhere);
  assert.equal(p.find('.rfb-panel').hidden, true);
  assert.equal(p.find('.rfb').getAttribute('data-state'), 'closed');
  assert.equal(p.document.activeElement, p.elsewhere, 'the focus stays where it went');
});

test('N7: Copy puts the link on the clipboard and says so for two seconds', async () => {
  const p = page();
  signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  const copy = p.find('.rfb-copy');
  p.stage.press(copy);
  await p.stage.settle();
  assert.equal(p.stage.copied, LINK);
  assert.equal(copy.textContent, REFER_WORDS.copied);
  assert.equal(copy.getAttribute('data-copy'), 'done');
  p.stage.advance(SAID_MS);
  assert.equal(copy.textContent, REFER_WORDS.copy);
  assert.equal(copy.hasAttribute('data-copy'), false);
});

test('N7: a refused clipboard selects the link and says so plainly', async () => {
  const p = page({ clipboard: 'refuse' });
  signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  p.stage.press(p.find('.rfb-copy'));
  await p.stage.settle();
  assert.equal(p.stage.selected, p.find('.rfb-link'));
  assert.equal(p.find('.rfb-copy').textContent, REFER_WORDS.failed);
  assert.equal(p.find('.rfb-copy').getAttribute('data-copy'), 'failed');
});

test('N11: destroy takes everything away, once', () => {
  const p = page();
  const listeners = p.stage.listenerCount();
  const handle = signedIn(p);
  p.stage.press(p.find('.rfb-say'));
  p.stage.press(p.find('.rfb-say'));
  const say = p.find('.rfb-say');
  handle.destroy();
  assert.equal(p.find('.rfb'), null);
  assert.equal(p.stage.timerCount(), 0);
  assert.equal(p.stage.listenerCount(), listeners);
  p.stage.press(say);
  assert.equal(p.stage.key('Escape').defaultPrevented, false);
  handle.destroy();
});

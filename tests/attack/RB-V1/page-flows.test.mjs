// RB-V1: the flows walked on the page (SPEC.md section 6, T1), driven through the stand-in page (N2).
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLOSE_MS, SAID_MS, mountReferBubble } from '../../../site/refer/mount.js';
import { REFER_WORDS } from '../../../site/refer/words.js';
import { makeStage } from '../../public/fake-dom.mjs';

const LINK = 'https://app.joinhans.io/join?ref=ada0demo';

function mount(page, signedIn = true) {
  const { document } = page;
  const root = document.createElement('div');
  document.body.appendChild(root);
  const robot = document.createElement('img');
  root.appendChild(robot);
  const login = signedIn ? null : document.createElement('a');
  if (login) login.setAttribute('href', '#log-in');
  const { destroy } = mountReferBubble({ root, link: signedIn ? LINK : null, login }, page);
  const bubble = root.querySelector('.rfb');
  return {
    root, robot, login, destroy, bubble,
    say: bubble.querySelector('.rfb-say'),
    panel: bubble.querySelector('.rfb-panel'),
    copy: bubble.querySelector('.rfb-copy'),
    well: bubble.querySelector('.rfb-link'),
  };
}

test('N6, N9: signed out, Escape from the Log in closes and brings the focus back to the bubble', () => {
  const page = makeStage();
  const { stage, document } = page;
  const t = mount(page, false);
  stage.tab(t.say);
  stage.key('Enter');
  assert.equal(t.bubble.getAttribute('data-state'), 'open');
  stage.tab(t.login);
  stage.press(t.login);
  assert.equal(t.bubble.getAttribute('data-state'), 'open');
  assert.equal(stage.key('Escape').defaultPrevented, true);
  assert.equal(t.bubble.getAttribute('data-state'), 'closing');
  assert.equal(document.activeElement, t.say);
  stage.advance(CLOSE_MS);
  assert.equal(t.panel.hidden, true);
  assert.equal(t.login.parentElement.getAttribute('data-slot'), 'login');
  t.destroy();
  assert.equal(t.root.contains(t.login), false);
  assert.equal(t.root.contains(t.robot), true);
  assert.equal(stage.listenerCount(), 0);
});

test('N6: only Escape closes; other keys are not prevented, and Enter on Copy copies without closing', async () => {
  const page = makeStage();
  const { stage } = page;
  const t = mount(page);
  stage.tab(t.say);
  stage.key(' ');
  for (const key of ['Esc', 'escape', 'Tab', 'ArrowDown', 'q']) {
    assert.equal(stage.key(key).defaultPrevented, false, key);
    assert.equal(t.bubble.getAttribute('data-state'), 'open', key);
  }
  stage.tab(t.copy);
  stage.key('Enter');
  await stage.settle();
  assert.deepEqual(stage.writeCalls, [LINK]);
  assert.equal(t.copy.textContent, REFER_WORDS.copied);
  assert.equal(t.bubble.getAttribute('data-state'), 'open');
  stage.key(' ');
  await stage.settle();
  assert.deepEqual(stage.writeCalls, [LINK, LINK]);
  assert.equal(t.bubble.getAttribute('data-state'), 'open');
});

test('N5, N6: reduced motion is asked at each open and each close, not once', () => {
  const page = makeStage();
  const { stage } = page;
  const t = mount(page);
  stage.press(t.say);
  stage.reduced = true;
  stage.press(t.robot);
  assert.equal(t.bubble.getAttribute('data-state'), 'closed');
  assert.equal(t.panel.hidden, true);
  assert.equal(stage.timerCount(), 0);
  stage.press(t.say);
  stage.reduced = false;
  stage.press(t.say);
  assert.equal(t.bubble.getAttribute('data-state'), 'closing');
  stage.press(t.say);
  const behaviors = stage.scrolls.map((s) => s.options.behavior);
  assert.deepEqual(behaviors, ['smooth', 'auto', 'smooth']);
  assert.ok(stage.scrolls.every((s) => s.element === t.panel && s.options.block === 'nearest'));
});

test('N7: a refusal then a copy that works: the words and data-copy follow the latest answer', async () => {
  const page = makeStage({ clipboard: 'refuse' });
  const { stage } = page;
  const t = mount(page);
  stage.press(t.say);
  stage.press(t.copy);
  await stage.settle();
  assert.equal(t.copy.textContent, REFER_WORDS.failed);
  assert.equal(t.copy.getAttribute('data-copy'), 'failed');
  assert.equal(stage.selected, t.well);
  stage.advance(SAID_MS - 500);
  stage.clipboard = 'ok';
  stage.press(t.copy);
  await stage.settle();
  assert.equal(t.copy.textContent, REFER_WORDS.copied);
  assert.equal(t.copy.getAttribute('data-copy'), 'done');
  assert.equal(stage.copied, LINK);
  stage.advance(SAID_MS - 1);
  assert.equal(t.copy.textContent, REFER_WORDS.copied);
  stage.advance(1);
  assert.equal(t.copy.textContent, REFER_WORDS.copy);
  assert.equal(t.copy.hasAttribute('data-copy'), false);
  assert.equal(stage.timerCount(), 0);
});

// RB-V1: edges of the link check, the id and the order of the checks (SPEC.md L1, L2, W2, B7a, N1, N3).
import assert from 'node:assert/strict';
import test from 'node:test';
import { checkLink, referMarkup } from '../../../site/refer/words.js';
import { mountReferBubble } from '../../../site/refer/mount.js';
import { makeStage } from '../../public/fake-dom.mjs';

const LINK = 'https://app.joinhans.io/join?ref=ada0demo';

test('L1: a line break, a tab or a full-width letter around the link is refused', () => {
  for (const bad of [`${LINK}\n`, `\n${LINK}`, `${LINK}\t`, `${LINK}\r`, 'https://app.joinhans.io/join?ref=ada0demｏ',
    'https://app.joinhans.io/join?ref=ada0demı', 'HTTPS://app.joinhans.io/join?ref=ada0demo',
    'https://app.joinhans.io./join?ref=ada0demo', 'https://app.joinhans.io/join/?ref=ada0demo']) {
    assert.throws(() => checkLink(bad), RangeError, JSON.stringify(bad));
  }
  assert.equal(checkLink('https://app.joinhans.io/join?ref=00000000'), 'https://app.joinhans.io/join?ref=00000000');
  assert.equal(checkLink('https://app.joinhans.io/join?ref=zzzzzzzz'), 'https://app.joinhans.io/join?ref=zzzzzzzz');
});

test('L2: a String object is not a string', () => {
  // eslint-disable-next-line no-new-wrappers
  assert.throws(() => checkLink(new String(LINK)), TypeError);
  assert.throws(() => referMarkup(new String(LINK), { id: 'rfb-1' }), TypeError);
});

test('W2: the id runs from rfb-1 to rfb-999999 and no further', () => {
  assert.match(referMarkup(LINK, { id: 'rfb-999999' }), /aria-controls="rfb-999999"/);
  assert.match(referMarkup(null, { id: 'rfb-9' }), /id="rfb-9" hidden/);
  for (const bad of ['rfb-1000000', 'rfb-0', 'rfb-01', 'rfb-1 ', 'rfb-1\n', 'RFB-1', 'rfb-+1', 'rfb-1e3']) {
    assert.throws(() => referMarkup(LINK, { id: bad }), RangeError, JSON.stringify(bad));
  }
});

test('B7a, W2: a refused link is told before options of the wrong type', () => {
  assert.throws(() => referMarkup(`${LINK}x`, null), RangeError);
  assert.throws(() => referMarkup(`${LINK}x`, { id: 7 }), RangeError);
  assert.throws(() => referMarkup(LINK, { id: 7 }), TypeError);
  assert.throws(() => referMarkup(LINK, []), TypeError);
});

test('N1: every wrong type is told before a refused value, and nothing reaches the page', () => {
  const page = makeStage();
  const root = page.document.createElement('div');
  page.document.body.appendChild(root);
  const login = page.document.createElement('a');
  // a refused link beside a login of the wrong type: the type comes first
  assert.throws(() => mountReferBubble({ root, link: `${LINK}x`, login: 'Log in' }, page), TypeError);
  // a visitor with no Log in, and a link of the wrong type: the type comes first
  assert.throws(() => mountReferBubble({ root, link: 5, login: null }, page), TypeError);
  assert.throws(() => mountReferBubble({ root, link: null, login: null }, page), RangeError);
  assert.throws(() => mountReferBubble({ root, link: `${LINK}/`, login }, page), RangeError);
  assert.equal(root.children.length, 0);
  assert.equal(page.stage.writes.length, 0);
  assert.equal(page.stage.listenerCount(), 0);
});

test('N3: the id is the smallest free one, so a destroyed bubble gives its id back', () => {
  const page = makeStage();
  const root = page.document.createElement('div');
  page.document.body.appendChild(root);
  const first = mountReferBubble({ root, link: LINK, login: null }, page);
  const second = mountReferBubble({ root, link: LINK, login: null }, page);
  const ids = () => root.children.map((rfb) => rfb.querySelector('.rfb-panel').getAttribute('id'));
  assert.deepEqual(ids(), ['rfb-1', 'rfb-2']);
  first.destroy();
  const third = mountReferBubble({ root, link: LINK, login: null }, page);
  assert.deepEqual(ids(), ['rfb-2', 'rfb-1']);
  second.destroy();
  third.destroy();
  assert.equal(root.children.length, 0);
  assert.equal(page.stage.listenerCount(), 0);
});

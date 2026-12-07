import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLink, referMarkup } from '../../site/refer/words.js';

// RB-1's own tests of SPEC.md sections 2 and 3.
const BASE = 'https://app.joinhans.io/join?ref=';
const LINK = `${BASE}ada0demo`;
const ID = { id: 'rfb-1' };

test('L1, L2: every link of the one form comes back, the same string', () => {
  for (const ref of ['abcdefgh', '01234567', 'zzzzzzzz', '0a1b2c3d', '99999999']) {
    assert.equal(checkLink(BASE + ref), BASE + ref);
  }
});

test('L2: a link that is not a string is a TypeError', () => {
  for (const link of [undefined, null, 5, true, {}, [LINK], new String(LINK), Symbol('x'), () => LINK]) {
    assert.throws(() => checkLink(link), TypeError, String(typeof link));
  }
});

test('L1, L2: anything but the one form is a RangeError', () => {
  const bad = ['', BASE, `${BASE}ada0dem`, `${BASE}ada0demo1`, `${BASE}ADA0DEMO`, `${BASE}ada0-emo`, `${BASE}ada0_emo`,
    `${LINK} `, ` ${LINK}`, `${LINK}/`, `${LINK}\n`, `${LINK}#x`, `${LINK}&a=1`, `${LINK}?`,
    'http://app.joinhans.io/join?ref=ada0demo', 'https://app.joinhans.io/join/?ref=ada0demo',
    'https://APP.joinhans.io/join?ref=ada0demo',
    'https://app.joinhans.io/joinxref=ada0demo', `${BASE}ada0d${String.fromCodePoint(0xe9)}m`,
    `${BASE}ada0d${String.fromCodePoint(0x435)}mo`, `${BASE}ada0demo${String.fromCodePoint(0x200b)}`];
  for (const link of bad) assert.throws(() => checkLink(link), RangeError, JSON.stringify(link));
});

test('W3, W4, W5: signed in, exactly', () => {
  assert.equal(referMarkup(`${BASE}x1y2z3w4`, { id: 'rfb-999999' }),
    '<div class="rfb" data-signed="in" data-state="closed">'
    + '<button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="rfb-999999">'
    + 'Invite friends, earn <b>10%</b><span class="rfb-tail" aria-hidden="true"></span></button>'
    + '<div class="rfb-panel hv-glass solid" id="rfb-999999" hidden><span class="rfb-tail" aria-hidden="true"></span>'
    + '<p class="rfb-line">Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their '
    + 'reward is confirmed.</p><code class="rfb-link">https://app.joinhans.io/join?ref=x1y2z3w4</code>'
    + '<button class="rfb-copy hv-btn hv-btn-primary" type="button" aria-live="polite">Copy my link</button>'
    + '</div></div>');
});

test('W3, W4: signed out, exactly', () => {
  assert.equal(referMarkup(null, { id: 'rfb-42' }),
    '<div class="rfb" data-signed="out" data-state="closed">'
    + '<button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="rfb-42">'
    + 'Invite friends, earn <b>10%</b><span class="rfb-tail" aria-hidden="true"></span></button>'
    + '<div class="rfb-panel hv-glass solid" id="rfb-42" hidden><span class="rfb-tail" aria-hidden="true"></span>'
    + '<p class="rfb-line">Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their '
    + 'reward is confirmed.</p><div class="rfb-login" data-slot="login"></div></div></div>');
});

test('W2: the ids', () => {
  for (const id of ['rfb-1', 'rfb-9', 'rfb-10', 'rfb-100000', 'rfb-999999']) {
    assert.ok(referMarkup(null, { id }).includes(`aria-controls="${id}"`), id);
  }
  for (const id of ['', 'rfb-', 'rfb-0', 'rfb-01', 'rfb-1000000', 'rfb-1a', 'RFB-1', 'rfb-1 ', ' rfb-1', 'rfb--1',
    'rfb-1.5', 'rfb-1\n', 'x-1', `rfb-${String.fromCodePoint(0x661)}`]) {
    assert.throws(() => referMarkup(LINK, { id }), RangeError, JSON.stringify(id));
  }
});

test('W2: the checks in their order, each with its kind', () => {
  for (const [link, options, kind] of [
    [5, null, TypeError], [undefined, ID, TypeError], [new String(LINK), ID, TypeError],
    ['nope', null, RangeError], ['nope', { id: 'bad' }, RangeError],
    [LINK, null, TypeError], [null, [], TypeError], [null, 'rfb-1', TypeError], [null, {}, TypeError],
    [null, { id: 1 }, TypeError], [LINK, { id: null }, TypeError], [null, { id: 'rfb-0' }, RangeError],
  ]) {
    assert.throws(() => referMarkup(link, options), kind, `${String(link)} ${JSON.stringify(options)}`);
  }
});

test('B7d: keys the spec does not name are ignored; B7c: the options are left as they were', () => {
  const options = Object.freeze({ id: 'rfb-3', link: 'x', hidden: false, say: 'Hi' });
  assert.equal(referMarkup(LINK, options), referMarkup(LINK, { id: 'rfb-3' }));
  assert.deepEqual(options, { id: 'rfb-3', link: 'x', hidden: false, say: 'Hi' });
  assert.equal(referMarkup(LINK, options), referMarkup(LINK, options), 'the same answer each time');
});

test('W2, W6: the id is read once, so the value checked is the value written', () => {
  let reads = 0;
  const options = { get id() { reads += 1; return reads === 1 ? 'rfb-7' : '"><b>x</b>'; } };
  assert.ok(referMarkup(null, options).includes('id="rfb-7"'));
  assert.equal(reads, 1);
});

test('L1: each dot of the host is a dot', () => {
  for (let at = LINK.indexOf('.'); at >= 0 && at < BASE.length; at = LINK.indexOf('.', at + 1)) {
    assert.throws(() => checkLink(`${LINK.slice(0, at)}x${LINK.slice(at + 1)}`), RangeError, `dot at ${at}`);
  }
});

test('B7d: an array is not a record, even with an id', () => {
  assert.throws(() => referMarkup(LINK, Object.assign([], { id: 'rfb-1' })), TypeError);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { REFER_WORDS, checkLink, referMarkup } from '../../site/refer/words.js';

// SPEC.md sections 2 and 3.
const LINK = 'https://app.joinhans.io/join?ref=ada0demo';
const LINE = 'Every UBAI bounty they claim earns you a 10% bonus, paid to your primary wallet after their reward is '
  + 'confirmed.';
const SAY = (id) => `<button class="rfb-say hv-glass solid" type="button" aria-expanded="false" aria-controls="${id}">`
  + 'Invite friends, earn <b>10%</b><span class="rfb-tail" aria-hidden="true"></span></button>';
const PANEL = (id) => `<div class="rfb-panel hv-glass solid" id="${id}" hidden>`
  + `<span class="rfb-tail" aria-hidden="true"></span><p class="rfb-line">${LINE}</p>`;

test('W1: the words are HANS\'s, as supplied', () => {
  assert.deepEqual({ ...REFER_WORDS }, {
    say: 'Invite friends, earn',
    rate: '10%',
    line: LINE,
    copy: 'Copy my link',
    copied: 'Copied.',
    failed: 'Selected. Copy it with ⌘C or Ctrl+C.',
  });
  assert.ok(Object.isFrozen(REFER_WORDS));
});

test('L2: a link of the one form comes back as it is', () => {
  assert.equal(checkLink(LINK), LINK);
  assert.equal(checkLink('https://app.joinhans.io/join?ref=0123abcz'), 'https://app.joinhans.io/join?ref=0123abcz');
});

test('L2: a link that is not a string is a wrong type', () => {
  for (const bad of [null, undefined, 42, {}, ['x']]) assert.throws(() => checkLink(bad), TypeError);
});

test('L1, L2: anything else is refused', () => {
  for (const bad of ['', 'http://app.joinhans.io/join?ref=ada0demo', 'https://app.joinhans.io/join?ref=ADA0DEMO',
    `${LINK}/`, `${LINK}&x=1`, 'https://app.joinhans.io/join?ref=ada0dem', ` ${LINK}`]) {
    assert.throws(() => checkLink(bad), RangeError, JSON.stringify(bad));
  }
});

test('W5: signed in, the bubble exactly', () => {
  const want = `<div class="rfb" data-signed="in" data-state="closed">${SAY('rfb-1')}${PANEL('rfb-1')}`
    + `<code class="rfb-link">${LINK}</code>`
    + '<button class="rfb-copy hv-btn hv-btn-primary" type="button" aria-live="polite">Copy my link</button>'
    + '</div></div>';
  assert.equal(referMarkup(LINK, { id: 'rfb-1' }), want);
});

test('W3, W4: signed out, the place for the page\'s Log in', () => {
  const want = `<div class="rfb" data-signed="out" data-state="closed">${SAY('rfb-12')}${PANEL('rfb-12')}`
    + '<div class="rfb-login" data-slot="login"></div></div></div>';
  assert.equal(referMarkup(null, { id: 'rfb-12' }), want);
});

test('W2: the link is checked first, then the options', () => {
  assert.throws(() => referMarkup(7, null), TypeError);
  assert.throws(() => referMarkup('https://example.com/', null), RangeError);
  assert.throws(() => referMarkup(LINK, null), TypeError);
  assert.throws(() => referMarkup(LINK, { id: 3 }), TypeError);
  for (const id of ['rfb-0', 'rfb-01', 'rfb-1234567', 'ppc-1', 'rfb-']) {
    assert.throws(() => referMarkup(LINK, { id }), RangeError, id);
  }
});

test('B7c: the options are left as they were', () => {
  const options = Object.freeze({ id: 'rfb-3', other: 'kept' });
  referMarkup(LINK, options);
  assert.deepEqual({ ...options }, { id: 'rfb-3', other: 'kept' });
});

test('W7: the sample holds the closed bubble exactly as referMarkup writes it', () => {
  const sample = readFileSync(new URL('../../site/refer/sample.html', import.meta.url), 'utf8');
  assert.ok(sample.includes(referMarkup(LINK, { id: 'rfb-1' })), 'the closed bubble, rfb-1');
});

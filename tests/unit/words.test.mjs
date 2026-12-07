import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLink } from '../../site/refer/words.js';

test('L2: the link comes back', () => {
  assert.equal(checkLink('https://app.joinhans.io/join?ref=abcd1234'), 'https://app.joinhans.io/join?ref=abcd1234');
});

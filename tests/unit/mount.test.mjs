import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE_MS } from '../../site/refer/mount.js';

test('N1: the close time', () => {
  assert.equal(CLOSE_MS, 160);
});

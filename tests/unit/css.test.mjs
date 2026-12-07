import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../site/refer/bubble.css', import.meta.url), 'utf8');

test('K8: the layer', () => {
  assert.ok(CSS.includes('font-size: 16px'));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error plain JavaScript module
import { problems } from '../../scripts/check-attribution.mjs';

test('co-author trailers and AI attribution are rejected', () => {
  for (const m of ['x\n\nCo-Authored-By: Someone <a@b.c>', 'x\n\nCLAUDE-SESSION: y', 'x\n\nGenerated with [Claude Code](z)', 'made by AI']) assert.ok(problems(m).length, m);
});
test('ordinary messages pass, including ones about the AI Vault', () => {
  for (const m of ['Add the AI Vault building', 'Generate art with one palette', 'Document the attribution policy']) assert.deepEqual(problems(m), []);
});

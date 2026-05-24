import test from 'node:test';
import assert from 'node:assert/strict';
import { inferCategory, validateRegisterInput } from '../src/files/schema.js';

test('inferCategory maps common upload types', () => {
  assert.equal(inferCategory('photo.png'), 'image');
  assert.equal(inferCategory('voice.m4a'), 'audio');
  assert.equal(inferCategory('report.pdf'), 'document');
  assert.equal(inferCategory('records.csv'), 'data');
});

test('validateRegisterInput accepts valid upload metadata', () => {
  const result = validateRegisterInput({ path: '/tmp/x.txt', source_type: 'upload', category: 'document', tags: ['b', 'a', 'a'] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.tags, ['a', 'b']);
});

test('validateRegisterInput rejects invalid categories and stages', () => {
  const result = validateRegisterInput({ path: '', source_type: 'bad', category: 'nope', lifecycle_stage: 'missing', tags: [''] });
  assert.equal(result.ok, false);
  const paths = new Set(result.errors.map((e) => e.path));
  assert.ok(paths.has('path'));
  assert.ok(paths.has('source_type'));
  assert.ok(paths.has('category'));
  assert.ok(paths.has('lifecycle_stage'));
  assert.ok(paths.has('tags'));
});

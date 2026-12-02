import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies defaults and forces types', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(config.email, '');
  assert.equal(normalizeConfig({ poll_frequency: '120', email: ' a@b.c ' }).poll_frequency, 120);
  assert.equal(normalizeConfig({ email: ' a@b.c ' }).email, 'a@b.c');
});

test('a poll interval under a minute falls back to the default', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});

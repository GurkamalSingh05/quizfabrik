const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const html = readFileSync(join(__dirname, 'index.html'), 'utf8');

test('viser ét dansk Git-spørgsmål', () => {
  assert.match(html, /<html lang="da">/);
  const headings = [...html.matchAll(/<h1>(.*?)<\/h1>/gs)];
  assert.deepEqual(headings.map(match => match[1]), [
    'Hvilken Git-kommando bruges til at vise alle lokale branches?',
  ]);
});

test('viser tre deaktiverede svar i den angivne rækkefølge', () => {
  const buttons = [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs)];
  assert.deepEqual(buttons.map(match => match[2]), ['git branch', 'git status', 'git add']);
  for (const [, attributes] of buttons) {
    assert.match(attributes, /\sdisabled(?:\s|$)/);
  }
});

test('har ingen navigation, klikfunktion eller point', () => {
  assert.doesNotMatch(html, /<(?:a|nav|form|script)\b|\sonclick\s*=|\b(?:point|score)\b/i);
});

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

test('viser tre aktive svar i den angivne rækkefølge', () => {
  const buttons = [...html.matchAll(/<button\b([^>]*)>(.*?)<span role="status"><\/span><\/button>/gs)];
  assert.deepEqual(buttons.map(match => match[2]), ['git branch', 'git status', 'git add']);
  for (const [, attributes] of buttons) {
    assert.doesNotMatch(attributes, /\sdisabled(?:\s|$)/);
  }
});

test('har ingen navigation eller point', () => {
  assert.doesNotMatch(html, /<(?:a|nav|form)\b|\sonclick\s*=|\b(?:point|score)\b/i);
});

const css = readFileSync(join(__dirname, 'style.css'), 'utf8');

test('viser quiznavn og spørgsmålsnummer over spørgsmålet', () => {
  assert.match(html, /<header>.*GIT-QUIZ.*SPØRGSMÅL 01.*<\/header>\s*.*\s*<h1>/s);
});

test('robottemaet bruger en lokal SVG og et gitter', () => {
  assert.match(html, /<body data-theme="robot">/);
  assert.match(html, /class="robot"/);
  const theme = css.match(/\[data-theme="robot"\]\s*\{([^}]+)\}/)[1];
  assert.match(theme, /--pattern:[^;]+linear-gradient\(90deg/);
  assert.match(theme, /--face: url\("smile\.svg"\)/);
  assert.match(css, /\.robot\s*\{[^}]*var\(--face\)/);
  assert.match(readFileSync(join(__dirname, 'smile.svg'), 'utf8'), /^<svg\b/);
});

test('viser mærkerne A, B og C via CSS', () => {
  const labels = [...css.matchAll(/button[^{}]*::before\s*\{\s*content: "(.)"/g)];
  assert.deepEqual(labels.map(match => match[1]), ['A', 'B', 'C']);
});

const { runInNewContext } = require('node:vm');
const script = readFileSync(join(__dirname, 'quiz.js'), 'utf8');

for (const [index, result, feedback, face] of [
  [0, 'correct', 'Rigtigt!', 'happy'],
  [1, 'incorrect', 'Forkert!', 'sad'],
  [2, 'incorrect', 'Forkert!', 'sad'],
]) {
  const commands = ['git branch', 'git status', 'git add'];
  test(`${commands[index]} giver ${feedback} og låser alle svar`, () => {
    assert.match(html, /<script defer src="quiz.js"><\/script>/);
    const robot = { classList: new Set() };
    const buttons = commands.map(textContent => ({
      textContent, disabled: false, classList: new Set(),
      span: { textContent: '' },
      querySelector(selector) { return this[selector]; },
      addEventListener(event, handler) { this[event] = handler; },
    }));
    runInNewContext(script, { document: {
      querySelectorAll: selector => selector === 'button' && buttons,
      querySelector: selector => selector === '.robot' && robot,
    } });

    buttons[index].click();
    function checkResult() {
      assert.deepEqual([...robot.classList], [result]);
      buttons.forEach((button, i) => {
        assert.equal(button.disabled, true);
        assert.deepEqual([...button.classList], i === index ? [result] : []);
        assert.equal(button.span.textContent, i === index ? feedback : '');
      });
    }
    checkResult();
    for (const button of buttons) {
      button.click();
      checkResult();
    }
    assert.ok(css.includes(`.robot.${result} { --face: url("smile.svg#${face}")`));
    assert.ok(readFileSync(join(__dirname, 'smile.svg'), 'utf8').includes(`id="${face}"`));
  });
}

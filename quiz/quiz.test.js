const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const html = readFileSync(join(__dirname, 'index.html'), 'utf8');

test('viser ét dansk Git-spørgsmål', () => {
  assert.match(html, /<html lang="da">/);
  const headings = [...html.matchAll(/<h1 tabindex="-1">(.*?)<\/h1>/gs)];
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

test('har ingen links eller point', () => {
  assert.doesNotMatch(html, /<(?:a|nav|form)\b|\sonclick\s*=|\b(?:point|score)\b/i);
});

const css = readFileSync(join(__dirname, 'style.css'), 'utf8');

test('viser quiznavn og spørgsmålsnummer over spørgsmålet', () => {
  assert.match(html, /<header>.*GIT-QUIZ.*Spørgsmål 1 af 5.*<\/header>\s*.*\s*<h1 tabindex="-1">/s);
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

test('giver hvert svar sit eget bogstav uden at mærke Næste', () => {
  const rules = [...css.matchAll(/([^{}]+)::before\s*\{[^}]*content:\s*"(.)"/g)];
  assert.deepEqual(rules.map(([, selector, letter]) => [selector.trim(), letter]), [
    ['button:nth-of-type(1)', 'A'],
    ['button:nth-of-type(2)', 'B'],
    ['button:nth-of-type(3)', 'C'],
  ]);
  const buttons = [...html.matchAll(/<button\b([^>]*)>/g)];
  assert.equal(buttons.length, 4);
  assert.match(buttons[3][1], /id="next"/);
});

const { runInNewContext } = require('node:vm');
const script = readFileSync(join(__dirname, 'quiz.js'), 'utf8');

function element(textContent = '') {
  return {
    textContent, className: '', hidden: false,
    get classList() {
      return { add: name => { this.className = (this.className + ' ' + name).trim(); } };
    },
    addEventListener(event, handler) { this[event] = handler; },
    focus() {},
  };
}

function startQuiz() {
  const buttons = [...html.matchAll(/<button type="button">([^<]+)<span/g)].map(([, label]) => ({
    ...element(), firstChild: element(label), span: element(),
    querySelector(selector) { return this[selector]; },
    get classList() {
      return { add: name => { this.className = name; } };
    },
  }));
  const body = { dataset: {} };
  const nodes = {
    '.robot': element(), 'header span': element(), '#next': element('Næste'), '#finish': element(),
    h1: element(html.match(/<h1[^>]*>(.*?)<\/h1>/)[1]),
  };
  runInNewContext(script, { document: {
    body,
    querySelectorAll: selector => selector === 'button:not(#next)' && buttons,
    querySelector: selector => nodes[selector],
  } });
  return { buttons, body, ...nodes };
}

test('viser Næste først efter svar og har glad og trist robot', () => {
  assert.match(html, /id="next" hidden>Næste<\/button>/);
  assert.match(html, /id="finish" role="status"/);
  assert.match(css, /\[hidden\][^{]*\{ display: none/);
  const svg = readFileSync(join(__dirname, 'smile.svg'), 'utf8');
  for (const [result, face] of [['correct', 'happy'], ['incorrect', 'sad']]) {
    assert.ok(css.includes(`.robot.${result} { --face: url("smile.svg#${face}")`));
    assert.ok(svg.includes(`id="${face}"`));
  }
});

for (const choice of [0, 1, 2]) {
  test(`svar ${choice + 1} gennem alle fem spørgsmål, lås og afslutning`, () => {
    const quiz = startQuiz();
    const next = quiz['#next'];
    const prompts = new Set();
    const themes = ['robot', 'space', 'terminal', 'energy', 'ai'];
    const commands = ['git branch', 'git status', 'git add', 'git commit', 'git log'];
    themes.forEach((theme, index) => {
      assert.equal(next.hidden, true);
      next.click();
      assert.equal(quiz.body.dataset.theme, theme);
      const styles = css.split(`[data-theme="${theme}"] {`)[1].split('}')[0];
      assert.match(styles, /--pattern:/);
      assert.match(styles, /--accent:/);
      assert.equal(quiz['header span'].textContent, `Spørgsmål ${index + 1} af 5`);
      prompts.add(quiz.h1.textContent);
      assert.equal(quiz['.robot'].className, 'robot');
      const labels = quiz.buttons.map(button => button.firstChild.textContent);
      assert.equal(new Set(labels).size, 3);
      assert.equal(labels.indexOf(commands[index]), index % 3);
      for (const button of quiz.buttons) {
        assert.equal(button.disabled, false);
        assert.equal(button.span.textContent, '');
        assert.equal(button.className, '');
      }
      const correct = labels[choice] === commands[index];
      const result = correct ? 'correct' : 'incorrect';
      quiz.buttons[choice].click();
      for (const button of quiz.buttons) button.click();
      assert.equal(quiz['.robot'].className, 'robot ' + result);
      quiz.buttons.forEach((button, i) => {
        assert.equal(button.disabled, true);
        assert.equal(button.className, i === choice ? result : '');
        assert.equal(button.span.textContent, i !== choice ? '' : correct ? 'Rigtigt!' : 'Forkert!');
      });
      assert.equal(next.hidden, false);
      assert.equal(next.textContent, index === 4 ? 'Se resultat' : 'Næste');
      assert.equal(quiz['#finish'].textContent, '');
      assert.notEqual(quiz.h1.textContent, 'Quiz afsluttet');
      assert.equal(quiz.body.dataset.theme, theme);
      assert.ok(quiz.buttons.every(button => !button.hidden));
      next.click();
    });
    assert.equal(prompts.size, 5);
    assert.equal(quiz.body.dataset.theme, 'robot');
    assert.equal(quiz.h1.textContent, 'Quiz afsluttet');
    assert.equal(quiz['header span'].hidden, true);
    assert.equal(next.hidden, true);
    assert.ok(quiz.buttons.every(button => button.hidden));
    assert.ok(quiz.buttons.every(button => button.disabled));
  });
}

for (const [points, choices] of [
  [0, [1, 2, 0, 1, 2]],
  [3, [0, 2, 2, 1, 1]],
  [5, [0, 1, 2, 0, 1]],
]) {
  test(`viser først ${points} point ved klik på Se resultat og tæller kun første valg`, () => {
    const quiz = startQuiz();
    const next = quiz['#next'];
    const finish = quiz['#finish'];
    choices.forEach((choice, index) => {
      next.click();
      assert.equal(quiz['header span'].textContent, `Spørgsmål ${index + 1} af 5`);
      assert.equal(finish.textContent, '');
      quiz.buttons[choice].click();
      quiz.buttons[choice].click();
      for (const button of quiz.buttons) button.click();
      assert.equal(finish.textContent, '');
      if (index < 4) next.click();
    });
    assert.equal(next.textContent, 'Se resultat');
    next.click();
    assert.equal(finish.textContent, `Du fik ${points} ud af 5 point`);
    next.click();
    assert.equal(finish.textContent, `Du fik ${points} ud af 5 point`);
  });
}
// Kontrol af Flagged

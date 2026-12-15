const answers = [...document.querySelectorAll('button:not(#next)')];
const robot = document.querySelector('.robot');
const heading = document.querySelector('h1');
const progress = document.querySelector('header span');
const next = document.querySelector('#next');
const finish = document.querySelector('#finish');

const questions = [
  {
    theme: 'robot',
    prompt: heading.textContent,
    options: answers.map(button => button.firstChild.textContent),
    correct: 'git branch',
  },
  {
    theme: 'space',
    prompt: 'Hvilken Git-kommando viser, hvilke filer der er ændret eller endnu ikke spores?',
    options: ['git log', 'git status', 'git commit'],
    correct: 'git status',
  },
  {
    theme: 'terminal',
    prompt: 'Hvilken Git-kommando bruger du til at gøre ændringer i en fil klar til næste commit?',
    options: ['git status', 'git branch', 'git add'],
    correct: 'git add',
  },
  {
    theme: 'energy',
    prompt: 'Hvilken Git-kommando gemmer de klargjorte ændringer i den lokale historik?',
    options: ['git commit', 'git push', 'git add'],
    correct: 'git commit',
  },
  {
    theme: 'ai',
    prompt: 'Hvilken Git-kommando viser historikken over commits på din aktuelle branch?',
    options: ['git branch', 'git log', 'git status'],
    correct: 'git log',
  },
];

let index = 0;

function showQuestion() {
  const question = questions[index];
  document.body.dataset.theme = question.theme;
  progress.textContent = `Spørgsmål ${index + 1} af ${questions.length}`;
  heading.textContent = question.prompt;
  robot.className = 'robot';
  next.hidden = true;
  answers.forEach((button, i) => {
    button.firstChild.textContent = question.options[i];
    button.querySelector('span').textContent = '';
    button.className = '';
    button.disabled = false;
  });
}

answers.forEach((answer, i) => {
  answer.addEventListener('click', () => {
    if (answer.disabled) return;
    for (const button of answers) button.disabled = true;

    const question = questions[index];
    const correct = question.options[i] === question.correct;
    const result = correct ? 'correct' : 'incorrect';
    answer.classList.add(result);
    robot.classList.add(result);
    answer.querySelector('span').textContent = correct ? 'Rigtigt!' : 'Forkert!';
    if (index === questions.length - 1) finish.textContent = 'Quiz afsluttet';
    else next.hidden = false;
  });
});

next.addEventListener('click', () => {
  if (next.hidden) return;
  index++;
  showQuestion();
  heading.focus();
});

showQuestion();

const answers = document.querySelectorAll('button');
const robot = document.querySelector('.robot');

for (const answer of answers) {
  answer.addEventListener('click', () => {
    if (answer.disabled) return;
    for (const button of answers) button.disabled = true;

    const correct = answer.textContent.trim() === 'git branch';
    const result = correct ? 'correct' : 'incorrect';
    answer.classList.add(result);
    robot.classList.add(result);
    answer.querySelector('span').textContent = correct ? 'Rigtigt!' : 'Forkert!';
  });
}

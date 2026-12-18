import { prefersReducedMotion } from './dom.ts';

const LETTER_DELAY = 80;
const ENTER_DELAY = 340;

function splitLetters(word: HTMLElement): HTMLElement[] {
  const text = (word.textContent ?? '').trim();
  word.textContent = '';
  return [...text].map((char) => {
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = char;
    word.append(letter);
    return letter;
  });
}

/**
 * Rotating words of the title with the letter-by-letter flip of the original
 * website (inspired by Rachel Smith): the letters of the current word rotate
 * out one by one while the next word's letters rotate in, every 4.5 s.
 * The container follows the width of the current word, so "AI" moves with it
 * instead of leaving a gap. Screen readers get a static sentence instead.
 */
export function initWords(root: HTMLElement | null, interval = 4500): void {
  if (!root) return;
  const words = [...root.querySelectorAll<HTMLElement>('.word')];
  if (words.length === 0) return;

  if (words.length === 1 || prefersReducedMotion()) {
    words.slice(1).forEach((word) => word.remove());
    words[0]!.classList.add('is-static');
    return;
  }

  const letters = words.map(splitLetters);
  let current = 0;
  words[0]!.style.opacity = '1';
  for (const letter of letters[0]!) letter.className = 'letter in';

  const fit = () => {
    root.style.width = `${Math.ceil(words[current]!.getBoundingClientRect().width)}px`;
  };
  fit();
  root.classList.add('is-ready');
  void document.fonts?.ready.then(fit);
  window.addEventListener('resize', fit);

  const change = () => {
    const next = (current + 1) % words.length;
    letters[current]!.forEach((letter, i) => {
      window.setTimeout(() => (letter.className = 'letter out'), i * LETTER_DELAY);
    });
    words[next]!.style.opacity = '1';
    letters[next]!.forEach((letter, i) => {
      letter.className = 'letter behind';
      window.setTimeout(() => (letter.className = 'letter in'), ENTER_DELAY + i * LETTER_DELAY);
    });
    current = next;
    fit();
  };

  let timer = 0;
  const start = () => {
    window.clearInterval(timer);
    timer = window.setInterval(change, interval);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.clearInterval(timer);
    else start();
  });
  window.setTimeout(() => {
    change();
    start();
  }, 1500);
}

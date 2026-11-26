import { showCameraHints } from './ui.mjs';

const hints = document.getElementById('demo-hints');
const modes = [...document.querySelectorAll('[data-demo-mode]')];
showCameraHints(hints, 'overview');
for (const button of modes) {
  button.addEventListener('click', () => {
    for (const mode of modes) mode.setAttribute('aria-pressed', String(mode === button));
    showCameraHints(hints, button.dataset.demoMode);
  });
}

const terrain = document.querySelector('.switch');
terrain.addEventListener('click', () => {
  terrain.setAttribute('aria-checked', String(terrain.getAttribute('aria-checked') !== 'true'));
});
document.getElementById('demo-upload').addEventListener('click', () => {
  const error = document.getElementById('demo-error');
  error.hidden = !error.hidden;
});

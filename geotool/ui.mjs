const sprite = './icons/icons.svg';

export function icon(name) {
  return `<svg class="icon" aria-hidden="true" focusable="false"><use href="${sprite}#${name}"></use></svg>`;
}

const tools = [
  ['pin', 'Marker'],
  ['route', 'Line'],
  ['polygon', 'Area'],
  ['ruler', 'Measure'],
];

export function showCameraHints(container, mode) {
  const overview = [
    ['W A S D', 'Move'],
    ['Drag', 'Pan'],
    ['Scroll', 'Zoom'],
  ];
  const flight = [
    ['W A S D', 'Fly'],
    ['Shift', 'Speed up'],
    ['Space / X', 'Climb / descend'],
    ['Drag', 'Turn left / right'],
  ];
  container.innerHTML = (mode === 'overview' ? overview : flight)
    .map(([key, action]) => `<div><kbd>${key}</kbd><span>${action}</span></div>`).join('');
}

document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

for (const dock of document.querySelectorAll('[data-tool-dock]')) {
  dock.innerHTML = tools.map(([name, label]) => `
    <button class="icon-button tool-button" type="button" data-tool="${name}"
      title="${label}" aria-label="${label}" aria-pressed="false">${icon(name)}</button>
  `).join('');

  dock.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tool]');
    if (!button) return;
    const selected = button.getAttribute('aria-pressed') !== 'true';
    for (const tool of dock.querySelectorAll('[data-tool]')) {
      tool.setAttribute('aria-pressed', String(selected && tool === button));
    }
    dock.dispatchEvent(new CustomEvent('tool-select', {
      bubbles: true,
      detail: { name: selected ? button.dataset.tool : null },
    }));
  });

  dock.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const buttons = [...dock.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    const offset = event.key === 'ArrowLeft' ? -1 : 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (index + offset + buttons.length) % buttons.length;
    buttons[next].focus();
    event.preventDefault();
  });
}

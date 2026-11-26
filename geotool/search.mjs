const cities = [
  ['New York', 'United States', [-73.9857, 40.7484]],
  ['London', 'United Kingdom', [-0.1276, 51.5072]],
  ['Paris', 'France', [2.3522, 48.8566]],
  ['Tokyo', 'Japan', [139.6917, 35.6895]],
  ['Singapore', 'Singapore', [103.8198, 1.3521]],
  ['Dubai', 'United Arab Emirates', [55.2708, 25.2048]],
  ['Istanbul', 'Türkiye', [28.9784, 41.0082]],
  ['Rome', 'Italy', [12.4964, 41.9028]],
  ['Sydney', 'Australia', [151.2093, -33.8688]],
  ['Rio de Janeiro', 'Brazil', [-43.1729, -22.9068]],
];

const placeZoom = { country: 5, state: 8, county: 10, city: 11, town: 12, village: 13, street: 16 };

export function connectSearch(map, camera, Marker) {
  const form = document.getElementById('place-search');
  const query = document.getElementById('place-query');
  const suggestions = document.getElementById('city-suggestions');
  const list = document.getElementById('city-list');
  const status = document.getElementById('search-status');
  let request;
  let marker;
  let destination = 0;

  function report(message) {
    status.hidden = !message;
    status.textContent = message;
  }

  function showSuggestions() {
    suggestions.hidden = Boolean(query.value.trim()) || !form.contains(document.activeElement);
    if (!suggestions.hidden) report('');
  }

  function visit(center, zoom) {
    suggestions.hidden = true;
    report('');
    marker?.remove();
    const id = ++destination;
    camera.goTo(center, zoom, { done: () => {
      if (id !== destination) return;
      const anchor = document.createElement('div');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      dot.setAttribute('viewBox', '0 0 20 20');
      dot.setAttribute('aria-hidden', 'true');
      dot.classList.add('search-dot');
      const circle = document.createElementNS(dot.namespaceURI, 'circle');
      circle.setAttribute('cx', '10');
      circle.setAttribute('cy', '10');
      circle.setAttribute('r', '10');
      dot.append(circle);
      anchor.append(dot);
      marker = new Marker({ element: anchor }).setLngLat(center).addTo(map);
      const current = marker;
      dot.addEventListener('animationend', () => current.remove(), { once: true });
    } });
  }

  for (const [name, country, center] of cities) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const subtitle = document.createElement('span');
    button.type = 'button';
    button.textContent = name;
    subtitle.textContent = country;
    button.append(subtitle);
    button.addEventListener('click', () => {
      request?.abort();
      query.value = name;
      query.focus();
      visit(center, 11.5);
    });
    item.append(button);
    list.append(item);
  }

  query.addEventListener('focus', showSuggestions);
  query.addEventListener('click', showSuggestions);
  query.addEventListener('input', () => {
    request?.abort();
    report('');
    showSuggestions();
  });
  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget)) suggestions.hidden = true;
  });
  document.addEventListener('pointerdown', (event) => {
    if (!form.contains(event.target)) suggestions.hidden = true;
  });
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      query.focus();
      suggestions.hidden = true;
    }
    if (event.key === 'ArrowDown' && event.target === query && !suggestions.hidden) {
      event.preventDefault();
      list.querySelector('button').focus();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = query.value.trim();
    if (!value) {
      query.focus();
      showSuggestions();
      return;
    }
    request?.abort();
    const city = cities.find(([name]) => name.toLowerCase() === value.toLowerCase());
    if (city) {
      visit(city[2], 11.5);
      return;
    }
    suggestions.hidden = true;
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort('timeout'), 10000);
    report('Searching…');
    try {
      const parameters = new URLSearchParams({ q: value, lang: 'en', limit: '1' });
      const response = await fetch(`https://photon.komoot.io/api/?${parameters}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (controller.signal.aborted) return;
      const feature = data.features?.[0];
      const center = feature?.geometry?.coordinates;
      if (!center?.every(Number.isFinite) || center.length !== 2) {
        report('No match found. Try adding a city or country.');
        return;
      }
      const { type, osm_value: kind, housenumber } = feature.properties ?? {};
      visit(center, housenumber ? 17 : (placeZoom[type] ?? placeZoom[kind] ?? 16));
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') {
        report('Search is unavailable. Please try again.');
      }
    } finally {
      clearTimeout(timeout);
      if (request === controller) request = undefined;
    }
  });
}

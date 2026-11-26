import { showCameraHints } from './ui.mjs';
import { MapCamera } from './camera.mjs';
import { connectSearch } from './search.mjs';
import { connectTools } from './map-tools.mjs';

const element = (id) => document.getElementById(id);
const stage = element('stage');
const status = element('map-status');
const defaultView = { center: [44.615, 42.672], zoom: 10.9 };
const fallbackUrl = 'https://tiles.openfreemap.org/styles/liberty';
const blankStyle = { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#253038' } }] };
const terrainSource = {
  type: 'raster-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  tileSize: 512,
  encoding: 'terrarium',
  maxzoom: 17,
  attribution: '<a href="https://mapterhorn.com/attribution/" target="_blank" rel="noopener">© Mapterhorn</a>',
};

const byId = {
  menu: element('map-menu'),
  menuButton: element('menu-button'),
  terrain: element('terrain-toggle'),
  name: element('style-name'),
  upload: element('upload-button'),
  resetStyle: element('reset-style'),
  input: element('style-input'),
  error: element('style-error'),
  hints: element('camera-hints'),
  modes: [...element('camera-modes').querySelectorAll('[data-mode]')],
  pad: element('flight-pad'),
  coordinates: element('coordinates'),
  zoom: element('zoom-value'),
  altitude: element('flight-altitude'),
  compass: element('compass'),
};

let initialStyle;
let activeStyle;
let terrainEnabled = true;
let terrainId;
let hillshadeId;
let styleChanging = false;

function setMenu(open) {
  byId.menu.hidden = !open;
  byId.menuButton.hidden = open;
  byId.menuButton.setAttribute('aria-expanded', String(open));
}

setMenu(!matchMedia('(max-width: 560px)').matches);
byId.menuButton.addEventListener('click', () => {
  setMenu(true);
  element('close-menu').focus();
});
element('close-menu').addEventListener('click', () => {
  setMenu(false);
  byId.menuButton.focus();
});
showCameraHints(byId.hints, 'overview');

function setStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

function setError(message = '') {
  byId.error.textContent = message;
  byId.error.hidden = !message;
}

function uniqueId(base, used) {
  let id = base;
  let suffix = 1;
  while (used.has(id)) id = `${base}-${suffix++}`;
  return id;
}

function normalizeUrls(style, base) {
  const absolute = (url) => typeof url === 'string'
    ? new URL(url, base).href.replace(/%7B/gi, '{').replace(/%7D/gi, '}')
    : url;
  if (style.glyphs) style.glyphs = absolute(style.glyphs);
  if (typeof style.sprite === 'string') style.sprite = absolute(style.sprite);
  if (Array.isArray(style.sprite)) {
    for (const entry of style.sprite) entry.url = absolute(entry.url);
  }
  for (const source of Object.values(style.sources)) {
    if (source.url) source.url = absolute(source.url);
    if (typeof source.data === 'string') source.data = absolute(source.data);
    if (Array.isArray(source.tiles)) source.tiles = source.tiles.map(absolute);
    if (Array.isArray(source.urls)) source.urls = source.urls.map(absolute);
  }
  return style;
}

function parseStyle(style, base) {
  if (style?.version !== 8 || !style.sources || typeof style.sources !== 'object'
    || Array.isArray(style.sources) || !Array.isArray(style.layers)) {
    throw new Error('Use a MapLibre version 8 style with sources and layers.');
  }
  return normalizeUrls(style, base);
}

async function fetchStyle(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseStyle(await response.json(), response.url);
}

function englishLabel(field) {
  const english = ['coalesce', ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
  if (typeof field === 'string' && /^\{name(?::latin)?\}(?:\s+\{name:nonlatin\})?$/.test(field)) return english;
  if (!Array.isArray(field) || field[0] === 'literal') return field;
  if ((field[0] === 'case' && field[1]?.[0] === 'has' && field[1][1] === 'name:nonlatin')
    || (field[0] === 'get' && ['name', 'name:latin'].includes(field[1]) && field.length === 2)) return english;
  return field.map(englishLabel);
}

function prepareStyle(original) {
  const style = structuredClone(original);
  style.projection = { type: 'mercator' };
  delete style.terrain;
  for (const layer of style.layers) {
    if (layer.layout?.['text-field']) layer.layout['text-field'] = englishLabel(layer.layout['text-field']);
  }
  terrainId = uniqueId('workspace-mapterhorn', new Set(Object.keys(style.sources)));
  style.sources[terrainId] = terrainSource;
  if (terrainEnabled) style.terrain = { source: terrainId, exaggeration: 1.12 };
  hillshadeId = undefined;
  if (!style.layers.some((layer) => layer.type === 'hillshade')) {
    hillshadeId = uniqueId('workspace-hillshade', new Set(style.layers.map((layer) => layer.id)));
    const firstLineOrLabel = style.layers.findIndex((layer) => ['line', 'symbol'].includes(layer.type));
    style.layers.splice(firstLineOrLabel === -1 ? style.layers.length : firstLineOrLabel, 0, {
      id: hillshadeId,
      type: 'hillshade',
      source: terrainId,
      layout: { visibility: terrainEnabled ? 'visible' : 'none' },
      paint: {
        'hillshade-illumination-anchor': 'map',
        'hillshade-exaggeration': 0.36,
        'hillshade-shadow-color': '#23394b',
        'hillshade-highlight-color': '#fbfbef',
        'hillshade-accent-color': '#334b4c',
      },
    });
  }
  return style;
}

function applyStyle(map, style, name) {
  const next = prepareStyle(style);
  styleChanging = true;
  setStatus('Loading map style…');
  map.setStyle(next, { diff: false });
  activeStyle = style;
  byId.name.textContent = name;
  byId.name.title = name;
  byId.resetStyle.disabled = !initialStyle || style === initialStyle.data;
}

let validator;
async function validateStyle(style) {
  validator ??= import('https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-style-spec@24.8.1/+esm')
    .catch((error) => {
      validator = undefined;
      throw new Error('Style validation is unavailable. Try uploading the file again.', { cause: error });
    });
  const { validateStyleMin } = await validator;
  const errors = validateStyleMin(style);
  if (errors.length) throw new Error(errors[0].message);
}

function connectStyleControls(map) {
  byId.upload.addEventListener('click', () => byId.input.click());
  byId.input.addEventListener('change', async () => {
    const file = byId.input.files[0];
    byId.input.value = '';
    if (!file) return;
    byId.upload.disabled = true;
    byId.resetStyle.disabled = true;
    setError();
    try {
      const style = parseStyle(JSON.parse(await file.text()), document.baseURI);
      await validateStyle(style);
      applyStyle(map, style, style.name || file.name);
    } catch (error) {
      setError(error instanceof SyntaxError ? 'The file contains invalid JSON.' : error.message);
    } finally {
      byId.upload.disabled = false;
      byId.resetStyle.disabled = !initialStyle || activeStyle === initialStyle.data;
    }
  });
  byId.resetStyle.addEventListener('click', () => {
    if (!initialStyle) return;
    setError();
    applyStyle(map, initialStyle.data, initialStyle.name);
  });
}

function connectCameraControls(map, camera) {
  const focusMap = () => map.getCanvas().focus({ preventScroll: true });
  for (const button of byId.modes) {
    button.addEventListener('click', () => {
      camera.setMode(button.dataset.mode);
      for (const choice of byId.modes) {
        choice.setAttribute('aria-pressed', String(choice === button));
      }
      stage.dataset.camera = camera.mode;
      byId.pad.hidden = camera.mode !== 'flight';
      byId.compass.hidden = camera.mode !== 'flight';
      showCameraHints(byId.hints, camera.mode);
      focusMap();
    });
  }
  const viewActions = {
    'reset-view': () => camera.reset(defaultView),
    'zoom-in': () => camera.zoomBy(0.75),
    'zoom-out': () => camera.zoomBy(-0.75),
    compass: () => camera.faceNorth(),
  };
  for (const [id, action] of Object.entries(viewActions)) {
    element(id).addEventListener('click', () => {
      action();
      focusMap();
    });
  }

  const padKeys = [
    ['KeyA', '←', 'Left'], ['KeyW', '↑', 'Forward'], ['KeyS', '↓', 'Back'],
    ['KeyD', '→', 'Right'], ['Space', '+', 'Climb'], ['KeyX', '−', 'Descend'],
  ];
  for (const [code, text, label] of padKeys) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button surface';
    button.textContent = text;
    button.setAttribute('aria-label', label);
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      camera.press(code);
    });
    button.addEventListener('lostpointercapture', () => camera.keys.delete(code));
    byId.pad.append(button);
  }
}

async function start() {
  const library = window.maplibregl;
  if (!library) throw new Error('MapLibre could not load. Check your connection.');
  const map = new library.Map({
    container: 'map',
    style: blankStyle,
    ...defaultView,
    pitch: 34,
    maxPitch: 80,
    maxZoom: 22,
    dragRotate: false,
    touchPitch: false,
    keyboard: false,
    boxZoom: false,
    attributionControl: { compact: true },
  });
  const camera = new MapCamera(map, library.MercatorCoordinate);
  map.touchZoomRotate.disableRotation();
  map.addControl(new library.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
  map.getCanvas().setAttribute('aria-label', 'Map');

  const showPosition = () => {
    const center = map.getCenter().wrap();
    byId.coordinates.value = `${center.lat.toFixed(4)}°, ${center.lng.toFixed(4)}°`;
    byId.zoom.value = map.getZoom().toFixed(2);
    byId.altitude.hidden = camera.altitude === null;
    if (camera.altitude !== null) byId.altitude.textContent = `${Math.round(camera.altitude).toLocaleString('en')} m ASL`;
    byId.compass.firstElementChild.style.transform = `rotate(${-map.getBearing()}deg)`;
  };
  showPosition();
  map.on('move', showPosition);
  map.on('style.load', () => {
    if (!styleChanging) return;
    styleChanging = false;
    setStatus('');
    showPosition();
  });
  map.on('error', ({ error, sourceId }) => {
    if (sourceId === terrainId) {
      setStatus('Some Mapterhorn tiles are unavailable');
    } else if (styleChanging || activeStyle) {
      setStatus('Some map resources are unavailable');
    }
    console.warn(error);
  });
  map.on('idle', () => {
    if (!styleChanging && status.textContent.startsWith('Some ')) setStatus('');
  });

  connectCameraControls(map, camera);
  connectStyleControls(map);
  connectTools(map, camera, library.Marker);
  connectSearch(map, camera, library.Marker);
  byId.terrain.addEventListener('click', () => {
    terrainEnabled = !terrainEnabled;
    byId.terrain.setAttribute('aria-checked', String(terrainEnabled));
    if (!terrainId || !map.getSource(terrainId)) return;
    map.setTerrain(terrainEnabled ? { source: terrainId, exaggeration: 1.12 } : null);
    if (hillshadeId) map.setLayoutProperty(hillshadeId, 'visibility', terrainEnabled ? 'visible' : 'none');
    if (camera.mode === 'flight') camera.renderFlight();
  });

  try {
    const data = await fetchStyle(new URL('./style.json', document.baseURI));
    await validateStyle(data);
    initialStyle = { data, name: data.name || 'style.json' };
  } catch {
    try {
      const data = await fetchStyle(fallbackUrl);
      initialStyle = { data, name: 'OpenFreeMap · Liberty' };
    } catch {
      byId.name.textContent = 'Style unavailable';
      setStatus('The basemap is unavailable. You can upload a JSON style.');
      return;
    }
  }
  if (!activeStyle) {
    applyStyle(map, initialStyle.data, initialStyle.name);
  } else {
    byId.resetStyle.disabled = false;
  }
}

start().catch((error) => {
  byId.name.textContent = 'Map unavailable';
  setStatus(error.message || 'The map could not start.');
  console.error(error);
});

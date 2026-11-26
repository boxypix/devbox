const markerStorageKey = 'map-workspace-markers';
const earthRadius = 6371008.8;
const radians = Math.PI / 180;
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const hints = {
  pin: 'Click the map to place a marker, then give it a name and color.',
  route: 'Click to add vertices. Click the first vertex to close the outline and calculate its area.',
  polygon: 'Drag a rectangle on the map to zoom to the selected area.',
  ruler: 'Click to add points. The length of each segment appears on the map.',
};

const byId = (id) => document.getElementById(id);

function distance([lng1, lat1], [lng2, lat2]) {
  const haversine = Math.sin((lat2 - lat1) * radians / 2) ** 2
    + Math.cos(lat1 * radians) * Math.cos(lat2 * radians) * Math.sin((lng2 - lng1) * radians / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

function polygonArea(ring) {
  let sum = 0;
  for (let i = 1; i < ring.length; i++) {
    const [lng1, lat1] = ring[i - 1];
    const [lng2, lat2] = ring[i];
    sum += (lng2 - lng1) * radians * (Math.sin(lat1 * radians) + Math.sin(lat2 * radians));
  }
  return Math.abs(sum) * earthRadius ** 2 / 2;
}

function formatDistance(meters) {
  return meters < 1000 ? `${number.format(meters)} m` : `${number.format(meters / 1000)} km`;
}

function formatArea(squareMeters) {
  return squareMeters < 1e6 ? `${number.format(squareMeters)} m²` : `${number.format(squareMeters / 1e6)} km²`;
}

function nearestLongitude(lng, reference) {
  return lng + Math.round((reference - lng) / 360) * 360;
}

function loadMarkers() {
  try {
    const data = JSON.parse(localStorage.getItem(markerStorageKey) ?? '[]');
    return data.filter(({ name, color, center }) => typeof name === 'string' && /^#[0-9a-f]{6}$/i.test(color)
      && Array.isArray(center) && center.length === 2 && center.every(Number.isFinite) && Math.abs(center[1]) <= 90);
  } catch {
    return [];
  }
}

export function connectTools(map, camera, Marker) {
  const stage = byId('stage');
  const canvas = map.getCanvas();
  const panel = byId('tool-panel');
  const hint = byId('tool-hint');
  const metric = byId('tool-metric');
  const actions = byId('drawing-actions');
  const reset = byId('reset-drawing');
  const pin = byId('pin-drawing');
  const markerForm = byId('marker-form');
  const markerName = byId('marker-name');
  const markerColor = byId('marker-color');
  const areaBox = byId('area-box');
  const drawings = {
    ruler: { points: [], labels: [], pinned: false, color: '#65eee0' },
    route: { points: [], labels: [], pinned: false, closed: false, color: '#ffcb72' },
  };
  const savedMarkers = loadMarkers();
  let tool = null;
  let draftMarker;
  let draftCenter;
  let drag;
  let source;

  function addMarker({ name, color, center }) {
    const element = document.createElement('div');
    const title = document.createElement('span');
    const point = document.createElement('span');
    element.className = 'map-note';
    element.style.setProperty('--marker-color', color);
    title.className = 'map-note-name';
    title.textContent = name;
    point.className = 'map-note-point';
    element.append(title, point);
    return new Marker({ element, anchor: 'bottom' }).setLngLat(center).addTo(map);
  }

  savedMarkers.forEach(addMarker);

  function polygonRing(drawing) {
    return [...drawing.points, drawing.points[0]];
  }

  function drawingData() {
    const features = [];
    for (const drawing of Object.values(drawings)) {
      const { points, color, closed } = drawing;
      const add = (type, coordinates) => features.push({ type: 'Feature', properties: { color }, geometry: { type, coordinates } });
      if (closed) {
        const ring = polygonRing(drawing);
        add('Polygon', [ring]);
        add('LineString', ring);
      } else if (points.length > 1) {
        add('LineString', points);
      }
      if (points.length) add('MultiPoint', points);
    }
    return { type: 'FeatureCollection', features };
  }

  map.on('style.load', () => {
    const prefix = 'workspace-drawing';
    let sourceId = prefix;
    for (let suffix = 1; map.getSource(sourceId) || ['fill', 'line', 'vertices'].some((id) => map.getLayer(`${sourceId}-${id}`)); suffix++) {
      sourceId = `${prefix}-${suffix}`;
    }
    const color = ['get', 'color'];
    map.addSource(sourceId, { type: 'geojson', data: drawingData() });
    source = map.getSource(sourceId);
    map.addLayer({ id: `${sourceId}-fill`, type: 'fill', source: sourceId, filter: ['==', '$type', 'Polygon'],
      paint: { 'fill-color': color, 'fill-opacity': 0.25 } });
    map.addLayer({ id: `${sourceId}-line`, type: 'line', source: sourceId, filter: ['==', '$type', 'LineString'],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': 3 } });
    map.addLayer({ id: `${sourceId}-vertices`, type: 'circle', source: sourceId, filter: ['==', '$type', 'Point'],
      paint: { 'circle-color': color, 'circle-radius': 5, 'circle-stroke-color': '#152029', 'circle-stroke-width': 1.5 } });
  });

  function drawLabel(center, text) {
    const label = document.createElement('span');
    label.className = 'drawing-label';
    label.textContent = text;
    return new Marker({ element: label, offset: [0, -10] }).setLngLat(center).addTo(map);
  }

  function redraw(drawing) {
    if (source && map.getSource(source.id) === source) source.setData(drawingData());
    drawing.labels.forEach((label) => label.remove());
    drawing.labels = [];
    const { points } = drawing;
    if (drawing === drawings.ruler) {
      for (let i = 1; i < points.length; i++) {
        const first = points[i - 1];
        const second = points[i];
        const midpoint = [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2];
        drawing.labels.push(drawLabel(midpoint, formatDistance(distance(first, second))));
      }
    }
    if (drawing.closed) {
      const center = points.reduce(([lng, lat], point) => [lng + point[0] / points.length, lat + point[1] / points.length], [0, 0]);
      drawing.labels.push(drawLabel(center, formatArea(polygonArea(polygonRing(drawing)))));
    }
  }

  function updatePanel() {
    panel.hidden = !tool;
    const drawing = drawings[tool];
    actions.hidden = !drawing;
    metric.hidden = true;
    markerForm.hidden = !draftCenter;
    if (!tool) return;
    hint.textContent = hints[tool];
    if (!drawing) return;
    reset.disabled = !drawing.points.length;
    const complete = tool === 'route' ? drawing.closed : drawing.points.length > 1;
    pin.disabled = drawing.pinned || !complete;
    pin.textContent = drawing.pinned ? 'Pinned' : 'Pin';
    if (drawing.pinned) hint.textContent = 'Pinned. Select Reset to start a new drawing.';
    else if (drawing.closed) hint.textContent = 'Outline closed. Pin it to keep it on the map, or reset to draw again.';
    if (tool === 'ruler') {
      const total = drawing.points.slice(1).reduce((sum, point, i) => sum + distance(drawing.points[i], point), 0);
      metric.value = `Total: ${formatDistance(total)}`;
      metric.hidden = false;
    } else if (drawing.closed) {
      metric.value = `Area: ${formatArea(polygonArea(polygonRing(drawing)))}`;
      metric.hidden = false;
    }
  }

  function cancelMarker() {
    draftMarker?.remove();
    draftMarker = undefined;
    draftCenter = undefined;
  }

  function clearArea() {
    const current = drag;
    drag = undefined;
    areaBox.hidden = true;
    if (current && canvas.hasPointerCapture(current.id)) canvas.releasePointerCapture(current.id);
  }

  stage.addEventListener('tool-select', (event) => {
    tool = event.detail.name;
    stage.dataset.tool = tool ?? '';
    camera.setTool(tool);
    clearArea();
    cancelMarker();
    updatePanel();
  });

  reset.addEventListener('click', () => {
    const drawing = drawings[tool];
    drawing.points = [];
    drawing.pinned = false;
    drawing.closed = false;
    redraw(drawing);
    updatePanel();
  });

  pin.addEventListener('click', () => {
    drawings[tool].pinned = true;
    updatePanel();
  });

  map.on('click', (event) => {
    if (tool === 'pin') {
      cancelMarker();
      draftCenter = event.lngLat.wrap().toArray();
      draftMarker = addMarker({ name: 'New marker', color: markerColor.value, center: draftCenter });
      markerName.value = '';
      markerName.setCustomValidity('');
      updatePanel();
      markerName.focus();
      return;
    }
    const drawing = drawings[tool];
    if (!drawing || drawing.pinned || drawing.closed) return;
    const { points } = drawing;
    const first = points[0];
    const last = points.at(-1);
    const centerLng = map.getCenter().lng;
    const isNear = ([lng, lat], pixels) => map.project([nearestLongitude(lng, centerLng), lat]).dist(event.point) <= pixels;
    if (tool === 'route' && points.length >= 3 && isNear(first, 12)) {
      drawing.closed = true;
    } else {
      if (last && isNear(last, 3)) return;
      const [lng, lat] = event.lngLat.toArray();
      points.push([last ? nearestLongitude(lng, last[0]) : lng, lat]);
    }
    redraw(drawing);
    updatePanel();
  });

  byId('cancel-marker').addEventListener('click', () => {
    cancelMarker();
    updatePanel();
  });

  markerName.addEventListener('input', () => markerName.setCustomValidity(''));
  markerColor.addEventListener('input', () => draftMarker?.getElement().style.setProperty('--marker-color', markerColor.value));
  markerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!draftCenter) return;
    const name = markerName.value.trim();
    if (!name) {
      markerName.setCustomValidity('Enter a marker name.');
      markerName.reportValidity();
      return;
    }
    const marker = { name, color: markerColor.value, center: draftCenter };
    addMarker(marker);
    savedMarkers.push(marker);
    cancelMarker();
    updatePanel();
    try {
      localStorage.setItem(markerStorageKey, JSON.stringify(savedMarkers));
    } catch {
      hint.textContent = 'Browser storage is unavailable. The marker is saved for this session only.';
    }
  });

  function pointerPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return [Math.max(0, Math.min(rect.width, event.clientX - rect.left)), Math.max(0, Math.min(rect.height, event.clientY - rect.top))];
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (tool !== 'polygon' || drag || event.button !== 0) return;
    event.preventDefault();
    camera.clearInputs();
    map.stop();
    drag = { id: event.pointerId, start: pointerPoint(event) };
    canvas.setPointerCapture(event.pointerId);
  });

  function rectangle(end) {
    return { left: Math.min(drag.start[0], end[0]), top: Math.min(drag.start[1], end[1]),
      width: Math.abs(drag.start[0] - end[0]), height: Math.abs(drag.start[1] - end[1]) };
  }

  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const box = rectangle(pointerPoint(event));
    for (const [key, size] of Object.entries(box)) areaBox.style[key] = `${size}px`;
    areaBox.hidden = false;
  });

  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    const { left, top, width, height } = rectangle(pointerPoint(event));
    clearArea();
    if (width < 8 || height < 8) return;
    const center = map.unproject([left + width / 2, top + height / 2]);
    if (!Number.isFinite(center.lng) || !Number.isFinite(center.lat)) return;
    center.lat = Math.max(-85, Math.min(85, center.lat));
    camera.zoomArea(center, width, height);
  });
  canvas.addEventListener('lostpointercapture', (event) => {
    if (drag?.id === event.pointerId) clearArea();
  });
}

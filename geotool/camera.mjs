const overviewPitch = 34;
const flightPitch = 68;
const radians = Math.PI / 180;
const maxMercatorLatitude = 84.9;
const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyX', 'ShiftLeft', 'ShiftRight']);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export class MapCamera {
  constructor(map, MercatorCoordinate) {
    this.map = map;
    this.MercatorCoordinate = MercatorCoordinate;
    this.mode = 'overview';
    this.keys = new Set();
    this.velocity = { x: 0, y: 0 };
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.frame = 0;
    this.lastTime = 0;
    this.drag = null;
    this.tool = null;
    this.transitioning = false;
    this.update = this.update.bind(this);
    this.bindInputs();
  }

  get altitude() {
    return this.mode === 'flight' ? this.eye.altitude : null;
  }

  setMode(mode) {
    if (mode === this.mode) return;
    this.clearInputs();
    this.map.stop();
    const center = this.map.getCenter();
    this.mode = mode;
    this.syncGestures();
    if (mode === 'flight') {
      this.map.setCenterClampedToGround(false);
      this.animate(this.flightView(center, this.map.getZoom(), this.map.getBearing()), 650);
      return;
    }
    this.map.setCenterClampedToGround(true);
    this.animate({ center, elevation: this.ground(center), pitch: overviewPitch, bearing: 0, roll: 0 }, 650);
  }

  setTool(tool) {
    this.tool = tool;
    this.syncGestures();
  }

  syncGestures() {
    const overview = this.mode === 'overview';
    const map = this.map;
    map.dragPan[overview && this.tool !== 'polygon' ? 'enable' : 'disable']();
    map.scrollZoom[overview ? 'enable' : 'disable']();
    map.doubleClickZoom[overview && !this.tool ? 'enable' : 'disable']();
    map.touchZoomRotate[overview && this.tool !== 'polygon' ? 'enable' : 'disable']();
    map.touchZoomRotate.disableRotation();
  }

  animate(view, duration, { fly = false, done } = {}) {
    this.transitioning = true;
    this.map.once('moveend', () => {
      this.transitioning = false;
      done?.();
    });
    this.map[fly ? 'flyTo' : 'easeTo']({ ...view, duration });
  }

  goTo(center, zoom, { bearing = 0, duration = 850, fly = true, done } = {}) {
    this.clearInputs();
    this.map.stop();
    const view = this.mode === 'flight' ? this.flightView(center, zoom, bearing)
      : { center, zoom, pitch: overviewPitch, bearing, roll: 0 };
    this.animate(view, duration, { fly, done });
  }

  reset({ center, zoom }) {
    this.goTo(center, zoom, { duration: 450, fly: false });
  }

  faceNorth() {
    if (this.mode !== 'flight' || this.transitioning) return;
    this.eye.bearing = 0;
    this.renderFlight();
  }

  zoomArea(center, width, height) {
    const canvas = this.map.getCanvas();
    const scale = Math.min(canvas.clientWidth / width, canvas.clientHeight / height);
    const zoom = Math.min(this.map.getMaxZoom(), this.map.getZoom() + Math.log2(scale));
    this.goTo(center, zoom, { bearing: this.map.getBearing(), duration: 750, fly: false });
  }

  zoomBy(delta) {
    if (this.transitioning) return;
    if (this.mode === 'flight') {
      const distance = clamp(this.eye.distance * 2 ** -delta, 100, 700000);
      this.eye.altitude += (distance - this.eye.distance) * Math.cos(flightPitch * radians);
      this.eye.distance = distance;
      this.renderFlight();
    } else {
      this.clearInputs();
      const zoom = clamp(this.map.getZoom() + delta, this.map.getMinZoom(), this.map.getMaxZoom());
      this.map.easeTo({ zoom, duration: 200 });
    }
  }

  ground(point) {
    return this.map.queryTerrainElevation(point) ?? 0;
  }

  offset(point, east, north) {
    const projected = this.MercatorCoordinate.fromLngLat(point);
    const scale = projected.meterInMercatorCoordinateUnits();
    const result = new this.MercatorCoordinate(projected.x + east * scale, projected.y - north * scale).toLngLat();
    result.lat = clamp(result.lat, -maxMercatorLatitude, maxMercatorLatitude);
    return result;
  }

  flightView(center, zoom, bearing) {
    const target = this.MercatorCoordinate.fromLngLat(center);
    const focalLength = this.map.getCanvas().clientHeight * 1.5;
    const distance = clamp(focalLength / (512 * 2 ** zoom * target.meterInMercatorCoordinateUnits()), 100, 700000);
    const pitch = flightPitch * radians;
    const angle = bearing * radians;
    const back = -distance * Math.sin(pitch);
    this.eye = {
      point: this.offset(center, Math.sin(angle) * back, Math.cos(angle) * back),
      altitude: this.ground(center) + distance * Math.cos(pitch),
      bearing,
      distance,
    };
    return this.flightOptions();
  }

  renderFlight() {
    if (!this.transitioning) this.map.jumpTo(this.flightOptions());
  }

  flightOptions() {
    const eye = this.eye;
    eye.altitude = Math.max(eye.altitude, this.ground(eye.point) + 45);
    const pitch = flightPitch * radians;
    const bearing = eye.bearing * radians;
    const position = this.MercatorCoordinate.fromLngLat(eye.point, eye.altitude);
    const distance = eye.distance * position.meterInMercatorCoordinateUnits();
    const ahead = new this.MercatorCoordinate(
      position.x + Math.sin(bearing) * Math.sin(pitch) * distance,
      position.y - Math.cos(bearing) * Math.sin(pitch) * distance,
      position.z - Math.cos(pitch) * distance,
    );
    const view = this.map.calculateCameraOptionsFromTo(eye.point, eye.altitude, ahead.toLngLat(), ahead.toAltitude());
    return { ...view, pitch: flightPitch, bearing: eye.bearing, roll: 0 };
  }

  clearInputs() {
    this.keys.clear();
    this.velocity = { x: 0, y: 0 };
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastTime = 0;
    this.drag = null;
  }

  press(code) {
    if (this.transitioning || this.keys.has(code)) return;
    if (this.mode === 'overview') this.map.stop();
    this.keys.add(code);
    if (!this.frame) this.frame = requestAnimationFrame(this.update);
  }

  update(time) {
    this.frame = 0;
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.048) : 1 / 60;
    this.lastTime = time;
    const east = Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'));
    const north = Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS'));
    const length = Math.max(1, Math.hypot(east, north));
    if (this.mode === 'flight') {
      const up = Number(this.keys.has('Space')) - Number(this.keys.has('KeyX'));
      const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 3 : 1;
      const speed = clamp(this.eye.distance * 0.42, 22, 32000) * boost * dt;
      if (east || north || up) {
        const bearing = this.eye.bearing * radians;
        this.eye.point = this.offset(this.eye.point,
          (east * Math.cos(bearing) + north * Math.sin(bearing)) * speed / length,
          (north * Math.cos(bearing) - east * Math.sin(bearing)) * speed / length);
        this.eye.altitude += up * speed * 0.7;
        this.renderFlight();
      }
      if (east || north || up) this.frame = requestAnimationFrame(this.update);
    } else {
      const blend = this.reducedMotion.matches ? 1 : 1 - Math.exp(-(east || north ? 11 : 8) * dt);
      this.velocity.x += (east * 610 / length - this.velocity.x) * blend;
      this.velocity.y += (-north * 610 / length - this.velocity.y) * blend;
      if (Math.hypot(this.velocity.x, this.velocity.y) > 1) {
        this.map.panBy([this.velocity.x * dt, this.velocity.y * dt], { duration: 0 });
        this.frame = requestAnimationFrame(this.update);
      }
    }
    if (!this.frame) this.lastTime = 0;
  }

  bindInputs() {
    window.addEventListener('keydown', (event) => {
      if (!movementKeys.has(event.code) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target.closest?.('button, a, input, textarea, select, [contenteditable]')) return;
      if (this.mode === 'overview' && !event.code.startsWith('Key')) return;
      if (this.mode === 'overview' && event.code === 'KeyX') return;
      event.preventDefault();
      this.press(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.clearInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clearInputs();
    });
    const pointerArea = this.map.getCanvas();
    pointerArea.addEventListener('wheel', () => {
      if (this.mode === 'overview' && this.frame) this.clearInputs();
    }, { passive: true });
    pointerArea.addEventListener('pointerdown', (event) => {
      if (this.tool === 'polygon' || this.transitioning) return;
      if (this.mode === 'overview') {
        this.clearInputs();
        return;
      }
      if (event.button !== 0 || this.drag) return;
      this.drag = { id: event.pointerId, x: event.clientX };
      pointerArea.setPointerCapture(event.pointerId);
    });
    pointerArea.addEventListener('pointermove', (event) => {
      if (this.mode !== 'flight' || this.drag?.id !== event.pointerId) return;
      const offset = event.clientX - this.drag.x;
      this.drag.x = event.clientX;
      if (!offset) return;
      this.eye.bearing = (this.eye.bearing + offset * 0.24 + 360) % 360;
      this.renderFlight();
    });
    pointerArea.addEventListener('lostpointercapture', () => { this.drag = null; });
  }
}

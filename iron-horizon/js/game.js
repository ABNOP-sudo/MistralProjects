import * as THREE from '../vendor/three.module.js';
import {
  NATIONS, TANKS, AIRCRAFT, SHELL_TYPES, DEFAULT_UNLOCKED, CONTROL_DEFAULTS,
  getTank, getAircraft, getVehicle, shellsForTank, techNodes,
} from './data.js';
import {
  createTankModel, createAircraftModel, createSPAAModel, createCaptureMarker, createTerrainTexture,
} from './models.js';
import {
  AudioBus, RadarController, RWRController, clamp, lerp, forwardOf, flatForwardOf,
  distanceBetween, relativeBearing, angleBetweenVectors, irLockCandidate, updateGuidedMissile,
} from './systems.js';
import { AIController } from './ai.js';

const WORLD_LIMIT = 1800;
const MAX_ENTITIES = 110;
const UP = new THREE.Vector3(0, 1, 0);
const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const angleDelta = (current, target) => Math.atan2(Math.sin(target - current), Math.cos(target - current));
const approach = (current, target, amount) => current < target ? Math.min(current + amount, target) : Math.max(current - amount, target);

function quaternionFacing(direction) {
  const matrix = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), direction.clone().normalize(), UP);
  return new THREE.Quaternion().setFromRotationMatrix(matrix);
}

function makeTextSprite(text, color = '#7de2d1') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(5, 15, 20, 0.75)';
  context.fillRect(0, 0, 256, 64);
  context.fillStyle = color;
  context.font = 'bold 24px monospace';
  context.textAlign = 'center';
  context.fillText(text, 128, 40);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(12, 3, 1);
  return sprite;
}

export class Game {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ca5a4);
    this.scene.fog = new THREE.Fog(0x8ca5a4, 650, 2900);
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 5000);
    this.camera.position.set(420, 300, 420);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    $('viewport').appendChild(this.renderer.domElement);

    this.audio = new AudioBus();
    this.entities = [];
    this.effects = [];
    this.respawnQueue = [];
    this.capturePoints = [];
    this.entityId = 0;
    this.player = null;
    this.radar = null;
    this.rwr = null;
    this.battleActive = false;
    this.paused = false;
    this.battleMode = 'combined';
    this.spawnType = 'aircraft';
    this.selectedNation = 'USA';
    this.selectedVehicleId = 'p51';
    this.techNation = 'USA';
    this.keys = new Set();
    this.mouse = { dx: 0, dy: 0, down: false };
    this.lastTime = 0;
    this.uiTimer = 0;
    this.elapsed = 0;
    this.tickets = { blue: 300, red: 300 };
    this.score = 0;
    this.killFeed = [];
    this.toastTimer = null;
    this.listeningBinding = null;
    this.overlayReturn = 'main';
    this.profile = this.loadProfile();
    this.controls = this.loadControls();
    this.teamSpawns = {
      blue: new THREE.Vector3(-950, 0, 950),
      red: new THREE.Vector3(950, 0, -950),
    };

    this.buildWorld();
    this.bindInput();
    this.bindUI();
    this.renderBindings();
    this.renderTech();
    this.showMainMenu();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  loadProfile() {
    const fallback = { salvage: 1800, doctrine: 8, unlocked: [...DEFAULT_UNLOCKED] };
    try {
      const saved = JSON.parse(localStorage.getItem('ironHorizonProfile') || 'null');
      if (saved && Array.isArray(saved.unlocked)) return { ...fallback, ...saved };
    } catch { /* Local storage can be unavailable in private contexts. */ }
    return fallback;
  }

  saveProfile() {
    try { localStorage.setItem('ironHorizonProfile', JSON.stringify(this.profile)); } catch { /* Keep the in-memory profile. */ }
  }

  loadControls() {
    try { return { ...CONTROL_DEFAULTS, ...JSON.parse(localStorage.getItem('ironHorizonControls') || '{}') }; }
    catch { return { ...CONTROL_DEFAULTS }; }
  }

  saveControls() {
    try { localStorage.setItem('ironHorizonControls', JSON.stringify(this.controls)); } catch { /* Keep the in-memory mapping. */ }
  }

  isDown(action) { return this.keys.has(this.controls[action]); }
  isUnlocked(id) { return this.profile.unlocked.includes(id); }

  buildWorld() {
    const hemisphere = new THREE.HemisphereLight(0xd8eee7, 0x34402f, 2.1);
    this.scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(0xffe4b0, 2.4);
    sun.position.set(-500, 800, 300);
    this.scene.add(sun);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(4000, 4000),
      new THREE.MeshStandardMaterial({ map: createTerrainTexture(), color: 0x8a9874, roughness: 1 }),
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.05;
    this.scene.add(terrain);
    const grid = new THREE.GridHelper(4000, 80, 0x718565, 0x718565);
    grid.material.transparent = true;
    grid.material.opacity = 0.12;
    grid.position.y = 0.02;
    this.scene.add(grid);

    for (const [team, position] of Object.entries(this.teamSpawns)) {
      const runway = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 400), new THREE.MeshStandardMaterial({ color: 0x3e4847, roughness: 0.95 }));
      runway.position.copy(position);
      runway.position.y = 0.06;
      runway.rotation.y = team === 'blue' ? -Math.PI / 4 : Math.PI / 4;
      this.scene.add(runway);
      const label = makeTextSprite(team === 'blue' ? 'ALLIED AIRFIELD' : 'OPFOR AIRFIELD', team === 'blue' ? '#69a7ff' : '#ff7b62');
      label.position.copy(position).add(new THREE.Vector3(0, 12, 0));
      this.scene.add(label);
    }

    const pointData = [
      ['ALPHA', new THREE.Vector3(-360, 0, 280)],
      ['BRAVO', new THREE.Vector3(0, 0, 0)],
      ['CHARLIE', new THREE.Vector3(360, 0, -280)],
    ];
    for (const [name, position] of pointData) {
      const marker = createCaptureMarker(0xb5c7b5);
      marker.position.copy(position);
      this.scene.add(marker);
      const label = makeTextSprite(name, '#e6f0ed');
      label.position.copy(position).add(new THREE.Vector3(0, 8, 0));
      this.scene.add(label);
      this.capturePoints.push({ name, position, owner: null, progress: 0, marker, label });
    }

    const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
    const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x687064, roughness: 1 });
    const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterial, 90);
    const dummy = new THREE.Object3D();
    let seed = 42;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 90; i++) {
      const angle = random() * Math.PI * 2;
      const radius = 180 + random() * 1450;
      dummy.position.set(Math.cos(angle) * radius, 0.5 + random(), Math.sin(angle) * radius);
      dummy.scale.set(1 + random() * 3, 0.5 + random() * 2, 1 + random() * 3);
      dummy.rotation.set(random(), random() * Math.PI, random());
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    this.scene.add(rocks);
  }

  bindInput() {
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });
    this.renderer.domElement.addEventListener('contextmenu', (event) => event.preventDefault());
    this.renderer.domElement.addEventListener('mousedown', (event) => {
      if (!this.battleActive || this.paused || !this.player) return;
      this.audio.ensure();
      if (document.pointerLockElement !== this.renderer.domElement) this.renderer.domElement.requestPointerLock?.();
      if (event.button === 0) this.mouse.down = true;
    });
    window.addEventListener('mouseup', (event) => { if (event.button === 0) this.mouse.down = false; });
    window.addEventListener('mousemove', (event) => {
      if (!this.battleActive || this.paused || !this.player) return;
      if (document.pointerLockElement === this.renderer.domElement || event.buttons) {
        this.mouse.dx += event.movementX || 0;
        this.mouse.dy += event.movementY || 0;
      }
    });
  }

  bindUI() {
    document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => this.openSpawn(button.dataset.mode)));
    document.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => {
      if (button.dataset.open === 'tech') this.openTech();
      else this.openHelp();
    }));
    document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => this.closeOverlay(button.dataset.close)));
    document.querySelectorAll('[data-spawn-type]').forEach((button) => button.addEventListener('click', () => {
      this.spawnType = button.dataset.spawnType;
      document.querySelectorAll('[data-spawn-type]').forEach((item) => item.classList.toggle('active', item === button));
      const pool = this.spawnType === 'aircraft' ? AIRCRAFT : TANKS;
      this.selectedVehicleId = pool.find((item) => item.nation === this.selectedNation && this.isUnlocked(item.id))?.id || pool.find((item) => item.nation === this.selectedNation).id;
      this.renderVehicleList();
    }));
    $('nation-select').addEventListener('change', (event) => {
      this.selectedNation = event.target.value;
      this.techNation = this.selectedNation;
      const pool = this.spawnType === 'aircraft' ? AIRCRAFT : TANKS;
      this.selectedVehicleId = pool.find((item) => item.nation === this.selectedNation && this.isUnlocked(item.id))?.id || pool.find((item) => item.nation === this.selectedNation).id;
      this.renderVehicleList();
    });
    $('combined-toggle').addEventListener('change', (event) => { this.battleMode = event.target.checked ? 'combined' : this.spawnType === 'aircraft' ? 'air' : 'ground'; });
    $('deploy-button').addEventListener('click', () => this.spawnPlayer());
    $('radar-mode').addEventListener('click', () => {
      if (this.player?.radar) {
        const mode = this.player.radar.toggle();
        this.showToast(`Radar mode: ${mode.toUpperCase()}`);
      }
    });
    $('resume-button').addEventListener('click', () => this.togglePause(false));
    $('quit-button').addEventListener('click', () => this.returnToMainMenu());
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  onKeyDown(event) {
    if (this.listeningBinding) {
      event.preventDefault();
      this.controls[this.listeningBinding] = event.code;
      this.listeningBinding = null;
      this.saveControls();
      this.renderBindings();
      return;
    }
    if (event.code === 'KeyH' && !event.repeat) {
      event.preventDefault();
      if ($('help-menu').classList.contains('hidden')) this.openHelp(); else this.closeOverlay('help');
      return;
    }
    if (event.code === 'KeyP' && !event.repeat && this.battleActive) {
      event.preventDefault();
      this.togglePause();
      return;
    }
    if (!this.battleActive || this.paused || !this.player) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    this.keys.add(event.code);
    if (event.repeat) return;
    const player = this.player;
    if (event.code === this.controls.radarMode) {
      if (player.radar) this.showToast(`Radar mode: ${player.radar.toggle().toUpperCase()}`);
      else this.showToast('This vehicle has no radar.');
    } else if (event.code === this.controls.lock) {
      this.lockTarget();
    } else if (event.code === this.controls.irMissile) {
      this.launchPlayerMissile('ir');
    } else if (event.code === this.controls.radarMissile) {
      this.launchPlayerMissile('radar');
    } else if (event.code === this.controls.flares) {
      this.deployCountermeasure(player, 'flare');
    } else if (event.code === this.controls.chaff) {
      this.deployCountermeasure(player, 'chaff');
    } else if (event.code === this.controls.gear && player.kind === 'aircraft') {
      player.gearDown = !player.gearDown;
      player.gearGroups.forEach((gear) => { gear.visible = player.gearDown; });
      this.showToast(`Landing gear ${player.gearDown ? 'down' : 'up'}`);
    } else if (event.code === this.controls.airbrake && player.kind === 'aircraft') {
      player.airbrake = !player.airbrake;
      this.showToast(`Airbrakes ${player.airbrake ? 'extended' : 'retracted'}`);
    } else if (event.code === this.controls.flaps && player.kind === 'aircraft') {
      player.flaps = !player.flaps;
      this.showToast(`Flaps ${player.flaps ? 'extended' : 'retracted'}`);
    } else if (event.code === this.controls.secondary) {
      this.playerSecondary();
    } else if (event.code === this.controls.repair && player.kind !== 'aircraft') {
      this.repairPlayer();
    } else {
      const shellActions = ['shell1', 'shell2', 'shell3', 'shell4', 'shell5'];
      const shellIndex = shellActions.findIndex((action) => this.controls[action] === event.code);
      if (shellIndex >= 0 && player.kind !== 'aircraft') this.selectShell(shellIndex);
    }
  }

  showMainMenu() {
    this.hideOverlays();
    $('main-menu').classList.remove('hidden');
    $('hud').classList.add('hidden');
    this.paused = false;
  }

  hideOverlays() {
    for (const id of ['main-menu', 'spawn-menu', 'tech-menu', 'help-menu', 'pause-menu']) $(id).classList.add('hidden');
  }

  openSpawn(mode = 'combined') {
    this.battleMode = mode;
    this.overlayReturn = 'main';
    this.hideOverlays();
    $('spawn-menu').classList.remove('hidden');
    $('combined-toggle').checked = mode === 'combined';
    if (mode === 'air') this.spawnType = 'aircraft';
    if (mode === 'ground') this.spawnType = 'tank';
    document.querySelectorAll('[data-spawn-type]').forEach((button) => button.classList.toggle('active', button.dataset.spawnType === this.spawnType));
    this.renderVehicleList();
  }

  openTech() {
    this.overlayReturn = this.player ? 'pause' : 'main';
    if (this.player) this.paused = true;
    this.hideOverlays();
    $('tech-menu').classList.remove('hidden');
    this.renderTech();
  }

  openHelp() {
    this.overlayReturn = this.player ? 'pause' : 'main';
    if (this.player) this.paused = true;
    this.hideOverlays();
    $('help-menu').classList.remove('hidden');
    this.renderBindings();
  }

  closeOverlay(name) {
    $(`${name}-menu`).classList.add('hidden');
    if (name === 'spawn' && !this.player) this.showMainMenu();
    else if (this.overlayReturn === 'pause' && this.player) {
      $('pause-menu').classList.remove('hidden');
    } else if (!this.player) this.showMainMenu();
  }

  togglePause(force) {
    if (!this.battleActive || !this.player) return;
    this.paused = typeof force === 'boolean' ? force : !this.paused;
    this.keys.clear();
    this.mouse.down = false;
    this.hideOverlays();
    if (this.paused) $('pause-menu').classList.remove('hidden');
    else $('hud').classList.remove('hidden');
  }

  returnToMainMenu() {
    this.clearBattle();
    this.showMainMenu();
  }

  clearBattle() {
    for (const entity of this.entities) this.scene.remove(entity.mesh);
    for (const effect of this.effects) this.scene.remove(effect.mesh);
    this.entities = [];
    this.effects = [];
    this.respawnQueue = [];
    this.player = null;
    this.radar = null;
    this.rwr = null;
    this.battleActive = false;
    this.paused = false;
    this.keys.clear();
    this.mouse.down = false;
    for (const point of this.capturePoints) {
      point.owner = null;
      point.progress = 0;
      this.updateCaptureMarker(point);
    }
  }

  renderVehicleList() {
    const pool = this.spawnType === 'aircraft' ? AIRCRAFT : TANKS;
    const list = pool.filter((item) => item.nation === this.selectedNation);
    if (!list.some((item) => item.id === this.selectedVehicleId)) this.selectedVehicleId = list[0]?.id;
    $('vehicle-list').innerHTML = list.map((item) => {
      const unlocked = this.isUnlocked(item.id);
      const selected = item.id === this.selectedVehicleId;
      return `<button class="vehicle-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}" data-vehicle="${item.id}">
        <span class="tier">T${item.tier}</span><span class="vehicle-type">${item.kind === 'aircraft' ? item.era : 'Tracked / wheeled'}</span>
        <strong>${escapeHtml(item.name)}</strong><small>${unlocked ? escapeHtml(item.description || item.role || 'Ready for deployment') : `Locked · ${item.cost} salvage + ${item.research} doctrine`}</small>
      </button>`;
    }).join('');
    document.querySelectorAll('[data-vehicle]').forEach((button) => button.addEventListener('click', () => {
      const item = getVehicle(button.dataset.vehicle);
      if (!this.isUnlocked(item.id)) {
        this.showToast(`${item.name} is locked. Unlock it in Tech trees.`);
        return;
      }
      this.selectedVehicleId = item.id;
      this.renderVehicleList();
    }));
    const selected = getVehicle(this.selectedVehicleId);
    $('selected-description').textContent = selected ? `${selected.name} · Tier ${selected.tier} · ${selected.kind === 'aircraft' ? `${selected.role}, ${selected.era}` : `${selected.caliber} mm gun, ${selected.armor.front} mm frontal armor`}` : 'Select a vehicle.';
    $('deploy-button').disabled = !selected || !this.isUnlocked(selected.id);
  }

  renderTech() {
    $('salvage-value').textContent = this.profile.salvage;
    $('doctrine-value').textContent = this.profile.doctrine;
    $('tech-nation-tabs').innerHTML = Object.values(NATIONS).map((nation) => `<button data-tech-nation="${nation.id}" class="${nation.id === this.techNation ? 'active' : ''}">${nation.name}</button>`).join('');
    document.querySelectorAll('[data-tech-nation]').forEach((button) => button.addEventListener('click', () => {
      this.techNation = button.dataset.techNation;
      this.renderTech();
    }));
    const nodes = techNodes(this.techNation);
    $('tech-content').innerHTML = nodes.map((item) => {
      const unlocked = this.isUnlocked(item.id);
      return `<article class="tech-node ${unlocked ? 'unlocked' : ''}">
        <span class="node-type">${item.type} · Tier ${item.tier}</span><h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.description || item.role || 'Combined-arms vehicle')}</p>
        <button data-unlock="${item.id}" ${unlocked ? 'disabled' : ''}>${unlocked ? 'Unlocked' : `Unlock · ${item.cost} salvage + ${item.research} ★`}</button>
      </article>`;
    }).join('');
    document.querySelectorAll('[data-unlock]').forEach((button) => button.addEventListener('click', () => this.unlockVehicle(button.dataset.unlock)));
  }

  unlockVehicle(id) {
    const item = getVehicle(id);
    if (!item || this.isUnlocked(id)) return;
    if (this.profile.salvage < item.cost || this.profile.doctrine < item.research) {
      this.showToast(`Need ${item.cost} salvage and ${item.research} doctrine stars.`);
      return;
    }
    this.profile.salvage -= item.cost;
    this.profile.doctrine -= item.research;
    this.profile.unlocked.push(id);
    this.saveProfile();
    this.renderTech();
    this.renderVehicleList();
    this.showToast(`${item.name} added to your roster.`);
  }

  renderBindings() {
    const labels = {
      forward: 'Pitch down / drive forward', back: 'Pitch up / reverse', left: 'Roll left / steer left', right: 'Roll right / steer right',
      up: 'Rudder left', down: 'Rudder right', throttleUp: 'Throttle up', throttleDown: 'Throttle down', fire: 'Primary fire',
      secondary: 'Bombs / rockets', irMissile: 'IR missile', radarMissile: 'Radar missile', lock: 'Acquire lock', flares: 'Flares', chaff: 'Chaff',
      gear: 'Landing gear', airbrake: 'Airbrakes', flaps: 'Flaps', radarMode: 'Radar mode', repair: 'Repair / rudder right', help: 'Field manual', pause: 'Pause',
      shell1: 'Shell slot 1', shell2: 'Shell slot 2', shell3: 'Shell slot 3', shell4: 'Shell slot 4', shell5: 'Shell slot 5',
    };
    $('bindings').innerHTML = Object.entries(this.controls).map(([action, code]) => `<button class="binding-button ${this.listeningBinding === action ? 'listening' : ''}" data-binding="${action}"><span>${labels[action] || action}</span><b>${escapeHtml(code.replace('Key', '').replace('Digit', ''))}</b></button>`).join('');
    document.querySelectorAll('[data-binding]').forEach((button) => button.addEventListener('click', () => {
      this.listeningBinding = button.dataset.binding;
      this.renderBindings();
      this.showToast('Press a key for this binding.');
    }));
  }

  showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
  }

  spawnPlayer() {
    const spec = getVehicle(this.selectedVehicleId);
    if (!spec || !this.isUnlocked(spec.id)) return;
    this.audio.ensure();
    this.clearBattle();
    this.battleActive = true;
    this.paused = false;
    this.battleMode = $('combined-toggle').checked ? 'combined' : this.spawnType === 'aircraft' ? 'air' : 'ground';
    this.tickets = { blue: 300, red: 300 };
    this.score = 0;
    this.elapsed = 0;
    this.killFeed = [];
    this.spawnTeam('blue', this.selectedNation);
    const enemyNation = this.selectedNation === 'USA' ? 'Germany' : this.selectedNation === 'Germany' ? 'USSR' : 'Germany';
    this.spawnTeam('red', enemyNation);
    const base = this.teamSpawns.blue.clone();
    const direction = new THREE.Vector3(0, 0, 0).sub(base).normalize();
    if (spec.kind === 'aircraft') {
      base.y = 190;
      direction.y = 0.03;
    }
    this.player = this.createEntity(spec, 'blue', this.selectedNation, base, true, direction);
    this.radar = this.player.radar;
    this.rwr = this.player.rwr;
    this.hideOverlays();
    $('hud').classList.remove('hidden');
    this.updateHUD(true);
    this.showToast(`${spec.name} deployed. Click the viewport to capture the mouse.`);
    this.renderer.domElement.requestPointerLock?.();
  }

  spawnTeam(team, nation) {
    const base = this.teamSpawns[team];
    const direction = new THREE.Vector3(0, 0, 0).sub(base).normalize();
    const otherNations = Object.keys(NATIONS).filter((item) => item !== nation);
    const randomNation = () => Math.random() < 0.72 ? nation : otherNations[Math.floor(Math.random() * otherNations.length)];
    const tankCount = this.battleMode === 'air' ? 0 : 4;
    const aircraftCount = this.battleMode === 'ground' ? 0 : this.battleMode === 'combined' ? 2 : 4;
    for (let i = 0; i < tankCount; i++) {
      const spec = TANKS[Math.floor(Math.random() * TANKS.length)];
      const position = base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 100, 0, (Math.random() - 0.5) * 100));
      this.createEntity(spec, team, randomNation(), position, false, direction);
    }
    for (let i = 0; i < aircraftCount; i++) {
      const pool = AIRCRAFT.filter((item) => item.nation === nation);
      const spec = pool[Math.floor(Math.random() * pool.length)] || AIRCRAFT[0];
      const position = base.clone().add(new THREE.Vector3((Math.random() - 0.5) * 160, 170 + Math.random() * 100, (Math.random() - 0.5) * 160));
      this.createEntity(spec, team, nation, position, false, direction);
    }
    if (this.battleMode !== 'air') {
      const position = base.clone().add(new THREE.Vector3(team === 'blue' ? 45 : -45, 0, 0));
      this.createEntity({ id: `spaa-${team}`, name: 'Sentinel SPAA', kind: 'spaa', nation, tier: 5, health: 650, speed: 10, caliber: 35, reload: 0.3, armor: { front: 25, side: 15, rear: 15, turret: 15 }, features: [] }, team, nation, position, false, direction, 'spaa');
    }
  }

  createEntity(spec, team, nation, position, isPlayer = false, direction = new THREE.Vector3(0, 0, -1), forcedKind = null) {
    if (this.entities.length >= MAX_ENTITIES) return null;
    const kind = forcedKind || spec.kind;
    let mesh;
    if (kind === 'tank') mesh = createTankModel(spec, team);
    else if (kind === 'aircraft') mesh = createAircraftModel(spec, team);
    else mesh = createSPAAModel(nation, team);
    mesh.position.copy(position);
    if (kind === 'aircraft') mesh.quaternion.copy(quaternionFacing(direction));
    else mesh.rotation.y = Math.atan2(-direction.x, -direction.z);
    this.scene.add(mesh);
    const entity = {
      id: ++this.entityId, kind, spec, nation, team, mesh, isPlayer, alive: true,
      health: spec.health || 700, maxHealth: spec.health || 700,
      velocity: new THREE.Vector3(), throttle: kind === 'aircraft' ? 0.8 : 0,
      steer: 0, turretAngle: 0, turretYaw: 0, gunElevation: 0, hullPitch: 0,
      stabilized: (spec.features || []).some((feature) => feature.includes('stabilized')) || spec.tier >= 8,
      reloadTimer: 0, gunTimer: 0, secondaryTimer: 0, missileTimer: 0,
      selectedShell: spec.shell || 'AP', shells: shellsForTank(spec),
      irAmmo: spec.irMissiles || 0, radarAmmo: spec.radarMissiles || 0,
      bombs: spec.bombs || 0, rockets: spec.rockets || 0,
      flares: kind === 'aircraft' ? 6 : 0, chaff: kind === 'aircraft' ? 6 : 0,
      gearDown: false, airbrake: false, flaps: false, gLoad: 0,
      repairKits: kind === 'tank' ? 2 : 0, repairTimer: 0, lastDamage: 99,
      modules: { engine: 100, tracks: 100, turret: 100, gun: 100, crew: 100, ammoRack: 100, optics: 100 },
      radar: null, rwr: null, radarTarget: null, radarLocked: false,
      irTarget: null, irLockProgress: 0, irLocked: false, lockToneTimer: 0,
      ai: null, respawnTimer: 0,
    };
    if (kind === 'aircraft') {
      entity.velocity.copy(forwardOf(mesh).multiplyScalar((spec.speed || 180) * 0.72));
      entity.gearGroups = mesh.userData.gears || [];
      entity.propellers = mesh.userData.propellers || [];
      if (spec.radarRange) {
        entity.radar = new RadarController(entity);
        this.attachRadarCone(entity);
      }
      entity.rwr = new RWRController(entity);
    }
    if (!isPlayer && kind !== 'missile') entity.ai = new AIController(entity, this, spec.role === 'attacker' || spec.role === 'strike' || spec.role === 'bomber' ? 'cas' : 'auto');
    this.entities.push(entity);
    return entity;
  }

  animate(time) {
    requestAnimationFrame(this.animate);
    const dt = this.lastTime ? Math.min(0.05, (time - this.lastTime) / 1000) : 0.016;
    this.lastTime = time;
    if (this.battleActive && !this.paused) this.update(dt);
    else this.updateMenuCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  updateMenuCamera(dt) {
    const time = performance.now() * 0.00005;
    this.camera.position.set(Math.cos(time) * 520, 310, Math.sin(time) * 520);
    this.camera.lookAt(0, 0, 0);
  }

  update(dt) {
    this.elapsed += dt;
    const snapshot = this.entities.slice();
    for (const entity of snapshot) {
      if (!entity.alive) continue;
      entity.reloadTimer = Math.max(0, entity.reloadTimer - dt);
      entity.gunTimer = Math.max(0, entity.gunTimer - dt);
      entity.secondaryTimer = Math.max(0, entity.secondaryTimer - dt);
      entity.missileTimer = Math.max(0, entity.missileTimer - dt);
      entity.repairTimer = Math.max(0, entity.repairTimer - dt);
      entity.lastDamage += dt;
      if (entity.isPlayer) this.updatePlayer(entity, dt);
      else if (entity.ai) {
        entity.ai.update(dt);
        if (entity.kind === 'aircraft') this.integrateAICraft(entity, dt);
        else this.updateGroundCommon(entity, dt);
      }
      if (entity.kind === 'aircraft') {
        entity.radar?.update(this, dt);
        if (entity.isPlayer) entity.rwr?.update(this, dt);
        this.updateAircraftVisuals(entity, dt);
        this.updateIRLock(entity, dt);
        this.aiCountermeasures(entity, dt);
      }
    }
    this.updateProjectiles(dt);
    this.updateEffects(dt);
    this.updateCapturePoints(dt);
    this.updateRespawns(dt);
    this.uiTimer -= dt;
    if (this.uiTimer <= 0) {
      this.uiTimer = 0.1;
      this.updateHUD();
    }
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    if (this.tickets.blue <= 0 || this.tickets.red <= 0) this.endBattle();
  }

  updatePlayer(entity, dt) {
    if (entity.kind === 'aircraft') this.updatePlayerAircraft(entity, dt);
    else this.updatePlayerGround(entity, dt);
    this.updateCamera(entity, dt);
  }

  updatePlayerAircraft(entity, dt) {
    const pitch = (this.isDown('back') ? 1 : 0) - (this.isDown('forward') ? 1 : 0) + clamp(this.mouse.dy * 0.0025, -0.8, 0.8);
    const roll = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0) + clamp(this.mouse.dx * 0.002, -0.8, 0.8);
    const yaw = (this.isDown('up') ? 1 : 0) - (this.isDown('down') ? 1 : 0);
    if (this.isDown('throttleUp')) entity.throttle = clamp(entity.throttle + dt * 0.65, 0, 1);
    if (this.isDown('throttleDown')) entity.throttle = clamp(entity.throttle - dt * 0.65, 0, 1);
    const turn = entity.spec.turn || 1.2;
    const pitchQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch * turn * dt);
    const rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll * turn * dt * 1.25);
    const yawQ = new THREE.Quaternion().setFromAxisAngle(UP, yaw * turn * dt * 0.55);
    entity.mesh.quaternion.multiply(pitchQ).multiply(rollQ).multiply(yawQ).normalize();
    const damagedEngine = entity.modules.engine < 30 ? 0.65 : 1;
    const targetSpeed = entity.spec.speed * (0.32 + entity.throttle * 0.68) * damagedEngine * (entity.airbrake ? 0.58 : 1) * (entity.flaps ? 0.86 : 1) * (entity.gearDown ? 0.94 : 1);
    const currentSpeed = entity.velocity.length();
    const speed = lerp(currentSpeed, targetSpeed, 1 - Math.exp(-dt * 1.8));
    const forward = forwardOf(entity.mesh);
    const lift = clamp(speed / (entity.spec.speed * 0.42), 0, 1);
    entity.velocity.copy(forward.multiplyScalar(speed));
    entity.velocity.y -= (1 - lift) * 9.8 * dt;
    entity.gLoad = lerp(entity.gLoad, Math.abs(pitch) * turn * 4 + Math.abs(roll) * 0.5, dt * 3);
    entity.mesh.position.addScaledVector(entity.velocity, dt);
    entity.mesh.position.x = clamp(entity.mesh.position.x, -WORLD_LIMIT, WORLD_LIMIT);
    entity.mesh.position.z = clamp(entity.mesh.position.z, -WORLD_LIMIT, WORLD_LIMIT);
    if (entity.mesh.position.y < 3) {
      entity.mesh.position.y = 3;
      this.damageEntity(entity, 9999, null, 'crash');
      return;
    }
    if (this.mouse.down || this.isDown('fire')) this.fireGuns(entity);
  }

  integrateAICraft(entity, dt) {
    entity.mesh.position.addScaledVector(entity.velocity, dt);
    entity.mesh.position.x = clamp(entity.mesh.position.x, -WORLD_LIMIT, WORLD_LIMIT);
    entity.mesh.position.z = clamp(entity.mesh.position.z, -WORLD_LIMIT, WORLD_LIMIT);
    if (entity.mesh.position.y < 4) this.damageEntity(entity, 9999, null, 'crash');
  }

  attachRadarCone(entity) {
    const radius = 520;
    const halfAngle = THREE.MathUtils.degToRad(50);
    const segments = 24;
    const vertices = [0, 0, 0];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
      const angle = -halfAngle + (i / segments) * halfAngle * 2;
      vertices.push(Math.sin(angle) * radius, 0, -Math.cos(angle) * radius);
      if (i < segments) indices.push(0, i + 1, i + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    const cone = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: entity.team === 'blue' ? 0x69a7ff : 0xff7b62, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }));
    cone.position.y = -2;
    cone.visible = entity.isPlayer;
    entity.mesh.add(cone);
    entity.radarConeMesh = cone;
  }

  updateAircraftVisuals(entity, dt) {
    entity.propellers?.forEach((propeller) => { propeller.rotation.z += dt * 45; });
    entity.gearGroups?.forEach((gear) => { gear.visible = entity.gearDown; });
    if (entity.radarConeMesh) {
      entity.radarConeMesh.visible = entity.isPlayer;
      entity.radarConeMesh.scale.x = entity.radar?.mode === 'track' ? 0.42 : 1;
    }
  }

  updatePlayerGround(entity, dt) {
    const throttle = (this.isDown('forward') ? 1 : 0) - (this.isDown('back') ? 1 : 0);
    const steer = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    entity.throttle = throttle;
    entity.steer = steer;
    entity.turretAngle -= this.mouse.dx * 0.003;
    entity.gunElevation = clamp(entity.gunElevation - this.mouse.dy * 0.002, entity.spec.gunElevation[0] * Math.PI / 180, entity.spec.gunElevation[1] * Math.PI / 180);
    this.updateGroundCommon(entity, dt);
    if (this.mouse.down || this.isDown('fire')) this.fireTankShell(entity);
  }

  updateGroundCommon(entity, dt) {
    const engineFactor = entity.modules.engine < 30 ? 0.45 : 1;
    const trackFactor = entity.modules.tracks < 30 ? 0.5 : 1;
    const aiSpeedFactor = entity.ai && !entity.isPlayer ? 1.5 : 1;
    const maxSpeed = (entity.spec.speed || 10) * engineFactor * trackFactor * aiSpeedFactor;
    const targetSpeed = entity.throttle >= 0 ? entity.throttle * maxSpeed : entity.throttle * (entity.spec.reverseSpeed || 4);
    const previousSpeed = entity.currentSpeed || 0;
    entity.currentSpeed = lerp(previousSpeed, targetSpeed, 1 - Math.exp(-dt * 3));
    const acceleration = (entity.currentSpeed - previousSpeed) / Math.max(dt, 0.001);
    entity.hullPitch = lerp(entity.hullPitch, clamp(-acceleration * 0.004, -0.045, 0.045), dt * 4);
    entity.mesh.rotation.x = entity.hullPitch;
    const turnRate = (entity.modules.tracks < 30 ? 0.35 : 1) * (0.35 + Math.min(1, Math.abs(entity.currentSpeed || 0) / 5) * 0.65);
    entity.mesh.rotation.y += (entity.steer || 0) * dt * turnRate;
    const forward = flatForwardOf(entity.mesh);
    entity.velocity.copy(forward.multiplyScalar(entity.currentSpeed || 0));
    entity.mesh.position.addScaledVector(entity.velocity, dt);
    entity.mesh.position.x = clamp(entity.mesh.position.x, -WORLD_LIMIT, WORLD_LIMIT);
    entity.mesh.position.z = clamp(entity.mesh.position.z, -WORLD_LIMIT, WORLD_LIMIT);
    entity.mesh.position.y = 0;
    const turrets = entity.mesh.userData.turrets || [];
    if (entity.ai && !entity.isPlayer) {
      const traverse = THREE.MathUtils.degToRad(entity.spec.turretTraverse || 25) * (entity.modules.turret < 30 ? 0.4 : 1);
      entity.turretAngle += clamp(entity.turretYaw || 0, -1, 1) * traverse * dt;
      entity.gunElevation = approach(entity.gunElevation, entity.gunElevationTarget || entity.gunElevation, dt * 0.5);
    }
    const elevation = clamp(entity.gunElevation, (entity.spec.gunElevation?.[0] || -10) * Math.PI / 180, (entity.spec.gunElevation?.[1] || 18) * Math.PI / 180);
    for (const turret of turrets) {
      turret.rotation.y = entity.turretAngle;
      if (turret.userData.gun) turret.userData.gun.rotation.x = elevation - (entity.stabilized ? entity.hullPitch : 0);
    }
  }

  updateCamera(entity, dt) {
    if (entity.kind === 'aircraft') {
      const forward = forwardOf(entity.mesh);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(entity.mesh.quaternion);
      const desired = entity.mesh.position.clone().addScaledVector(forward, -19).addScaledVector(up, 6);
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 6));
      this.camera.up.copy(up);
      this.camera.lookAt(entity.mesh.position.clone().addScaledVector(forward, 35).addScaledVector(up, 2));
    } else {
      const forward = flatForwardOf(entity.mesh);
      const desired = entity.mesh.position.clone().addScaledVector(forward, -13).add(new THREE.Vector3(0, 6, 0));
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 7));
      this.camera.up.copy(UP);
      this.camera.lookAt(entity.mesh.position.clone().addScaledVector(forward, 15).add(new THREE.Vector3(0, 2, 0)));
    }
    this.camera.position.y = Math.max(2, this.camera.position.y);
  }

  updateIRLock(entity, dt) {
    if (!entity.isPlayer || !entity.spec.irMissiles) return;
    if (!entity.irTarget || !irLockCandidate(this, entity, entity.irTarget)) {
      entity.irTarget = null;
      entity.irLockProgress = 0;
      entity.irLocked = false;
      return;
    }
    entity.irLockProgress = clamp(entity.irLockProgress + dt * 0.8, 0, 1);
    entity.lockToneTimer -= dt;
    if (entity.lockToneTimer <= 0 && !entity.irLocked) {
      this.audio.lock();
      entity.lockToneTimer = 0.42;
    }
    if (entity.irLockProgress >= 1 && !entity.irLocked) {
      entity.irLocked = true;
      this.audio.lock();
    }
  }

  lockTarget() {
    const player = this.player;
    if (!player) return;
    if (player.kind !== 'aircraft') {
      const target = this.entities.filter((other) => other.alive && other.team !== player.team && other.kind === 'aircraft' && distanceBetween(player, other) < 3200).sort((a, b) => distanceBetween(player, a) - distanceBetween(player, b))[0] || null;
      if (player.markMarker) player.markMarker.removeFromParent();
      player.markedTarget = target;
      player.markMarker = null;
      if (target) {
        player.markMarker = makeTextSprite('MARKED', '#ff9c68');
        player.markMarker.position.set(0, 7, 0);
        target.mesh.add(player.markMarker);
        this.showToast(`Ground spotter marked ${target.spec.name}. SPAA can engage.`);
      } else this.showToast('No aircraft inside the ground spotter range.');
      return;
    }
    if (player.radar) player.radar.lockNearest(this);
    const forward = forwardOf(player.mesh);
    const candidates = this.entities.filter((other) => other.alive && other.team !== player.team && !['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(other.kind) && distanceBetween(player, other) < 7000 && angleBetweenVectors(forward, other.mesh.position.clone().sub(player.mesh.position)) < THREE.MathUtils.degToRad(38));
    candidates.sort((a, b) => distanceBetween(player, a) - distanceBetween(player, b));
    player.irTarget = candidates[0] || null;
    player.irLockProgress = 0;
    player.irLocked = false;
    if (player.irTarget) this.showToast(`Seeker searching: ${player.irTarget.spec.name}`);
    else this.showToast('No target inside seeker or radar cone.');
  }

  launchPlayerMissile(type) {
    const player = this.player;
    if (!player || player.kind !== 'aircraft') return;
    const target = type === 'ir' ? player.irTarget : player.radar?.target;
    if (type === 'ir' && (!player.irLocked || !irLockCandidate(this, player, target))) {
      this.showToast('IR seeker has not completed a valid lock.');
      return;
    }
    if (type === 'radar' && (!player.radar?.target || player.radar.target !== target)) {
      this.showToast('Radar track required for radar missile launch.');
      return;
    }
    this.launchMissile(player, target, type);
  }

  playerSecondary() {
    const player = this.player;
    if (!player || player.kind !== 'aircraft') return;
    const target = this.nearestEnemy(player, 1800, true);
    if (player.bombs > 0 && (player.spec.role === 'bomber' || player.spec.role === 'attacker' || player.spec.role === 'strike')) this.dropBomb(player, target);
    else if (player.rockets > 0) this.launchRocket(player, target);
    else this.showToast('No bombs or rockets remaining.');
  }

  selectShell(index) {
    const player = this.player;
    if (!player || player.kind === 'aircraft') return;
    const shell = player.shells[index];
    if (shell) {
      player.selectedShell = shell;
      this.showToast(`Selected ${SHELL_TYPES[shell].name} shell.`);
    }
  }

  repairPlayer() {
    const player = this.player;
    if (!player || player.kind === 'aircraft' || player.repairKits <= 0 || player.repairTimer > 0 || player.lastDamage < 5) return;
    player.repairKits--;
    player.repairTimer = 18;
    player.health = Math.min(player.maxHealth, player.health + player.maxHealth * 0.22);
    for (const module of Object.keys(player.modules)) player.modules[module] = Math.min(100, player.modules[module] + 35);
    this.showToast('Field repair applied. Modules partially restored.');
  }

  nearestEnemy(entity, maxRange = Infinity, groundOnly = false) {
    return this.entities.filter((other) => other.alive && other.team !== entity.team && !['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(other.kind) && distanceBetween(entity, other) <= maxRange && (!groundOnly || ['tank', 'spaa'].includes(other.kind))).sort((a, b) => distanceBetween(entity, a) - distanceBetween(entity, b))[0] || null;
  }

  // Weapon creation and ballistics.
  fireGuns(entity, direction = null) {
    if (!entity.alive || entity.gunTimer > 0) return;
    entity.gunTimer = entity.spec.guns > 2 ? 0.075 : 0.14;
    const forward = direction ? direction.clone().normalize() : forwardOf(entity.mesh);
    const origin = entity.mesh.position.clone().addScaledVector(forward, entity.kind === 'aircraft' ? 4 : 2);
    const spread = entity.kind === 'aircraft' ? 0.008 : 0.025;
    forward.x += (Math.random() - 0.5) * spread;
    forward.y += (Math.random() - 0.5) * spread;
    forward.z += (Math.random() - 0.5) * spread;
    forward.normalize();
    this.spawnProjectile('bullet', entity, origin, forward.multiplyScalar(entity.kind === 'aircraft' ? 780 : 520).add(entity.velocity.clone().multiplyScalar(0.15)), entity.kind === 'aircraft' ? 16 : 24, 2.4);
    if (entity.isPlayer || entity.mesh.position.distanceTo(this.camera.position) < 250) this.audio.gun();
  }

  fireTankShell(entity, target = null) {
    if (!entity.alive || entity.reloadTimer > 0) return;
    if ((entity.spec.caliber || 75) <= 40) {
      if (entity.gunTimer <= 0) {
        const direction = this.tankAimDirection(entity);
        this.fireGuns(entity, direction);
        entity.gunTimer = 0.12;
      }
      entity.reloadTimer = entity.spec.reload || 0.3;
      return;
    }
    entity.reloadTimer = (entity.spec.reload || 7) * (entity.modules.gun < 30 || entity.modules.crew < 30 ? 1.45 : 1);
    const direction = this.tankAimDirection(entity);
    if (target) {
      const toTarget = target.mesh.position.clone().sub(entity.mesh.position).normalize();
      direction.lerp(toTarget, 0.32).normalize();
    }
    const origin = entity.mesh.position.clone().addScaledVector(direction, 3.5).add(new THREE.Vector3(0, 2.2, 0));
    const speed = 520 + (entity.spec.caliber || 75) * 2.2;
    const shell = this.spawnProjectile('shell', entity, origin, direction.multiplyScalar(speed).add(entity.velocity), 90 + (entity.spec.caliber || 75) * 2.2, 5);
    if (shell) {
      shell.shellType = entity.selectedShell || entity.spec.shell || 'AP';
      shell.penetration = entity.spec.penetration || 100;
      shell.penetrationFar = entity.spec.penetrationFar || shell.penetration * 0.7;
      shell.traveled = 0;
    }
    this.spawnTrail(origin, 0xffd28a, 0.18);
    if (entity.isPlayer || entity.mesh.position.distanceTo(this.camera.position) < 350) this.audio.cannon();
  }

  tankAimDirection(entity) {
    const turret = entity.mesh.userData.turrets?.[0];
    const gun = turret?.userData.gun;
    if (!gun) return forwardOf(entity.mesh);
    const quaternion = gun.getWorldQuaternion(new THREE.Quaternion());
    return new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion).normalize();
  }

  fireSPAA(entity, target) {
    if (!target?.alive || entity.gunTimer > 0) return;
    entity.gunTimer = 0.16;
    const origin = entity.mesh.position.clone().add(new THREE.Vector3(0, 2.5, 0));
    const lead = target.velocity ? target.velocity.clone().multiplyScalar(0.5) : new THREE.Vector3();
    const direction = target.mesh.position.clone().add(lead).sub(origin).normalize();
    for (let i = 0; i < 3; i++) {
      const spread = direction.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.035, (Math.random() - 0.5) * 0.035, (Math.random() - 0.5) * 0.035)).normalize();
      const bullet = this.spawnProjectile('bullet', entity, origin, spread.multiplyScalar(650), 28, 3);
      if (bullet) bullet.flak = true;
    }
    if (entity.mesh.position.distanceTo(this.camera.position) < 400) this.audio.gun();
  }

  dropBomb(entity, target = null) {
    if (!entity.alive || entity.bombs <= 0 || entity.secondaryTimer > 0) return;
    entity.bombs--;
    entity.secondaryTimer = 0.45;
    const direction = forwardOf(entity.mesh);
    const origin = entity.mesh.position.clone().add(new THREE.Vector3(0, -2, 0));
    const velocity = entity.velocity.clone().addScaledVector(direction, -20);
    if (target) velocity.lerp(target.mesh.position.clone().sub(origin).normalize().multiplyScalar(150), 0.15);
    const bomb = this.spawnProjectile('bomb', entity, origin, velocity, 380, 18);
    if (bomb) bomb.blastRadius = 48;
    if (entity.isPlayer) this.showToast(`Bomb away · ${entity.bombs} remaining`);
  }

  launchRocket(entity, target = null) {
    if (!entity.alive || entity.rockets <= 0 || entity.secondaryTimer > 0) return;
    entity.rockets--;
    entity.secondaryTimer = 0.22;
    const direction = target ? target.mesh.position.clone().sub(entity.mesh.position).normalize() : forwardOf(entity.mesh);
    const origin = entity.mesh.position.clone().addScaledVector(direction, 2).add(new THREE.Vector3(0, -1, 0));
    const rocket = this.spawnProjectile('rocket', entity, origin, direction.multiplyScalar(190).add(entity.velocity), 190, 10);
    if (rocket) rocket.blastRadius = 22;
    if (entity.isPlayer) this.showToast(`Rocket away · ${entity.rockets} remaining`);
  }

  launchMissile(owner, target, type = 'ir') {
    if (!owner?.alive || !target?.alive || target.team === owner.team || owner.missileTimer > 0) return false;
    const ammo = type === 'ir' ? owner.irAmmo : owner.radarAmmo;
    if (ammo <= 0) {
      if (owner.isPlayer) this.showToast(`No ${type.toUpperCase()} missiles remaining.`);
      return false;
    }
    if (type === 'ir' && !irLockCandidate(this, owner, target)) return false;
    if (type === 'radar' && owner.radar?.target !== target) return false;
    if (type === 'ir') owner.irAmmo--;
    else owner.radarAmmo--;
    owner.missileTimer = 1.2;
    const direction = forwardOf(owner.mesh);
    const origin = owner.mesh.position.clone().addScaledVector(direction, 4).add(new THREE.Vector3(0, -1, 0));
    const missile = this.spawnProjectile('missile', owner, origin, direction.multiplyScalar(120).add(owner.velocity), type === 'ir' ? 390 : 430, 20);
    if (!missile) return false;
    missile.guidance = type;
    missile.guided = true;
    missile.target = target;
    missile.turnRate = type === 'ir' ? 2.1 : 1.25;
    missile.seekerLost = 0;
    missile.damage = type === 'ir' ? 360 : 470;
    missile.blastRadius = type === 'ir' ? 18 : 24;
    missile.trailTimer = 0;
    this.audio.warning();
    if (owner.isPlayer) this.showToast(`${type.toUpperCase()} missile launched`);
    return true;
  }

  deployCountermeasure(entity, type) {
    if (!entity?.alive || entity.kind !== 'aircraft') return;
    const key = type === 'flare' ? 'flares' : 'chaff';
    if (entity[key] <= 0) {
      if (entity.isPlayer) this.showToast(`No ${type}s remaining.`);
      return;
    }
    entity[key] -= 1;
    for (let i = 0; i < 4; i++) {
      const velocity = entity.velocity.clone().multiplyScalar(0.7).add(new THREE.Vector3((Math.random() - 0.5) * 45, (Math.random() - 0.5) * 25, (Math.random() - 0.5) * 45));
      const countermeasure = this.spawnProjectile(type, entity, entity.mesh.position.clone(), velocity, 0, 5);
      if (countermeasure) countermeasure.decoy = true;
    }
    if (entity.isPlayer) this.showToast(`${type === 'flare' ? 'Flares' : 'Chaff'} deployed · ${entity[key]} salvos left`);
  }

  aiCountermeasures(entity, dt) {
    if (!entity.ai || entity.isPlayer) return;
    const incoming = this.entities.some((other) => other.alive && other.kind === 'missile' && other.target === entity);
    if (incoming && Math.random() < dt * 0.7) this.deployCountermeasure(entity, Math.random() < 0.7 ? 'flare' : 'chaff');
  }

  spawnProjectile(kind, owner, position, velocity, damage, life) {
    if (this.entities.length >= MAX_ENTITIES) return null;
    let mesh;
    if (kind === 'bullet') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), new THREE.MeshBasicMaterial({ color: owner.team === 'blue' ? 0x9fe8ff : 0xffb08a }));
    else if (kind === 'flare') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe28a }));
    else if (kind === 'chaff') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 5, 4), new THREE.MeshBasicMaterial({ color: 0xc4d1d1 }));
    else {
      mesh = new THREE.Group();
      const length = kind === 'missile' ? 2.8 : kind === 'rocket' ? 1.8 : kind === 'bomb' ? 2.2 : 0.8;
      const radius = kind === 'bomb' ? 0.32 : kind === 'shell' ? 0.12 : 0.16;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8), new THREE.MeshStandardMaterial({ color: kind === 'missile' ? 0x59636a : 0x343d3d, metalness: 0.5 }));
      body.rotation.x = Math.PI / 2;
      mesh.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(radius, radius * 2.5, 8), new THREE.MeshStandardMaterial({ color: 0x59636a }));
      nose.rotation.x = -Math.PI / 2;
      nose.position.z = -length / 2 - radius;
      mesh.add(nose);
    }
    mesh.position.copy(position);
    if (kind !== 'bullet' && kind !== 'flare' && kind !== 'chaff') mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), velocity.clone().normalize());
    this.scene.add(mesh);
    const projectile = {
      id: ++this.entityId, kind, spec: { name: kind }, owner, team: owner.team, mesh, alive: true,
      velocity: velocity.clone(), damage, life, maxLife: life, guided: false, guidance: null,
      target: null, blastRadius: kind === 'bomb' ? 45 : kind === 'rocket' ? 22 : 8,
      armTime: kind === 'missile' ? 0.35 : 0, trailTimer: 0, traveled: 0,
    };
    this.entities.push(projectile);
    return projectile;
  }

  updateProjectiles(dt) {
    const snapshot = this.entities.slice();
    for (const projectile of snapshot) {
      if (!projectile.alive || !['bullet', 'shell', 'bomb', 'rocket', 'missile', 'flare', 'chaff'].includes(projectile.kind)) continue;
      if (projectile.kind === 'missile') {
        updateGuidedMissile(this, projectile, dt);
        continue;
      }
      projectile.life -= dt;
      if (projectile.life <= 0) {
        this.removeEntity(projectile);
        continue;
      }
      if (projectile.kind === 'bullet' || projectile.kind === 'shell') {
        projectile.velocity.y -= 9.8 * (projectile.kind === 'shell' ? 0.22 : 0.04) * dt;
        projectile.traveled = (projectile.traveled || 0) + projectile.velocity.length() * dt;
      } else if (projectile.kind === 'bomb') {
        projectile.velocity.y -= 9.8 * dt;
      } else if (projectile.kind === 'rocket') {
        projectile.velocity.addScaledVector(forwardOf(projectile.mesh), 95 * dt);
        projectile.velocity.y -= 2.5 * dt;
      } else {
        projectile.velocity.multiplyScalar(1 - dt * 0.35);
        projectile.velocity.y -= 5 * dt;
      }
      projectile.previousPosition = projectile.mesh.position.clone();
      projectile.mesh.position.addScaledVector(projectile.velocity, dt);
      if (!['flare', 'chaff'].includes(projectile.kind)) projectile.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), projectile.velocity.clone().normalize());
      if (projectile.kind === 'flare' || projectile.kind === 'chaff') continue;
      if (projectile.mesh.position.y <= 0.15) {
        if (projectile.kind === 'bomb' || projectile.kind === 'rocket') this.explodeAt(projectile.mesh.position, projectile.damage, projectile.team, projectile.owner, projectile.blastRadius);
        this.removeEntity(projectile);
        continue;
      }
      const target = this.projectileHitsTarget(projectile);
      if (target) this.handleProjectileHit(projectile, target);
    }
  }

  projectileHitsTarget(projectile) {
    for (const other of this.entities) {
      if (!other.alive || other === projectile.owner || other.team === projectile.team || ['bullet', 'shell', 'bomb', 'rocket', 'missile', 'flare', 'chaff'].includes(other.kind)) continue;
      const radius = other.kind === 'aircraft' ? 4.5 : other.kind === 'tank' ? 3.2 : 2.8;
      const start = projectile.previousPosition || projectile.mesh.position;
      const segment = projectile.mesh.position.clone().sub(start);
      const segmentLength = segment.lengthSq();
      const t = segmentLength > 0 ? clamp(other.mesh.position.clone().sub(start).dot(segment) / segmentLength, 0, 1) : 0;
      const closest = start.clone().addScaledVector(segment, t);
      if (closest.distanceToSquared(other.mesh.position) < radius * radius) return other;
    }
    return null;
  }

  handleProjectileHit(projectile, target) {
    if (projectile.kind === 'bomb' || projectile.kind === 'rocket') {
      this.explodeAt(projectile.mesh.position, projectile.damage, projectile.team, projectile.owner, projectile.blastRadius);
    } else if (projectile.kind === 'shell' && (target.kind === 'tank' || target.kind === 'spaa')) {
      this.hitArmor(target, projectile);
    } else {
      this.damageEntity(target, projectile.damage * (projectile.flak ? 0.7 : 1), projectile.owner, projectile.kind);
      this.spawnTrail(projectile.mesh.position, 0xffc27a, 0.15);
    }
    this.removeEntity(projectile);
  }

  detonateMissile(missile) {
    if (!missile.alive) return;
    this.explodeAt(missile.mesh.position, missile.damage, missile.team, missile.owner, missile.blastRadius || 20);
    this.removeEntity(missile);
  }

  hitArmor(target, shell) {
    const shellType = SHELL_TYPES[shell.shellType] || SHELL_TYPES.AP;
    const impactDirection = shell.velocity.clone().normalize().negate();
    const targetForward = forwardOf(target.mesh);
    const angle = angleBetweenVectors(impactDirection, targetForward);
    const front = angle < Math.PI / 4;
    const rear = angle > Math.PI * 0.75;
    const baseArmor = target.kind === 'spaa' ? 25 : front ? target.spec.armor.front : rear ? target.spec.armor.rear : target.spec.armor.side;
    const incidence = Math.max(0.18, Math.abs(Math.cos(angle)));
    const effectiveArmor = baseArmor / incidence;
    const distanceFactor = clamp(1 - (shell.traveled || 0) / 5000, 0.55, 1);
    const penetration = (shell.penetration || 100) * distanceFactor * shellType.penetration * (shell.shellType === 'HEAT' ? 1.2 : 1);
    const ricochetChance = angle > 1.15 && !['HEAT', 'APFSDS'].includes(shell.shellType) ? shellType.ricochet * 0.45 : 0;
    if (Math.random() < ricochetChance) {
      this.spawnTrail(shell.mesh.position, 0xffe1a0, 0.25);
      if (target.isPlayer) this.showToast('Shell ricocheted off angled armor.');
      return;
    }
    let damage = shell.damage * shellType.damage;
    if (penetration < effectiveArmor) damage *= shell.shellType === 'HE' ? 0.65 : 0.16;
    if (shell.shellType === 'HE') damage *= target.kind === 'tank' ? 0.65 : 1.4;
    this.damageEntity(target, damage, shell.owner, shell.shellType, true);
  }

  damageEntity(target, amount, attacker = null, hitType = 'generic', armorHit = false) {
    if (!target?.alive || amount <= 0) return;
    target.health -= amount;
    target.lastDamage = 0;
    if (armorHit || Math.random() < 0.22) this.damageModule(target);
    if (target.isPlayer) {
      this.audio.hit();
      if (amount > 80) this.showToast(`${hitType} hit · ${Math.max(0, Math.ceil(target.health / target.maxHealth * 100))}% health`);
    }
    if (target.health <= 0) this.killEntity(target, attacker);
  }

  damageModule(target) {
    if (target.kind === 'aircraft') {
      const modules = ['engine', 'gun', 'crew', 'optics'];
      const module = modules[Math.floor(Math.random() * modules.length)];
      target.modules[module] = Math.max(0, target.modules[module] - 25 - Math.random() * 25);
      return;
    }
    const modules = ['engine', 'tracks', 'turret', 'gun', 'crew', 'ammoRack', 'optics'];
    const module = modules[Math.floor(Math.random() * modules.length)];
    target.modules[module] = Math.max(0, target.modules[module] - 20 - Math.random() * 35);
    if (module === 'ammoRack' && target.modules[module] <= 0 && Math.random() < 0.025) this.damageEntity(target, target.maxHealth * 0.35, null, 'ammo rack');
  }

  killEntity(entity, killer = null) {
    if (!entity.alive) return;
    entity.alive = false;
    this.explodeAt(entity.mesh.position.clone(), entity.kind === 'aircraft' ? 180 : 100, entity.team, entity, entity.kind === 'aircraft' ? 28 : 16, false);
    this.scene.remove(entity.mesh);
    const index = this.entities.indexOf(entity);
    if (index >= 0) this.entities.splice(index, 1);
    if (!['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(entity.kind)) {
      this.tickets[entity.team] = Math.max(0, this.tickets[entity.team] - 1);
      if (killer?.isPlayer) {
        this.score += entity.kind === 'aircraft' ? 150 : 100;
        this.profile.salvage += entity.kind === 'aircraft' ? 120 : 80;
        if (entity.spec.tier >= 8) this.profile.doctrine += 1;
        this.saveProfile();
        this.addKillFeed(killer, entity);
      } else if (killer) this.addKillFeed(killer, entity);
      if (!entity.isPlayer) this.respawnQueue.push({ team: entity.team, kind: entity.kind, nation: entity.nation, spec: entity.spec, timer: 5 + Math.random() * 4 });
    }
    if (entity.isPlayer) {
      this.showToast('Your vehicle was destroyed. Select a replacement.');
      this.clearBattle();
      this.openSpawn(this.battleMode);
    }
  }

  addKillFeed(killer, target) {
    this.killFeed.unshift({ killer: killer?.spec?.name || 'Battlefield', target: target.spec?.name || target.kind, team: killer?.team });
    this.killFeed = this.killFeed.slice(0, 5);
    this.renderKillFeed();
  }

  renderKillFeed() {
    $('kill-feed').innerHTML = this.killFeed.map((item) => `<div class="feed-item"><b>${escapeHtml(item.killer)}</b> → ${escapeHtml(item.target)}</div>`).join('');
  }

  explodeAt(position, damage, team, owner, radius = 20, applyDamage = true) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa45e, transparent: true, opacity: 0.8, depthWrite: false }));
    mesh.position.copy(position);
    mesh.scale.setScalar(radius * 0.25);
    this.scene.add(mesh);
    this.effects.push({ mesh, life: 0.65, maxLife: 0.65, growth: radius * 1.8, kind: 'explosion' });
    this.audio.explosion();
    if (!applyDamage) return;
    for (const other of this.entities.slice()) {
      if (!other.alive || other.team === team || other === owner || ['bullet', 'shell', 'bomb', 'rocket', 'missile', 'flare', 'chaff'].includes(other.kind)) continue;
      const distance = other.mesh.position.distanceTo(position);
      if (distance <= radius) this.damageEntity(other, damage * (1 - distance / radius * 0.65), owner, 'explosion');
    }
  }

  spawnTrail(position, color = 0xffc27a, life = 0.45) {
    if (this.effects.length > 180) return;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, depthWrite: false }));
    mesh.position.copy(position);
    this.scene.add(mesh);
    this.effects.push({ mesh, life, maxLife: life, growth: 0.3, kind: 'trail' });
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i];
      effect.life -= dt;
      if (effect.life <= 0) {
        this.scene.remove(effect.mesh);
        effect.mesh.geometry?.dispose();
        effect.mesh.material?.dispose();
        this.effects.splice(i, 1);
        continue;
      }
      const progress = 1 - effect.life / effect.maxLife;
      effect.mesh.scale.addScalar(effect.growth * dt);
      effect.mesh.material.opacity = (1 - progress) * 0.75;
    }
  }

  removeEntity(entity) {
    if (!entity?.alive) return;
    entity.alive = false;
    this.scene.remove(entity.mesh);
    const index = this.entities.indexOf(entity);
    if (index >= 0) this.entities.splice(index, 1);
  }

  updateCapturePoints(dt) {
    for (const point of this.capturePoints) {
      let blue = 0;
      let red = 0;
      for (const entity of this.entities) {
        if (!entity.alive || entity.mesh.position.y > 15 || !['tank', 'spaa'].includes(entity.kind)) continue;
        if (entity.mesh.position.distanceTo(point.position) < 65) {
          if (entity.team === 'blue') blue++;
          else red++;
        }
      }
      const pressure = (blue > 0 ? 1 : 0) - (red > 0 ? 1 : 0);
      point.progress = clamp(point.progress + pressure * dt * 0.12, -1, 1);
      if (point.progress >= 1) point.owner = 'blue';
      else if (point.progress <= -1) point.owner = 'red';
      this.updateCaptureMarker(point);
    }
    for (const team of ['blue', 'red']) {
      const enemy = team === 'blue' ? 'red' : 'blue';
      const enemyPoints = this.capturePoints.filter((point) => point.owner === enemy).length;
      if (enemyPoints) this.tickets[team] = Math.max(0, this.tickets[team] - enemyPoints * dt * 0.32);
    }
  }

  updateCaptureMarker(point) {
    const color = point.owner === 'blue' ? 0x69a7ff : point.owner === 'red' ? 0xff7b62 : 0xb5c7b5;
    point.marker.userData.ring.material.color.setHex(color);
    point.marker.userData.flag.material.color.setHex(color);
  }

  updateRespawns(dt) {
    for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
      const item = this.respawnQueue[i];
      item.timer -= dt;
      if (item.timer > 0) continue;
      this.respawnQueue.splice(i, 1);
      const base = this.teamSpawns[item.team].clone();
      base.x += (Math.random() - 0.5) * 120;
      base.z += (Math.random() - 0.5) * 120;
      const direction = new THREE.Vector3(0, 0, 0).sub(base).normalize();
      if (item.kind === 'aircraft') {
        base.y = 180 + Math.random() * 80;
        this.createEntity(item.spec, item.team, item.nation, base, false, direction);
      } else if (item.kind === 'tank') this.createEntity(item.spec, item.team, item.nation, base, false, direction);
      else if (item.kind === 'spaa') this.createEntity(item.spec, item.team, item.nation, base, false, direction, 'spaa');
    }
  }

  endBattle() {
    if (!this.battleActive) return;
    const winner = this.tickets.blue > this.tickets.red ? 'Allied' : 'OPFOR';
    this.showToast(`${winner} forces hold the field. Returning to deployment.`);
    this.clearBattle();
    this.openSpawn('combined');
  }

  updateHUD(force = false) {
    const player = this.player;
    if (!player || !player.alive) return;
    const forward = forwardOf(player.mesh);
    const speed = player.velocity.length() * 3.6;
    const heading = (THREE.MathUtils.radToDeg(Math.atan2(forward.x, -forward.z)) + 360) % 360;
    $('speed').textContent = String(Math.round(speed)).padStart(3, '0');
    $('speed-unit').textContent = 'KM/H';
    $('altitude').textContent = String(Math.max(0, Math.round(player.mesh.position.y))).padStart(3, '0');
    $('heading').textContent = String(Math.round(heading)).padStart(3, '0');
    $('throttle').textContent = String(Math.round((player.throttle || 0) * 100)).padStart(3, '0');
    $('blue-tickets').textContent = Math.ceil(this.tickets.blue);
    $('red-tickets').textContent = Math.ceil(this.tickets.red);
    $('score').textContent = String(this.score).padStart(4, '0');
    $('vehicle-name').textContent = player.spec.name;
    const healthPercent = clamp(player.health / player.maxHealth * 100, 0, 100);
    $('health-text').textContent = `${Math.ceil(healthPercent)}%`;
    $('health-bar').style.width = `${healthPercent}%`;
    $('health-bar').style.background = healthPercent < 30 ? 'var(--danger)' : healthPercent < 60 ? 'var(--orange)' : 'var(--cyan)';
    const damaged = Object.entries(player.modules).filter(([, value]) => value < 70).map(([key, value]) => `${key} ${Math.round(value)}%`);
    $('damage-modules').textContent = damaged.length ? damaged.join(' · ') : 'ALL SYSTEMS NOMINAL';
    if (player.kind === 'aircraft') {
      $('ammo-panel').textContent = `GUNS ∞ · IR ${player.irAmmo} · Radar ${player.radarAmmo} · Bombs ${player.bombs} · Rockets ${player.rockets} · Flares ${player.flares} · Chaff ${player.chaff}`;
      $('context-help').textContent = 'WASD fly · Mouse aim · LMB guns · F bombs/rockets · R/T missiles · C/X countermeasures · H help';
    } else {
      $('ammo-panel').textContent = `${SHELL_TYPES[player.selectedShell]?.name || player.selectedShell} · Reload ${player.reloadTimer.toFixed(1)}s · Repair kits ${player.repairKits} · 1–5 shell select`;
      $('context-help').textContent = 'WASD drive · Mouse turret · LMB/Space fire · 1–5 shells · E repair · H help';
    }
    const lockTarget = player.kind === 'aircraft' ? player.irLocked ? player.irTarget : player.radar?.target : player.markedTarget?.alive ? player.markedTarget : null;
    if (lockTarget) {
      $('lock-indicator').classList.remove('hidden');
      $('lock-text').textContent = player.kind !== 'aircraft' ? 'GROUND MARK' : player.irLocked ? 'IR LOCK' : player.radar?.target === lockTarget ? 'RADAR TRACK' : 'SEEKING';
      const range = distanceBetween(player, lockTarget);
      const elevation = THREE.MathUtils.radToDeg(Math.atan2(lockTarget.mesh.position.y - player.mesh.position.y, Math.max(1, range)));
      $('lock-range').textContent = `${Math.round(range)} m · EL ${Math.round(elevation)}° · ${lockTarget.spec.name}`;
    } else {
      $('lock-indicator').classList.add('hidden');
    }
    const launchWarning = player.rwr?.launchWarning || this.entities.some((other) => other.alive && other.kind === 'missile' && other.target === player);
    $('warning-banner').classList.toggle('hidden', !launchWarning);
    const owned = this.capturePoints.filter((point) => point.owner === 'blue').length;
    $('capture-status').textContent = `CAPTURE POINTS ${owned}/3 · ${this.capturePoints.map((point) => point.owner === 'blue' ? 'A' : point.owner === 'red' ? 'R' : '·').join(' ')}`;
    this.drawRadar(player);
    this.drawRWR(player);
  }

  drawRadar(player) {
    const canvas = $('radar');
    const context = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const center = width / 2;
    const radius = width * 0.43;
    context.clearRect(0, 0, width, height);
    context.fillStyle = 'rgba(4, 15, 19, 0.85)';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(125, 226, 209, 0.2)';
    context.lineWidth = 1;
    for (const scale of [0.33, 0.66, 1]) {
      context.beginPath();
      context.arc(center, center, radius * scale, 0, Math.PI * 2);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(center, 10); context.lineTo(center, height - 10);
    context.moveTo(10, center); context.lineTo(width - 10, center);
    context.stroke();
    if (player.radar) {
      const sweep = player.radar.sweep % (Math.PI * 2);
      context.strokeStyle = 'rgba(125, 226, 209, 0.65)';
      context.beginPath();
      context.moveTo(center, center);
      context.lineTo(center + Math.sin(sweep) * radius, center - Math.cos(sweep) * radius);
      context.stroke();
      const range = player.radar.range || 1;
      for (const contact of player.radar.displayContacts()) {
        const distanceScale = clamp(contact.range / range, 0, 1) * radius;
        const x = center + Math.sin(contact.bearing) * distanceScale;
        const y = center - Math.cos(contact.bearing) * distanceScale;
        context.fillStyle = contact.entity.team === player.team ? '#69a7ff' : '#ff7b62';
        context.beginPath();
        context.arc(x, y, contact.entity === player.radar.target ? 5 : 3, 0, Math.PI * 2);
        context.fill();
        if (contact.entity === player.radar.target) {
          context.strokeStyle = '#ff9c68';
          context.strokeRect(x - 8, y - 8, 16, 16);
        }
      }
      $('sensor-status').textContent = `${player.radar.mode.toUpperCase()} · ${player.radar.contacts.length} CONTACTS · ${Math.round(range)} M`;
    } else {
      context.fillStyle = '#8da5a7';
      context.font = '12px monospace';
      context.textAlign = 'center';
      context.fillText('OPTICAL SIGHT', center, center);
      $('sensor-status').textContent = 'NO RADAR FITTED';
    }
    context.fillStyle = '#7de2d1';
    context.beginPath();
    context.moveTo(center, center - 8); context.lineTo(center - 5, center + 6); context.lineTo(center + 5, center + 6); context.closePath(); context.fill();
  }

  drawRWR(player) {
    const canvas = $('rwr');
    const context = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);
    context.fillStyle = 'rgba(4, 15, 19, 0.85)';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(125, 226, 209, 0.25)';
    context.beginPath(); context.arc(width / 2, height * 0.85, height * 0.65, Math.PI, Math.PI * 2); context.stroke();
    const rwr = player.rwr;
    if (rwr?.emitters.length) {
      for (const emitter of rwr.emitters.slice(0, 5)) {
        const x = width / 2 + Math.sin(emitter.bearing) * width * 0.38;
        const y = height * 0.85 - Math.cos(emitter.bearing) * height * 0.65;
        context.strokeStyle = emitter.strength > 0.6 ? '#ff9c68' : '#7de2d1';
        context.lineWidth = 2;
        context.beginPath(); context.moveTo(width / 2, height * 0.85); context.lineTo(x, y); context.stroke();
        context.fillStyle = context.strokeStyle;
        context.font = '9px monospace';
        context.fillText(`${Math.round(emitter.bearing * 180 / Math.PI)}° ${Math.round(emitter.strength * 100)}%`, clamp(x - 20, 2, width - 45), clamp(y, 10, height - 4));
      }
      $('sensor-status').textContent = rwr.launchWarning ? 'LAUNCH WARNING' : rwr.locked ? `RADAR LOCK · ${rwr.emitters[0].type}` : `RWR · ${rwr.emitters[0].type} · ${rwr.emitters.length}`;
    } else {
      context.fillStyle = '#8da5a7';
      context.font = '11px monospace';
      context.textAlign = 'center';
      context.fillText('RWR CLEAR', width / 2, height / 2);
      if (player.radar) $('sensor-status').textContent = `${player.radar.mode.toUpperCase()} · ${player.radar.contacts.length} CONTACTS`;
    }
  }
}

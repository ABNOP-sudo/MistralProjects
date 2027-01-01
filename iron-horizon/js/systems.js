import * as THREE from '../vendor/three.module.js';

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const randomRange = (min, max) => min + Math.random() * (max - min);
export const forwardOf = (object, target = new THREE.Vector3()) => target.set(0, 0, -1).applyQuaternion(object.quaternion).normalize();
export const flatForwardOf = (object, target = new THREE.Vector3()) => {
  forwardOf(object, target);
  target.y = 0;
  return target.normalize();
};
export const distanceBetween = (a, b) => a.mesh.position.distanceTo(b.mesh.position);

export function relativeBearing(object, target) {
  const forward = forwardOf(object.mesh);
  const direction = target.mesh.position.clone().sub(object.mesh.position).normalize();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(object.mesh.quaternion);
  return Math.atan2(direction.dot(right), direction.dot(forward));
}

export function angleBetweenVectors(a, b) {
  return Math.acos(clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1));
}

export class AudioBus {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    return this.context;
  }

  tone(frequency = 440, duration = 0.08, type = 'sine', volume = 0.25, slide = 0) {
    const context = this.ensure();
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), context.currentTime + duration);
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }

  noise(duration = 0.15, volume = 0.2) {
    const context = this.ensure();
    if (!context) return;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.master);
    source.start();
  }

  gun() { this.noise(0.055, 0.16); this.tone(95, 0.05, 'square', 0.12, -35); }
  cannon() { this.noise(0.12, 0.24); this.tone(65, 0.12, 'sawtooth', 0.18, -25); }
  explosion() { this.noise(0.42, 0.32); this.tone(48, 0.35, 'sawtooth', 0.2, -18); }
  lock() { this.tone(880, 0.07, 'square', 0.13); }
  warning() { this.tone(620, 0.11, 'square', 0.16, 120); }
  hit() { this.noise(0.1, 0.18); this.tone(130, 0.08, 'square', 0.12, -60); }
}

// Radar is a real search/track filter with range, cone, IFF, and retained target state.
export class RadarController {
  constructor(entity) {
    this.entity = entity;
    this.mode = 'search';
    this.target = null;
    this.contacts = [];
    this.scanTimer = 0;
    this.sweep = 0;
  }

  get range() { return this.entity.spec.radarRange || 0; }
  get cone() { return this.mode === 'track' ? THREE.MathUtils.degToRad(42) : THREE.MathUtils.degToRad(100); }

  toggle() {
    this.mode = this.mode === 'search' ? 'track' : 'search';
    if (this.mode === 'search') this.target = null;
    return this.mode;
  }

  update(game, dt) {
    if (!this.range || !this.entity.alive) return;
    this.sweep += dt * 2.4;
    this.scanTimer -= dt;
    if (this.scanTimer <= 0) {
      this.scanTimer = 0.18;
      const forward = forwardOf(this.entity.mesh);
      const position = this.entity.mesh.position;
      this.contacts = game.entities.filter((other) => {
        if (!other.alive || other.team === this.entity.team || ['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(other.kind)) return false;
        const offset = other.mesh.position.clone().sub(position);
        const range = offset.length();
        if (range > this.range || range < 1) return false;
        const angle = angleBetweenVectors(forward, offset);
        return angle <= this.cone * 0.5;
      }).sort((a, b) => distanceBetween(this.entity, a) - distanceBetween(this.entity, b));
      if (this.target && (!this.target.alive || !this.contacts.includes(this.target))) this.target = null;
      if (this.mode === 'track' && !this.target && this.contacts.length) this.target = this.contacts[0];
    }
    this.entity.radarTarget = this.target;
    this.entity.radarLocked = Boolean(this.target);
  }

  lockNearest(game) {
    if (!this.range) return null;
    this.mode = 'track';
    const forward = forwardOf(this.entity.mesh);
    const candidates = game.entities.filter((other) => {
      if (!other.alive || other.team === this.entity.team || ['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(other.kind)) return false;
      const offset = other.mesh.position.clone().sub(this.entity.mesh.position);
      const range = offset.length();
      return range <= this.range && range > 20 && angleBetweenVectors(forward, offset) <= this.cone * 0.5;
    }).sort((a, b) => distanceBetween(this.entity, a) - distanceBetween(this.entity, b));
    this.target = candidates[0] || null;
    this.entity.radarTarget = this.target;
    this.entity.radarLocked = Boolean(this.target);
    return this.target;
  }

  displayContacts() {
    return this.contacts.map((entity) => ({
      entity,
      range: distanceBetween(this.entity, entity),
      bearing: relativeBearing(this.entity, entity),
      elevation: Math.atan2(entity.mesh.position.y - this.entity.mesh.position.y, Math.max(1, distanceBetween(this.entity, entity))),
    }));
  }
}

export class RWRController {
  constructor(entity) {
    this.entity = entity;
    this.emitters = [];
    this.locked = false;
    this.launchWarning = false;
    this.warningTimer = 0;
  }

  update(game, dt) {
    this.warningTimer -= dt;
    const position = this.entity.mesh.position;
    const forward = forwardOf(this.entity.mesh);
    this.emitters = game.entities.filter((other) => {
      if (!other.alive || other.team === this.entity.team || other.kind !== 'aircraft' || !other.spec.radarRange) return false;
      const offset = other.mesh.position.clone().sub(position);
      const range = offset.length();
      if (range > 14000) return false;
      // RWR is omnidirectional, but the HUD shows bearing relative to the nose.
      return range > 0 && angleBetweenVectors(forward, offset) < Math.PI * 1.5;
    }).map((other) => {
      const offset = other.mesh.position.clone().sub(position);
      const range = offset.length();
      return {
        entity: other,
        bearing: relativeBearing(this.entity, other),
        strength: clamp(1 - range / 14000, 0.05, 1),
        type: other.spec.radarRange > 8000 ? 'Fire-control radar' : other.spec.radarRange > 5000 ? 'Search radar' : 'Early-warning radar',
        range,
      };
    }).sort((a, b) => b.strength - a.strength);
    this.locked = this.emitters.some((emitter) => emitter.entity.radarTarget === this.entity);
    this.launchWarning = game.entities.some((other) => other.alive && other.kind === 'missile' && other.team !== this.entity.team && other.target === this.entity && other.guidance === 'radar');
    if ((this.locked || this.launchWarning) && this.warningTimer <= 0) {
      game.audio.warning();
      this.warningTimer = this.launchWarning ? 0.45 : 1.1;
    }
    return this;
  }
}

export function irLockCandidate(game, owner, target) {
  if (!target || !target.alive || target.team === owner.team || !owner.spec.irMissiles) return false;
  const offset = target.mesh.position.clone().sub(owner.mesh.position);
  const range = offset.length();
  if (range < 250 || range > 7000) return false;
  const nose = forwardOf(owner.mesh);
  if (angleBetweenVectors(nose, offset) > THREE.MathUtils.degToRad(38)) return false;
  const targetForward = forwardOf(target.mesh);
  const towardOwner = owner.mesh.position.clone().sub(target.mesh.position).normalize();
  const aspect = angleBetweenVectors(targetForward, towardOwner);
  // Head-on targets are difficult to acquire beyond close range; rear aspect is easiest.
  if (aspect < THREE.MathUtils.degToRad(24) && range > 2400) return false;
  return true;
}

export function updateGuidedMissile(game, missile, dt) {
  if (!missile.alive) return;
  missile.life -= dt;
  missile.armTime -= dt;
  if (missile.life <= 0) {
    game.removeEntity(missile);
    return;
  }
  let target = missile.target;
  if (!target || !target.alive) {
    missile.guided = false;
  } else {
    const position = missile.mesh.position;
    const targetPosition = target.mesh.position.clone();
    if (target.kind === 'flare' || target.kind === 'chaff') targetPosition.y += 0.2;
    const toTarget = targetPosition.sub(position);
    const range = toTarget.length();
    const currentDirection = missile.velocity.clone().normalize();
    const desiredDirection = toTarget.clone().normalize();
    const seekerAngle = angleBetweenVectors(currentDirection, desiredDirection);
    const cone = missile.guidance === 'ir' ? THREE.MathUtils.degToRad(48) : THREE.MathUtils.degToRad(70);
    if (missile.guidance === 'ir' && seekerAngle > cone) missile.seekerLost += dt;
    else missile.seekerLost = Math.max(0, missile.seekerLost - dt * 2);
    if (missile.seekerLost > 1.1) missile.guided = false;

    // Flares and chaff create a real probability of seeker decoy, modified by range and maneuver.
    if (missile.guided && (target.kind === 'aircraft' || target.kind === 'tank')) {
      const countermeasure = game.entities.find((other) => other.alive && other.team !== missile.team && (other.kind === 'flare' || (missile.guidance === 'radar' && other.kind === 'chaff')) && other.mesh.position.distanceTo(position) < 180 && angleBetweenVectors(currentDirection, other.mesh.position.clone().sub(position)) < cone);
      if (countermeasure) {
        const decoyChance = missile.guidance === 'ir' ? 0.72 : 0.48;
        if (Math.random() < decoyChance * dt * 3) {
          missile.target = countermeasure;
          target = countermeasure;
        }
      }
      if (missile.guidance === 'ir' && target.kind === 'aircraft') {
        const maneuver = target.gLoad || 0;
        if (range < 1800 && maneuver > 5 && Math.random() < 0.12 * dt * maneuver) missile.guided = false;
      }
    }

    if (missile.guided) {
      const turn = missile.turnRate * dt;
      const direction = currentDirection.lerp(desiredDirection, clamp(turn, 0, 1)).normalize();
      missile.velocity.copy(direction.multiplyScalar(missile.speed));
    }
  }

  if (!missile.guided) missile.velocity.y -= 9.8 * dt * 0.25;
  missile.previousPosition = missile.mesh.position.clone();
  missile.mesh.position.addScaledVector(missile.velocity, dt);
  missile.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), missile.velocity.clone().normalize());
  missile.trailTimer -= dt;
  if (missile.trailTimer <= 0) {
    missile.trailTimer = 0.06;
    game.spawnTrail(missile.mesh.position, missile.guidance === 'ir' ? 0xffb36b : 0x9fd8ff);
  }
  if (missile.armTime <= 0 && game.projectileHitsTarget(missile)) game.detonateMissile(missile);
  if (missile.mesh.position.y <= 0.2) {
    game.explodeAt(missile.mesh.position, missile.damage * 0.6, missile.team, missile.owner);
    game.removeEntity(missile);
  }
}

export function createRwrSnapshot(rwr) {
  return {
    emitters: rwr.emitters,
    locked: rwr.locked,
    launchWarning: rwr.launchWarning,
  };
}

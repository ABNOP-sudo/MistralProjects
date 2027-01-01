import * as THREE from '../vendor/three.module.js';
import { angleBetweenVectors, clamp, distanceBetween, forwardOf } from './systems.js';

function angleDelta(current, target) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

function nearestEnemy(game, entity, maxRange = Infinity, groundOnly = false, airOnly = false) {
  return game.entities.filter((other) => {
    if (!other.alive || other.team === entity.team || ['missile', 'bullet', 'shell', 'bomb', 'rocket', 'flare', 'chaff'].includes(other.kind)) return false;
    if (groundOnly && !['tank', 'spaa'].includes(other.kind)) return false;
    if (airOnly && other.kind !== 'aircraft') return false;
    return distanceBetween(entity, other) <= maxRange;
  }).sort((a, b) => distanceBetween(entity, a) - distanceBetween(entity, b))[0] || null;
}

function desiredQuaternion(position, target, up = new THREE.Vector3(0, 1, 0)) {
  const matrix = new THREE.Matrix4().lookAt(position, target, up);
  return new THREE.Quaternion().setFromRotationMatrix(matrix);
}

export class AIController {
  constructor(entity, game, role = 'auto') {
    this.entity = entity;
    this.game = game;
    this.role = role;
    this.thinkTimer = Math.random() * 0.5;
    this.fireTimer = 0.5 + Math.random();
    this.missileTimer = 4 + Math.random() * 5;
    this.target = null;
    this.objective = null;
    this.stuckTimer = 0;
  }

  update(dt) {
    const entity = this.entity;
    if (!entity.alive) return;
    this.thinkTimer -= dt;
    this.fireTimer -= dt;
    this.missileTimer -= dt;
    if (this.thinkTimer <= 0) {
      this.thinkTimer = 0.35 + Math.random() * 0.35;
      this.chooseTarget();
    }
    if (entity.kind === 'aircraft') this.updateAircraft(dt);
    else this.updateGround(dt);
  }

  chooseTarget() {
    const entity = this.entity;
    if (entity.kind === 'aircraft') {
      const cas = this.role === 'cas' || entity.spec.role === 'attacker' || entity.spec.role === 'strike' || entity.spec.role === 'bomber';
      this.target = nearestEnemy(this.game, entity, cas ? 2600 : 5200, cas && Math.random() < 0.7, !cas && Math.random() < 0.8);
      if (!this.target) this.target = nearestEnemy(this.game, entity, 6000);
    } else {
      this.target = nearestEnemy(this.game, entity, entity.kind === 'spaa' ? 3000 : 3200, entity.kind !== 'spaa', entity.kind === 'spaa');
      if (!this.target && entity.kind !== 'spaa') this.target = nearestEnemy(this.game, entity, 2400, true, false);
    }
    if (!this.target && this.game.capturePoints.length) {
      this.objective = this.game.capturePoints.slice().sort((a, b) => {
        const da = entity.mesh.position.distanceTo(a.position);
        const db = entity.mesh.position.distanceTo(b.position);
        return (a.owner === entity.team ? 1 : 0) - (b.owner === entity.team ? 1 : 0) || da - db;
      })[0];
    }
  }

  updateGround(dt) {
    const entity = this.entity;
    const target = this.target && this.target.alive ? this.target : null;
    const objective = target ? target.mesh.position : this.objective?.position;
    if (objective) {
      const offset = objective.clone().sub(entity.mesh.position);
      offset.y = 0;
      if (offset.length() > (target ? 450 : 30)) {
        const desiredYaw = Math.atan2(-offset.x, -offset.z);
        const delta = angleDelta(entity.mesh.rotation.y, desiredYaw);
        entity.steer = clamp(delta * 1.8, -1, 1);
        entity.throttle = Math.abs(delta) > 1.2 ? 0.35 : 1;
      } else {
        entity.throttle = 0;
        entity.steer = 0;
      }
    }

    if (target) {
      const offset = target.mesh.position.clone().sub(entity.mesh.position);
      const distance = offset.length();
      const local = offset.clone().applyQuaternion(entity.mesh.quaternion.clone().invert());
      const desiredYaw = Math.atan2(-local.x, -local.z);
      const turret = entity.mesh.userData.turrets?.[0];
      const currentYaw = turret?.rotation.y || 0;
      const turretDelta = angleDelta(currentYaw, desiredYaw);
      entity.turretYaw = clamp(turretDelta, -1, 1);
      const horizontal = Math.max(1, Math.hypot(local.x, local.z));
      entity.gunElevation = clamp(Math.atan2(local.y, horizontal), -0.15, 0.35);
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(entity.mesh.quaternion).applyAxisAngle(new THREE.Vector3(0, 1, 0), entity.turretYaw || 0);
      const aimError = angleBetweenVectors(forward, offset);
      if (entity.kind === 'spaa') {
        if (distance < 2800 && aimError < 0.3 && this.fireTimer <= 0) {
          this.game.fireSPAA(entity, target);
          this.fireTimer = 0.18 + Math.random() * 0.18;
        }
      } else if (distance < 2500 && aimError < 0.16 && entity.reloadTimer <= 0) {
        this.game.fireTankShell(entity, target);
        this.fireTimer = 0.5;
      }
    } else {
      entity.turretYaw *= 0.98;
    }
  }

  updateAircraft(dt) {
    const entity = this.entity;
    const target = this.target && this.target.alive ? this.target : null;
    const position = entity.mesh.position;
    let destination;
    if (target) {
      const distance = distanceBetween(entity, target);
      const targetVelocity = target.velocity || new THREE.Vector3();
      const lead = targetVelocity.clone().multiplyScalar(Math.min(2.5, distance / 500));
      destination = target.mesh.position.clone().add(lead);
      if (distance < 170 && this.role !== 'cas') {
        // Break away instead of flying directly through the target.
        destination.add(forwardOf(entity.mesh).multiplyScalar(500));
        destination.y += 120;
      }
      if (distance < 1500 && this.fireTimer <= 0) {
        const direction = target.mesh.position.clone().sub(position).normalize();
        const aimError = angleBetweenVectors(forwardOf(entity.mesh), direction);
        if (aimError < 0.16) {
          this.game.fireGuns(entity, direction);
          this.fireTimer = entity.spec.guns > 2 ? 0.09 : 0.18;
        }
      }
      if (distance < 5200 && distance > 500 && this.missileTimer <= 0) {
        const type = entity.spec.radarMissiles > 0 && entity.radarTarget === target ? 'radar' : 'ir';
        if ((type === 'ir' && entity.spec.irMissiles > 0) || (type === 'radar' && entity.spec.radarMissiles > 0)) {
          this.game.launchMissile(entity, target, type);
          this.missileTimer = 7 + Math.random() * 7;
        }
      }
      if ((entity.spec.role === 'attacker' || entity.spec.role === 'strike' || entity.spec.role === 'bomber') && target.kind !== 'aircraft' && distance < 1700 && this.fireTimer <= 0) {
        if (entity.spec.bombs > 0 && distance < 900) this.game.dropBomb(entity, target);
        else if (entity.spec.rockets > 0) this.game.launchRocket(entity, target);
        this.fireTimer = 1.8 + Math.random();
      }
    } else if (this.objective) {
      destination = this.objective.position.clone();
      destination.y = 180 + Math.random() * 80;
    } else {
      destination = position.clone().add(forwardOf(entity.mesh).multiplyScalar(1000));
      destination.y = 220;
    }
    if (position.y < 75) destination.y = 260;
    const desired = desiredQuaternion(position, destination);
    const turnRate = (entity.spec.turn || 1.2) * dt * 0.8;
    entity.mesh.quaternion.rotateTowards(desired, turnRate);
    const speed = entity.spec.speed * (target && distanceBetween(entity, target) < 300 ? 0.82 : 1);
    entity.velocity.copy(forwardOf(entity.mesh).multiplyScalar(speed));
    entity.throttle = 1;
    entity.gLoad = clamp(entity.gLoad * 0.94 + turnRate * 2, 0, 9);
  }
}

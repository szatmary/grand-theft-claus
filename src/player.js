import * as THREE from 'three';
import { makePlayerModel, animateWalk } from './characters.js';

function resolveCollisions(pos, colliders, radius = 0.5) {
  for (const c of colliders) {
    if (c.radius) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.hw + radius;
      if (d < min && d > 0.0001) {
        pos.x = c.x + (dx / d) * min;
        pos.z = c.z + (dz / d) * min;
      }
    } else {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const ox = c.hw + radius - Math.abs(dx);
      const oz = c.hd + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) pos.x += dx > 0 ? ox : -ox;
        else pos.z += dz > 0 ? oz : -oz;
      }
    }
  }
  return pos;
}

export class Player {
  constructor(scene, spawn, game) {
    this.game = game;
    this.mesh = makePlayerModel();
    this.mesh.position.copy(spawn);
    scene.add(this.mesh);
    this.spawn = spawn.clone();
    this.hp = 100;
    this.carried = 0;
    this.attackCd = 0;
    this.attackAnim = 0;
    this.t = 0;
    this.speed = 6;
    this.facing = new THREE.Vector3(0, 0, 1);
    this.crowbar = null;

    const crowbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.9, 0.07),
      new THREE.MeshLambertMaterial({ color: 0xb71c1c })
    );
    crowbar.position.set(0.42, 0.9, 0.3);
    crowbar.name = 'crowbar';
    this.mesh.add(crowbar);
    this.crowbar = crowbar;
  }

  reset() {
    this.hp = 100;
    this.mesh.position.copy(this.spawn);
    this.carried = 0;
  }

  takeDamage(dmg) {
    this.hp -= dmg;
  }

  update(dt, input, camera) {
    this.t += dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.attackAnim > 0) this.attackAnim -= dt * 3;

    const move = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));

    if (input.has('KeyW')) move.add(fwd);
    if (input.has('KeyS')) move.sub(fwd);
    if (input.has('KeyD')) move.add(right);
    if (input.has('KeyA')) move.sub(right);

    const sprint = input.has('ShiftLeft') || input.has('ShiftRight');
    const speed = this.speed * (sprint ? 1.6 : 1);

    if (move.lengthSq() > 0) {
      move.normalize();
      this.facing.copy(move);
      this.mesh.position.addScaledVector(move, speed * dt);
      const WORLD = 108;
      this.mesh.position.x = THREE.MathUtils.clamp(this.mesh.position.x, -WORLD, WORLD);
      this.mesh.position.z = THREE.MathUtils.clamp(this.mesh.position.z, -WORLD, WORLD);
      resolveCollisions(this.mesh.position, this.game.world.colliders, 0.5);
      this.mesh.rotation.y = Math.atan2(move.x, move.z);
      animateWalk(this.mesh, this.t, sprint ? 2 : 1);
    } else {
      animateWalk(this.mesh, this.t, 0);
    }

    if (this.attackAnim > 0) {
      this.crowbar.rotation.x = -Math.sin(this.attackAnim * Math.PI) * 1.6;
    } else {
      this.crowbar.rotation.x = 0;
    }
  }

  attack() {
    if (this.attackCd > 0) return null;
    this.attackCd = 0.55;
    this.attackAnim = 1;
    return this.game.meleeAttack(this);
  }
}
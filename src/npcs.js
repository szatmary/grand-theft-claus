import * as THREE from 'three';
import { makeSantaModel, makeElfModel, animateWalk } from './characters.js';
import { makeGift } from './world.js';

const tmp = new THREE.Vector3();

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
      const dx = pos.x - (c.x);
      const dz = pos.z - (c.z);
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

export class Santa {
  constructor(scene, house, mats, game) {
    this.game = game;
    this.house = house;
    this.mesh = makeSantaModel();
    scene.add(this.mesh);
    this.state = 'restock';
    this.t = Math.random() * 10;
    this.speed = 1.6;
    this.alertTimer = 0;
    this.mesh.position.copy(house.porch).add(new THREE.Vector3(1.5, 0, 1.5));
    this.target = this.mesh.position.clone();
    this.pickupTimer = 2 + Math.random() * 3;

    this.gifts = [];
    for (let i = 0; i < 6; i++) {
      const g = makeGift(mats, house.porch.x + i | 0);
      const a = (i / 6) * Math.PI * 2;
      g.position.copy(house.porch).add(new THREE.Vector3(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6));
      scene.add(g);
      this.gifts.push(g);
    }
    this.scene = scene;
  }

  get alive() {
    return this.hp > 0;
  }

  onTheft() {
    this.alertTimer = 12;
    this.state = 'panic';
    this.game.onSantaAlarm(this);
  }

  stealGift() {
    if (this.gifts.length === 0) return null;
    const g = this.gifts.pop();
    this.scene.remove(g);
    this.onTheft();
    return g;
  }

  update(dt, playerPos) {
    this.t += dt;
    if (this.alertTimer > 0) this.alertTimer -= dt;

    if (this.alertTimer <= 0 && this.state === 'panic') this.state = 'restock';

    const home = this.house.porch;
    if (this.state === 'panic') {
      tmp.copy(playerPos).sub(home);
      tmp.y = 0;
      if (tmp.length() > 3) tmp.normalize().multiplyScalar(3).add(home);
      else tmp.copy(home).add(new THREE.Vector3(Math.sin(this.t * 3) * 2, 0, Math.cos(this.t * 3) * 2));
      this.target.copy(tmp);
      this.speed = 3;
    } else {
      this.speed = 1.6;
      this.pickupTimer -= dt;
      if (this.pickupTimer <= 0) {
        this.pickupTimer = 2.5 + Math.random() * 3;
        const a = Math.random() * Math.PI * 2;
        this.target.set(home.x + Math.cos(a) * 2.2, 0, home.z + Math.sin(a) * 2.2);
      }
    }

    const dir = tmp.copy(this.target).sub(this.mesh.position);
    dir.y = 0;
    const dist = dir.length();
    if (dist > 0.15) {
      dir.normalize();
      this.mesh.position.addScaledVector(dir, this.speed * dt);
      resolveCollisions(this.mesh.position, this.game.world.colliders, 0.45);
      this.mesh.rotation.y = Math.atan2(dir.x, dir.z);
      animateWalk(this.mesh, this.t, this.speed);
    } else {
      animateWalk(this.mesh, this.t, 0);
      if (this.state === 'panic') {
        this.mesh.position.y = Math.abs(Math.sin(this.t * 8)) * 0.25;
      }
    }
  }
}

export class Elf {
  constructor(scene, spawn, game) {
    this.game = game;
    this.mesh = makeElfModel();
    this.mesh.position.copy(spawn);
    scene.add(this.mesh);
    this.spawn = spawn.clone();
    this.hp = 100;
    this.state = 'patrol';
    this.speed = 2.2;
    this.t = Math.random() * 10;
    this.target = spawn.clone();
    this.attackCd = 0;
    this.stun = 0;
    this.dead = false;
    this.deadTimer = 0;
    this.searchTimer = 0;
    this.lastKnown = new THREE.Vector3();
    this.waypoints = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.random();
      this.waypoints.push(
        new THREE.Vector3(
          spawn.x + Math.cos(a) * (8 + Math.random() * 14),
          0,
          spawn.z + Math.sin(a) * (8 + Math.random() * 14)
        )
      );
    }
    this.scene = scene;
  }

  alert(pos) {
    if (this.dead) return;
    if (this.state !== 'chase') this.state = 'chase';
    this.lastKnown.copy(pos);
    this.searchTimer = 8;
  }

  hurt(dmg, fromPos) {
    if (this.dead) return;
    this.hp -= dmg;
    this.stun = 0.35;
    tmp.copy(this.mesh.position).sub(fromPos).setY(0).normalize().multiplyScalar(1.2);
    this.mesh.position.add(tmp);
    if (this.hp <= 0) {
      this.dead = true;
      this.deadTimer = 12;
      this.state = 'dead';
      this.game.onElfDown(this);
    } else {
      this.alert(this.game.player.mesh.position);
    }
  }

  respawnCheck(dt) {
    if (!this.dead) return;
    this.deadTimer -= dt;
    if (this.deadTimer <= 0) {
      this.dead = false;
      this.hp = 100;
      this.state = 'patrol';
      this.mesh.position.copy(this.spawn);
      this.mesh.rotation.set(0, 0, 0);
    }
  }

  update(dt, playerPos) {
    this.t += dt;
    this.respawnCheck(dt);
    if (this.dead) {
      this.mesh.rotation.x = Math.PI / 2;
      this.mesh.position.y = 0.3;
      return;
    }
    this.mesh.rotation.x = 0;
    this.mesh.position.y = 0;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.stun > 0) {
      this.stun -= dt;
      return;
    }

    const player = this.game.player;
    const toPlayer = tmp.copy(playerPos).sub(this.mesh.position);
    toPlayer.y = 0;
    const distPlayer = toPlayer.length();

    if (this.state === 'chase') {
      if (this.searchTimer > 0) this.searchTimer -= dt;
      if (distPlayer < 30 && this.game.hasPlayerSeen()) {
        this.target.copy(playerPos);
      } else if (this.searchTimer <= 0) {
        this.state = 'patrol';
      }
    }

    if (this.state === 'patrol') {
      if (distPlayer < 9 && this.game.playerVisibleTo(this.mesh.position)) {
        this.state = 'chase';
        this.lastKnown.copy(playerPos);
        this.searchTimer = 8;
        this.game.onElfSpotted(this);
      }
      if (this.target.distanceTo(this.mesh.position) < 1) {
        const wp = this.waypoints[Math.floor(Math.random() * this.waypoints.length)];
        this.target.set(
          THREE.MathUtils.clamp(wp.x + (Math.random() - 0.5) * 6, -105, 105),
          0,
          THREE.MathUtils.clamp(wp.z + (Math.random() - 0.5) * 6, -105, 105)
        );
      }
    }

    const speed = this.state === 'chase' ? this.speed * 1.5 : this.speed * 0.7;
    const dir = tmp.copy(this.target).sub(this.mesh.position);
    dir.y = 0;
    const dist = dir.length();
    if (dist > 0.5) {
      dir.normalize();
      this.mesh.position.addScaledVector(dir, speed * dt);
      resolveCollisions(this.mesh.position, this.game.world.colliders, 0.4);
      this.mesh.rotation.y = Math.atan2(dir.x, dir.z);
      animateWalk(this.mesh, this.t, speed);
    } else {
      animateWalk(this.mesh, this.t, 0);
    }

    if (this.state === 'chase' && distPlayer < 1.6 && this.attackCd <= 0) {
      this.attackCd = 1.1;
      this.game.elfHitPlayer(this, playerPos);
    }
  }
}
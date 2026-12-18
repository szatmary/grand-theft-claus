import * as THREE from 'three';
import { buildWorld, updateSnow, makeMaterials } from './world.js';
import { Player } from './player.js';
import { Santa, Elf } from './npcs.js';
import { ParticleSystem } from './effects.js';
import { Hud } from './hud.js';

class Game {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a1228);
    this.scene.fog = new THREE.Fog(0x0a1228, 60, 190);

    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('app').appendChild(this.renderer.domElement);

    const moon = new THREE.DirectionalLight(0x9fb8ff, 1.1);
    moon.position.set(60, 90, -40);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.camera.left = -130;
    moon.shadow.camera.right = 130;
    moon.shadow.camera.top = 130;
    moon.shadow.camera.bottom = -130;
    moon.shadow.camera.far = 300;
    this.scene.add(moon);
    this.scene.add(new THREE.AmbientLight(0x33406a, 1.4));

    const mats = makeMaterials();
    this.world = buildWorld(this.scene, mats);
    this.mats = mats;
    this.particles = new ParticleSystem(this.scene);
    this.hud = new Hud();

    this.player = new Player(this.scene, new THREE.Vector3(-95, 0, -85), this);
    this.sleighPos = this.world.sleighPos;

    this.santas = this.world.houses.map((h) => new Santa(this.scene, h, mats, this));
    this.elves = [];
    const elfSpawns = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-70, 0, 70),
      new THREE.Vector3(70, 0, -70),
      new THREE.Vector3(35, 0, 35),
      new THREE.Vector3(-35, 0, -35),
      new THREE.Vector3(70, 0, 70),
      new THREE.Vector3(-70, 0, -70),
      new THREE.Vector3(105, 0, 0),
    ];
    for (const s of elfSpawns) this.elves.push(new Elf(this.scene, s, this));

    this.wanted = 0;
    this.wantedTimer = 0;
    this.score = 0;
    this.running = false;
    this.dead = false;
    this.input = new Set();
    this.clock = new THREE.Clock();

    addEventListener('resize', () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(innerWidth, innerHeight);
    });
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.input.add(e.code);
      if (e.code === 'KeyF' && this.running) this.player.attack();
      if (e.code === 'KeyE' && this.running) this.interact();
    });
    addEventListener('keyup', (e) => this.input.delete(e.code));

    this.camera.position.set(this.player.mesh.position.x, 30, this.player.mesh.position.z + 18);
    this.camera.lookAt(this.player.mesh.position);
  }

  start() {
    this.running = true;
    this.loop();
  }

  onSantaAlarm(santa) {
    this.wanted = Math.min(5, this.wanted + 1);
    this.wantedTimer = 20;
    this.hud.flash('SANTA HAS ALARMED THE ELF POLICE!');
    for (const e of this.elves) {
      if (e.mesh.position.distanceTo(santa.mesh.position) < 60) e.alert(this.player.mesh.position);
    }
  }

  onElfSpotted(elf) {
    this.wanted = Math.min(5, this.wanted + 1);
    this.wantedTimer = 20;
  }

  onElfDown(elf) {
    this.particles.burst(
      elf.mesh.position.clone().setY(1),
      26,
      0xcc1111,
      7,
      0.9
    );
    this.particles.burst(elf.mesh.position.clone().setY(1), 10, 0x2e7d32, 5, 0.7);
    this.hud.flash('ELF DOWN');
    this.wanted = Math.min(5, this.wanted + 1);
    this.wantedTimer = 20;
    for (const e of this.elves) {
      if (!e.dead && e.mesh.position.distanceTo(elf.mesh.position) < 40) e.alert(this.player.mesh.position);
    }
  }

  elfHitPlayer(elf, _elfPos) {
    this.player.takeDamage(9 + this.wanted * 2);
    this.particles.burst(this.player.mesh.position.clone().setY(1.2), 10, 0xcc1111, 4, 0.5);
    if (this.player.hp <= 0 && !this.dead) this.die();
  }

  playerVisibleTo(fromPos) {
    const dir = new THREE.Vector3().subVectors(this.player.mesh.position, fromPos).setY(0);
    const dist = dir.length();
    if (dist > 30) return false;
    for (const c of this.world.colliders) {
      if (c.radius) continue;
      const steps = 6;
      for (let i = 1; i < steps; i++) {
        const p = fromPos.clone().lerp(this.player.mesh.position, i / steps);
        if (
          Math.abs(p.x - c.x) < c.hw &&
          Math.abs(p.z - c.z) < c.hd
        ) {
          return false;
        }
      }
    }
    void dir;
    void dist;
    return true;
  }

  hasPlayerSeen() {
    return this.playerVisibleTo(this.elves.find((e) => e.state === 'chase')?.mesh.position ?? new THREE.Vector3());
  }

  meleeAttack(player) {
    const fwd = new THREE.Vector3(Math.sin(player.mesh.rotation.y), 0, Math.cos(player.mesh.rotation.y));
    let hit = false;
    for (const e of this.elves) {
      if (e.dead) continue;
      const to = new THREE.Vector3().subVectors(e.mesh.position, player.mesh.position).setY(0);
      const dist = to.length();
      if (dist > 2.2) continue;
      to.normalize();
      if (to.dot(fwd) > 0.4) {
        e.hurt(50, player.mesh.position);
        hit = true;
      }
    }
    const santaHit = this.santas.find(
      (s) => s.mesh.position.distanceTo(player.mesh.position) < 2.2
    );
    if (santaHit) {
      santaHit.mesh.position.addScaledVector(fwd, 2);
      santaHit.onTheft();
      this.particles.burst(santaHit.mesh.position.clone().setY(1.4), 8, 0xcc1111, 4, 0.5);
      hit = true;
    }
    if (hit) this.particles.burst(player.mesh.position.clone().addScaledVector(fwd, 1.4).setY(1.1), 6, 0xffffff, 3, 0.3);
    return hit;
  }

  interact() {
    const p = this.player.mesh.position;

    if (p.distanceTo(this.sleighPos) < 5 && this.player.carried > 0) {
      const value = this.player.carried * 100;
      this.score += value;
      this.hud.flash(`+${value} BANKED`);
      this.player.carried = 0;
      this.hud.setScore(this.score);
      this.hud.setCarried(0);
      return;
    }

    let best = null;
    let bestD = 3.2;
    for (const s of this.santas) {
      if (s.gifts.length === 0) continue;
      const d = s.mesh.position.distanceTo(p);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best) {
      best.stealGift();
      this.player.carried++;
      this.hud.setCarried(this.player.carried);
      this.particles.burst(best.mesh.position.clone().setY(1), 8, 0xffc107, 3, 0.5);
    }
  }

  promptText() {
    const p = this.player.mesh.position;
    if (p.distanceTo(this.sleighPos) < 5 && this.player.carried > 0) return 'E — deliver loot';
    for (const s of this.santas) {
      if (s.gifts.length === 0) continue;
      if (s.mesh.position.distanceTo(p) < 3.2) return 'E — steal present';
    }
    return null;
  }

  die() {
    this.dead = true;
    document.getElementById('dead-screen').style.display = 'flex';
    this.particles.burst(this.player.mesh.position.clone().setY(1), 40, 0xcc1111, 8, 1.2);
    setTimeout(() => {
      document.getElementById('dead-screen').style.display = 'none';
      this.player.reset();
      this.wanted = 0;
      this.wantedTimer = 0;
      this.hud.setWanted(0);
      this.dead = false;
    }, 2500);
  }

  updateCamera(dt) {
    const p = this.player.mesh.position;
    const target = new THREE.Vector3(p.x, 26, p.z + 15);
    this.camera.position.lerp(target, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(p.x, 1, p.z);
  }

  loop = () => {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.running && !this.dead) {
      this.player.update(dt, this.input, this.camera);
      for (const s of this.santas) s.update(dt, this.player.mesh.position);
      for (const e of this.elves) e.update(dt, this.player.mesh.position);

      if (this.wantedTimer > 0) {
        this.wantedTimer -= dt;
        if (this.wantedTimer <= 0) {
          this.wanted = Math.max(0, this.wanted - 1);
          this.wantedTimer = this.wanted > 0 ? 15 : 0;
          this.hud.setWanted(this.wanted);
        }
      }

      this.hud.setHealth(this.player.hp);
      this.hud.setWanted(this.wanted);
      this.hud.showPrompt(this.promptText());
    }

    this.particles.update(dt);
    updateSnow(this.world, dt);
    this.updateCamera(dt);
    this.hud.update(dt, this);
    this.renderer.render(this.scene, this.camera);
  };
}

const game = new Game();

document.getElementById('play-btn').addEventListener('click', () => {
  document.getElementById('title-screen').style.display = 'none';
  game.start();
});

window.game = game;
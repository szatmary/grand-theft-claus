import * as THREE from 'three';

export class ParticleSystem {
  constructor(scene, max = 400) {
    this.scene = scene;
    this.max = max;
    this.geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(max * 3);
    this.velocities = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.mat = new THREE.PointsMaterial({
      color: 0xcc1111, size: 0.3, transparent: true, opacity: 0.95, depthWrite: false,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
  }

  burst(pos, count, color, speed = 6, life = 0.8) {
    this.mat.color.setHex(color);
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      this.positions[idx * 3] = pos.x;
      this.positions[idx * 3 + 1] = pos.y;
      this.positions[idx * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const up = Math.random() * speed;
      const out = Math.random() * speed * 0.7;
      this.velocities[idx * 3] = Math.cos(a) * out;
      this.velocities[idx * 3 + 1] = up;
      this.velocities[idx * 3 + 2] = Math.sin(a) * out;
      this.life[idx] = life * (0.6 + Math.random() * 0.6);
    }
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      this.velocities[i * 3 + 1] -= 14 * dt;
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
      if (this.positions[i * 3 + 1] < 0.05) {
        this.positions[i * 3 + 1] = 0.05;
        this.velocities[i * 3 + 1] *= -0.3;
        this.velocities[i * 3] *= 0.7;
        this.velocities[i * 3 + 2] *= 0.7;
      }
    }
    if (any) this.geo.attributes.position.needsUpdate = true;
  }
}
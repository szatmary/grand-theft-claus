import * as THREE from 'three';

const C = {
  snow: 0xdfe9f5,
  snowBlue: 0xc3d4ec,
  road: 0x2a2f3a,
  roadLine: 0xd8c86a,
  roofA: 0x8c2f2f,
  roofB: 0x2f5d8c,
  roofC: 0x3d7a3f,
  wallA: 0xb08a5e,
  wallB: 0x9a9fa8,
  wallC: 0x7a5c48,
  trunk: 0x5a4632,
  pine: 0x1e4d2b,
  lampGlow: 0xffd9a0,
  giftColors: [0xd32f2f, 0x2e7d32, 0x1565c0, 0xf9a825, 0x8e24aa, 0x00838f],
};

export function makeMaterials() {
  const m = {};
  for (const [k, v] of Object.entries(C)) {
    if (k === 'giftColors') continue;
    m[k] = new THREE.MeshLambertMaterial({ color: v });
  }
  m.gift = C.giftColors.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  m.lamp = new THREE.MeshBasicMaterial({ color: C.lampGlow });
  m.window = new THREE.MeshBasicMaterial({ color: 0xffc46b });
  m.dark = new THREE.MeshLambertMaterial({ color: 0x1c2230 });
  return m;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeHouse(mats, variant, colliders) {
  const g = new THREE.Group();
  const w = 13 + (variant % 3) * 1.5;
  const d = 10;
  const h = 5;
  const wall = [mats.wallA, mats.wallB, mats.wallC][variant % 3];
  const roof = [mats.roofA, mats.roofB, mats.roofC][(variant * 2 + 1) % 3];

  g.add(box(w, h, d, wall, 0, h / 2, 0));

  const roofGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4, 4);
  const roofMesh = new THREE.Mesh(roofGeo, roof);
  roofMesh.position.y = h + 2;
  roofMesh.rotation.y = Math.PI / 4;
  roofMesh.castShadow = true;
  g.add(roofMesh);

  g.add(box(1.6, 2.8, 0.2, mats.dark, 0, 1.4, d / 2 + 0.05));
  for (const wx of [-w / 4, w / 4]) {
    const win = box(1.8, 1.6, 0.15, mats.window, wx, 2.6, d / 2 + 0.05);
    win.castShadow = false;
    g.add(win);
  }
  const chimney = box(1, 2.4, 1, wall, w / 4, h + 2.6, -d / 4);
  g.add(chimney);

  const porch = box(4, 0.3, 2.5, mats.wallA, 0, 0.15, d / 2 + 1.25);
  g.add(porch);

  colliders.push({ x: 0, z: 0, hw: w / 2 + 0.3, hd: d / 2 + 0.3, group: g });
  return { group: g, width: w, depth: d, doorZ: d / 2 };
}

function makeTree(mats, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 1.6 * s, 6), mats.trunk);
  trunk.position.y = 0.8 * s;
  trunk.castShadow = true;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    const r = (2.2 - i * 0.6) * s;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 2.2 * s, 7), mats.pine);
    cone.position.y = (1.8 + i * 1.5) * s;
    cone.castShadow = true;
    g.add(cone);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8 * s, 0.9 * s, 7), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  cap.position.y = 5.1 * s;
  g.add(cap);
  return g;
}

function makeLampPost(mats) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.5, 6), mats.dark);
  pole.position.y = 2.75;
  g.add(pole);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), mats.lamp);
  head.position.y = 5.6;
  g.add(head);
  const light = new THREE.PointLight(0xffd9a0, 25, 26, 1.8);
  light.position.y = 5.4;
  g.add(light);
  return g;
}

function makeFence(mats, len) {
  const g = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.18, 1.1, 0.18);
  const railGeo = new THREE.BoxGeometry(len, 0.12, 0.1);
  const n = Math.max(2, Math.round(len / 2.2));
  for (let i = 0; i <= n; i++) {
    const post = new THREE.Mesh(postGeo, mats.wallA);
    post.position.set(-len / 2 + (i * len) / n, 0.55, 0);
    g.add(post);
  }
  for (const y of [0.35, 0.8]) {
    const rail = new THREE.Mesh(railGeo, mats.wallA);
    rail.position.y = y;
    g.add(rail);
  }
  return g;
}

function makeSleigh(mats) {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: 0xb71c1c });
  const gold = new THREE.MeshLambertMaterial({ color: 0xffc107, emissive: 0x4a3000 });
  g.add(box(3.4, 0.8, 1.6, red, 0, 0.9, 0));
  g.add(box(1, 1.4, 1.6, red, -1.4, 1.6, 0));
  for (const side of [-0.85, 0.85]) {
    const runner = box(3.8, 0.15, 0.15, gold, 0, 0.3, side);
    g.add(runner);
  }
  const glow = new THREE.PointLight(0xffc107, 12, 14, 2);
  glow.position.y = 2;
  g.add(glow);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 2.4, 6, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffc107, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 3;
  g.add(beam);
  return g;
}

export function makeGift(mats, seed = 0) {
  const g = new THREE.Group();
  const mat = mats.gift[seed % mats.gift.length];
  const s = 0.55 + (seed % 3) * 0.12;
  g.add(box(s, s, s, mat, 0, s / 2, 0));
  const ribbon = new THREE.MeshLambertMaterial({ color: 0xffffff });
  g.add(box(s * 1.05, s * 0.18, s * 1.05, ribbon, 0, s * 0.75, 0));
  g.add(box(s * 0.18, s * 1.05, s * 1.05, ribbon, 0, s / 2, 0));
  return g;
}

export function buildWorld(scene, mats) {
  const colliders = [];
  const WORLD = 220;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD, WORLD),
    new THREE.MeshLambertMaterial({ color: C.snow })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshLambertMaterial({ color: C.road });
  const lineMat = new THREE.MeshLambertMaterial({ color: C.roadLine });
  const roads = [];
  for (const p of [-70, 0, 70]) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, 10), roadMat);
    h.rotation.x = -Math.PI / 2;
    h.position.set(0, 0.02, p);
    h.receiveShadow = true;
    scene.add(h);
    roads.push({ x: 0, z: p, horizontal: true });
    const v = new THREE.Mesh(new THREE.PlaneGeometry(10, WORLD), roadMat);
    v.rotation.x = -Math.PI / 2;
    v.position.set(p, 0.021, 0);
    v.receiveShadow = true;
    scene.add(v);
    roads.push({ x: p, z: 0, horizontal: false });
    for (let t = -WORLD / 2 + 4; t < WORLD / 2; t += 8) {
      const dashH = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.35), lineMat);
      dashH.rotation.x = -Math.PI / 2;
      dashH.position.set(t, 0.03, p);
      scene.add(dashH);
      const dashV = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3), lineMat);
      dashV.rotation.x = -Math.PI / 2;
      dashV.position.set(p, 0.03, t);
      scene.add(dashV);
    }
  }

  const houses = [];
  const houseSpots = [
    { x: -35, z: -35, ry: Math.PI },
    { x: 35, z: -35, ry: Math.PI },
    { x: -35, z: 35, ry: 0 },
    { x: 35, z: 35, ry: 0 },
    { x: -105, z: -35, ry: Math.PI / 2 },
    { x: -105, z: 35, ry: -Math.PI / 2 },
    { x: 105, z: -35, ry: -Math.PI / 2 },
    { x: 105, z: 35, ry: Math.PI / 2 },
    { x: -35, z: -105, ry: 0 },
    { x: 35, z: -105, ry: Math.PI },
    { x: -35, z: 105, ry: Math.PI },
    { x: 35, z: 105, ry: 0 },
  ];
  houseSpots.forEach((spot, i) => {
    const house = makeHouse(mats, i, colliders);
    house.group.position.set(spot.x, 0, spot.z);
    house.group.rotation.y = spot.ry;
    scene.add(house.group);
    const hw = house.width / 2, hd = house.depth / 2;
    const c = Math.cos(spot.ry), s = Math.sin(spot.ry);
    const wx = spot.x + (hd + 1.5) * s;
    const wz = spot.z + (hd + 1.5) * c;
    houses.push({
      group: house.group,
      porch: new THREE.Vector3(spot.x + (hd + 1.2) * s, 0, spot.z + (hd + 1.2) * c),
      door: new THREE.Vector3(spot.x + (hd + 0.3) * s, 0, spot.z + (hd + 0.3) * c),
      center: new THREE.Vector3(spot.x, 0, spot.z),
    });
    void hw;
  });

  const rng = mulberry32(42);
  for (let i = 0; i < 60; i++) {
    const x = (rng() - 0.5) * (WORLD - 20);
    const z = (rng() - 0.5) * (WORLD - 20);
    if (Math.abs(x) < 14 || Math.abs(z) < 14 || Math.abs(Math.abs(x) - 70) < 12 || Math.abs(Math.abs(z) - 70) < 12) continue;
    if (houses.some((h) => Math.hypot(h.center.x - x, h.center.z - z) < 16)) continue;
    const tree = makeTree(mats, 0.7 + rng() * 0.9);
    tree.position.set(x, 0, z);
    tree.rotation.y = rng() * Math.PI;
    scene.add(tree);
    colliders.push({ x, z, hw: 0.8, hd: 0.8, radius: true });
  }

  for (const p of [-70, 0, 70]) {
    for (const q of [-105, -35, 35, 105]) {
      for (const [lx, lz] of [[p + 6.5, q + 6.5], [p - 6.5, q - 6.5]]) {
        if (Math.abs(lx) > 105 || Math.abs(lz) > 105) continue;
        const lamp = makeLampPost(mats);
        lamp.position.set(lx, 0, lz);
        scene.add(lamp);
        colliders.push({ x: lx, z: lz, hw: 0.3, hd: 0.3, radius: true });
      }
    }
  }

  for (const h of houses) {
    const fence = makeFence(mats, 16);
    const dir = new THREE.Vector3().subVectors(h.porch, h.center).normalize();
    fence.position.copy(h.center).addScaledVector(dir, 9.5);
    fence.position.y = 0;
    fence.lookAt(h.porch.x, 0, h.porch.z);
    scene.add(fence);
  }

  const sleigh = makeSleigh(mats);
  const sleighPos = new THREE.Vector3(-95, 0, -95);
  sleigh.position.copy(sleighPos);
  sleigh.rotation.y = Math.PI / 4;
  scene.add(sleigh);

  const snowGeo = new THREE.BufferGeometry();
  const snowCount = 1200;
  const positions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * WORLD;
    positions[i * 3 + 1] = Math.random() * 40;
    positions[i * 3 + 2] = (Math.random() - 0.5) * WORLD;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snow = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.85 })
  );
  scene.add(snow);

  return { colliders, houses, sleigh, sleighPos, snow, snowCount, WORLD };
}

export function updateSnow(world, dt) {
  const pos = world.snow.geometry.attributes.position;
  const arr = pos.array;
  for (let i = 0; i < world.snowCount; i++) {
    arr[i * 3 + 1] -= dt * (2 + (i % 5) * 0.4);
    arr[i * 3] += Math.sin(Date.now() * 0.0003 + i) * dt * 0.6;
    if (arr[i * 3 + 1] < 0) {
      arr[i * 3 + 1] = 38 + Math.random() * 4;
      arr[i * 3] = (Math.random() - 0.5) * world.WORLD;
      arr[i * 3 + 2] = (Math.random() - 0.5) * world.WORLD;
    }
  }
  pos.needsUpdate = true;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
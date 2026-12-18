import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

function lam(color, emissive = 0x000000) {
  return new THREE.MeshLambertMaterial({ color, emissive });
}

function makeHumanoid(opts) {
  const g = new THREE.Group();
  const {
    coat = 0x222222, pants = 0x111111, skin = 0xe0ac69, hat = null,
    height = 1.8, beard = null, badge = null, scale = 1,
  } = opts;

  const legL = box(0.22, height * 0.42, 0.24, lam(pants), -0.15, height * 0.21, 0);
  const legR = box(0.22, height * 0.42, 0.24, lam(pants), 0.15, height * 0.21, 0);
  legL.name = 'legL';
  legR.name = 'legR';
  g.add(legL, legR);

  const torso = box(0.62, height * 0.36, 0.34, lam(coat), 0, height * 0.6, 0);
  torso.name = 'torso';
  g.add(torso);

  const armL = box(0.16, height * 0.34, 0.18, lam(coat), -0.4, height * 0.62, 0);
  const armR = box(0.16, height * 0.34, 0.18, lam(coat), 0.4, height * 0.62, 0);
  armL.name = 'armL';
  armR.name = 'armR';
  g.add(armL, armR);

  const head = box(0.34, 0.34, 0.34, lam(skin), 0, height * 0.88, 0);
  head.name = 'head';
  g.add(head);

  if (beard) {
    const b = box(0.36, 0.22, 0.1, lam(beard), 0, height * 0.8, 0.17);
    g.add(b);
  }
  if (hat) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 8), lam(hat));
    h.position.set(0, height * 1.08, 0);
    h.castShadow = true;
    g.add(h);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), lam(0xffffff));
    pom.position.set(0, height * 1.3, 0);
    g.add(pom);
  }
  if (badge) {
    const b = box(0.12, 0.12, 0.04, lam(badge, 0x554400), -0.18, height * 0.68, 0.19);
    g.add(b);
  }

  g.scale.setScalar(scale);
  return g;
}

export function makePlayerModel() {
  return makeHumanoid({ coat: 0x1a1a24, pants: 0x14141c, skin: 0xd9a066, hat: 0x1a1a24, height: 1.8 });
}

export function makeSantaModel() {
  return makeHumanoid({
    coat: 0xc62828, pants: 0xc62828, skin: 0xf0c8a0, hat: 0xc62828, beard: 0xf5f5f5, height: 1.75, scale: 1.05,
  });
}

export function makeElfModel() {
  const e = makeHumanoid({
    coat: 0x2e7d32, pants: 0xc62828, skin: 0xf0c8a0, hat: 0x2e7d32, height: 1.25, scale: 1,
  });
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), lam(0xf0c8a0));
  earL.position.set(-0.2, 1.16, 0);
  earL.rotation.z = Math.PI / 2.4;
  const earR = earL.clone();
  earR.position.x = 0.2;
  earR.rotation.z = -Math.PI / 2.4;
  e.add(earL, earR);
  const baton = box(0.08, 0.55, 0.08, lam(0x111111), 0.4, 0.75, 0.25);
  baton.name = 'baton';
  e.add(baton);
  const badge = box(0.12, 0.12, 0.05, lam(0xffc107, 0x664400), -0.18, 0.88, 0.19);
  e.add(badge);
  return e;
}

function animateWalk(group, t, speed) {
  const legL = group.getObjectByName('legL');
  const legR = group.getObjectByName('legR');
  const armL = group.getObjectByName('armL');
  const armR = group.getObjectByName('armR');
  if (!legL) return;
  const swing = Math.sin(t * (4 + speed * 2)) * Math.min(0.7, 0.25 + speed * 0.12);
  legL.rotation.x = swing;
  legR.rotation.x = -swing;
  armL.rotation.x = -swing * 0.8;
  armR.rotation.x = swing * 0.8;
}

export function animateIdle(group, t) {
  animateWalk(group, t, 0);
}

export { animateWalk };

const loader = new GLTFLoader();

export function loadModel(url) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      () => resolve(null)
    );
  });
}
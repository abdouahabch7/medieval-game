import * as THREE from 'three';

interface SparkParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
}

interface DustParticle {
  active: boolean;
  life: number;
  maxLife: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
}

export interface ParticleSystem {
  emitSparks: (origin: THREE.Vector3, count: number, colorHex?: number) => void;
  emitDust: (origin: THREE.Vector3, count: number) => void;
  emitParryRing: (origin: THREE.Vector3) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createParticleSystem(scene: THREE.Scene): ParticleSystem {
  const sparkCount = 48;
  const dustCount = 24;

  const sparkGeo = new THREE.BoxGeometry(0.022, 0.022, 0.14);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffd97d,
    transparent: true,
    opacity: 0.95,
  });
  const sparkInst = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparkInst.frustumCulled = false;
  scene.add(sparkInst);

  const dustGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const dustMat = new THREE.MeshStandardMaterial({
    color: 0xdccdb8,
    roughness: 0.95,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustInst.frustumCulled = false;
  scene.add(dustInst);

  const ringGeo = new THREE.RingGeometry(0.14, 0.21, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a6,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.visible = false;
  scene.add(ringMesh);
  let ringLife = 0;
  const ringMaxLife = 0.28;

  const sparks: SparkParticle[] = Array.from({ length: sparkCount }, () => ({
    active: false,
    life: 0,
    maxLife: 0.35,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    scale: 1,
  }));

  const dusts: DustParticle[] = Array.from({ length: dustCount }, () => ({
    active: false,
    life: 0,
    maxLife: 0.45,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    scale: 1,
  }));

  const _dummy = new THREE.Object3D();
  const _lookTarget = new THREE.Vector3();
  const _color = new THREE.Color();

  // Initialize hidden matrices
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < sparkCount; i++) {
    sparkInst.setMatrixAt(i, _dummy.matrix);
    sparkInst.setColorAt(i, _color.setHex(0xffd97d));
  }
  for (let i = 0; i < dustCount; i++) {
    dustInst.setMatrixAt(i, _dummy.matrix);
  }
  sparkInst.instanceMatrix.needsUpdate = true;
  if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
  dustInst.instanceMatrix.needsUpdate = true;

  let sparkCursor = 0;
  let dustCursor = 0;

  return {
    emitSparks: (origin: THREE.Vector3, count: number, colorHex = 0xffdf85) => {
      _color.setHex(colorHex);
      for (let c = 0; c < count; c++) {
        const p = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % sparkCount;
        p.active = true;
        p.life = 0;
        p.maxLife = 0.22 + Math.random() * 0.22;
        p.pos.copy(origin);
        const theta = Math.random() * Math.PI * 2;
        const speed = 2.6 + Math.random() * 4.4;
        p.vel.set(
          Math.cos(theta) * speed,
          1.4 + Math.random() * 3.4,
          Math.sin(theta) * speed,
        );
        p.scale = 0.7 + Math.random() * 0.8;
        sparkInst.setColorAt((sparkCursor + sparkCount - 1) % sparkCount, _color);
      }
      if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
    },

    emitDust: (origin: THREE.Vector3, count: number) => {
      for (let c = 0; c < count; c++) {
        const d = dusts[dustCursor];
        dustCursor = (dustCursor + 1) % dustCount;
        d.active = true;
        d.life = 0;
        d.maxLife = 0.35 + Math.random() * 0.25;
        d.pos.set(
          origin.x + (Math.random() - 0.5) * 0.45,
          0.08,
          origin.z + (Math.random() - 0.5) * 0.45,
        );
        d.vel.set((Math.random() - 0.5) * 1.4, 0.55 + Math.random() * 0.65, (Math.random() - 0.5) * 1.4);
        d.scale = 0.6 + Math.random() * 0.7;
      }
    },

    emitParryRing: (origin: THREE.Vector3) => {
      ringMesh.position.copy(origin);
      ringMesh.visible = true;
      ringLife = 0.001;
      ringMesh.scale.setScalar(1);
      ringMat.opacity = 0.9;
    },

    update: (dt: number) => {
      let sparkDirty = false;
      for (let i = 0; i < sparkCount; i++) {
        const p = sparks[i];
        if (!p.active) continue;
        sparkDirty = true;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          sparkInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        p.vel.y -= 11.5 * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < 0.03) {
          p.pos.y = 0.03;
          p.vel.y *= -0.35;
        }
        const fade = 1 - p.life / p.maxLife;
        _dummy.position.copy(p.pos);
        _lookTarget.copy(p.pos).add(p.vel);
        _dummy.lookAt(_lookTarget);
        _dummy.scale.set(p.scale * fade, p.scale * fade, p.scale * (0.6 + fade));
        _dummy.updateMatrix();
        sparkInst.setMatrixAt(i, _dummy.matrix);
      }
      if (sparkDirty) sparkInst.instanceMatrix.needsUpdate = true;

      let dustDirty = false;
      for (let i = 0; i < dustCount; i++) {
        const d = dusts[i];
        if (!d.active) continue;
        dustDirty = true;
        d.life += dt;
        if (d.life >= d.maxLife) {
          d.active = false;
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          dustInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        d.pos.addScaledVector(d.vel, dt);
        d.vel.multiplyScalar(Math.max(0, 1 - 3 * dt));
        const t = d.life / d.maxLife;
        const s = d.scale * (0.8 + t * 1.4) * (1 - t);
        _dummy.position.copy(d.pos);
        _dummy.rotation.set(t * 1.5, t * 2.1, 0);
        _dummy.scale.setScalar(Math.max(0.001, s));
        _dummy.updateMatrix();
        dustInst.setMatrixAt(i, _dummy.matrix);
      }
      if (dustDirty) dustInst.instanceMatrix.needsUpdate = true;

      if (ringLife > 0) {
        ringLife += dt;
        if (ringLife >= ringMaxLife) {
          ringLife = 0;
          ringMesh.visible = false;
        } else {
          const t = ringLife / ringMaxLife;
          ringMesh.scale.setScalar(1 + t * 4.5);
          ringMat.opacity = (1 - t) * 0.85;
          ringMesh.lookAt(scene.position.x, ringMesh.position.y + 1, scene.position.z + 4);
        }
      }
    },

    dispose: () => {
      scene.remove(sparkInst);
      scene.remove(dustInst);
      scene.remove(ringMesh);
      sparkGeo.dispose();
      sparkMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
    },
  };
}

import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface CloisterWorld {
  group: THREE.Group;
  arenaRadius: number;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createCloisterWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CloisterWorld {
  const group = new THREE.Group();
  const arenaRadius = 7.6;

  // Shared materials & geometry tracker (for clean disposal)
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Warm golden-hour sky dome & matched atmospheric fog
  const horizonColor = new THREE.Color('#eedcc3');
  scene.background = horizonColor;
  scene.fog = new THREE.FogExp2('#ead9c1', 0.0115);

  const skyGeo = track(new THREE.SphereGeometry(125, 32, 20));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#6f9cc4') },
        uMidColor: { value: new THREE.Color('#b8cde0') },
        uHorizonColor: { value: new THREE.Color('#f2dfc4') },
        uSunDir: { value: new THREE.Vector3(16, 22, 12).normalize() },
        uSunColor: { value: new THREE.Color('#fff4d4') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          float sunAmt = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          col += uSunColor * pow(sunAmt, 14.0) * 0.24;
          col += uSunColor * pow(sunAmt, 180.0) * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 3-Point + Warm/Cool Natural Sun Lighting Rig (<= 3 shadow casters)
  const hemiLight = new THREE.HemisphereLight(0xc2dcf0, 0x735e46, 0.8);
  hemiLight.position.set(0, 24, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0cc, 2.35);
  sunLight.position.set(16, 22, 12);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 55;
  const d = 15;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  sunLight.shadow.radius = 2.5;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xd9e9f7, 0.68);
  rimLight.position.set(-14, 10, -16);
  scene.add(rimLight);

  const grassMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.meadowMap,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const flagstoneMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.flagstoneMap,
      normalMap: textures.flagstoneNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.flagstoneRoughness,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const ashlarMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.ashlarMap,
      normalMap: textures.ashlarNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.84,
      metalness: 0.03,
    }),
  );
  const carvedStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4c6b1,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const darkStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b8d79,
      roughness: 0.82,
      metalness: 0.03,
    }),
  );
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.terracottaMap,
      normalMap: textures.terracottaNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const oakMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.oakMap,
      normalMap: textures.oakNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.76,
      metalness: 0.04,
    }),
  );
  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcfa04c,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.2,
    }),
  );
  const ironMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b3835,
      roughness: 0.48,
      metalness: 0.82,
    }),
  );
  const steelPropMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc5ccd4,
      roughnessMap: textures.steelRoughness,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe09a,
      emissive: 0xffa83b,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );

  // 1. Expansive Rolling Meadow Beyond Cloister (multi-ring so it never pokes through courtyard)
  const terrainGeo = track(new THREE.RingGeometry(12.2, 98, 64, 18));
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainPos = terrainGeo.attributes.position;
  for (let i = 0; i < terrainPos.count; i++) {
    const x = terrainPos.getX(i);
    const z = terrainPos.getZ(i);
    const dist = Math.hypot(x, z);
    const blend = THREE.MathUtils.smoothstep(dist, 13.5, 22);
    const hill =
      Math.sin(x * 0.065) * Math.cos(z * 0.055) * 2.6 +
      Math.sin(x * 0.032 + 1.2) * 1.4 +
      Math.max(0, (dist - 20) * 0.095);
    terrainPos.setY(i, -0.14 + blend * hill);
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, grassMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Courtyard Flagstone Pavement (25m x 25m) & Recessed Cloister Walkways
  const courtyardGeo = track(new THREE.BoxGeometry(25.2, 0.16, 25.2));
  const courtyardMesh = new THREE.Mesh(courtyardGeo, flagstoneMat);
  courtyardMesh.position.y = -0.08;
  courtyardMesh.receiveShadow = true;
  group.add(courtyardMesh);

  // Inner courtyard grass/moss border beds (4 corner lawns framing the dueling ring)
  const cornerLawnGeo = track(new THREE.BoxGeometry(3.2, 0.03, 3.2));
  const cornerLawnCurbGeo = track(new THREE.BoxGeometry(3.38, 0.07, 3.38));
  for (const [cx, cz] of [
    [-7.8, -7.8],
    [7.8, -7.8],
    [-7.8, 7.8],
    [7.8, 7.8],
  ]) {
    const curb = new THREE.Mesh(cornerLawnCurbGeo, carvedStoneMat);
    curb.position.set(cx, 0.035, cz);
    curb.receiveShadow = true;
    group.add(curb);
    const lawn = new THREE.Mesh(cornerLawnGeo, grassMat);
    lawn.position.set(cx, 0.048, cz);
    lawn.receiveShadow = true;
    group.add(lawn);
  }

  // 3. Circular Dueling Ring Stone Curb & Inlaid Brass Compass Medallion
  const ringCurbGeo = track(new THREE.RingGeometry(arenaRadius - 0.34, arenaRadius + 0.34, 64));
  ringCurbGeo.rotateX(-Math.PI / 2);
  const ringCurbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9b9a3,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const ringCurb = new THREE.Mesh(ringCurbGeo, ringCurbMat);
  ringCurb.position.y = 0.02;
  ringCurb.receiveShadow = true;
  group.add(ringCurb);

  const outerRingGeo = track(new THREE.RingGeometry(arenaRadius - 0.12, arenaRadius + 0.12, 64));
  outerRingGeo.rotateX(-Math.PI / 2);
  const outerRing = new THREE.Mesh(outerRingGeo, brassMat);
  outerRing.position.y = 0.026;
  outerRing.receiveShadow = true;
  group.add(outerRing);

  const innerRingGeo = track(new THREE.RingGeometry(2.12, 2.22, 48));
  innerRingGeo.rotateX(-Math.PI / 2);
  const innerRing = new THREE.Mesh(innerRingGeo, brassMat);
  innerRing.position.y = 0.025;
  group.add(innerRing);

  // Cardinal brass inlay spokes & central compass rose medallion
  const tickGeo = track(new THREE.BoxGeometry(0.14, 0.014, 0.58));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, brassMat);
    tick.position.set(Math.sin(angle) * arenaRadius, 0.026, Math.cos(angle) * arenaRadius);
    tick.rotation.y = angle;
    group.add(tick);
  }

  const medallionBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.68, 0.68, 0.016, 24)),
    darkStoneMat,
  );
  medallionBase.position.y = 0.014;
  medallionBase.receiveShadow = true;
  group.add(medallionBase);

  const medallionRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.58, 0.68, 32)),
    brassMat,
  );
  medallionRing.rotation.x = -Math.PI / 2;
  medallionRing.position.y = 0.024;
  group.add(medallionRing);

  const rayGeo = track(new THREE.BoxGeometry(0.08, 0.012, 1.12));
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(rayGeo, brassMat);
    ray.position.y = 0.023;
    ray.rotation.y = (i * Math.PI) / 4;
    group.add(ray);
  }

  // 4. Four-Sided Monastery Cloister Arcade (Arches, Sculpted Columns, Timber Braces, Swallowtail Banners)
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.35, 0);
  archShape.lineTo(-1.35, 2.15);
  archShape.absarc(0, 2.15, 0.96, Math.PI, 0, true);
  archShape.lineTo(1.35, 0);
  archShape.lineTo(1.35, 3.5);
  archShape.lineTo(-1.35, 3.5);
  archShape.closePath();

  const archExtrude = track(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 2,
    }),
  );
  archExtrude.translate(0, 0, -0.24);

  // Sculpted Lathe column shaft with slight entasis
  const colProfile = [
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.2, 0.14),
    new THREE.Vector2(0.19, 1.15),
    new THREE.Vector2(0.165, 2.12),
    new THREE.Vector2(0.21, 2.25),
  ];
  const pillarShaftGeo = track(new THREE.LatheGeometry(colProfile, 14));
  const pillarBaseGeo = track(new THREE.BoxGeometry(0.56, 0.24, 0.56));
  const pillarCapGeo = track(new THREE.BoxGeometry(0.6, 0.22, 0.6));
  const archivoltGeo = track(new THREE.TorusGeometry(0.98, 0.075, 8, 18, Math.PI));
  const keystoneGeo = track(new THREE.BoxGeometry(0.22, 0.28, 0.58));
  const rafterGeo = track(new THREE.BoxGeometry(0.12, 0.14, 2.8));
  const ridgeCapGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 23.2, 8, 1, false, 0, Math.PI));
  const kneeBraceGeo = track(new THREE.BoxGeometry(0.12, 0.55, 0.14));
  const roofSlopeGeo = track(new THREE.BoxGeometry(22.8, 0.22, 3.3));
  const eaveBeamGeo = track(new THREE.BoxGeometry(22.4, 0.24, 0.28));
  const plinthCurbGeo = track(new THREE.BoxGeometry(22.0, 0.18, 0.7));

  const arcadeOffset = 10.6;
  const baySpacing = 2.7;
  const bayCount = 7;

  // Swallowtail heraldic banner shape
  const bannerShape = new THREE.Shape();
  bannerShape.moveTo(-0.38, 0.88);
  bannerShape.lineTo(0.38, 0.88);
  bannerShape.lineTo(0.38, -0.72);
  bannerShape.lineTo(0, -0.95);
  bannerShape.lineTo(-0.38, -0.72);
  bannerShape.closePath();
  const bannerGeo = track(
    new THREE.ExtrudeGeometry(bannerShape, {
      depth: 0.015,
      bevelEnabled: false,
    }),
  );

  const banners: THREE.Mesh[] = [];
  const bannerColors = [0x4f6d4a, 0x7c3b2e, 0x355c6e, 0x8a6427];

  for (let side = 0; side < 4; side++) {
    const wing = new THREE.Group();
    wing.rotation.y = (side * Math.PI) / 2;

    const backWallGeo = track(new THREE.BoxGeometry(22.6, 3.65, 0.45));
    const backWall = new THREE.Mesh(backWallGeo, ashlarMat);
    backWall.position.set(0, 1.825, -arcadeOffset - 2.35);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    wing.add(backWall);

    const plinthCurb = new THREE.Mesh(plinthCurbGeo, darkStoneMat);
    plinthCurb.position.set(0, 0.09, -arcadeOffset);
    plinthCurb.receiveShadow = true;
    wing.add(plinthCurb);

    const roof = new THREE.Mesh(roofSlopeGeo, terracottaMat);
    roof.position.set(0, 3.88, -arcadeOffset - 1.05);
    roof.rotation.x = 0.28;
    roof.castShadow = true;
    roof.receiveShadow = true;
    wing.add(roof);

    const ridgeCap = new THREE.Mesh(ridgeCapGeo, terracottaMat);
    ridgeCap.rotation.z = Math.PI / 2;
    ridgeCap.position.set(0, 4.35, -arcadeOffset - 2.55);
    wing.add(ridgeCap);

    const beam = new THREE.Mesh(eaveBeamGeo, oakMat);
    beam.position.set(0, 3.5, -arcadeOffset + 0.36);
    beam.castShadow = true;
    wing.add(beam);

    const startX = -((bayCount - 1) * baySpacing) / 2;
    for (let b = 0; b < bayCount; b++) {
      const bx = startX + b * baySpacing;
      const archMesh = new THREE.Mesh(archExtrude, ashlarMat);
      archMesh.position.set(bx, 0, -arcadeOffset);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      wing.add(archMesh);

      const archivolt = new THREE.Mesh(archivoltGeo, carvedStoneMat);
      archivolt.position.set(bx, 2.15, -arcadeOffset + 0.24);
      wing.add(archivolt);

      const keystone = new THREE.Mesh(keystoneGeo, carvedStoneMat);
      keystone.position.set(bx, 3.16, -arcadeOffset);
      wing.add(keystone);

      const rafter = new THREE.Mesh(rafterGeo, oakMat);
      rafter.position.set(bx, 3.74, -arcadeOffset - 1.05);
      rafter.rotation.x = 0.28;
      wing.add(rafter);

      const colX = bx - baySpacing * 0.5;
      const pBase = new THREE.Mesh(pillarBaseGeo, carvedStoneMat);
      pBase.position.set(colX, 0.14, -arcadeOffset);
      pBase.castShadow = true;
      pBase.receiveShadow = true;
      wing.add(pBase);

      const pShaft = new THREE.Mesh(pillarShaftGeo, carvedStoneMat);
      pShaft.position.set(colX, 0.25, -arcadeOffset);
      pShaft.castShadow = true;
      pShaft.receiveShadow = true;
      wing.add(pShaft);

      const pCap = new THREE.Mesh(pillarCapGeo, carvedStoneMat);
      pCap.position.set(colX, 2.55, -arcadeOffset);
      pCap.castShadow = true;
      wing.add(pCap);

      // Diagonal timber eave bracket
      const brace = new THREE.Mesh(kneeBraceGeo, oakMat);
      brace.position.set(colX, 3.22, -arcadeOffset + 0.26);
      brace.rotation.x = -0.58;
      wing.add(brace);
    }

    const endColX = startX + (bayCount - 0.5) * baySpacing;
    const eBase = new THREE.Mesh(pillarBaseGeo, carvedStoneMat);
    eBase.position.set(endColX, 0.14, -arcadeOffset);
    wing.add(eBase);
    const eShaft = new THREE.Mesh(pillarShaftGeo, carvedStoneMat);
    eShaft.position.set(endColX, 0.25, -arcadeOffset);
    wing.add(eShaft);
    const eCap = new THREE.Mesh(pillarCapGeo, carvedStoneMat);
    eCap.position.set(endColX, 2.55, -arcadeOffset);
    wing.add(eCap);

    // Hanging monastery heraldic banners with brass rod & finials
    for (const bx of [-5.4, 5.4]) {
      const bMat = track(
        new THREE.MeshPhysicalMaterial({
          map: textures.linenMap,
          normalMap: textures.linenNormal,
          normalScale: new THREE.Vector2(0.4, 0.4),
          color: bannerColors[side],
          roughness: 0.88,
          sheen: 0.3,
          side: THREE.DoubleSide,
        }),
      );
      const banner = new THREE.Mesh(bannerGeo, bMat);
      banner.position.set(bx, 2.38, -arcadeOffset + 0.36);
      banner.castShadow = true;
      wing.add(banner);
      banners.push(banner);

      const rod = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.028, 0.028, 0.96, 8)),
        ironMat,
      );
      rod.rotation.z = Math.PI / 2;
      rod.position.set(bx, 3.28, -arcadeOffset + 0.36);
      wing.add(rod);

      for (const fDir of [-1, 1]) {
        const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 8, 8)), brassMat);
        finial.position.set(bx + fDir * 0.5, 3.28, -arcadeOffset + 0.36);
        wing.add(finial);
      }
    }

    group.add(wing);
  }

  // 5. Abbey Belltower with Buttresses, Cornices, Lancet Windows & Arched Belfry (North-West Corner)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-14.5, 0, -14.5);
  const towerBase = new THREE.Mesh(track(new THREE.BoxGeometry(4.9, 3.2, 4.9)), darkStoneMat);
  towerBase.position.y = 1.6;
  towerBase.castShadow = true;
  towerGroup.add(towerBase);

  const towerBody = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 8.2, 4.2)), ashlarMat);
  towerBody.position.y = 7.3;
  towerBody.castShadow = true;
  towerGroup.add(towerBody);

  // Corner stone buttresses & horizontal string-course cornices
  const buttressGeo = track(new THREE.BoxGeometry(0.65, 10.6, 0.65));
  for (const [bx, bz] of [
    [-2.05, -2.05],
    [2.05, -2.05],
    [-2.05, 2.05],
    [2.05, 2.05],
  ]) {
    const buttress = new THREE.Mesh(buttressGeo, carvedStoneMat);
    buttress.position.set(bx, 5.3, bz);
    buttress.castShadow = true;
    towerGroup.add(buttress);
  }
  for (const cy of [3.25, 7.4, 11.45]) {
    const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(4.7, 0.24, 4.7)), carvedStoneMat);
    cornice.position.y = cy;
    towerGroup.add(cornice);
  }

  // Recessed dark lancet windows on tower faces
  const lancetGeo = track(new THREE.BoxGeometry(0.55, 1.8, 0.14));
  const lancetFrameGeo = track(new THREE.BoxGeometry(0.75, 2.0, 0.12));
  for (const wy of [5.4, 9.4]) {
    for (const side of [0, 1, 2, 3]) {
      const wGroup = new THREE.Group();
      wGroup.rotation.y = (side * Math.PI) / 2;
      const frame = new THREE.Mesh(lancetFrameGeo, carvedStoneMat);
      frame.position.set(0, wy, 2.12);
      wGroup.add(frame);
      const slit = new THREE.Mesh(lancetGeo, ironMat);
      slit.position.set(0, wy, 2.14);
      wGroup.add(slit);
      towerGroup.add(wGroup);
    }
  }

  // Belfry open arches with corner stone piers & bronze bell
  const belfryPierGeo = track(new THREE.BoxGeometry(0.7, 2.5, 0.7));
  for (const [px, pz] of [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ]) {
    const pier = new THREE.Mesh(belfryPierGeo, carvedStoneMat);
    pier.position.set(px, 12.7, pz);
    pier.castShadow = true;
    towerGroup.add(pier);
  }
  const belfryArchGeo = track(new THREE.TorusGeometry(1.15, 0.18, 8, 16, Math.PI));
  for (let side = 0; side < 4; side++) {
    const bArch = new THREE.Mesh(belfryArchGeo, carvedStoneMat);
    bArch.rotation.y = (side * Math.PI) / 2;
    const dist = 1.65;
    bArch.position.set(Math.sin((side * Math.PI) / 2) * dist, 12.75, Math.cos((side * Math.PI) / 2) * dist);
    towerGroup.add(bArch);
  }
  const belfryCornice = new THREE.Mesh(track(new THREE.BoxGeometry(4.5, 0.28, 4.5)), carvedStoneMat);
  belfryCornice.position.y = 13.95;
  towerGroup.add(belfryCornice);

  const bellGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.05, 0.8),
        new THREE.Vector2(0.32, 0.65),
        new THREE.Vector2(0.42, 0.2),
        new THREE.Vector2(0.56, 0),
      ],
      14,
    ),
  );
  const bellMesh = new THREE.Mesh(bellGeo, brassMat);
  bellMesh.position.y = 12.25;
  towerGroup.add(bellMesh);

  const belfryCap = new THREE.Mesh(track(new THREE.ConeGeometry(3.45, 3.8, 4)), terracottaMat);
  belfryCap.position.y = 15.85;
  belfryCap.rotation.y = Math.PI / 4;
  belfryCap.castShadow = true;
  towerGroup.add(belfryCap);

  const spireCross = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 8)), brassMat);
  spireCross.position.y = 18.1;
  towerGroup.add(spireCross);
  const spireBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.08, 0.08)), brassMat);
  spireBar.position.y = 18.3;
  towerGroup.add(spireBar);
  group.add(towerGroup);

  // 6. Cozy Courtyard Props (Outside the 7.6m Dueling Ring, bottom-center grounded)
  // 6a. Sculpted Tiered Stone Fountain (North-East Corner)
  const fountain = new THREE.Group();
  fountain.position.set(8.2, 0, -8.2);
  const basinPoints = [
    new THREE.Vector2(1.52, 0),
    new THREE.Vector2(1.48, 0.14),
    new THREE.Vector2(1.32, 0.18),
    new THREE.Vector2(1.36, 0.56),
    new THREE.Vector2(1.48, 0.64),
    new THREE.Vector2(1.42, 0.72),
    new THREE.Vector2(1.2, 0.72),
    new THREE.Vector2(1.16, 0.34),
    new THREE.Vector2(0.36, 0.34),
  ];
  const fBasinGeo = track(new THREE.LatheGeometry(basinPoints, 12));
  const fBasin = new THREE.Mesh(fBasinGeo, carvedStoneMat);
  fBasin.castShadow = true;
  fBasin.receiveShadow = true;
  fountain.add(fBasin);

  const fWaterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x457d7f,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
    }),
  );
  const fWater = new THREE.Mesh(track(new THREE.CircleGeometry(1.16, 24)), fWaterMat);
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.y = 0.61;
  fountain.add(fWater);

  const fSpirePoints = [
    new THREE.Vector2(0.34, 0.34),
    new THREE.Vector2(0.24, 0.65),
    new THREE.Vector2(0.18, 1.05),
    new THREE.Vector2(0.56, 1.24),
    new THREE.Vector2(0.52, 1.32),
    new THREE.Vector2(0.14, 1.28),
    new THREE.Vector2(0.12, 1.65),
    new THREE.Vector2(0, 1.76),
  ];
  const fSpire = new THREE.Mesh(track(new THREE.LatheGeometry(fSpirePoints, 16)), carvedStoneMat);
  fSpire.castShadow = true;
  fountain.add(fSpire);

  // Brass spout nozzles & arcing water jets into the fountain basin
  const waterJetMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe8e6,
      transparent: true,
      opacity: 0.58,
      roughness: 0.08,
      clearcoat: 0.9,
    }),
  );
  const spoutGeo = track(new THREE.CylinderGeometry(0.025, 0.036, 0.14, 8));
  for (let j = 0; j < 4; j++) {
    const ang = (j / 4) * Math.PI * 2;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const spout = new THREE.Mesh(spoutGeo, brassMat);
    spout.position.set(cosA * 0.24, 1.24, sinA * 0.24);
    spout.rotation.z = -cosA * (Math.PI / 2 - 0.18);
    spout.rotation.x = sinA * (Math.PI / 2 - 0.18);
    fountain.add(spout);

    const jetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * 0.3, 1.24, sinA * 0.3),
      new THREE.Vector3(cosA * 0.56, 1.18, sinA * 0.56),
      new THREE.Vector3(cosA * 0.78, 0.92, sinA * 0.78),
      new THREE.Vector3(cosA * 0.88, 0.61, sinA * 0.88),
    ]);
    const jetMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(jetCurve, 10, 0.016, 6, false)),
      waterJetMat,
    );
    fountain.add(jetMesh);
  }

  const fRippleMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xcbe8e6,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const fRipple = new THREE.Mesh(track(new THREE.RingGeometry(0.26, 0.34, 24)), fRippleMat);
  fRipple.rotation.x = -Math.PI / 2;
  fRipple.position.y = 0.625;
  fountain.add(fRipple);
  group.add(fountain);

  // 6b. Oak A-Frame Weapon Rack & Training Buckler (South-West Corner)
  const rack = new THREE.Group();
  rack.position.set(-8.4, 0, 7.6);
  rack.rotation.y = Math.PI / 4;
  for (const sx of [-0.76, 0.76]) {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.38, 0.12)), oakMat);
    leg.position.set(sx, 0.69, 0);
    leg.castShadow = true;
    rack.add(leg);
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.08, 0.62)), oakMat);
    foot.position.set(sx, 0.04, 0);
    rack.add(foot);
  }
  const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.09, 0.1)), oakMat);
  railTop.position.set(0, 1.16, 0);
  rack.add(railTop);
  const railBot = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.09, 0.1)), oakMat);
  railBot.position.set(0, 0.36, 0);
  rack.add(railBot);
  const rackBladeShape = new THREE.Shape();
  rackBladeShape.moveTo(-0.028, 0);
  rackBladeShape.lineTo(0.028, 0);
  rackBladeShape.lineTo(0.015, 0.92);
  rackBladeShape.lineTo(0, 1.06);
  rackBladeShape.lineTo(-0.015, 0.92);
  rackBladeShape.closePath();
  const rackBladeGeo = track(
    new THREE.ExtrudeGeometry(rackBladeShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 1,
    }),
  );
  rackBladeGeo.translate(0, -0.53, -0.004);
  const rackPommelGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 10));

  for (let i = -2; i <= 2; i++) {
    const blade = new THREE.Mesh(rackBladeGeo, steelPropMat);
    blade.position.set(i * 0.27, 0.72, 0.085);
    blade.rotation.set(Math.PI - 0.09, 0, 0);
    blade.castShadow = true;
    rack.add(blade);
    const guard = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.028, 0.04)), brassMat);
    guard.position.set(i * 0.27, 1.24, 0.04);
    rack.add(guard);
    const grip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.18, 8)), oakMat);
    grip.position.set(i * 0.27, 1.34, 0.03);
    rack.add(grip);
    const pommel = new THREE.Mesh(rackPommelGeo, brassMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.set(i * 0.27, 1.44, 0.022);
    rack.add(pommel);
  }
  // Leaning wooden training buckler with brass boss
  const bucklerGroup = new THREE.Group();
  bucklerGroup.position.set(1.06, 0.34, 0.12);
  bucklerGroup.rotation.set(-0.22, -0.3, 0);
  const bucklerDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 18)), oakMat);
  bucklerDisc.rotation.x = Math.PI / 2;
  bucklerDisc.castShadow = true;
  bucklerGroup.add(bucklerDisc);
  const bucklerRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.02, 8, 18)), ironMat);
  bucklerGroup.add(bucklerRim);
  const bucklerBoss = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 10, 8)), brassMat);
  bucklerBoss.position.z = 0.03;
  bucklerGroup.add(bucklerBoss);
  rack.add(bucklerGroup);
  group.add(rack);

  // 6b2. Oak Training Pell & Squire Benches
  const pell = new THREE.Group();
  pell.position.set(-7.1, 0, 8.6);
  pell.rotation.y = Math.PI * 0.18;
  const pellBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 10)), oakMat);
  pellBase.position.y = 0.07;
  pellBase.castShadow = true;
  pell.add(pellBase);
  const pellPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 1.65, 10)), oakMat);
  pellPost.position.y = 0.9;
  pellPost.castShadow = true;
  pell.add(pellPost);
  const strawMat = track(new THREE.MeshStandardMaterial({ color: 0xc8a96e, roughness: 0.92 }));
  const pellTarget = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.17, 0.72, 12)), strawMat);
  pellTarget.position.y = 1.18;
  pellTarget.castShadow = true;
  pell.add(pellTarget);
  for (const ry of [0.95, 1.18, 1.41]) {
    const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.172, 0.015, 6, 14)), ironMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    pell.add(band);
  }
  const pellArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.08, 0.08)), oakMat);
  pellArm.position.y = 1.48;
  pell.add(pellArm);
  const pellCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 8)), oakMat);
  pellCap.position.y = 1.72;
  pell.add(pellCap);
  group.add(pell);

  // Carved Oak Spectator Benches under the North & South Arcades
  const benchPlankGeo = track(new THREE.BoxGeometry(1.9, 0.07, 0.42));
  const benchLegGeo = track(new THREE.BoxGeometry(0.1, 0.42, 0.36));
  for (const [bx, bz, rotY] of [
    [0, -9.2, 0],
    [0, 9.2, Math.PI],
  ] as const) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(benchPlankGeo, oakMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    seat.receiveShadow = true;
    bench.add(seat);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(benchLegGeo, carvedStoneMat);
      leg.position.set(lx, 0.21, 0);
      leg.castShadow = true;
      bench.add(leg);
    }
    group.add(bench);
  }

  // 6c. Moulded Stone Herb, Lavender & Marigold Planters
  const herbMat = track(new THREE.MeshStandardMaterial({ color: 0x5c7747, roughness: 0.9 }));
  const sageMat = track(new THREE.MeshStandardMaterial({ color: 0x6f8b5b, roughness: 0.88 }));
  const lavenderMat = track(new THREE.MeshStandardMaterial({ color: 0x7b6394, roughness: 0.85 }));
  const marigoldMat = track(new THREE.MeshStandardMaterial({ color: 0xe2a83c, roughness: 0.82 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 }));
  const planterGeo = track(new THREE.BoxGeometry(1.65, 0.46, 0.7));
  const planterRimGeo = track(new THREE.BoxGeometry(1.78, 0.08, 0.82));
  const soilGeo = track(new THREE.BoxGeometry(1.48, 0.06, 0.56));
  const bushGeo = track(new THREE.DodecahedronGeometry(0.3, 1));
  const spikeGeo = track(new THREE.ConeGeometry(0.06, 0.24, 6));
  const bloomGeo = track(new THREE.SphereGeometry(0.055, 7, 6));

  const planterCoords: Array<[number, number, number]> = [
    [-8.6, -8.5, 0],
    [8.6, 8.4, Math.PI / 2],
    [-8.6, 0, Math.PI / 2],
    [8.6, 0, Math.PI / 2],
  ];
  for (const [px, pz, rotY] of planterCoords) {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.rotation.y = rotY;
    const box = new THREE.Mesh(planterGeo, carvedStoneMat);
    box.position.y = 0.23;
    box.castShadow = true;
    box.receiveShadow = true;
    pGroup.add(box);
    const rim = new THREE.Mesh(planterRimGeo, darkStoneMat);
    rim.position.y = 0.48;
    rim.castShadow = true;
    pGroup.add(rim);
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.5;
    pGroup.add(soil);
    for (const bx of [-0.46, 0, 0.46]) {
      const bush = new THREE.Mesh(bushGeo, bx === 0 ? sageMat : herbMat);
      bush.position.set(bx, 0.62, 0);
      bush.scale.set(1.15, 0.82, 0.95);
      bush.castShadow = true;
      pGroup.add(bush);
      if (bx === 0) {
        for (const sx of [-0.14, 0, 0.14]) {
          const spike = new THREE.Mesh(spikeGeo, lavenderMat);
          spike.position.set(sx, 0.86, sx === 0 ? 0.06 : -0.04);
          pGroup.add(spike);
        }
      } else {
        const bloom = new THREE.Mesh(bloomGeo, marigoldMat);
        bloom.position.set(bx + (bx < 0 ? 0.08 : -0.08), 0.82, 0.06);
        pGroup.add(bloom);
      }
    }
    group.add(pGroup);
  }

  // 6d. Wrought-Iron & Stone Pedestal Lanterns
  const lanternCoords: Array<[number, number]> = [
    [-7.8, -7.8],
    [7.8, -7.8],
    [-7.8, 7.8],
    [7.8, 7.8],
  ];
  const plinthGeo = track(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 8));
  const postGeo = track(new THREE.CylinderGeometry(0.048, 0.068, 1.9, 8));
  const collarGeo = track(new THREE.TorusGeometry(0.08, 0.016, 6, 12));
  const capGeo = track(new THREE.ConeGeometry(0.24, 0.24, 6));
  const glassGeo = track(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 6));
  for (const [lx, lz] of lanternCoords) {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, 0, lz);
    const plinth = new THREE.Mesh(plinthGeo, carvedStoneMat);
    plinth.position.y = 0.18;
    plinth.castShadow = true;
    lGroup.add(plinth);
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.y = 1.28;
    post.castShadow = true;
    lGroup.add(post);
    const collar = new THREE.Mesh(collarGeo, brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.18;
    lGroup.add(collar);
    const lanternGlass = new THREE.Mesh(glassGeo, lanternGlowMat);
    lanternGlass.position.y = 2.36;
    lGroup.add(lanternGlass);
    const lanternCap = new THREE.Mesh(capGeo, ironMat);
    lanternCap.position.y = 2.6;
    lGroup.add(lanternCap);
    const capFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 8, 8)), brassMat);
    capFinial.position.y = 2.75;
    lGroup.add(capFinial);
    group.add(lGroup);
  }

  // 7. Instanced Sculpted Cypress & Olive Grove Outside Cloister
  const treeCount = 48;
  const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.25, 2.2, 8));
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunkInst.castShadow = !isSoftwareGl;
  trunkInst.receiveShadow = true;

  // Sculpted organic 3-swell Mediterranean cypress profile via LatheGeometry
  const cypressLowerGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 1.45),
        new THREE.Vector2(0.95, 1.85),
        new THREE.Vector2(1.08, 2.55),
        new THREE.Vector2(0.76, 3.65),
        new THREE.Vector2(0.84, 4.15),
        new THREE.Vector2(0.32, 4.9),
      ],
      12,
    ),
  );
  const cypressUpperGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.68, 3.85),
        new THREE.Vector2(0.76, 4.6),
        new THREE.Vector2(0.52, 5.75),
        new THREE.Vector2(0.22, 6.65),
        new THREE.Vector2(0.0, 7.15),
      ],
      12,
    ),
  );
  const crownMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));
  const crownLowerInst = new THREE.InstancedMesh(cypressLowerGeo, crownMat, treeCount);
  crownLowerInst.castShadow = !isSoftwareGl;
  crownLowerInst.receiveShadow = true;
  const crownUpperInst = new THREE.InstancedMesh(cypressUpperGeo, crownMat, treeCount);
  crownUpperInst.castShadow = !isSoftwareGl;
  crownUpperInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const treeRand = seededRand(8821);
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + (treeRand() - 0.5) * 0.14;
    const radius = 15.5 + treeRand() * 24;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    const baseY = Math.max(0, (radius - 18) * 0.09) - 0.1;
    const scaleXZ = 0.85 + treeRand() * 0.3;
    const scaleY = 0.85 + treeRand() * 0.35;

    dummy.position.set(tx, baseY, tz);
    dummy.rotation.set(0, treeRand() * Math.PI * 2, 0);
    dummy.scale.set(scaleXZ, scaleY, scaleXZ);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownLowerInst.setMatrixAt(i, dummy.matrix);
    crownUpperInst.setMatrixAt(i, dummy.matrix);

    cColor.setHSL(0.25 + (treeRand() - 0.5) * 0.05, 0.32 + treeRand() * 0.1, 0.23 + treeRand() * 0.1);
    crownLowerInst.setColorAt(i, cColor);
    cColor.offsetHSL(0, 0.02, 0.04);
    crownUpperInst.setColorAt(i, cColor);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crownLowerInst.instanceMatrix.needsUpdate = true;
  crownUpperInst.instanceMatrix.needsUpdate = true;
  if (crownLowerInst.instanceColor) crownLowerInst.instanceColor.needsUpdate = true;
  if (crownUpperInst.instanceColor) crownUpperInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownLowerInst.computeBoundingSphere();
  crownUpperInst.computeBoundingSphere();
  group.add(trunkInst);
  group.add(crownLowerInst);
  group.add(crownUpperInst);

  // Broadleaf Olive & Oak Canopy Trees mixed into the outer grove
  const oliveCount = 26;
  const oliveTrunkGeo = track(new THREE.CylinderGeometry(0.18, 0.3, 2.4, 8));
  oliveTrunkGeo.translate(0, 1.2, 0);
  const oliveTrunkInst = new THREE.InstancedMesh(oliveTrunkGeo, trunkMat, oliveCount);
  oliveTrunkInst.castShadow = !isSoftwareGl;
  oliveTrunkInst.receiveShadow = true;

  const oliveCanopyGeo = track(new THREE.DodecahedronGeometry(1.75, 1));
  oliveCanopyGeo.scale(1.18, 0.78, 1.12);
  oliveCanopyGeo.translate(0, 3.3, 0);
  const oliveCanopyInst = new THREE.InstancedMesh(oliveCanopyGeo, crownMat, oliveCount);
  oliveCanopyInst.castShadow = !isSoftwareGl;
  oliveCanopyInst.receiveShadow = true;

  for (let i = 0; i < oliveCount; i++) {
    const angle = ((i + 0.5) / oliveCount) * Math.PI * 2 + (treeRand() - 0.5) * 0.2;
    const radius = 17.5 + treeRand() * 22;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    const baseY = Math.max(0, (radius - 20) * 0.095) - 0.14;
    const s = 0.85 + treeRand() * 0.45;
    dummy.position.set(tx, baseY, tz);
    dummy.rotation.set(0, treeRand() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.9 + treeRand() * 0.25), s);
    dummy.updateMatrix();
    oliveTrunkInst.setMatrixAt(i, dummy.matrix);
    oliveCanopyInst.setMatrixAt(i, dummy.matrix);

    cColor.setHSL(0.24 + (treeRand() - 0.5) * 0.04, 0.26 + treeRand() * 0.08, 0.34 + treeRand() * 0.1);
    oliveCanopyInst.setColorAt(i, cColor);
  }
  oliveTrunkInst.instanceMatrix.needsUpdate = true;
  oliveCanopyInst.instanceMatrix.needsUpdate = true;
  if (oliveCanopyInst.instanceColor) oliveCanopyInst.instanceColor.needsUpdate = true;
  oliveTrunkInst.computeBoundingSphere();
  oliveCanopyInst.computeBoundingSphere();
  group.add(oliveTrunkInst);
  group.add(oliveCanopyInst);

  // 8. Soft Drifting Sunlit Dust Motes
  const moteCount = 72;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (treeRand() - 0.5) * 18;
    motePositions[i * 3 + 1] = 0.6 + treeRand() * 4.2;
    motePositions[i * 3 + 2] = (treeRand() - 0.5) * 18;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: 0xffe7b3,
      size: 0.075,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  scene.add(group);

  return {
    group,
    arenaRadius,
    update: (elapsed: number) => {
      for (let i = 0; i < banners.length; i++) {
        banners[i].rotation.x = 0.04 + Math.sin(elapsed * 1.4 + i * 0.9) * 0.055;
      }
      const rPhase = (elapsed * 0.45) % 1;
      const rScale = 0.7 + rPhase * 2.1;
      fRipple.scale.setScalar(rScale);
      fRippleMat.opacity = (1 - rPhase) * 0.42;
      motes.rotation.y = elapsed * 0.02;
    },
    dispose: () => {
      scene.remove(group);
      scene.remove(hemiLight);
      scene.remove(sunLight);
      scene.remove(rimLight);
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}

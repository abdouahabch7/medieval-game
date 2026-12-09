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

  // Warm golden-hour horizon sky & matched fog
  const horizonColor = new THREE.Color('#eadbc6');
  scene.background = horizonColor;
  scene.fog = new THREE.FogExp2('#eadbc6', 0.0155);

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

  // Shared materials (tracked for clean disposal)
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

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

  // 1. Expansive Rolling Meadow Beyond Cloister
  const terrainGeo = track(new THREE.CircleGeometry(95, 64));
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainPos = terrainGeo.attributes.position;
  for (let i = 0; i < terrainPos.count; i++) {
    const x = terrainPos.getX(i);
    const z = terrainPos.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 16) {
      const hill =
        Math.sin(x * 0.065) * Math.cos(z * 0.055) * 2.4 +
        Math.max(0, (dist - 18) * 0.09);
      terrainPos.setY(i, hill - 0.15);
    } else {
      terrainPos.setY(i, -0.04);
    }
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, grassMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Courtyard Flagstone Pavement (22.5m x 22.5m)
  const courtyardGeo = track(new THREE.BoxGeometry(22.5, 0.12, 22.5));
  const courtyardMesh = new THREE.Mesh(courtyardGeo, flagstoneMat);
  courtyardMesh.position.y = -0.06;
  courtyardMesh.receiveShadow = true;
  group.add(courtyardMesh);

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

  // Cardinal brass inlay spokes at the dueling ring border
  const tickGeo = track(new THREE.BoxGeometry(0.14, 0.014, 0.58));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, brassMat);
    tick.position.set(Math.sin(angle) * arenaRadius, 0.026, Math.cos(angle) * arenaRadius);
    tick.rotation.y = angle;
    group.add(tick);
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

  // 5. Distant Abbey Belltower Silhouette with Arched Belfry & Bronze Bell (North-West Corner)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-14.5, 0, -14.5);
  const towerBase = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 3.2, 4.8)), darkStoneMat);
  towerBase.position.y = 1.6;
  towerBase.castShadow = true;
  towerGroup.add(towerBase);

  const towerBody = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 8.2, 4.2)), ashlarMat);
  towerBody.position.y = 7.3;
  towerBody.castShadow = true;
  towerGroup.add(towerBody);

  // Belfry open arches with corner stone piers & bronze bell
  const belfryPierGeo = track(new THREE.BoxGeometry(0.7, 2.4, 0.7));
  for (const [px, pz] of [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ]) {
    const pier = new THREE.Mesh(belfryPierGeo, carvedStoneMat);
    pier.position.set(px, 12.6, pz);
    pier.castShadow = true;
    towerGroup.add(pier);
  }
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
  bellMesh.position.y = 12.15;
  towerGroup.add(bellMesh);

  const belfryCap = new THREE.Mesh(track(new THREE.ConeGeometry(3.45, 3.6, 4)), terracottaMat);
  belfryCap.position.y = 15.5;
  belfryCap.rotation.y = Math.PI / 4;
  belfryCap.castShadow = true;
  towerGroup.add(belfryCap);

  const spireCross = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 8)), brassMat);
  spireCross.position.y = 17.7;
  towerGroup.add(spireCross);
  const spireBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.08, 0.08)), brassMat);
  spireBar.position.y = 17.9;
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
  const fSpire = new THREE.Mesh(track(new THREE.LatheGeometry(fSpirePoints, 14)), carvedStoneMat);
  fSpire.castShadow = true;
  fountain.add(fSpire);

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
  for (let i = -2; i <= 2; i++) {
    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.052, 1.06, 0.016)), steelPropMat);
    blade.position.set(i * 0.27, 0.78, 0.08);
    blade.rotation.x = -0.09;
    blade.castShadow = true;
    rack.add(blade);
    const guard = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.028, 0.04)), brassMat);
    guard.position.set(i * 0.27, 1.24, 0.04);
    rack.add(guard);
    const grip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.18, 8)), oakMat);
    grip.position.set(i * 0.27, 1.34, 0.03);
    rack.add(grip);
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

  // 6c. Moulded Stone Herb & Lavender Planters
  const herbMat = track(new THREE.MeshStandardMaterial({ color: 0x5c7747, roughness: 0.9 }));
  const sageMat = track(new THREE.MeshStandardMaterial({ color: 0x6f8b5b, roughness: 0.88 }));
  const lavenderMat = track(new THREE.MeshStandardMaterial({ color: 0x7b6394, roughness: 0.85 }));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 }));
  const planterGeo = track(new THREE.BoxGeometry(1.65, 0.46, 0.7));
  const planterRimGeo = track(new THREE.BoxGeometry(1.78, 0.08, 0.82));
  const soilGeo = track(new THREE.BoxGeometry(1.48, 0.06, 0.56));
  const bushGeo = track(new THREE.DodecahedronGeometry(0.3, 1));
  const spikeGeo = track(new THREE.ConeGeometry(0.06, 0.24, 6));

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
          spike.position.set(sx, 0.86, (sx === 0 ? 0.06 : -0.04));
          pGroup.add(spike);
        }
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

  // 7. Instanced Multi-Tiered Cypress & Olive Grove Outside Cloister
  const treeCount = 48;
  const trunkGeo = track(new THREE.CylinderGeometry(0.15, 0.24, 2.2, 8));
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunkInst.castShadow = !isSoftwareGl;
  trunkInst.receiveShadow = true;

  const crownLowerGeo = track(new THREE.ConeGeometry(1.05, 3.6, 10));
  crownLowerGeo.translate(0, 3.1, 0);
  const crownUpperGeo = track(new THREE.ConeGeometry(0.72, 3.4, 10));
  crownUpperGeo.translate(0, 5.1, 0);
  const crownMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));
  const crownLowerInst = new THREE.InstancedMesh(crownLowerGeo, crownMat, treeCount);
  crownLowerInst.castShadow = !isSoftwareGl;
  crownLowerInst.receiveShadow = true;
  const crownUpperInst = new THREE.InstancedMesh(crownUpperGeo, crownMat, treeCount);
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

import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type { AttackKind, CombatPhase, HelmStyle, Stance, WeaponStyle } from './types';

export interface KnightAppearance {
  tabardColor: number;
  trimColor: number;
  steelTint: number;
  plumeColor: number;
  helmStyle: HelmStyle;
  weaponStyle?: WeaponStyle;
  weaponScale: number;
  bladeColor?: number;
  guardColor?: number;
}

export interface PoseInput {
  stance: Stance;
  phase: CombatPhase;
  phaseProgress: number; // 0..1 within phase
  attackKind: AttackKind;
  isBlocking: boolean;
  isExhausted: boolean;
  moveSpeedNorm: number; // 0..1
  strafeSign: number; // -1..1
  elapsed: number;
  hitFlash: number; // 0..1
  telegraphGlow: number; // 0..1
  heavyTelegraph: boolean;
}

export interface KnightRig {
  root: THREE.Group;
  getBladeTipWorld: (target: THREE.Vector3) => THREE.Vector3;
  getGuardCenterWorld: (target: THREE.Vector3) => THREE.Vector3;
  updatePose: (input: PoseInput, dt: number) => void;
  dispose: () => void;
}

const _tipPos = new THREE.Vector3();
const _basePos = new THREE.Vector3();

export function createKnightRig(
  appearance: KnightAppearance,
  textures: ProceduralTextureSet,
): KnightRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials with calibrated roughness contrast (>= 0.25 separation between cloth/leather/steel)
  const steelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.steelTint,
      roughnessMap: textures.steelRoughness,
      roughness: 0.23,
      metalness: 0.92,
      clearcoat: 0.28,
      clearcoatRoughness: 0.22,
      anisotropy: 0.65,
    }),
  );
  const darkIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x383b41,
      roughnessMap: textures.steelRoughness,
      roughness: 0.44,
      metalness: 0.82,
    }),
  );
  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.leatherMap,
      normalMap: textures.leatherNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: 0x7b583d,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const tabardMat = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.linenMap,
      normalMap: textures.linenNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: appearance.tabardColor,
      roughness: 0.88,
      metalness: 0.02,
      sheen: 0.35,
      sheenRoughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const trimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.trimColor,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.25,
    }),
  );
  const plumeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.plumeColor,
      roughness: 0.76,
      metalness: 0.04,
      sheen: 0.45,
      sheenRoughness: 0.65,
    }),
  );
  const swordStyle: WeaponStyle = appearance.weaponStyle ?? 'arming';
  const bladeMat = track(
    new THREE.MeshPhysicalMaterial({
      map: swordStyle === 'gilded' || swordStyle === 'bastard' ? textures.damascusMap : null,
      color: appearance.bladeColor ?? 0xe4e9f0,
      roughnessMap: textures.steelRoughness,
      roughness: 0.22,
      metalness: 0.78,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      anisotropy: 0.75,
    }),
  );
  const guardMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.guardColor ?? appearance.trimColor,
      roughness: 0.26,
      metalness: 0.9,
      clearcoat: 0.22,
    }),
  );

  // Root pivoted at bottom-center (y = 0)
  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.028
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(track(new THREE.PlaneGeometry(1.55, 1.55)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.028;
  root.add(shadowDisc);

  // Body container (allows dodge/lean offsets without moving contact shadow off ground)
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Pelvis, Faulds & Sword Belt + Scabbard
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.92;
  bodyRoot.add(pelvis);

  const waistMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.185, 0.205, 0.2, 14)),
    leatherMat,
  );
  waistMesh.scale.set(1.08, 1, 0.84);
  waistMesh.castShadow = true;
  pelvis.add(waistMesh);

  // Articulated steel faulds hoops
  for (let i = 0; i < 2; i++) {
    const fauld = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.205 + i * 0.018, 0.22 + i * 0.02, 0.07, 14, 1, true)),
      steelMat,
    );
    fauld.scale.set(1.08, 1, 0.86);
    fauld.position.y = -0.05 - i * 0.06;
    fauld.castShadow = true;
    pelvis.add(fauld);
  }

  // Belt & brass buckle
  const beltStrap = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.195, 0.024, 6, 18)),
    leatherMat,
  );
  beltStrap.rotation.x = Math.PI / 2;
  beltStrap.scale.set(1.12, 0.86, 1);
  beltStrap.position.y = 0.02;
  pelvis.add(beltStrap);

  const buckleMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.085, 0.07, 0.036)),
    trimMat,
  );
  buckleMesh.position.set(0, 0.02, 0.19);
  pelvis.add(buckleMesh);

  // Scabbard mounted cleanly at left hip with suspension rings & brass chape
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(-0.23, -0.04, -0.02);
  scabbardGroup.rotation.set(0.48, 0.08, 0.14);
  const scabbardBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.014, 0.72, 10)),
    leatherMat,
  );
  scabbardBody.position.y = -0.22;
  scabbardBody.scale.set(1.25, 1, 0.56);
  scabbardBody.castShadow = true;
  scabbardGroup.add(scabbardBody);

  const scabbardChape = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.021, 0.095, 8)),
    trimMat,
  );
  scabbardChape.rotation.x = Math.PI;
  scabbardChape.position.y = -0.615;
  scabbardGroup.add(scabbardChape);

  const chapeTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.013, 8, 8)), trimMat);
  chapeTip.position.y = -0.662;
  scabbardGroup.add(chapeTip);

  for (const bandY of [0.1, -0.14]) {
    const locket = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.028, 0.026, 0.045, 10)),
      trimMat,
    );
    locket.position.y = bandY;
    locket.scale.set(1.25, 1, 0.62);
    scabbardGroup.add(locket);

    const suspRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.016, 0.004, 6, 12)), trimMat);
    suspRing.position.set(0, bandY, 0.022);
    scabbardGroup.add(suspRing);
  }
  pelvis.add(scabbardGroup);

  // Pleated front & back heraldic tasset skirts
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(-0.145, 0.16);
  skirtShape.lineTo(0.145, 0.16);
  skirtShape.lineTo(0.185, -0.17);
  skirtShape.lineTo(0, -0.24);
  skirtShape.lineTo(-0.185, -0.17);
  skirtShape.closePath();
  const skirtGeo = track(
    new THREE.ExtrudeGeometry(skirtShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
  );
  skirtGeo.translate(0, 0, -0.011);

  const skirtTrimGeo = track(new THREE.BoxGeometry(0.042, 0.34, 0.032));
  const skirtGroups: THREE.Group[] = [];
  for (const [zPos, rotX] of [
    [0.165, -0.12],
    [-0.165, 0.12],
  ] as const) {
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, -0.19, zPos);
    skirtGroup.rotation.x = rotX;
    const skirtMesh = new THREE.Mesh(skirtGeo, tabardMat);
    skirtMesh.castShadow = true;
    skirtGroup.add(skirtMesh);
    const centerStripe = new THREE.Mesh(skirtTrimGeo, trimMat);
    centerStripe.position.y = -0.02;
    skirtGroup.add(centerStripe);
    pelvis.add(skirtGroup);
    skirtGroups.push(skirtGroup);
  }
  const [frontSkirtGroup, backSkirtGroup] = skirtGroups;

  // Articulated 3-lame curved steel hip tassets with brass rivets
  const tassetLameGeo = track(
    new THREE.CylinderGeometry(0.105, 0.112, 0.068, 12, 1, true, -0.85, 1.7),
  );
  const tassetRivetGeo = track(new THREE.SphereGeometry(0.009, 6, 6));
  for (const side of [-1, 1]) {
    const tassetCluster = new THREE.Group();
    tassetCluster.position.set(side * 0.17, -0.09, 0.05);
    tassetCluster.rotation.set(-0.1, side * 0.48, side * -0.14);
    for (let l = 0; l < 3; l++) {
      const lame = new THREE.Mesh(tassetLameGeo, steelMat);
      lame.position.set(0, -l * 0.052, l * 0.004);
      lame.scale.set(1, 1, 0.55);
      lame.castShadow = true;
      tassetCluster.add(lame);
      const rivet = new THREE.Mesh(tassetRivetGeo, trimMat);
      rivet.position.set(0, -l * 0.052, 0.064);
      tassetCluster.add(rivet);
    }
    pelvis.add(tassetCluster);
  }

  // Sculpted Greave Lathe Profile (ankle -> calf swell -> knee collar)
  const greavePoints = [
    new THREE.Vector2(0.052, -0.38),
    new THREE.Vector2(0.058, -0.28),
    new THREE.Vector2(0.078, -0.14),
    new THREE.Vector2(0.072, 0.02),
  ];
  const greaveGeo = track(new THREE.LatheGeometry(greavePoints, 12));

  // Legs (articulated hip + knee pivots)
  const makeLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.13, 0.88, 0);

    // Padded leather cuisse
    const thigh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.088, 0.076, 0.4, 12)),
      leatherMat,
    );
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    legPivot.add(thigh);

    // Steel thigh cuisse overlay
    const cuissePlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.092, 0.08, 0.24, 10, 1, true, -1.1, 2.2)),
      steelMat,
    );
    cuissePlate.position.set(0, -0.24, 0.01);
    cuissePlate.castShadow = true;
    legPivot.add(cuissePlate);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.41, 0);
    legPivot.add(kneePivot);

    // Winged Multi-Plate Knee Poleyn
    const knee = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.084, 14, 10)),
      steelMat,
    );
    knee.position.set(0, 0, 0.028);
    knee.scale.set(0.96, 1.08, 1.12);
    knee.castShadow = true;
    kneePivot.add(knee);

    for (const lameY of [0.065, -0.065]) {
      const kneeLame = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.076, 0.078, 0.042, 12, 1, true, -1.0, 2.0)),
        steelMat,
      );
      kneeLame.position.set(0, lameY, 0.015);
      kneeLame.castShadow = true;
      kneePivot.add(kneeLame);
    }

    const poleynWing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.052, 0.018, 10)),
      steelMat,
    );
    poleynWing.rotation.z = Math.PI / 2;
    poleynWing.scale.set(1.2, 1, 0.85);
    poleynWing.position.set(side * 0.082, 0, 0.005);
    kneePivot.add(poleynWing);

    const poleynBoss = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.022, 8, 8)),
      trimMat,
    );
    poleynBoss.position.set(side * 0.092, 0, 0.005);
    kneePivot.add(poleynBoss);

    // Sculpted Greave
    const greave = new THREE.Mesh(greaveGeo, steelMat);
    greave.position.y = -0.02;
    greave.castShadow = true;
    kneePivot.add(greave);

    // Articulated Sabaton Boot (contoured heel + 4 overlapping instep lames + almond toe + spur)
    const sabatonGroup = new THREE.Group();
    sabatonGroup.position.set(0, -0.41, 0.02);
    const heel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.054, 0.06, 0.092, 12)),
      darkIronMat,
    );
    heel.position.set(0, 0.004, -0.02);
    heel.scale.set(0.95, 1, 1.15);
    heel.castShadow = true;
    sabatonGroup.add(heel);

    // Brass riding spur at heel
    const spurArm = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.056, 0.006, 6, 12, Math.PI)),
      trimMat,
    );
    spurArm.rotation.set(Math.PI / 2, 0, Math.PI);
    spurArm.position.set(0, -0.005, -0.032);
    sabatonGroup.add(spurArm);

    const spurRowel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 6)),
      trimMat,
    );
    spurRowel.rotation.z = Math.PI / 2;
    spurRowel.position.set(0, -0.005, -0.105);
    sabatonGroup.add(spurRowel);

    // 4 overlapping articulated steel instep lames
    for (let l = 0; l < 4; l++) {
      const lame = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.054 - l * 0.004, 0.058 - l * 0.004, 0.042, 10, 1, true, -1.2, 2.4)),
        steelMat,
      );
      lame.rotation.x = Math.PI / 2 - 0.25;
      lame.position.set(0, -0.006 - l * 0.006, 0.025 + l * 0.034);
      lame.castShadow = true;
      sabatonGroup.add(lame);
    }

    const toeCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.044, 0.088, 10)),
      steelMat,
    );
    toeCap.rotation.x = Math.PI / 2;
    toeCap.scale.set(1.05, 1, 0.72);
    toeCap.position.set(0, -0.024, 0.175);
    sabatonGroup.add(toeCap);

    kneePivot.add(sabatonGroup);

    return { hip: legPivot, knee: kneePivot };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  const leftLegPivot = leftLeg.hip;
  const rightLegPivot = rightLeg.hip;
  const leftKneePivot = leftLeg.knee;
  const rightKneePivot = rightLeg.knee;
  bodyRoot.add(leftLegPivot);
  bodyRoot.add(rightLegPivot);

  // Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.98, 0);
  bodyRoot.add(torsoPivot);

  // Sculpted Cuirass via LatheGeometry (waisted medieval breastplate silhouette)
  const cuirassPoints = [
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.19, 0.09),
    new THREE.Vector2(0.248, 0.28),
    new THREE.Vector2(0.242, 0.42),
    new THREE.Vector2(0.178, 0.51),
  ];
  const cuirassGeo = track(new THREE.LatheGeometry(cuirassPoints, 18));
  const cuirass = new THREE.Mesh(cuirassGeo, steelMat);
  cuirass.scale.set(1.16, 1.0, 0.84);
  cuirass.castShadow = true;
  cuirass.receiveShadow = true;
  torsoPivot.add(cuirass);

  // Lower articulated Plackart overlay with brass rivets
  const plackartPoints = [
    new THREE.Vector2(0.181, 0.0),
    new THREE.Vector2(0.197, 0.09),
    new THREE.Vector2(0.236, 0.2),
  ];
  const plackartGeo = track(new THREE.LatheGeometry(plackartPoints, 16, -Math.PI * 0.44, Math.PI * 0.88));
  const plackart = new THREE.Mesh(plackartGeo, steelMat);
  plackart.scale.set(1.17, 1.0, 0.86);
  plackart.castShadow = true;
  torsoPivot.add(plackart);

  // Central medial keel ridge on breastplate
  const chestRidge = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.008, 0.018, 0.36, 4)),
    steelMat,
  );
  chestRidge.position.set(0, 0.3, 0.205);
  chestRidge.rotation.x = -0.1;
  torsoPivot.add(chestRidge);

  // Contoured Heraldic Surcoat / Tabard (hugs the waisted cuirass, open V-neck reveals upper steel)
  const surcoatPoints = [
    new THREE.Vector2(0.184, 0.0),
    new THREE.Vector2(0.196, 0.09),
    new THREE.Vector2(0.252, 0.26),
    new THREE.Vector2(0.246, 0.36),
  ];
  // Front & back curved surcoat panels (leaving side arm-openings and upper V-chest exposed)
  const frontSurcoatGeo = track(
    new THREE.LatheGeometry(surcoatPoints, 14, -Math.PI * 0.36, Math.PI * 0.72),
  );
  const frontSurcoat = new THREE.Mesh(frontSurcoatGeo, tabardMat);
  frontSurcoat.scale.set(1.18, 1.0, 0.87);
  frontSurcoat.castShadow = true;
  torsoPivot.add(frontSurcoat);

  const backSurcoatGeo = track(
    new THREE.LatheGeometry(
      [...surcoatPoints, new THREE.Vector2(0.23, 0.44)],
      14,
      Math.PI - Math.PI * 0.38,
      Math.PI * 0.76,
    ),
  );
  const backSurcoat = new THREE.Mesh(backSurcoatGeo, tabardMat);
  backSurcoat.scale.set(1.18, 1.0, 0.87);
  backSurcoat.castShadow = true;
  torsoPivot.add(backSurcoat);

  // Contoured central heraldic trim stripe on front & back surcoat
  const stripePoints = [
    new THREE.Vector2(0.187, 0.005),
    new THREE.Vector2(0.199, 0.09),
    new THREE.Vector2(0.255, 0.26),
    new THREE.Vector2(0.249, 0.35),
  ];
  const frontStripeGeo = track(
    new THREE.LatheGeometry(stripePoints, 8, -0.14, 0.28),
  );
  const frontStripe = new THREE.Mesh(frontStripeGeo, trimMat);
  frontStripe.scale.set(1.185, 1.0, 0.875);
  torsoPivot.add(frontStripe);

  const backStripeGeo = track(
    new THREE.LatheGeometry(stripePoints, 8, Math.PI - 0.14, 0.28),
  );
  const backStripe = new THREE.Mesh(backStripeGeo, trimMat);
  backStripe.scale.set(1.185, 1.0, 0.875);
  torsoPivot.add(backStripe);

  // Leather shoulder straps with brass buckles
  const strapGeo = track(new THREE.BoxGeometry(0.052, 0.025, 0.24));
  const strapBuckleGeo = track(new THREE.BoxGeometry(0.062, 0.032, 0.036));
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(strapGeo, leatherMat);
    strap.position.set(side * 0.145, 0.47, 0.01);
    strap.rotation.set(0.22, 0, side * -0.18);
    torsoPivot.add(strap);

    const buckle = new THREE.Mesh(strapBuckleGeo, trimMat);
    buckle.position.set(side * 0.15, 0.42, 0.115);
    buckle.rotation.set(0.35, 0, side * -0.18);
    torsoPivot.add(buckle);
  }

  // Embossed Brass chest rondel clasp
  const chestClasp = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 14)),
    trimMat,
  );
  chestClasp.rotation.x = Math.PI / 2;
  chestClasp.position.set(0, 0.37, 0.205);
  torsoPivot.add(chestClasp);

  const chestBoss = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.018, 10, 8)),
    steelMat,
  );
  chestBoss.position.set(0, 0.37, 0.215);
  torsoPivot.add(chestBoss);

  // Sculpted Gorget Collar + Mail Trim + Rolled Neck Rim
  const gorget = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.125, 0.188, 0.11, 16)),
    steelMat,
  );
  gorget.position.y = 0.53;
  gorget.castShadow = true;
  torsoPivot.add(gorget);

  const gorgetRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.126, 0.016, 8, 18)),
    trimMat,
  );
  gorgetRim.rotation.x = Math.PI / 2;
  gorgetRim.position.y = 0.58;
  torsoPivot.add(gorgetRim);

  // Head & Distinct Sculpted Medieval Helmets
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, 0);
  torsoPivot.add(headPivot);

  const headBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 12)),
    darkIronMat,
  );
  headBase.position.y = 0.07;
  headPivot.add(headBase);

  if (appearance.helmStyle === 'greathelm') {
    // Tapered Barrel Greathelm with Domed Crown, Eye-Slit & Brass Cross
    const greathelmPoints = [
      new THREE.Vector2(0.156, 0.02),
      new THREE.Vector2(0.152, 0.14),
      new THREE.Vector2(0.144, 0.27),
      new THREE.Vector2(0.112, 0.34),
      new THREE.Vector2(0.0, 0.375),
    ];
    const bucket = new THREE.Mesh(track(new THREE.LatheGeometry(greathelmPoints, 16)), steelMat);
    bucket.castShadow = true;
    headPivot.add(bucket);

    // Reinforced brow plate & recessed dark ocularium slit
    const browPlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.152, 0.156, 0.055, 14, 1, false, -0.85, 1.7)),
      steelMat,
    );
    browPlate.position.set(0, 0.22, 0.008);
    headPivot.add(browPlate);

    const visorBand = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.149, 0.151, 0.022, 14, 1, false, -0.78, 1.56)),
      darkIronMat,
    );
    visorBand.position.set(0, 0.185, 0.008);
    headPivot.add(visorBand);

    const brassCrossV = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.028, 0.24, 0.026)),
      trimMat,
    );
    brassCrossV.position.set(0, 0.17, 0.15);
    headPivot.add(brassCrossV);

    const brassCrossH = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.21, 0.022, 0.026)),
      trimMat,
    );
    brassCrossH.position.set(0, 0.185, 0.148);
    headPivot.add(brassCrossH);

    // Cheek ventilation perforations
    for (const side of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const vent = new THREE.Mesh(track(new THREE.SphereGeometry(0.008, 6, 6)), darkIronMat);
          const ang = side * (0.28 + col * 0.14);
          vent.position.set(Math.sin(ang) * 0.152, 0.095 + row * 0.032, Math.cos(ang) * 0.152);
          headPivot.add(vent);
        }
      }
    }

    const crownRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.145, 0.014, 8, 18)),
      trimMat,
    );
    crownRim.rotation.x = Math.PI / 2;
    crownRim.position.y = 0.275;
    headPivot.add(crownRim);
  } else if (appearance.helmStyle === 'sallet') {
    // Gothic Sallet with Medial Comb, Curved Lobster-Tail & Sculpted Bevor
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.152, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      steelMat,
    );
    dome.position.y = 0.165;
    dome.scale.set(0.98, 1.05, 1.08);
    dome.castShadow = true;
    headPivot.add(dome);

    // Raised medial crest comb
    const comb = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.155, 0.014, 6, 16, Math.PI * 0.85)),
      steelMat,
    );
    comb.rotation.y = Math.PI / 2;
    comb.rotation.x = 0.25;
    comb.position.set(0, 0.165, 0);
    headPivot.add(comb);

    // Curved 3-lame articulated lobster-tail neck guard
    for (let t = 0; t < 3; t++) {
      const tailLame = new THREE.Mesh(
        track(
          new THREE.CylinderGeometry(
            0.148 + t * 0.012,
            0.162 + t * 0.014,
            0.048,
            14,
            1,
            true,
            Math.PI - 0.95,
            1.9,
          ),
        ),
        steelMat,
      );
      tailLame.position.set(0, 0.125 - t * 0.034, -0.025 - t * 0.028);
      tailLame.rotation.x = 0.38 + t * 0.14;
      tailLame.castShadow = true;
      headPivot.add(tailLame);
    }

    // Pointed visor with dark eye-slit & sculpted steel bevor
    const visor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.152, 0.136, 0.068, 14, 1, false, -0.85, 1.7)),
      steelMat,
    );
    visor.position.set(0, 0.155, 0.03);
    headPivot.add(visor);

    const eyeSlit = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.154, 0.15, 0.018, 12, 1, false, -0.72, 1.44)),
      darkIronMat,
    );
    eyeSlit.position.set(0, 0.182, 0.032);
    headPivot.add(eyeSlit);

    const bevor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.128, 0.142, 0.09, 12, 1, false, -0.8, 1.6)),
      steelMat,
    );
    bevor.position.set(0, 0.078, 0.025);
    headPivot.add(bevor);

    const browRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.148, 0.011, 6, 16, Math.PI)),
      trimMat,
    );
    browRim.rotation.set(Math.PI / 2 + 0.15, 0, 0);
    browRim.position.set(0, 0.195, 0.03);
    headPivot.add(browRim);
  } else if (appearance.helmStyle === 'pointed') {
    // Ogival Houndskull Bascinet with Faceted Visor & Brass Vervelles
    const bascinetPoints = [
      new THREE.Vector2(0.148, 0.07),
      new THREE.Vector2(0.152, 0.16),
      new THREE.Vector2(0.128, 0.27),
      new THREE.Vector2(0.068, 0.36),
      new THREE.Vector2(0.0, 0.415),
    ];
    const bascinet = new THREE.Mesh(track(new THREE.LatheGeometry(bascinetPoints, 16)), steelMat);
    bascinet.castShadow = true;
    headPivot.add(bascinet);

    const snout = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.088, 0.19, 6)),
      steelMat,
    );
    snout.rotation.x = Math.PI / 2 + 0.1;
    snout.position.set(0, 0.138, 0.17);
    snout.castShadow = true;
    headPivot.add(snout);

    const eyeSlit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.115, 0.016, 0.035)),
      darkIronMat,
    );
    eyeSlit.position.set(0, 0.18, 0.142);
    headPivot.add(eyeSlit);

    const snoutTrim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.086, 0.011, 6, 14)),
      trimMat,
    );
    snoutTrim.position.set(0, 0.146, 0.095);
    headPivot.add(snoutTrim);

    // Brass visor hinge pivots
    for (const side of [-1, 1]) {
      const hinge = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 8)), trimMat);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(side * 0.15, 0.17, 0.02);
      headPivot.add(hinge);
    }

    const aventail = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.136, 0.172, 0.09, 16)),
      darkIronMat,
    );
    aventail.position.y = 0.048;
    headPivot.add(aventail);

    const vervelleRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.144, 0.01, 6, 18)),
      trimMat,
    );
    vervelleRim.rotation.x = Math.PI / 2;
    vervelleRim.position.y = 0.085;
    headPivot.add(vervelleRim);
  } else if (appearance.helmStyle === 'crowned') {
    // Fluted Armet with Sparrow-Beak Visor & Trefoil Brass Coronal
    const helm = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.152, 18, 14)),
      steelMat,
    );
    helm.position.y = 0.17;
    helm.scale.set(0.98, 1.16, 1.08);
    helm.castShadow = true;
    headPivot.add(helm);

    const armetComb = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.158, 0.014, 6, 16, Math.PI * 0.9)),
      steelMat,
    );
    armetComb.rotation.y = Math.PI / 2;
    armetComb.rotation.x = 0.15;
    armetComb.position.y = 0.17;
    headPivot.add(armetComb);

    const crown = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.154, 0.02, 8, 20)),
      trimMat,
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.245;
    headPivot.add(crown);

    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const sx = Math.sin(ang) * 0.15;
      const sz = Math.cos(ang) * 0.15;
      const spike = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.018, 0.052, 6)),
        trimMat,
      );
      spike.position.set(sx, 0.278, sz);
      headPivot.add(spike);

      const trefoil = new THREE.Mesh(track(new THREE.SphereGeometry(0.013, 8, 8)), trimMat);
      trefoil.position.set(sx, 0.305, sz);
      headPivot.add(trefoil);
    }

    const visorRidge = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.072, 0.135, 6)),
      steelMat,
    );
    visorRidge.rotation.x = Math.PI / 2;
    visorRidge.position.set(0, 0.145, 0.15);
    headPivot.add(visorRidge);

    const eyeSlit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.125, 0.016, 0.03)),
      darkIronMat,
    );
    eyeSlit.position.set(0, 0.175, 0.142);
    headPivot.add(eyeSlit);

    const facePlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.128, 0.108, 0.14, 12, 1, false, -0.78, 1.56)),
      darkIronMat,
    );
    facePlate.position.set(0, 0.12, 0.055);
    headPivot.add(facePlate);
  } else {
    // Sculpted Kettle-Hat (Chapel-de-Fer) with Flared Brim, Mail Coif & Nasal Bar
    const kettlePoints = [
      new THREE.Vector2(0.242, 0.14),
      new THREE.Vector2(0.195, 0.168),
      new THREE.Vector2(0.152, 0.19),
      new THREE.Vector2(0.148, 0.24),
      new THREE.Vector2(0.112, 0.31),
      new THREE.Vector2(0.0, 0.345),
    ];
    const kettle = new THREE.Mesh(track(new THREE.LatheGeometry(kettlePoints, 18)), steelMat);
    kettle.castShadow = true;
    headPivot.add(kettle);

    const browBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.154, 0.012, 6, 18)),
      trimMat,
    );
    browBand.rotation.x = Math.PI / 2;
    browBand.position.y = 0.195;
    headPivot.add(browBand);

    // Mail coif & dark visor shadow framing a steel nasal bar
    const coif = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.118, 0.142, 0.13, 14)),
      darkIronMat,
    );
    coif.position.set(0, 0.095, 0.01);
    headPivot.add(coif);

    const nasalBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.024, 0.1, 0.022)),
      steelMat,
    );
    nasalBar.position.set(0, 0.135, 0.126);
    headPivot.add(nasalBar);
  }

  // Sweeping Multi-Strand Horsehair Plume (TubeGeometry along CatmullRomCurve3)
  const plumeSocket = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.028, 0.036, 0.055, 10)),
    trimMat,
  );
  plumeSocket.position.set(0, 0.315, -0.02);
  headPivot.add(plumeSocket);

  const plumePivot = new THREE.Group();
  plumePivot.position.set(0, 0.325, -0.02);
  headPivot.add(plumePivot);

  const plumeStrands: Array<{ offsetX: number; radius: number; spreadZ: number; dropY: number }> = [
    { offsetX: 0, radius: 0.036, spreadZ: 0, dropY: 0 },
    { offsetX: -0.022, radius: 0.022, spreadZ: 0.02, dropY: -0.02 },
    { offsetX: 0.022, radius: 0.022, spreadZ: 0.02, dropY: -0.02 },
  ];
  for (const strand of plumeStrands) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(strand.offsetX * 0.4, 0, 0),
      new THREE.Vector3(strand.offsetX, 0.1 + strand.dropY * 0.3, -0.08 + strand.spreadZ),
      new THREE.Vector3(strand.offsetX * 1.2, 0.065 + strand.dropY * 0.6, -0.2 + strand.spreadZ),
      new THREE.Vector3(strand.offsetX * 1.4, -0.075 + strand.dropY, -0.29 + strand.spreadZ),
    ]);
    const strandMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 12, strand.radius, 8, false)),
      plumeMat,
    );
    strandMesh.castShadow = true;
    plumePivot.add(strandMesh);
  }

  // Shared Arm & Shoulder Builders (3-Lame Pauldron + Besagew + Winged Couter + Hourglass Gauntlet)
  const buildPauldronCluster = (parent: THREE.Group, side: -1 | 1) => {
    const main = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.124, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      steelMat,
    );
    main.scale.set(1.1, 0.94, 1.1);
    main.rotation.z = side * -0.24;
    main.castShadow = true;
    parent.add(main);

    const topRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.104, 0.013, 6, 16)),
      trimMat,
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = -0.022;
    parent.add(topRim);

    // 2 overlapping articulated lower pauldron lames
    for (let l = 0; l < 2; l++) {
      const lame = new THREE.Mesh(
        track(
          new THREE.CylinderGeometry(
            0.108 - l * 0.008,
            0.098 - l * 0.008,
            0.052,
            12,
            1,
            true,
            side === 1 ? -1.4 : Math.PI - 1.4,
            2.8,
          ),
        ),
        steelMat,
      );
      lame.position.y = -0.052 - l * 0.044;
      lame.rotation.z = side * -0.14;
      lame.castShadow = true;
      parent.add(lame);
    }

    // Front shoulder besagew roundel with central brass boss
    const besagew = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 14)),
      steelMat,
    );
    besagew.rotation.x = Math.PI / 2;
    besagew.position.set(side * -0.058, -0.04, 0.112);
    parent.add(besagew);

    const besagewRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.056, 0.007, 6, 14)),
      trimMat,
    );
    besagewRim.position.set(side * -0.058, -0.04, 0.118);
    parent.add(besagewRim);

    const besagewBoss = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.018, 0.028, 8)),
      trimMat,
    );
    besagewBoss.rotation.x = Math.PI / 2;
    besagewBoss.position.set(side * -0.058, -0.04, 0.128);
    parent.add(besagewBoss);
  };

  const buildCouter = (parent: THREE.Group, side: -1 | 1) => {
    const cop = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 12, 10)), steelMat);
    cop.position.set(0, 0, -0.014);
    cop.scale.set(1.02, 1.08, 1.08);
    cop.castShadow = true;
    parent.add(cop);

    const wing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.048, 0.016, 10)),
      steelMat,
    );
    wing.rotation.z = Math.PI / 2;
    wing.scale.set(1.15, 1, 0.9);
    wing.position.set(side * 0.066, 0, -0.018);
    parent.add(wing);

    const wingBoss = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 8, 8)), trimMat);
    wingBoss.position.set(side * 0.074, 0, -0.018);
    parent.add(wingBoss);
  };

  // Sculpted Hourglass Medieval Gauntlet Builder
  const cuffProfile = [
    new THREE.Vector2(0.058, 0.055),
    new THREE.Vector2(0.042, 0.012),
    new THREE.Vector2(0.046, -0.025),
  ];
  const gauntletCuffGeo = track(new THREE.LatheGeometry(cuffProfile, 12));

  const buildHourglassGauntlet = (parent: THREE.Group, yOffset: number, side: -1 | 1) => {
    const gGroup = new THREE.Group();
    gGroup.position.y = yOffset;

    const cuff = new THREE.Mesh(gauntletCuffGeo, steelMat);
    cuff.scale.set(1.06, 1, 0.88);
    cuff.castShadow = true;
    gGroup.add(cuff);

    const cuffTrim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.057, 0.007, 6, 14)),
      trimMat,
    );
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.scale.set(1.06, 0.88, 1);
    cuffTrim.position.y = 0.053;
    gGroup.add(cuffTrim);

    // Rounded metacarpal plate
    const metacarpal = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.046, 10, 8)),
      steelMat,
    );
    metacarpal.position.set(0, -0.042, 0.006);
    metacarpal.scale.set(0.95, 1.05, 0.82);
    metacarpal.castShadow = true;
    gGroup.add(metacarpal);

    // Knuckle gadlings (4 brass/steel studs across the back of the hand)
    for (let k = -1.5; k <= 1.5; k += 1) {
      const gadling = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.01, 6, 6)),
        trimMat,
      );
      gadling.position.set(k * 0.018, -0.068, 0.036);
      gGroup.add(gadling);
    }

    // Curled articulated finger lames (dark iron leather-backed fingers)
    const fingerGroup = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.038, 0.034, 0.072, 10)),
      darkIronMat,
    );
    fingerGroup.rotation.z = Math.PI / 2;
    fingerGroup.position.set(0, -0.095, 0.015);
    fingerGroup.scale.set(0.85, 1, 0.95);
    gGroup.add(fingerGroup);

    // Articulated thumb plate
    const thumb = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.015, 0.012, 0.048, 8)),
      steelMat,
    );
    thumb.position.set(side * -0.042, -0.058, 0.025);
    thumb.rotation.set(0.4, 0, side * 0.45);
    gGroup.add(thumb);

    parent.add(gGroup);
  };

  // Left Arm (Balance / Off-hand)
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(-0.29, 0.45, 0);
  torsoPivot.add(leftShoulderPivot);
  buildPauldronCluster(leftShoulderPivot, -1);

  const lUpperArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.055, 0.28, 12)),
    leatherMat,
  );
  lUpperArm.position.y = -0.15;
  lUpperArm.castShadow = true;
  leftShoulderPivot.add(lUpperArm);

  const lRerebrace = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.066, 0.059, 0.14, 12, 1, true, -1.2, 2.4)),
    steelMat,
  );
  lRerebrace.position.y = -0.15;
  lRerebrace.rotation.y = -Math.PI / 2;
  lRerebrace.castShadow = true;
  leftShoulderPivot.add(lRerebrace);

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.29, 0);
  leftShoulderPivot.add(leftElbowPivot);
  buildCouter(leftElbowPivot, -1);

  const lForearm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.046, 0.24, 12)),
    steelMat,
  );
  lForearm.position.y = -0.125;
  lForearm.castShadow = true;
  leftElbowPivot.add(lForearm);

  buildHourglassGauntlet(leftElbowPivot, -0.265, -1);

  // Right Arm & Composite Longsword
  const rightShoulderPivot = new THREE.Group();
  rightShoulderPivot.position.set(0.29, 0.45, 0);
  torsoPivot.add(rightShoulderPivot);
  buildPauldronCluster(rightShoulderPivot, 1);

  const rUpperArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.056, 0.28, 12)),
    leatherMat,
  );
  rUpperArm.position.y = -0.15;
  rUpperArm.castShadow = true;
  rightShoulderPivot.add(rUpperArm);

  const rRerebrace = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.069, 0.061, 0.14, 12, 1, true, -1.2, 2.4)),
    steelMat,
  );
  rRerebrace.position.y = -0.15;
  rRerebrace.rotation.y = Math.PI / 2;
  rRerebrace.castShadow = true;
  rightShoulderPivot.add(rRerebrace);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -0.29, 0);
  rightShoulderPivot.add(rightElbowPivot);
  buildCouter(rightElbowPivot, 1);

  const rForearm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.064, 0.048, 0.24, 12)),
    steelMat,
  );
  rForearm.position.y = -0.125;
  rForearm.castShadow = true;
  rightElbowPivot.add(rForearm);

  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, -0.27, 0.02);
  rightElbowPivot.add(wristPivot);

  buildHourglassGauntlet(wristPivot, 0.015, 1);

  // Composite Weapon Group (15 Distinct Medieval Swords, Axes, Maces & Polearms)
  const swordGroup = new THREE.Group();
  swordGroup.scale.setScalar(appearance.weaponScale);
  swordGroup.rotation.x = Math.PI / 2;
  wristPivot.add(swordGroup);

  const isHaftedWeapon =
    swordStyle === 'battleaxe' ||
    swordStyle === 'beardedaxe' ||
    swordStyle === 'greataxe' ||
    swordStyle === 'morningstar' ||
    swordStyle === 'warhammer' ||
    swordStyle === 'halberd';

  const fullerMat = track(
    new THREE.MeshStandardMaterial({
      color: swordStyle === 'gilded' || swordStyle === 'greataxe' ? 0xd4a24c : 0x6c7480,
      emissive: 0xffaa33,
      emissiveIntensity: 0,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );

  let bladeLen = 1.02;

  if (isHaftedWeapon) {
    const shaftLen =
      swordStyle === 'halberd'
        ? 1.32
        : swordStyle === 'beardedaxe' || swordStyle === 'greataxe'
          ? 1.16
          : 0.94;
    bladeLen = shaftLen - 0.04;

    const shaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.02, 0.024, shaftLen, 10)),
      leatherMat,
    );
    shaft.position.y = shaftLen * 0.5 - 0.14;
    shaft.castShadow = true;
    swordGroup.add(shaft);

    const buttCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.026, 0.06, 8)),
      guardMat,
    );
    buttCap.rotation.x = Math.PI;
    buttCap.position.y = -0.17;
    swordGroup.add(buttCap);

    for (const ringY of [-0.08, 0.14, shaftLen - 0.22]) {
      const band = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.025, 0.025, 0.032, 10)),
        guardMat,
      );
      band.position.y = ringY;
      swordGroup.add(band);
    }

    const headY = shaftLen - 0.22;

    if (swordStyle === 'morningstar') {
      const ball = new THREE.Mesh(track(new THREE.SphereGeometry(0.088, 14, 12)), bladeMat);
      ball.position.y = headY + 0.05;
      ball.castShadow = true;
      swordGroup.add(ball);

      const spikeGeo = track(new THREE.ConeGeometry(0.016, 0.065, 6));
      const spikeDirs: Array<[number, number, number]> = [
        [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
        [0.7, 0.5, 0.5], [-0.7, 0.5, 0.5], [0.7, 0.5, -0.5], [-0.7, 0.5, -0.5],
        [0.7, -0.5, 0.5], [-0.7, -0.5, -0.5],
      ];
      for (const [dx, dy, dz] of spikeDirs) {
        const spike = new THREE.Mesh(spikeGeo, fullerMat);
        const dir = new THREE.Vector3(dx, dy, dz).normalize();
        spike.position.copy(dir).multiplyScalar(0.1).add(new THREE.Vector3(0, headY + 0.05, 0));
        spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        swordGroup.add(spike);
      }

      const topSpike = new THREE.Mesh(track(new THREE.ConeGeometry(0.02, 0.14, 6)), bladeMat);
      topSpike.position.y = headY + 0.19;
      swordGroup.add(topSpike);
    } else if (swordStyle === 'warhammer') {
      const socket = new THREE.Mesh(track(new THREE.BoxGeometry(0.058, 0.08, 0.058)), guardMat);
      socket.position.y = headY + 0.03;
      swordGroup.add(socket);

      const hammerFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.068, 0.068)), bladeMat);
      hammerFace.position.set(0.085, headY + 0.03, 0);
      hammerFace.castShadow = true;
      swordGroup.add(hammerFace);

      const beak = new THREE.Mesh(track(new THREE.ConeGeometry(0.026, 0.15, 4)), bladeMat);
      beak.rotation.z = Math.PI / 2 + 0.22;
      beak.position.set(-0.09, headY + 0.015, 0);
      beak.castShadow = true;
      swordGroup.add(beak);

      const topSpike = new THREE.Mesh(track(new THREE.ConeGeometry(0.02, 0.16, 4)), fullerMat);
      topSpike.position.y = headY + 0.14;
      swordGroup.add(topSpike);
    } else {
      // Battleaxe, Beardedaxe, Halberd, Greataxe
      const makeAxeBlade = (mirrorX: 1 | -1, scale = 1) => {
        const axeShape = new THREE.Shape();
        axeShape.moveTo(0, -0.045 * scale);
        axeShape.lineTo(0.075 * scale, -0.065 * scale);
        if (swordStyle === 'beardedaxe') {
          axeShape.quadraticCurveTo(0.22 * scale, -0.02 * scale, 0.24 * scale, -0.18 * scale);
          axeShape.quadraticCurveTo(0.14 * scale, -0.19 * scale, 0.08 * scale, -0.12 * scale);
          axeShape.lineTo(0.22 * scale, 0.12 * scale);
        } else {
          axeShape.quadraticCurveTo(0.24 * scale, 0.02 * scale, 0.21 * scale, 0.15 * scale);
        }
        axeShape.lineTo(0.06 * scale, 0.075 * scale);
        axeShape.lineTo(0, 0.045 * scale);
        axeShape.closePath();

        const axeGeo = track(
          new THREE.ExtrudeGeometry(axeShape, {
            depth: 0.016,
            bevelEnabled: true,
            bevelThickness: 0.006,
            bevelSize: 0.005,
            bevelSegments: 2,
          }),
        );
        axeGeo.translate(0, 0, -0.008);
        const axeMesh = new THREE.Mesh(axeGeo, bladeMat);
        axeMesh.scale.x = mirrorX;
        axeMesh.position.y = headY + 0.02;
        axeMesh.castShadow = true;
        swordGroup.add(axeMesh);
      };

      makeAxeBlade(1, swordStyle === 'greataxe' ? 1.1 : 1.0);
      if (swordStyle === 'greataxe') {
        makeAxeBlade(-1, 1.1);
      } else {
        const rearSpike = new THREE.Mesh(track(new THREE.ConeGeometry(0.022, 0.11, 4)), fullerMat);
        rearSpike.rotation.z = Math.PI / 2;
        rearSpike.position.set(-0.07, headY + 0.02, 0);
        swordGroup.add(rearSpike);
      }

      const spearTip = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.024, swordStyle === 'halberd' ? 0.28 : 0.14, 4)),
        fullerMat,
      );
      spearTip.position.y = headY + (swordStyle === 'halberd' ? 0.2 : 0.13);
      swordGroup.add(spearTip);
    }
  } else {
    const gripLen =
      swordStyle === 'claymore' || swordStyle === 'flamberge'
        ? 0.34
        : swordStyle === 'bastard' || swordStyle === 'executioner'
          ? 0.29
          : 0.24;
    // Lathe ribbed leather grip with subtle central palm swell
    const gripProfile = [
      new THREE.Vector2(0.018, -gripLen * 0.5),
      new THREE.Vector2(0.024, 0),
      new THREE.Vector2(0.021, gripLen * 0.5),
    ];
    const gripGeo = track(new THREE.LatheGeometry(gripProfile, 10));
    const grip = new THREE.Mesh(gripGeo, leatherMat);
    grip.position.y = -0.04 - (gripLen - 0.24) * 0.5;
    swordGroup.add(grip);

    // Brass wire collar rings on grip
    for (const offset of [-gripLen * 0.42, 0, gripLen * 0.42]) {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.023, 0.004, 6, 12)),
        guardMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = grip.position.y + offset;
      swordGroup.add(ring);
    }

    // Sculpted Pommel with Recessed Boss / Facets
    if (swordStyle === 'gilded') {
      const wheel = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 16)),
        guardMat,
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.y = -0.175;
      swordGroup.add(wheel);
      const boss = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 8)), guardMat);
      boss.scale.set(1, 1, 0.75);
      boss.position.y = -0.175;
      swordGroup.add(boss);
    } else if (swordStyle === 'bastard' || swordStyle === 'flamberge') {
      const scentStopper = new THREE.Mesh(
        track(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.016, 0.032),
              new THREE.Vector2(0.038, 0.004),
              new THREE.Vector2(0.022, -0.028),
              new THREE.Vector2(0.0, -0.042),
            ],
            8,
          ),
        ),
        guardMat,
      );
      scentStopper.position.y = -0.18 - (gripLen - 0.24);
      swordGroup.add(scentStopper);
    } else {
      const wheel = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 14)),
        guardMat,
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.y = -0.175 - (gripLen - 0.24);
      swordGroup.add(wheel);
      const peen = new THREE.Mesh(track(new THREE.ConeGeometry(0.016, 0.022, 6)), guardMat);
      peen.rotation.x = Math.PI;
      peen.position.y = -0.212 - (gripLen - 0.24);
      swordGroup.add(peen);
    }

    if (swordStyle === 'claymore' || swordStyle === 'flamberge') {
      // Angled V-quillons with quatrefoil terminal rings & brass langets
      for (const dir of [-1, 1]) {
        const q = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.011, 0.016, 0.24, 8)),
          guardMat,
        );
        q.position.set(dir * 0.11, 0.125, 0);
        q.rotation.z = dir * (Math.PI / 2 - 0.42);
        q.castShadow = true;
        swordGroup.add(q);
        const tipRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.026, 0.008, 6, 12)), guardMat);
        tipRing.position.set(dir * 0.215, 0.172, 0);
        swordGroup.add(tipRing);
      }
      const langet = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.095, 4)), guardMat);
      langet.position.set(0, 0.12, 0);
      swordGroup.add(langet);
    } else if (swordStyle === 'estoc' || swordStyle === 'sabre') {
      // Swept S-curve quillons + knuckle bow + side parry ring
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.145, 0.11, 0.02),
        new THREE.Vector3(-0.07, 0.08, 0.005),
        new THREE.Vector3(0, 0.08, 0),
        new THREE.Vector3(0.07, 0.08, -0.005),
        new THREE.Vector3(0.145, 0.05, -0.02),
      ]);
      const bar = new THREE.Mesh(track(new THREE.TubeGeometry(sCurve, 14, 0.011, 8, false)), guardMat);
      bar.castShadow = true;
      swordGroup.add(bar);
      const bow = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.095, 0.01, 6, 14, Math.PI)),
        guardMat,
      );
      bow.rotation.z = -Math.PI / 2;
      bow.position.set(0.032, -0.01, 0);
      swordGroup.add(bow);
      const sideRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.044, 0.008, 6, 14)),
        guardMat,
      );
      sideRing.rotation.y = Math.PI / 2;
      sideRing.position.set(0, 0.095, 0.026);
      swordGroup.add(sideRing);
    } else if (swordStyle === 'gilded') {
      // Crescent upturned gilded crossguard + diamond écusson
      const crescent = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.155, 0.016, 8, 18, Math.PI * 0.84)),
        guardMat,
      );
      crescent.rotation.z = Math.PI + Math.PI * 0.08;
      crescent.position.y = 0.205;
      crescent.castShadow = true;
      swordGroup.add(crescent);
      for (const dir of [-1, 1]) {
        const tip = new THREE.Mesh(track(new THREE.SphereGeometry(0.02, 8, 8)), guardMat);
        tip.position.set(dir * 0.15, 0.165, 0);
        swordGroup.add(tip);
      }
      const ecusson = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.034, 0)), guardMat);
      ecusson.scale.set(1.1, 1.3, 0.65);
      ecusson.position.y = 0.08;
      swordGroup.add(ecusson);
    } else {
      // Tapered octagonal crossguard with curved tips & finial caps
      const guardWidth = swordStyle === 'bastard' || swordStyle === 'executioner' ? 0.34 : 0.29;
      for (const dir of [-1, 1]) {
        const arm = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.011, 0.018, guardWidth * 0.52, 8)),
          guardMat,
        );
        arm.rotation.z = dir * (Math.PI / 2 - 0.08);
        arm.position.set(dir * guardWidth * 0.25, 0.084, 0);
        arm.castShadow = true;
        swordGroup.add(arm);
        const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.02, 8, 8)), guardMat);
        finial.position.set(dir * (guardWidth * 0.5 + 0.008), 0.092, 0);
        swordGroup.add(finial);
      }
      const centerBlock = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.026, 0)),
        guardMat,
      );
      centerBlock.scale.set(1.2, 0.9, 0.85);
      centerBlock.position.y = 0.08;
      swordGroup.add(centerBlock);
    }

    if (swordStyle === 'falchion' || swordStyle === 'sabre' || swordStyle === 'flamberge' || swordStyle === 'executioner') {
      bladeLen = swordStyle === 'flamberge' ? 1.16 : swordStyle === 'executioner' ? 1.08 : 0.98;
      const shape = new THREE.Shape();
      if (swordStyle === 'flamberge') {
        shape.moveTo(-0.036, 0);
        const steps = 16;
        for (let s = 1; s <= steps; s++) {
          const y = (s / steps) * (bladeLen - 0.14);
          const wave = Math.sin(s * 1.45) * 0.01;
          const w = THREE.MathUtils.lerp(0.036, 0.018, s / steps);
          shape.lineTo(-w + wave, y);
        }
        shape.lineTo(0, bladeLen);
        for (let s = steps; s >= 1; s--) {
          const y = (s / steps) * (bladeLen - 0.14);
          const wave = Math.sin(s * 1.45) * 0.01;
          const w = THREE.MathUtils.lerp(0.036, 0.018, s / steps);
          shape.lineTo(w + wave, y);
        }
        shape.lineTo(0.036, 0);
      } else if (swordStyle === 'executioner') {
        shape.moveTo(-0.044, 0);
        shape.lineTo(0.044, 0);
        shape.lineTo(0.04, bladeLen);
        shape.lineTo(-0.04, bladeLen);
      } else {
        // Curved Falchion or Sabre
        const curve = swordStyle === 'sabre' ? 0.095 : 0.055;
        const tipW = swordStyle === 'falchion' ? 0.052 : 0.022;
        shape.moveTo(-0.026, 0);
        shape.lineTo(0.026, 0);
        shape.quadraticCurveTo(0.038 + curve * 0.4, bladeLen * 0.55, tipW + curve, bladeLen - 0.08);
        shape.lineTo(curve * 0.9, bladeLen);
        shape.quadraticCurveTo(-0.015 + curve * 0.4, bladeLen * 0.55, -0.026, 0);
      }
      shape.closePath();

      const customBladeGeo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.01,
          bevelEnabled: true,
          bevelThickness: 0.005,
          bevelSize: 0.004,
          bevelSegments: 2,
        }),
      );
      customBladeGeo.translate(0, 0.09, -0.005);
      const customBladeMesh = new THREE.Mesh(customBladeGeo, bladeMat);
      customBladeMesh.castShadow = true;
      swordGroup.add(customBladeMesh);
    } else {
      // Sculpted 4-Faceted Diamond-Section Tapered Blade
      const baseHalfW =
        swordStyle === 'estoc'
          ? 0.018
          : swordStyle === 'claymore'
            ? 0.042
            : swordStyle === 'bastard'
              ? 0.034
              : 0.03;
      const tipHalfW = swordStyle === 'estoc' ? 0.006 : swordStyle === 'claymore' ? 0.023 : 0.015;
      bladeLen =
        swordStyle === 'claymore'
          ? 1.14
          : swordStyle === 'estoc'
            ? 1.07
            : swordStyle === 'gilded'
              ? 1.06
              : 1.02;
      const halfThick = swordStyle === 'estoc' ? 0.013 : 0.01;
      const shoulderY = bladeLen - 0.15;

      const bPos = [
        -baseHalfW, 0, 0,
        0, 0, halfThick,
        0, shoulderY, halfThick * 0.72,
        -baseHalfW, 0, 0,
        0, shoulderY, halfThick * 0.72,
        -tipHalfW, shoulderY, 0,
        0, 0, halfThick,
        baseHalfW, 0, 0,
        tipHalfW, shoulderY, 0,
        0, 0, halfThick,
        tipHalfW, shoulderY, 0,
        0, shoulderY, halfThick * 0.72,
        baseHalfW, 0, 0,
        0, 0, -halfThick,
        0, shoulderY, -halfThick * 0.72,
        baseHalfW, 0, 0,
        0, shoulderY, -halfThick * 0.72,
        tipHalfW, shoulderY, 0,
        0, 0, -halfThick,
        -baseHalfW, 0, 0,
        -tipHalfW, shoulderY, 0,
        0, 0, -halfThick,
        -tipHalfW, shoulderY, 0,
        0, shoulderY, -halfThick * 0.72,
        -tipHalfW, shoulderY, 0,
        0, shoulderY, halfThick * 0.72,
        0, bladeLen, 0,
        0, shoulderY, halfThick * 0.72,
        tipHalfW, shoulderY, 0,
        0, bladeLen, 0,
        tipHalfW, shoulderY, 0,
        0, shoulderY, -halfThick * 0.72,
        0, bladeLen, 0,
        0, shoulderY, -halfThick * 0.72,
        -tipHalfW, shoulderY, 0,
        0, bladeLen, 0,
      ];
      const bladeGeo = track(new THREE.BufferGeometry());
      bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
      bladeGeo.computeVertexNormals();
      bladeGeo.translate(0, 0.09, 0);

      const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
      bladeMesh.castShadow = true;
      swordGroup.add(bladeMesh);
    }

    // Flush medial fuller / telegraph accent spine
    const fuller = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.003, 0.005, bladeLen * 0.72, 4)),
      fullerMat,
    );
    fuller.scale.set(1.2, 1, 2.2);
    fuller.position.y = 0.09 + bladeLen * 0.38;
    swordGroup.add(fuller);
  }

  const bladeTipMarker = new THREE.Object3D();
  bladeTipMarker.position.set(0, 0.09 + bladeLen, 0);
  swordGroup.add(bladeTipMarker);

  const bladeBaseMarker = new THREE.Object3D();
  bladeBaseMarker.position.set(0, 0.2, 0);
  swordGroup.add(bladeBaseMarker);

  // Dynamic Slash Ribbon Trail
  const trailSegments = 14;
  const trailPositions = new Float32Array(trailSegments * 2 * 3);
  const trailIndices: number[] = [];
  for (let i = 0; i < trailSegments - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    trailIndices.push(a, b, c, b, d, c);
  }
  const trailGeo = track(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setIndex(trailIndices);
  const trailMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff0c8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const trailMesh = new THREE.Mesh(trailGeo, trailMat);
  trailMesh.frustumCulled = false;

  const trailHistoryTip: THREE.Vector3[] = Array.from({ length: trailSegments }, () => new THREE.Vector3());
  const trailHistoryBase: THREE.Vector3[] = Array.from({ length: trailSegments }, () => new THREE.Vector3());
  let trailInitialized = false;

  // Smoothed Joint Targets
  const target = {
    bodyY: 0,
    bodyZ: 0,
    bodyX: 0,
    torsoX: 0.08,
    torsoY: 0,
    torsoZ: 0,
    headX: 0,
    rShX: -0.6,
    rShY: 0,
    rShZ: -0.25,
    rElX: -0.75,
    wristX: 0,
    wristY: 0,
    wristZ: 0,
    lShX: -0.45,
    lShY: 0.2,
    lShZ: 0.35,
    lElX: -0.85,
    lHipX: -0.1,
    rHipX: 0.08,
    lKneeX: 0.2,
    rKneeX: 0.16,
    lHipZ: 0.04,
    rHipZ: -0.04,
  };

  const damp = (cur: number, tgt: number, lambda: number, dt: number) =>
    THREE.MathUtils.damp(cur, tgt, lambda, dt);

  return {
    root,
    getBladeTipWorld: (out: THREE.Vector3) => {
      bladeTipMarker.getWorldPosition(out);
      return out;
    },
    getGuardCenterWorld: (out: THREE.Vector3) => {
      torsoPivot.getWorldPosition(out);
      out.y += 0.28;
      return out;
    },
    updatePose: (input: PoseInput, dt: number) => {
      const {
        stance,
        phase,
        phaseProgress,
        attackKind,
        isBlocking,
        isExhausted,
        moveSpeedNorm,
        strafeSign,
        elapsed,
        hitFlash,
        telegraphGlow,
        heavyTelegraph,
      } = input;

      if (!trailMesh.parent && root.parent) {
        root.parent.add(trailMesh);
      }

      const breath = Math.sin(elapsed * (isExhausted ? 5.2 : 2.3)) * (isExhausted ? 0.032 : 0.014);
      const isHeavy = attackKind === 'heavy';
      target.bodyY = -0.03 + breath;
      target.bodyZ = 0;
      target.bodyX = 0;
      target.torsoX = isExhausted ? 0.28 + Math.sin(elapsed * 5.2) * 0.04 : 0.11;
      target.torsoY = 0;
      target.torsoZ = -strafeSign * 0.07;
      target.headX = isExhausted ? 0.16 + Math.sin(elapsed * 5.2) * 0.05 : 0.02;

      // Default balanced fencing footwork
      target.lHipX = -0.14;
      target.rHipX = 0.08;
      target.lKneeX = 0.26;
      target.rKneeX = 0.18;
      target.lHipZ = 0.05;
      target.rHipZ = -0.05;

      if (stance === 'top') {
        target.rShX = -1.72;
        target.rShY = -0.15;
        target.rShZ = -0.2;
        target.rElX = -0.95;
        target.wristX = 0.25;
        target.wristY = 0;
        target.wristZ = 0.15;
        target.lShX = -1.15;
        target.lShY = 0.35;
        target.lShZ = 0.35;
        target.lElX = -1.1;
      } else if (stance === 'left') {
        target.rShX = -0.75;
        target.rShY = 0.55;
        target.rShZ = 0.45;
        target.rElX = -0.85;
        target.wristX = -0.15;
        target.wristY = 0.35;
        target.wristZ = 0.95;
        target.lShX = -0.55;
        target.lShY = 0.25;
        target.lShZ = 0.55;
        target.lElX = -0.95;
      } else {
        target.rShX = -0.72;
        target.rShY = -0.45;
        target.rShZ = -0.42;
        target.rElX = -0.8;
        target.wristX = -0.1;
        target.wristY = -0.35;
        target.wristZ = -0.92;
        target.lShX = -0.55;
        target.lShY = 0.15;
        target.lShZ = 0.35;
        target.lElX = -0.9;
      }

      let lambda = 14;

      if (isBlocking && (phase === 'idle' || phase === 'block')) {
        lambda = 22;
        target.torsoX = 0.16;
        target.bodyY = -0.075;
        target.lHipX = -0.24;
        target.rHipX = 0.14;
        target.lKneeX = 0.42;
        target.rKneeX = 0.28;
        if (stance === 'top') {
          target.rShX = -1.45;
          target.rShY = 0.25;
          target.rShZ = -0.35;
          target.rElX = -0.9;
          target.wristX = 0.2;
          target.wristZ = 1.45;
          target.lShX = -1.32;
          target.lShY = 0.48;
          target.lShZ = 0.28;
          target.lElX = -1.05;
        } else if (stance === 'left') {
          target.rShX = -0.95;
          target.rShY = 0.85;
          target.rShZ = 0.35;
          target.rElX = -0.75;
          target.wristX = -0.6;
          target.wristY = 0.2;
          target.wristZ = 0.25;
          target.lShX = -0.92;
          target.lShY = 0.35;
          target.lShZ = 0.32;
          target.lElX = -1.1;
        } else {
          target.rShX = -0.95;
          target.rShY = -0.65;
          target.rShZ = -0.35;
          target.rElX = -0.75;
          target.wristX = -0.6;
          target.wristY = -0.2;
          target.wristZ = -0.25;
          target.lShX = -0.78;
          target.lShY = 0.42;
          target.lShZ = 0.18;
          target.lElX = -1.05;
        }
      } else if (phase === 'windup') {
        lambda = isHeavy ? 14 : 18;
        const p = THREE.MathUtils.smoothstep(phaseProgress, 0, 1);
        const coil = isHeavy ? 1.28 : 1.0;
        target.bodyY = -0.05 - (isHeavy ? 0.045 * p : 0.015 * p);
        target.lKneeX = 0.34 + (isHeavy ? 0.14 * p : 0);
        target.rKneeX = 0.24 + (isHeavy ? 0.12 * p : 0);

        if (attackKind === 'thrust') {
          target.bodyZ = -0.12 * p;
          target.torsoY = -0.52 * p;
          target.headX = -0.04;
          target.rShX = -0.42;
          target.rShY = -0.4;
          target.rShZ = -0.3;
          target.rElX = -1.42;
          target.wristX = 0.12;
          target.wristZ = 0;
          target.lShX = -0.88;
          target.lShY = 0.4;
          target.lShZ = 0.25;
          target.lElX = -0.65;
        } else if (stance === 'top') {
          target.torsoX = -0.18 * coil * p;
          target.headX = -0.1 * p;
          target.rShX = -2.42 - (isHeavy ? 0.18 * p : 0);
          target.rShY = 0;
          target.rShZ = -0.12;
          target.rElX = isHeavy ? -0.38 : -0.55;
          target.wristX = -0.4;
          target.wristZ = 0;
          target.lShX = -1.55;
          target.lShY = 0.25;
          target.lShZ = 0.35;
          target.lElX = -0.85;
        } else if (stance === 'left') {
          target.torsoY = 0.62 * coil * p;
          target.rShX = -0.88;
          target.rShY = 1.02 * coil;
          target.rShZ = 0.78;
          target.rElX = -0.42;
          target.wristZ = 1.28;
          target.lShX = -0.72;
          target.lShY = -0.25 * p;
          target.lShZ = 0.55;
          target.lElX = -0.6;
        } else {
          target.torsoY = -0.68 * coil * p;
          target.rShX = -0.88;
          target.rShY = -1.02 * coil;
          target.rShZ = -0.78;
          target.rElX = -0.42;
          target.wristZ = -1.28;
          target.lShX = -0.82;
          target.lShY = 0.45 * p;
          target.lShZ = 0.32;
          target.lElX = -0.75;
        }
      } else if (phase === 'strike') {
        lambda = isHeavy ? 26 : 32;
        const p = THREE.MathUtils.smoothstep(phaseProgress, 0, 1);
        const snap = Math.pow(p, 0.72);
        // Deep fencing lunge on footwork
        target.bodyY = -0.095 * Math.sin(p * Math.PI * 0.85);
        target.lHipX = -0.42 * snap;
        target.lKneeX = 0.66 * snap;
        target.rHipX = 0.34 * snap;
        target.rKneeX = 0.14;

        if (attackKind === 'thrust') {
          target.bodyZ = 0.42 * Math.sin(p * Math.PI);
          target.torsoX = 0.28;
          target.torsoY = 0.4;
          target.rShX = -1.38;
          target.rShY = 0.14;
          target.rShZ = 0.05;
          target.rElX = -0.06;
          target.wristX = 0.06;
          target.wristZ = 0;
          target.lShX = 0.38 * snap;
          target.lShY = -0.2;
          target.lShZ = 0.55;
          target.lElX = -0.35;
        } else if (stance === 'top') {
          target.bodyZ = (isHeavy ? 0.36 : 0.28) * snap;
          target.torsoX = THREE.MathUtils.lerp(-0.14, isHeavy ? 0.42 : 0.32, snap);
          target.headX = 0.08 * snap;
          target.rShX = THREE.MathUtils.lerp(-2.3, isHeavy ? -0.18 : -0.32, snap);
          target.rShY = 0.08;
          target.rShZ = -0.05;
          target.rElX = -0.16;
          target.wristX = THREE.MathUtils.lerp(-0.22, 0.52, snap);
          target.wristZ = 0;
          target.lShX = THREE.MathUtils.lerp(-1.4, 0.25, snap);
          target.lShZ = 0.48;
          target.lElX = -0.45;
        } else if (stance === 'left') {
          target.bodyZ = (isHeavy ? 0.32 : 0.24) * snap;
          target.torsoY = THREE.MathUtils.lerp(0.6, isHeavy ? -0.72 : -0.58, snap);
          target.rShX = -1.12;
          target.rShY = THREE.MathUtils.lerp(1.0, -0.9, snap);
          target.rShZ = THREE.MathUtils.lerp(0.68, -0.38, snap);
          target.rElX = -0.22;
          target.wristZ = 1.28;
          target.lShX = -0.25;
          target.lShY = THREE.MathUtils.lerp(-0.2, 0.65, snap);
          target.lShZ = 0.65;
          target.lElX = -0.55;
        } else {
          target.bodyZ = (isHeavy ? 0.32 : 0.24) * snap;
          target.torsoY = THREE.MathUtils.lerp(-0.64, isHeavy ? 0.68 : 0.55, snap);
          target.rShX = -1.12;
          target.rShY = THREE.MathUtils.lerp(-1.0, 0.9, snap);
          target.rShZ = THREE.MathUtils.lerp(-0.68, 0.38, snap);
          target.rElX = -0.22;
          target.wristZ = -1.28;
          target.lShX = 0.15;
          target.lShY = THREE.MathUtils.lerp(0.4, -0.45, snap);
          target.lShZ = 0.55;
          target.lElX = -0.45;
        }
      } else if (phase === 'recovery') {
        lambda = 12;
        const p = THREE.MathUtils.smoothstep(phaseProgress, 0, 1);
        target.torsoX = THREE.MathUtils.lerp(isHeavy ? 0.28 : 0.2, 0.11, p);
        target.bodyY = THREE.MathUtils.lerp(-0.07, -0.03, p);
      } else if (phase === 'parrySuccess') {
        lambda = 28;
        target.bodyY = -0.06;
        target.torsoY = -0.42;
        target.torsoX = 0.08;
        target.rShX = -1.28;
        target.rShY = -0.55;
        target.rShZ = -0.58;
        target.rElX = -0.4;
        target.wristZ = -0.65;
        target.lShX = -0.85;
        target.lShY = 0.55;
        target.lShZ = 0.45;
        target.lElX = -0.85;
        target.lHipX = -0.22;
        target.lKneeX = 0.38;
      } else if (phase === 'staggered') {
        lambda = 16;
        const recoil = Math.sin(Math.min(1, phaseProgress * 1.4) * Math.PI * 0.5);
        target.bodyZ = -0.22 * recoil;
        target.bodyY = -0.06;
        target.torsoX = -0.28 * recoil;
        target.torsoY = 0.32 * recoil;
        target.headX = -0.22 * recoil;
        target.rShX = -0.18;
        target.rShZ = -0.72;
        target.rElX = -0.28;
        target.lShX = -0.12;
        target.lShZ = 0.72;
        target.lElX = -0.35;
        target.lHipX = 0.12;
        target.rHipX = -0.24;
        target.lKneeX = 0.32;
        target.rKneeX = 0.44;
      } else if (phase === 'dodge') {
        lambda = 26;
        const p = Math.sin(phaseProgress * Math.PI);
        target.bodyY = -0.135 * p;
        target.bodyX = strafeSign * 0.12 * p;
        target.torsoX = 0.28;
        target.torsoZ = -strafeSign * 0.26 * p;
        target.lHipX = -0.28;
        target.rHipX = -0.22;
        target.lKneeX = 0.54;
        target.rKneeX = 0.48;
        target.lHipZ = strafeSign * 0.16;
        target.rHipZ = strafeSign * 0.16;
        target.lShX = -0.75;
        target.lShZ = 0.65;
        target.lElX = -0.95;
      } else if (phase === 'salute') {
        lambda = 9;
        target.torsoX = 0.15;
        target.headX = 0.18;
        target.rShX = -1.32;
        target.rShY = 0.34;
        target.rElX = -1.38;
        target.wristX = -0.42;
        target.wristZ = 0.1;
        target.lShX = -0.45;
        target.lShY = 0.45;
        target.lShZ = 0.15;
        target.lElX = -1.25;
      }

      bodyRoot.position.y = damp(bodyRoot.position.y, target.bodyY, lambda, dt);
      bodyRoot.position.z = damp(bodyRoot.position.z, target.bodyZ, lambda, dt);
      bodyRoot.position.x = damp(bodyRoot.position.x, target.bodyX, lambda, dt);

      torsoPivot.rotation.x = damp(torsoPivot.rotation.x, target.torsoX, lambda, dt);
      torsoPivot.rotation.y = damp(torsoPivot.rotation.y, target.torsoY, lambda, dt);
      torsoPivot.rotation.z = damp(torsoPivot.rotation.z, target.torsoZ, lambda, dt);

      rightShoulderPivot.rotation.x = damp(rightShoulderPivot.rotation.x, target.rShX, lambda, dt);
      rightShoulderPivot.rotation.y = damp(rightShoulderPivot.rotation.y, target.rShY, lambda, dt);
      rightShoulderPivot.rotation.z = damp(rightShoulderPivot.rotation.z, target.rShZ, lambda, dt);
      rightElbowPivot.rotation.x = damp(rightElbowPivot.rotation.x, target.rElX, lambda, dt);
      wristPivot.rotation.x = damp(wristPivot.rotation.x, target.wristX, lambda, dt);
      wristPivot.rotation.y = damp(wristPivot.rotation.y, target.wristY, lambda, dt);
      wristPivot.rotation.z = damp(wristPivot.rotation.z, target.wristZ, lambda, dt);

      leftShoulderPivot.rotation.x = damp(leftShoulderPivot.rotation.x, target.lShX, lambda, dt);
      leftShoulderPivot.rotation.y = damp(leftShoulderPivot.rotation.y, target.lShY, lambda, dt);
      leftShoulderPivot.rotation.z = damp(leftShoulderPivot.rotation.z, target.lShZ, lambda, dt);
      leftElbowPivot.rotation.x = damp(leftElbowPivot.rotation.x, target.lElX, lambda, dt);

      // Articulated Walk/Strafe Cycle + Knee Bend
      const walkPhase = elapsed * 10.5;
      const walkAmp = moveSpeedNorm > 0.08 ? moveSpeedNorm : 0;
      const strideL = Math.sin(walkPhase) * 0.46 * walkAmp;
      const strideR = -strideL;
      const kneeLiftL = Math.max(0, Math.cos(walkPhase)) * 0.42 * walkAmp;
      const kneeLiftR = Math.max(0, -Math.cos(walkPhase)) * 0.42 * walkAmp;

      leftLegPivot.rotation.x = damp(leftLegPivot.rotation.x, target.lHipX + strideL, 15, dt);
      rightLegPivot.rotation.x = damp(rightLegPivot.rotation.x, target.rHipX + strideR, 15, dt);
      leftKneePivot.rotation.x = damp(leftKneePivot.rotation.x, target.lKneeX + kneeLiftL, 16, dt);
      rightKneePivot.rotation.x = damp(rightKneePivot.rotation.x, target.rKneeX + kneeLiftR, 16, dt);
      leftLegPivot.rotation.z = damp(leftLegPivot.rotation.z, target.lHipZ + strafeSign * 0.08 * walkAmp, 14, dt);
      rightLegPivot.rotation.z = damp(rightLegPivot.rotation.z, target.rHipZ + strafeSign * 0.08 * walkAmp, 14, dt);

      // Head & Secondary Cloth/Plume Motion
      headPivot.rotation.y = damp(headPivot.rotation.y, -torsoPivot.rotation.y * 0.55, 13, dt);
      headPivot.rotation.x = damp(headPivot.rotation.x, target.headX, 13, dt);

      const skirtFlare = Math.abs(strideL) * 0.35 + (phase === 'strike' ? 0.22 : 0) + (phase === 'dodge' ? 0.25 : 0);
      frontSkirtGroup.rotation.x = damp(frontSkirtGroup.rotation.x, -0.12 - skirtFlare, 14, dt);
      backSkirtGroup.rotation.x = damp(backSkirtGroup.rotation.x, 0.12 + skirtFlare * 0.85, 14, dt);

      const plumeBounce = Math.sin(elapsed * 4.2) * 0.03 + moveSpeedNorm * 0.12 + (phase === 'strike' ? 0.18 : 0);
      plumePivot.rotation.x = damp(plumePivot.rotation.x, plumeBounce, 12, dt);
      plumePivot.rotation.z = damp(plumePivot.rotation.z, -strafeSign * 0.14 - torsoPivot.rotation.y * 0.18, 12, dt);

      if (hitFlash > 0.01) {
        steelMat.emissive.setHex(0xb83824);
        steelMat.emissiveIntensity = hitFlash * 0.65;
        tabardMat.emissive.setHex(0x9e2c1c);
        tabardMat.emissiveIntensity = hitFlash * 0.45;
      } else {
        steelMat.emissiveIntensity = 0;
        tabardMat.emissiveIntensity = 0;
      }

      if (telegraphGlow > 0.01) {
        fullerMat.emissive.setHex(heavyTelegraph ? 0xff5e2b : 0xffbe4a);
        fullerMat.emissiveIntensity = telegraphGlow * 2.2;
      } else {
        fullerMat.emissiveIntensity = 0;
      }

      bladeTipMarker.getWorldPosition(_tipPos);
      bladeBaseMarker.getWorldPosition(_basePos);
      if (!trailInitialized) {
        for (let i = 0; i < trailSegments; i++) {
          trailHistoryTip[i].copy(_tipPos);
          trailHistoryBase[i].copy(_basePos);
        }
        trailInitialized = true;
      } else {
        for (let i = trailSegments - 1; i > 0; i--) {
          trailHistoryTip[i].copy(trailHistoryTip[i - 1]);
          trailHistoryBase[i].copy(trailHistoryBase[i - 1]);
        }
        trailHistoryTip[0].copy(_tipPos);
        trailHistoryBase[0].copy(_basePos);
      }

      const posAttr = trailGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < trailSegments; i++) {
        posAttr.setXYZ(i * 2, trailHistoryTip[i].x, trailHistoryTip[i].y, trailHistoryTip[i].z);
        posAttr.setXYZ(i * 2 + 1, trailHistoryBase[i].x, trailHistoryBase[i].y, trailHistoryBase[i].z);
      }
      posAttr.needsUpdate = true;

      const targetTrailOpacity = phase === 'strike' ? 0.46 : 0;
      trailMat.opacity = damp(trailMat.opacity, targetTrailOpacity, phase === 'strike' ? 32 : 16, dt);
      trailMat.color.setHex(attackKind === 'heavy' ? 0xffc670 : 0xfff3d4);
      trailMesh.visible = trailMat.opacity > 0.02;
    },
    dispose: () => {
      if (trailMesh.parent) trailMesh.parent.remove(trailMesh);
      if (root.parent) root.parent.remove(root);
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

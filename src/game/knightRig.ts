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
      roughness: 0.14,
      metalness: 0.96,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      anisotropy: 0.85,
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

  // Scabbard mounted cleanly at left hip
  const scabbardGroup = new THREE.Group();
  scabbardGroup.position.set(-0.23, -0.04, -0.02);
  scabbardGroup.rotation.set(0.48, 0.08, 0.14);
  const scabbardBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.024, 0.014, 0.72, 8)),
    leatherMat,
  );
  scabbardBody.position.y = -0.22;
  scabbardBody.scale.set(1.2, 1, 0.55);
  scabbardBody.castShadow = true;
  scabbardGroup.add(scabbardBody);
  const scabbardChape = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.02, 0.08, 6)),
    trimMat,
  );
  scabbardChape.rotation.x = Math.PI;
  scabbardChape.position.y = -0.61;
  scabbardGroup.add(scabbardChape);
  const scabbardLocket = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 8)),
    trimMat,
  );
  scabbardLocket.position.y = 0.1;
  scabbardLocket.scale.set(1.2, 1, 0.6);
  scabbardGroup.add(scabbardLocket);
  pelvis.add(scabbardGroup);

  // Front & back heraldic tasset skirts + side tassets
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(-0.15, 0.16);
  skirtShape.lineTo(0.15, 0.16);
  skirtShape.lineTo(0.18, -0.18);
  skirtShape.lineTo(0, -0.23);
  skirtShape.lineTo(-0.18, -0.18);
  skirtShape.closePath();
  const skirtGeo = track(
    new THREE.ExtrudeGeometry(skirtShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
  );
  skirtGeo.translate(0, 0, -0.013);

  const frontSkirt = new THREE.Mesh(skirtGeo, tabardMat);
  frontSkirt.position.set(0, -0.19, 0.16);
  frontSkirt.rotation.x = -0.1;
  frontSkirt.castShadow = true;
  pelvis.add(frontSkirt);

  const backSkirt = new THREE.Mesh(skirtGeo, tabardMat);
  backSkirt.position.set(0, -0.19, -0.16);
  backSkirt.rotation.x = 0.1;
  backSkirt.castShadow = true;
  pelvis.add(backSkirt);

  // Hip tasset plates
  const tassetGeo = track(new THREE.BoxGeometry(0.14, 0.18, 0.028));
  for (const side of [-1, 1]) {
    const tasset = new THREE.Mesh(tassetGeo, steelMat);
    tasset.position.set(side * 0.17, -0.16, 0.12);
    tasset.rotation.set(-0.12, side * 0.42, side * -0.12);
    tasset.castShadow = true;
    pelvis.add(tasset);
  }

  // Sculpted Greave Lathe Profile (ankle -> calf swell -> knee collar)
  const greavePoints = [
    new THREE.Vector2(0.052, -0.38),
    new THREE.Vector2(0.058, -0.28),
    new THREE.Vector2(0.078, -0.14),
    new THREE.Vector2(0.072, 0.02),
  ];
  const greaveGeo = track(new THREE.LatheGeometry(greavePoints, 12));

  // Legs (left/right pivots at hip)
  const makeLeg = (side: -1 | 1): THREE.Group => {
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

    // Winged Knee Poleyn
    const knee = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.084, 12, 10)),
      steelMat,
    );
    knee.position.set(0, -0.41, 0.025);
    knee.scale.set(0.95, 1.05, 1.1);
    knee.castShadow = true;
    legPivot.add(knee);

    const poleynWing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.065, 0.065, 0.018, 8)),
      trimMat,
    );
    poleynWing.rotation.z = Math.PI / 2;
    poleynWing.position.set(side * 0.082, -0.41, 0.01);
    legPivot.add(poleynWing);

    // Sculpted Greave
    const greave = new THREE.Mesh(greaveGeo, steelMat);
    greave.position.y = -0.43;
    greave.castShadow = true;
    legPivot.add(greave);

    // Articulated Sabaton Boot (heel + instep + pointed toe)
    const sabatonGroup = new THREE.Group();
    sabatonGroup.position.set(0, -0.82, 0.02);
    const heel = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.09, 0.14)),
      darkIronMat,
    );
    heel.position.set(0, 0, -0.02);
    heel.castShadow = true;
    sabatonGroup.add(heel);

    const instep = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.052, 0.062, 0.14, 10)),
      steelMat,
    );
    instep.rotation.x = Math.PI / 2 - 0.15;
    instep.position.set(0, -0.005, 0.07);
    instep.castShadow = true;
    sabatonGroup.add(instep);

    const toeCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.052, 0.09, 8)),
      steelMat,
    );
    toeCap.rotation.x = Math.PI / 2;
    toeCap.position.set(0, -0.02, 0.16);
    sabatonGroup.add(toeCap);

    legPivot.add(sabatonGroup);

    return legPivot;
  };

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);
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
    new THREE.Vector2(0.245, 0.28),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.175, 0.51),
  ];
  const cuirassGeo = track(new THREE.LatheGeometry(cuirassPoints, 16));
  const cuirass = new THREE.Mesh(cuirassGeo, steelMat);
  cuirass.scale.set(1.16, 1.0, 0.84);
  cuirass.castShadow = true;
  cuirass.receiveShadow = true;
  torsoPivot.add(cuirass);

  // Central medial keel ridge on breastplate
  const chestRidge = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.032, 0.38, 0.045)),
    steelMat,
  );
  chestRidge.position.set(0, 0.29, 0.198);
  chestRidge.rotation.x = -0.08;
  torsoPivot.add(chestRidge);

  // Tabard Surcoat Over-drape & Heraldic Trim Bands
  const chestTabard = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.3, 0.43, 0.37)),
    tabardMat,
  );
  chestTabard.position.set(0, 0.23, 0);
  chestTabard.castShadow = true;
  torsoPivot.add(chestTabard);

  const chestStripe = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.068, 0.41, 0.382)),
    trimMat,
  );
  chestStripe.position.set(0, 0.23, 0);
  torsoPivot.add(chestStripe);

  // Brass chest rondel clasp
  const chestClasp = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12)),
    trimMat,
  );
  chestClasp.rotation.x = Math.PI / 2;
  chestClasp.position.set(0, 0.37, 0.195);
  torsoPivot.add(chestClasp);

  // Sculpted Gorget Collar + Rolled Neck Rim
  const gorget = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.125, 0.185, 0.11, 14)),
    steelMat,
  );
  gorget.position.y = 0.53;
  gorget.castShadow = true;
  torsoPivot.add(gorget);

  const gorgetRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.125, 0.016, 8, 16)),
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
    const bucket = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.145, 0.155, 0.27, 14)),
      steelMat,
    );
    bucket.position.y = 0.16;
    bucket.castShadow = true;
    headPivot.add(bucket);

    const crownCap = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.148, 0.1, 14)),
      steelMat,
    );
    crownCap.position.y = 0.34;
    crownCap.castShadow = true;
    headPivot.add(crownCap);

    const visorBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.24, 0.036, 0.05)),
      darkIronMat,
    );
    visorBand.position.set(0, 0.18, 0.145);
    headPivot.add(visorBand);

    const brassCrossV = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.032, 0.23, 0.032)),
      trimMat,
    );
    brassCrossV.position.set(0, 0.165, 0.158);
    headPivot.add(brassCrossV);

    const brassCrossH = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.22, 0.024, 0.032)),
      trimMat,
    );
    brassCrossH.position.set(0, 0.18, 0.156);
    headPivot.add(brassCrossH);

    const crownRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.148, 0.015, 6, 16)),
      trimMat,
    );
    crownRim.rotation.x = Math.PI / 2;
    crownRim.position.y = 0.29;
    headPivot.add(crownRim);
  } else if (appearance.helmStyle === 'sallet') {
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.152, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      steelMat,
    );
    dome.position.y = 0.16;
    dome.castShadow = true;
    headPivot.add(dome);

    // Lobster-tail articulated neck guard (2 layered plates)
    for (let t = 0; t < 2; t++) {
      const tail = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22 - t * 0.02, 0.05, 0.17)),
        steelMat,
      );
      tail.position.set(0, 0.115 - t * 0.04, -0.105 - t * 0.035);
      tail.rotation.x = 0.34 + t * 0.1;
      tail.castShadow = true;
      headPivot.add(tail);
    }

    // Hinged bellows visor + brass brow rim
    const visor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.15, 0.135, 0.1, 12, 1, false, -0.9, 1.8)),
      darkIronMat,
    );
    visor.position.set(0, 0.145, 0.035);
    headPivot.add(visor);

    const browRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.145, 0.012, 6, 16, Math.PI)),
      trimMat,
    );
    browRim.rotation.set(Math.PI / 2 + 0.15, 0, 0);
    browRim.position.set(0, 0.195, 0.03);
    headPivot.add(browRim);
  } else if (appearance.helmStyle === 'pointed') {
    // Houndskull Bascinet
    const bascinet = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.155, 0.34, 14)),
      steelMat,
    );
    bascinet.position.y = 0.22;
    bascinet.castShadow = true;
    headPivot.add(bascinet);

    const snout = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.088, 0.18, 6)),
      steelMat,
    );
    snout.rotation.x = Math.PI / 2 + 0.08;
    snout.position.set(0, 0.14, 0.165);
    snout.castShadow = true;
    headPivot.add(snout);

    const snoutTrim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.086, 0.012, 6, 12)),
      trimMat,
    );
    snoutTrim.position.set(0, 0.148, 0.09);
    headPivot.add(snoutTrim);

    const aventail = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.135, 0.17, 0.09, 14)),
      darkIronMat,
    );
    aventail.position.y = 0.05;
    headPivot.add(aventail);
  } else if (appearance.helmStyle === 'crowned') {
    // Fluted Armet with Brass Coronal
    const helm = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.152, 16, 14)),
      steelMat,
    );
    helm.position.y = 0.17;
    helm.scale.set(1, 1.15, 1.06);
    helm.castShadow = true;
    headPivot.add(helm);

    const crown = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.155, 0.022, 8, 18)),
      trimMat,
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.245;
    headPivot.add(crown);

    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.02, 0.055, 5)),
        trimMat,
      );
      spike.position.set(Math.sin(ang) * 0.15, 0.28, Math.cos(ang) * 0.15);
      headPivot.add(spike);
    }

    const visorRidge = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.075, 0.13, 5)),
      steelMat,
    );
    visorRidge.rotation.x = Math.PI / 2;
    visorRidge.position.set(0, 0.145, 0.145);
    headPivot.add(visorRidge);

    const facePlate = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.125, 0.105, 0.14, 10, 1, false, -0.75, 1.5)),
      darkIronMat,
    );
    facePlate.position.set(0, 0.12, 0.055);
    headPivot.add(facePlate);
  } else {
    // Open Kettle-Barbute with brow band & mail aventail
    const dome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      steelMat,
    );
    dome.position.y = 0.18;
    dome.castShadow = true;
    headPivot.add(dome);

    const brim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.185, 0.235, 0.045, 16)),
      steelMat,
    );
    brim.position.y = 0.17;
    brim.castShadow = true;
    headPivot.add(brim);

    const browBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.152, 0.012, 6, 16)),
      trimMat,
    );
    browBand.rotation.x = Math.PI / 2;
    browBand.position.y = 0.195;
    headPivot.add(browBand);

    const face = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.105, 12, 10)),
      leatherMat,
    );
    face.position.set(0, 0.11, 0.03);
    headPivot.add(face);
  }

  // Sweeping Curved Horsehair Plume (TubeGeometry along CatmullRomCurve3)
  const plumeSocket = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.025, 0.032, 0.05, 8)),
    trimMat,
  );
  plumeSocket.position.set(0, 0.31, -0.02);
  headPivot.add(plumeSocket);

  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.32, -0.02),
    new THREE.Vector3(0, 0.42, -0.1),
    new THREE.Vector3(0, 0.39, -0.22),
    new THREE.Vector3(0, 0.26, -0.3),
  ]);
  const plumeGeo = track(new THREE.TubeGeometry(plumeCurve, 12, 0.034, 7, false));
  const plume = new THREE.Mesh(plumeGeo, plumeMat);
  plume.castShadow = true;
  headPivot.add(plume);

  // Shared Arm & Shoulder Builders (Pauldron + Besagew + Couter + Hourglass Gauntlet)
  const buildPauldronCluster = (parent: THREE.Group, side: -1 | 1) => {
    const main = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.122, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68)),
      steelMat,
    );
    main.scale.set(1.08, 0.95, 1.08);
    main.rotation.z = side * -0.25;
    main.castShadow = true;
    parent.add(main);

    const lowerLame = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.105, 0.095, 0.075, 10, 1, true)),
      steelMat,
    );
    lowerLame.position.y = -0.065;
    lowerLame.castShadow = true;
    parent.add(lowerLame);

    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.102, 0.013, 6, 14)),
      trimMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.025;
    parent.add(rim);

    // Front shoulder besagew roundel
    const besagew = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 12)),
      trimMat,
    );
    besagew.rotation.x = Math.PI / 2;
    besagew.position.set(side * -0.06, -0.04, 0.11);
    parent.add(besagew);
  };

  // Left Arm (Balance / Off-hand)
  const leftShoulderPivot = new THREE.Group();
  leftShoulderPivot.position.set(-0.29, 0.45, 0);
  torsoPivot.add(leftShoulderPivot);
  buildPauldronCluster(leftShoulderPivot, -1);

  const lUpperArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.055, 0.28, 10)),
    leatherMat,
  );
  lUpperArm.position.y = -0.15;
  lUpperArm.castShadow = true;
  leftShoulderPivot.add(lUpperArm);

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -0.29, 0);
  leftShoulderPivot.add(leftElbowPivot);

  const lCouter = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.068, 10, 8)),
    steelMat,
  );
  lCouter.position.set(0, 0, -0.015);
  lCouter.castShadow = true;
  leftElbowPivot.add(lCouter);

  const lForearm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.048, 0.26, 10)),
    steelMat,
  );
  lForearm.position.y = -0.13;
  lForearm.castShadow = true;
  leftElbowPivot.add(lForearm);

  const lGauntletCuff = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.058, 0.044, 0.08, 8)),
    steelMat,
  );
  lGauntletCuff.position.y = -0.24;
  leftElbowPivot.add(lGauntletCuff);

  const lGauntlet = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.084, 0.09, 0.088)),
    darkIronMat,
  );
  lGauntlet.position.y = -0.3;
  leftElbowPivot.add(lGauntlet);

  // Right Arm & Composite Longsword
  const rightShoulderPivot = new THREE.Group();
  rightShoulderPivot.position.set(0.29, 0.45, 0);
  torsoPivot.add(rightShoulderPivot);
  buildPauldronCluster(rightShoulderPivot, 1);

  const rUpperArm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.056, 0.28, 10)),
    leatherMat,
  );
  rUpperArm.position.y = -0.15;
  rUpperArm.castShadow = true;
  rightShoulderPivot.add(rUpperArm);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -0.29, 0);
  rightShoulderPivot.add(rightElbowPivot);

  const rCouter = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.07, 10, 8)),
    steelMat,
  );
  rCouter.position.set(0, 0, -0.015);
  rCouter.castShadow = true;
  rightElbowPivot.add(rCouter);

  const rForearm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.064, 0.05, 0.26, 10)),
    steelMat,
  );
  rForearm.position.y = -0.13;
  rForearm.castShadow = true;
  rightElbowPivot.add(rForearm);

  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, -0.27, 0.02);
  rightElbowPivot.add(wristPivot);

  const rGauntletCuff = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.06, 0.046, 0.08, 8)),
    steelMat,
  );
  rGauntletCuff.position.y = 0.03;
  wristPivot.add(rGauntletCuff);

  const rGauntlet = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.088, 0.092, 0.092)),
    darkIronMat,
  );
  wristPivot.add(rGauntlet);

  // Composite Sword Group (Sculpted Hilt, Guard & Beveled Diamond Blade)
  const swordGroup = new THREE.Group();
  swordGroup.scale.setScalar(appearance.weaponScale);
  swordGroup.rotation.x = Math.PI / 2;
  wristPivot.add(swordGroup);

  const gripLen = swordStyle === 'claymore' ? 0.34 : swordStyle === 'bastard' ? 0.29 : 0.24;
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

  // Sculpted Pommel
  const pommel = new THREE.Mesh(
    track(
      swordStyle === 'gilded'
        ? new THREE.CylinderGeometry(0.046, 0.036, 0.032, 12)
        : swordStyle === 'bastard'
          ? new THREE.ConeGeometry(0.036, 0.068, 8)
          : new THREE.OctahedronGeometry(0.042, 0),
    ),
    guardMat,
  );
  if (swordStyle === 'gilded') {
    pommel.rotation.x = Math.PI / 2;
  } else if (swordStyle === 'bastard') {
    pommel.rotation.x = Math.PI;
  }
  pommel.position.y = -0.175 - (gripLen - 0.24);
  swordGroup.add(pommel);

  if (swordStyle === 'claymore') {
    // Angled V-quillons with quatrefoil terminal rings
    for (const dir of [-1, 1]) {
      const q = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.028, 0.038)), guardMat);
      q.position.set(dir * 0.115, 0.12, 0);
      q.rotation.z = dir * 0.4;
      q.castShadow = true;
      swordGroup.add(q);
      const tipRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.028, 0.009, 6, 12)), guardMat);
      tipRing.position.set(dir * 0.22, 0.168, 0);
      swordGroup.add(tipRing);
    }
    const langet = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.09, 4)), guardMat);
    langet.position.set(0, 0.115, 0);
    swordGroup.add(langet);
  } else if (swordStyle === 'estoc') {
    // Swept S-guard + knuckle bow + side parry ring
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.022, 0.026)), guardMat);
    bar.position.y = 0.08;
    swordGroup.add(bar);
    const bow = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.095, 0.01, 6, 14, Math.PI)),
      guardMat,
    );
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(0.032, -0.01, 0);
    swordGroup.add(bow);
    const sideRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.042, 0.008, 6, 12)),
      guardMat,
    );
    sideRing.rotation.y = Math.PI / 2;
    sideRing.position.set(0, 0.095, 0.025);
    swordGroup.add(sideRing);
  } else if (swordStyle === 'gilded') {
    // Crescent upturned gilded crossguard + center écusson
    const crescent = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.155, 0.018, 8, 16, Math.PI * 0.84)),
      guardMat,
    );
    crescent.rotation.z = Math.PI + Math.PI * 0.08;
    crescent.position.y = 0.205;
    crescent.castShadow = true;
    swordGroup.add(crescent);
    const ecusson = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.034, 0)), guardMat);
    ecusson.position.y = 0.08;
    swordGroup.add(ecusson);
  } else {
    const guardWidth = swordStyle === 'bastard' ? 0.34 : 0.29;
    const crossguard = new THREE.Mesh(
      track(new THREE.BoxGeometry(guardWidth, 0.03, 0.04)),
      guardMat,
    );
    crossguard.position.y = 0.08;
    crossguard.castShadow = true;
    swordGroup.add(crossguard);
    for (const dir of [-1, 1]) {
      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 8, 8)), guardMat);
      finial.position.set(dir * (guardWidth * 0.5 + 0.01), 0.08, 0);
      swordGroup.add(finial);
    }
  }

  // Tapered Beveled Blade via ExtrudeGeometry
  const baseHalfW =
    swordStyle === 'estoc'
      ? 0.017
      : swordStyle === 'claymore'
        ? 0.04
        : swordStyle === 'bastard'
          ? 0.033
          : 0.029;
  const tipHalfW = swordStyle === 'estoc' ? 0.006 : swordStyle === 'claymore' ? 0.024 : 0.016;
  const bladeLen =
    swordStyle === 'claymore'
      ? 1.14
      : swordStyle === 'estoc'
        ? 1.07
        : swordStyle === 'gilded'
          ? 1.06
          : 1.02;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-baseHalfW, 0);
  bladeShape.lineTo(baseHalfW, 0);
  bladeShape.lineTo(tipHalfW, bladeLen - 0.14);
  bladeShape.lineTo(0, bladeLen);
  bladeShape.lineTo(-tipHalfW, bladeLen - 0.14);
  bladeShape.closePath();

  const bladeGeo = track(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: swordStyle === 'estoc' ? 0.016 : 0.012,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.0045,
      bevelSegments: 2,
    }),
  );
  bladeGeo.translate(0, 0.09, -0.006);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.castShadow = true;
  swordGroup.add(bladeMesh);

  // Fuller groove / telegraph accent strip
  const fullerMat = track(
    new THREE.MeshStandardMaterial({
      color: swordStyle === 'gilded' ? 0xd4a24c : 0x6c7480,
      emissive: 0xffaa33,
      emissiveIntensity: 0,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );
  const fuller = new THREE.Mesh(
    track(new THREE.BoxGeometry(swordStyle === 'estoc' ? 0.009 : 0.014, bladeLen * 0.72, 0.025)),
    fullerMat,
  );
  fuller.position.y = 0.09 + bladeLen * 0.38;
  swordGroup.add(fuller);

  const bladeTipMarker = new THREE.Object3D();
  bladeTipMarker.position.set(0, 0.09 + bladeLen, 0);
  swordGroup.add(bladeTipMarker);

  const bladeBaseMarker = new THREE.Object3D();
  bladeBaseMarker.position.set(0, 0.2, 0);
  swordGroup.add(bladeBaseMarker);

  // Dynamic Slash Ribbon Trail
  const trailSegments = 10;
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

      const breath = Math.sin(elapsed * (isExhausted ? 5.2 : 2.3)) * (isExhausted ? 0.035 : 0.015);
      target.bodyY = breath;
      target.bodyZ = 0;
      target.bodyX = 0;
      target.torsoX = isExhausted ? 0.26 : 0.1;
      target.torsoY = 0;
      target.torsoZ = -strafeSign * 0.06;

      if (stance === 'top') {
        target.rShX = -1.75;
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
        lambda = 20;
        target.torsoX = 0.14;
        target.bodyY = -0.05;
        if (stance === 'top') {
          target.rShX = -1.45;
          target.rShY = 0.25;
          target.rShZ = -0.35;
          target.rElX = -0.9;
          target.wristX = 0.2;
          target.wristZ = 1.45;
          target.lShX = -1.25;
          target.lShZ = 0.35;
          target.lElX = -1.0;
        } else if (stance === 'left') {
          target.rShX = -0.95;
          target.rShY = 0.85;
          target.rShZ = 0.35;
          target.rElX = -0.75;
          target.wristX = -0.6;
          target.wristY = 0.2;
          target.wristZ = 0.25;
          target.lShX = -0.85;
          target.lShZ = 0.4;
        } else {
          target.rShX = -0.95;
          target.rShY = -0.65;
          target.rShZ = -0.35;
          target.rElX = -0.75;
          target.wristX = -0.6;
          target.wristY = -0.2;
          target.wristZ = -0.25;
          target.lShX = -0.7;
          target.lShZ = 0.25;
        }
      } else if (phase === 'windup') {
        lambda = 16;
        const p = THREE.MathUtils.smoothstep(phaseProgress, 0, 1);
        if (attackKind === 'thrust') {
          target.torsoY = -0.45 * p;
          target.rShX = -0.45;
          target.rShY = -0.35;
          target.rShZ = -0.28;
          target.rElX = -1.35;
          target.wristX = 0.1;
          target.wristZ = 0;
        } else if (stance === 'top') {
          target.torsoX = -0.14 * p;
          target.rShX = -2.35;
          target.rShY = 0;
          target.rShZ = -0.1;
          target.rElX = -0.55;
          target.wristX = -0.35;
          target.wristZ = 0;
        } else if (stance === 'left') {
          target.torsoY = 0.55 * p;
          target.rShX = -0.85;
          target.rShY = 0.95;
          target.rShZ = 0.75;
          target.rElX = -0.45;
          target.wristZ = 1.25;
        } else {
          target.torsoY = -0.6 * p;
          target.rShX = -0.85;
          target.rShY = -0.95;
          target.rShZ = -0.75;
          target.rElX = -0.45;
          target.wristZ = -1.25;
        }
      } else if (phase === 'strike') {
        lambda = 28;
        const p = THREE.MathUtils.smoothstep(phaseProgress, 0, 1);
        if (attackKind === 'thrust') {
          target.bodyZ = 0.35 * Math.sin(p * Math.PI);
          target.torsoX = 0.25;
          target.torsoY = 0.35;
          target.rShX = -1.35;
          target.rShY = 0.12;
          target.rShZ = 0.05;
          target.rElX = -0.08;
          target.wristX = 0.05;
          target.wristZ = 0;
        } else if (stance === 'top') {
          target.bodyZ = 0.28 * p;
          target.torsoX = THREE.MathUtils.lerp(-0.1, 0.32, p);
          target.rShX = THREE.MathUtils.lerp(-2.25, -0.35, p);
          target.rShY = 0.08;
          target.rShZ = -0.05;
          target.rElX = -0.2;
          target.wristX = THREE.MathUtils.lerp(-0.2, 0.45, p);
          target.wristZ = 0;
        } else if (stance === 'left') {
          target.bodyZ = 0.24 * p;
          target.torsoY = THREE.MathUtils.lerp(0.55, -0.58, p);
          target.rShX = -1.1;
          target.rShY = THREE.MathUtils.lerp(0.95, -0.85, p);
          target.rShZ = THREE.MathUtils.lerp(0.65, -0.35, p);
          target.rElX = -0.25;
          target.wristZ = 1.25;
        } else {
          target.bodyZ = 0.24 * p;
          target.torsoY = THREE.MathUtils.lerp(-0.6, 0.55, p);
          target.rShX = -1.1;
          target.rShY = THREE.MathUtils.lerp(-0.95, 0.85, p);
          target.rShZ = THREE.MathUtils.lerp(-0.65, 0.35, p);
          target.rElX = -0.25;
          target.wristZ = -1.25;
        }
      } else if (phase === 'recovery') {
        lambda = 11;
        target.torsoX = 0.18;
      } else if (phase === 'parrySuccess') {
        lambda = 26;
        target.torsoY = -0.35;
        target.rShX = -1.25;
        target.rShY = -0.5;
        target.rShZ = -0.55;
        target.rElX = -0.45;
        target.wristZ = -0.6;
      } else if (phase === 'staggered') {
        lambda = 15;
        target.bodyZ = -0.18;
        target.torsoX = -0.24;
        target.torsoY = 0.28;
        target.rShX = -0.2;
        target.rShZ = -0.65;
        target.rElX = -0.3;
        target.lShX = -0.15;
        target.lShZ = 0.6;
      } else if (phase === 'dodge') {
        lambda = 24;
        target.bodyY = -0.12;
        target.torsoX = 0.28;
        target.torsoZ = -strafeSign * 0.22;
      } else if (phase === 'salute') {
        lambda = 8;
        target.torsoX = 0.14;
        target.rShX = -1.25;
        target.rShY = 0.32;
        target.rElX = -1.35;
        target.wristX = -0.4;
        target.wristZ = 0.1;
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

      const stride = moveSpeedNorm > 0.08 ? Math.sin(elapsed * 10.5) * 0.42 * moveSpeedNorm : 0;
      const lunge = phase === 'strike' ? 0.35 : 0;
      leftLegPivot.rotation.x = damp(leftLegPivot.rotation.x, stride + lunge * 0.6, 14, dt);
      rightLegPivot.rotation.x = damp(rightLegPivot.rotation.x, -stride - lunge * 0.8, 14, dt);

      headPivot.rotation.y = damp(headPivot.rotation.y, -torsoPivot.rotation.y * 0.55, 12, dt);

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

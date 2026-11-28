import * as THREE from 'three';
import { buildPortoAlegreCityscape } from '../../cityscapes/bra/portoAlegreCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildBowlExteriorShell,
  buildOvalBowlStands,
  buildOvalRingRoof,
  createThreeActDroneSampler,
  sampleUniformBowlRing,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO JOSÉ PINHEIRO BORDA — BEIRA-RIO (SC Internacional)
 * - Gigante da Beira-Rio às margens do Lago Guaíba
 * - Coroa icônica de 65 módulos triangulares ("folhas" de membrana PTFE) iluminados em vermelho-rubi e branco!
 */
export function buildBeiraRioStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.94;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#218A43',
      darkGrassHex: '#187035',
      confettiColor: 'rgba(220, 38, 38, 0.8)',
      surroundColorHex: '#7F1D1D',
    },
    37.4,
    56.0,
    'BEIRA-RIO • GIGANTE PARA SEMPRE',
  );

  const redSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.58 }));
  const whiteConcreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 }));
  const leafRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      emissive: '#991B1B',
      emissiveIntensity: 0.22,
      roughness: 0.35,
    }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cDarkRed = new THREE.Color('#991B1B');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#0284C7');

  const innerRx = 47.2;
  const innerRz = 67.8;
  const curvePower = 4.2;

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 11,
    riserY: 1.38,
    treadDist: 1.52,
    ringBreakAfterTier: 5,
    ringBreakGapY: 1.9,
    segments: 54,
    stepMatEven: redSeatMat,
    stepMatOdd: whiteConcreteMat,
    ribbonColorHex: '#DC2626',
    pickFanColor: (ang, tier) => {
      if (rivalClub && Math.abs(ang) < 0.45 && tier > 5 && Math.random() < 0.75) return cRival;
      const r = Math.random();
      return r < 0.58 ? cRed : r < 0.88 ? cWhite : cDarkRed;
    },
  });

  const outerRx = innerRx + 11 * 1.52 + 1.4;
  const outerRz = innerRz + 11 * 1.52 + 1.4;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    curvePower,
    canopyDepth: 15.6,
    heightY: 20.2,
    roofMat: leafRoofMat,
    segments: 54,
  });

  // As 52 "Folhas" Triangulares Externas de Membrana PTFE iluminadas em rubro-branco!
  const facadeGroup = new THREE.Group();
  const shellWallMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.72 }));
  buildBowlExteriorShell(facadeGroup, bag, {
    outerRx,
    outerRz,
    curvePower,
    heightY: 19.8,
    segments: 54,
    wallMat: shellWallMat,
  });

  const rubyLeafMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FCA5A5',
      emissive: '#DC2626',
      emissiveIntensity: 0.48,
      roughness: 0.32,
    }),
  );
  const leafGeo = bag.trackGeo(new THREE.ConeGeometry(4.4, 21.5, 3));
  const leafPts = sampleUniformBowlRing(outerRx + 2.0, outerRz + 2.0, 52, curvePower - 0.4);
  for (let i = 0; i < leafPts.length; i++) {
    const pt = leafPts[i];
    const leaf = new THREE.Mesh(leafGeo, rubyLeafMat);
    leaf.position.set(pt.x, 10.8, pt.z);
    leaf.rotation.y = pt.yaw;
    facadeGroup.add(leaf);
  }
  root.add(facadeGroup);

  const poaCity = buildPortoAlegreCityscape(bag, 'ORLA_GUAIBA');
  root.add(poaCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone desliza rasante sobre o reflexo dourado do Lago Guaíba rumo às folhas vermelhas do Beira-Rio!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-168, 36, -94],
    act1EndCam: [-88, 32, -52],
    act1StartLook: [-10, 11, 0],
    act1EndLook: [0, 9, 4],
    act2EndCam: [24, 14, -15],
    act2EndLook: [-6, 1.8, 0],
  });

  return {
    root,
    ballMesh: pitchHandles.ballMesh,
    targetRingLeft: pitchHandles.targetRingLeft,
    targetRingRight: pitchHandles.targetRingRight,
    archPreset: 'ICONIC_CUSTOM',
    atmosphereIntensity01: intensity01,
    introDurationSec: 6.4,
    skyColorHex: '#190D1A',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      poaCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

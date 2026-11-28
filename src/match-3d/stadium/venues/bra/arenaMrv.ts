import * as THREE from 'three';
import { buildBeloHorizonteCityscape } from '../../cityscapes/bra/beloHorizonteCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildOvalBowlStands,
  buildOvalRingRoof,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ARENA MRV — CASA DO GALO (Clube Atlético Mineiro)
 * - Caldeirão super íngreme e próximo ao gramado em preto e branco
 * - Casca externa icônica em faixas assimétricas pretas e prateadas ("Zebra Alvinegra")
 * - Esplanada suspensa sobre pilares no alto da colina do bairro Califórnia
 */
export function buildArenaMrvStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.95;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#208842',
      darkGrassHex: '#176C33',
      confettiColor: 'rgba(248, 250, 252, 0.8)',
      surroundColorHex: '#09090B',
    },
    36.6,
    55.0,
    'ARENA MRV • AQUI É GALO',
  );

  const blackMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.55 }));
  const silverMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.35, metalness: 0.65 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cBlack = new THREE.Color('#09090B');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#2563EB');

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 37.8,
    innerRz: 54.8,
    tiers: 11,
    riserY: 1.48,
    treadDist: 1.4,
    ringBreakAfterTier: 5,
    ringBreakGapY: 2.1,
    segments: 40,
    stepMatEven: blackMat,
    stepMatOdd: silverMat,
    ribbonColorHex: '#F8FAFC',
    pickFanColor: (ang, tier) => {
      if (rivalClub && Math.abs(ang) < 0.42 && tier > 5 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.56 ? cBlack : cWhite;
    },
  });

  const outerRx = 37.8 + 11 * 1.4 + 1.2;
  const outerRz = 54.8 + 11 * 1.4 + 1.2;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 14.8,
    heightY: 20.8,
    roofMat: blackMat,
    segments: 40,
  });

  // Casca Externa Listrada Alvinegra (Faixas verticais/anguladas alternando preto fosco e alumínio!)
  const facadeGroup = new THREE.Group();
  const deckMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.78 }));
  const deck = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry((outerRx + 18) * 2, 2.2, (outerRz + 18) * 2)),
    deckMat,
  );
  deck.position.y = 1.0;
  facadeGroup.add(deck);

  const stripeGeo = bag.trackGeo(new THREE.BoxGeometry(6.2, 19.5, 1.2));
  for (let s = 0; s < 48; s++) {
    const a = (s / 48) * Math.PI * 2;
    const isBlack = s % 2 === 0 || s % 5 === 0;
    const panel = new THREE.Mesh(stripeGeo, isBlack ? blackMat : silverMat);
    panel.position.set(Math.sin(a) * (outerRx + 0.9), 11.2, Math.cos(a) * (outerRz + 0.9));
    panel.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(panel);
  }
  root.add(facadeGroup);

  const bhCity = buildBeloHorizonteCityscape(bag, 'MRV');
  root.add(bhCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone sobe da Via Expressa revelando a casca listrada alvinegra com a Serra do Curral ao fundo!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [86, 42, -148],
    act1EndCam: [54, 29, -80],
    act1StartLook: [0, 12, 20],
    act1EndLook: [0, 9, 4],
    act2EndCam: [24, 13.5, -15],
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
    skyColorHex: '#090B10',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      bhCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

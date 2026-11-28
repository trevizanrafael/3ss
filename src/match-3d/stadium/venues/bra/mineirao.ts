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
 * ESTÁDIO GOVERNADOR MAGALHÃES PINTO — MINEIRÃO (Cruzeiro EC)
 * - Gigante da Pampulha: tigela elíptica de 2 anéis em azul-celeste e branco
 * - 88 costelas monumentais de concreto aparente tombadas pelo patrimônio histórico
 * - Grande Esplanada elevada de concreto + Lagoa e Igrejinha da Pampulha no voo de drone!
 */
export function buildMineiraoStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#218A44',
      darkGrassHex: '#187035',
      confettiColor: 'rgba(59, 130, 246, 0.78)',
      surroundColorHex: '#1E293B',
    },
    37.6,
    56.2,
    'MINEIRÃO • GIGANTE DA PAMPULHA',
  );

  const concreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.75 }));
  const blueSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.6 }));
  const solarRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.52 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cCeleste = new THREE.Color('#2563EB');
  const cRoyal = new THREE.Color('#1E40AF');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#111827');

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 40.2,
    innerRz: 57.6,
    tiers: 11,
    riserY: 1.36,
    treadDist: 1.58,
    ringBreakAfterTier: 4,
    ringBreakGapY: 1.95,
    segments: 44,
    stepMatEven: blueSeatMat,
    stepMatOdd: concreteMat,
    ribbonColorHex: '#2563EB',
    pickFanColor: (ang) => {
      if (rivalClub && Math.abs(ang) < 0.48 && Math.random() < 0.74) return cRival;
      const r = Math.random();
      return r < 0.52 ? cCeleste : r < 0.78 ? cWhite : cRoyal;
    },
  });

  const outerRx = 40.2 + 11 * 1.58 + 1.4;
  const outerRz = 57.6 + 11 * 1.58 + 1.4;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 15.2,
    heightY: 19.8,
    roofMat: solarRoofMat,
    segments: 44,
  });

  // Esplanada do Mineirão + 76 Costelas Brutalistas Tombadas!
  const facadeGroup = new THREE.Group();
  const esplanadeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.76 }));
  const esplanade = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(outerRz + 26, outerRz + 28, 3.6, 40)),
    esplanadeMat,
  );
  esplanade.scale.set((outerRx + 26) / (outerRz + 26), 1, 1);
  esplanade.position.y = 1.6;
  facadeGroup.add(esplanade);

  const ribMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.72 }));
  const ribGeo = bag.trackGeo(new THREE.BoxGeometry(0.95, 19.6, 3.1));
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.set(Math.sin(a) * (outerRx + 1.1), 10.2, Math.cos(a) * (outerRz + 1.1));
    rib.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(rib);
  }
  root.add(facadeGroup);

  const bhCity = buildBeloHorizonteCityscape(bag, 'PAMPULHA');
  root.add(bhCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone decola sobre a Lagoa e a Igrejinha da Pampulha, cruza a Esplanada e entra no Mineirão!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-78, 42, -162],
    act1EndCam: [-48, 30, -84],
    act1StartLook: [-18, 8, -20],
    act1EndLook: [0, 8, 10],
    act2EndCam: [24, 14, -16],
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
    skyColorHex: '#081226',
    fogDensity: 0.0028,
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

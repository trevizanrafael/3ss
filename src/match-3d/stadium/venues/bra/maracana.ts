import * as THREE from 'three';
import { buildRioCityscape } from '../../cityscapes/bra/rioCityscape';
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
 * ESTÁDIO JORNALISTA MÁRIO FILHO — MARACANÃ (Flamengo & Fluminense)
 * - Tigela elíptica contínua colossal em 2 anéis
 * - Casca histórica tombada com 60 pilares/costelas de concreto cinza-celeste
 * - Cobertura branca tensionada em anel (PTFE) + Maracanãzinho e Cristo Redentor no voo de drone!
 */
export function buildMaracanaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.94;

  const isFlu = club.id.includes('fluminense');
  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#228B44',
      darkGrassHex: '#1B7337',
      confettiColor: 'rgba(248, 250, 252, 0.7)',
      surroundColorHex: '#1B2838',
    },
    37.6,
    56.4,
    isFlu ? 'MARACANÃ • VENCE O FLUMINENSE' : 'MARACANÃ • TEMPLO DO FUTEBOL',
  );

  const concreteLight = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.72 }));
  const concreteBlue = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.75 }));
  const whiteMembraneMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35, metalness: 0.1 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const c1 = new THREE.Color(isFlu ? '#7F1D1D' : '#DC2626');
  const c2 = new THREE.Color(isFlu ? '#15803D' : '#111827');
  const c3 = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 40.5,
    innerRz: 58.0,
    tiers: 11,
    riserY: 1.34,
    treadDist: 1.62,
    ringBreakAfterTier: 4,
    ringBreakGapY: 1.9,
    segments: 44,
    stepMatEven: concreteLight,
    stepMatOdd: concreteBlue,
    ribbonColorHex: isFlu ? '#15803D' : '#DC2626',
    pickFanColor: (ang) => {
      // No Maracanã em clássicos, Sul (+Z, |ang| < 0.7) / Norte (-Z) podem dividir torcidas!
      if (rivalClub && Math.abs(ang) < 0.52 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.45 ? c1 : r < 0.82 ? c2 : c3;
    },
  });

  // Grande Cobertura Branca Tensionada do Maracanã
  const outerRx = 40.5 + 11 * 1.62 + 1.5;
  const outerRz = 58.0 + 11 * 1.62 + 1.5;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 15.5,
    heightY: 19.6,
    roofMat: whiteMembraneMat,
    segments: 44,
  });

  // Fachada Externa Tombada: Anel cinza-azulado + 56 Costelas Monumentais de Concreto!
  const facadeGroup = new THREE.Group();
  const shellMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.65 }));
  const ribGeo = bag.trackGeo(new THREE.BoxGeometry(1.1, 18.8, 2.4));
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, shellMat);
    rib.position.set(Math.sin(a) * (outerRx + 0.6), 9.4, Math.cos(a) * (outerRz + 0.6));
    rib.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(rib);
  }
  root.add(facadeGroup);

  const rioCity = buildRioCityscape(bag, 'MARACANA');
  root.add(rioCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone vem do Norte sobre a Radial Oeste / Maracanãzinho olhando o Maracanã com o Cristo Redentor ao fundo Sul!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-105, 62, -155],
    act1EndCam: [-58, 34, -85],
    act1StartLook: [0, 18, 95],
    act1EndLook: [0, 8, 12],
    act2EndCam: [24, 14, -18],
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
    skyColorHex: '#09152B',
    fogDensity: 0.003,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      rioCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

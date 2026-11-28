import * as THREE from 'three';
import { buildNorteInteriorCityscape } from '../../cityscapes/bra/norteInteriorCityscape';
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
 * ESTÁDIO GOVERNADOR PLÁCIDO CASTELO — ARENA CASTELÃO (Fortaleza EC & Ceará SC)
 * - Gigante da Copa no Nordeste: anel monumental com cobertura aerodinâmica prateada inclinada
 * - Mosaico e cores dinâmicas conforme o mandante (Tricolor do Pici vs Vozão Alvinegro!)
 */
export function buildCastelaoStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.94;
  const isCeara = club.id.includes('ceara');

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
      confettiColor: isCeara ? 'rgba(248, 250, 252, 0.8)' : 'rgba(37, 99, 235, 0.8)',
      surroundColorHex: isCeara ? '#111827' : '#1E3A8A',
    },
    37.4,
    56.0,
    isCeara ? 'ARENA CASTELÃO • TUA GLÓRIA É LUTAR' : 'ARENA CASTELÃO • LEÃO DO PICI',
  );

  const concreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.72 }));
  const silverRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.32, metalness: 0.68 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const c1 = new THREE.Color(isCeara ? '#09090B' : '#1D4ED8');
  const c2 = new THREE.Color(isCeara ? '#F8FAFC' : '#DC2626');
  const c3 = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || (isCeara ? '#1D4ED8' : '#09090B'));

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 39.8,
    innerRz: 57.2,
    tiers: 11,
    riserY: 1.38,
    treadDist: 1.54,
    ringBreakAfterTier: 5,
    ringBreakGapY: 1.95,
    segments: 44,
    stepMatEven: concreteMat,
    ribbonColorHex: isCeara ? '#111827' : '#DC2626',
    pickFanColor: (ang) => {
      if (rivalClub && Math.abs(ang) < 0.46 && Math.random() < 0.74) return cRival;
      const r = Math.random();
      return r < 0.44 ? c1 : r < 0.78 ? c2 : c3;
    },
  });

  const outerRx = 39.8 + 11 * 1.54 + 1.4;
  const outerRz = 57.2 + 11 * 1.54 + 1.4;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 15.6,
    heightY: 20.5,
    roofMat: silverRoofMat,
    segments: 44,
  });

  // Pilares inclinados aerodinâmicos em aço prateado do Castelão
  const facadeGroup = new THREE.Group();
  const strutGeo = bag.trackGeo(new THREE.BoxGeometry(1.1, 21.0, 2.8));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const s = new THREE.Mesh(strutGeo, silverRoofMat);
    s.position.set(Math.sin(a) * (outerRx + 1.2), 10.5, Math.cos(a) * (outerRz + 1.2));
    s.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(s);
  }
  root.add(facadeGroup);

  const forCity = buildNorteInteriorCityscape(bag, 'FORTALEZA');
  root.add(forCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-108, 48, -148],
    act1EndCam: [-58, 31, -80],
    act1StartLook: [0, 11, 0],
    act1EndLook: [0, 8, 6],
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
    skyColorHex: '#081326',
    fogDensity: 0.0028,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      forCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

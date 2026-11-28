import * as THREE from 'three';
import { buildSalvadorCityscape } from '../../cityscapes/bra/salvadorCityscape';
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
 * ARENA FONTE NOVA — OCTÁVIO MANGABEIRA (EC Bahia)
 * - Inconfundível Ferradura Aberta na Abertura Sul (+Z) voltada para o Dique do Tororó!
 * - Cobertura leve branca em roda de bicicleta + Arquibancadas em Azul, Vermelho e Branco
 * - Voo de drone rasante sobre os Orixás do Dique do Tororó entrando direto pela abertura Sul!
 */
export function buildArenaFonteNovaStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#228B44',
      darkGrassHex: '#197035',
      confettiColor: 'rgba(37, 99, 235, 0.8)',
      surroundColorHex: '#1E3A8A',
    },
    37.2,
    55.8,
    'ARENA FONTE NOVA • BBMP • ESQUADRÃO DE AÇO',
  );

  const bahiaBlueMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.58 }));
  const whiteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.42 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cBlue = new THREE.Color('#2563EB');
  const cRed = new THREE.Color('#DC2626');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#DC2626');

  // Ferradura aberta no Sul (+Z -> |ang| < 0.46) olhando para o Dique do Tororó!
  const isSouthOpening = (ang: number) => Math.abs(ang) < 0.46;

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 39.2,
    innerRz: 56.4,
    tiers: 11,
    riserY: 1.42,
    treadDist: 1.48,
    ringBreakAfterTier: 5,
    ringBreakGapY: 2.0,
    segments: 42,
    skipAngleFn: isSouthOpening,
    stepMatEven: bahiaBlueMat,
    stepMatOdd: whiteMat,
    ribbonColorHex: '#DC2626',
    pickFanColor: (ang, tier) => {
      if (rivalClub && ang > 0.46 && ang < 0.85 && tier > 5 && Math.random() < 0.75) return cRival;
      const r = Math.random();
      return r < 0.44 ? cBlue : r < 0.74 ? cRed : cWhite;
    },
  });

  const outerRx = 39.2 + 11 * 1.48 + 1.3;
  const outerRz = 56.4 + 11 * 1.48 + 1.3;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 15.0,
    heightY: 20.4,
    roofMat: whiteMat,
    segments: 42,
    skipAngleFn: isSouthOpening,
  });

  // Passarela panorâmica / Mirante Sul baixo na abertura do Dique
  const southTerrace = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(36, 2.2, 4.5)), whiteMat);
  southTerrace.position.set(0, 1.1, 60.5);
  root.add(southTerrace);

  // Casca Externa em Brises Metálicos Brancos Verticais (também aberta no Sul!)
  const facadeGroup = new THREE.Group();
  const louverGeo = bag.trackGeo(new THREE.BoxGeometry(1.0, 19.2, 2.2));
  for (let i = 0; i < 52; i++) {
    const a = -Math.PI + (i / 52) * Math.PI * 2;
    if (isSouthOpening(a)) continue;
    const l = new THREE.Mesh(louverGeo, whiteMat);
    l.position.set(Math.sin(a) * (outerRx + 0.8), 9.8, Math.cos(a) * (outerRz + 0.8));
    l.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(l);
  }
  root.add(facadeGroup);

  const ssaCity = buildSalvadorCityscape(bag, 'FONTE_NOVA');
  root.add(ssaCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Tomada cinematográfica assinatura: Drone voa sobre os Orixás do Dique do Tororó (+Z) e entra pela abertura Sul!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [18, 26, 210],
    act1EndCam: [8, 19, 98],
    act1StartLook: [0, 6, 95],
    act1EndLook: [0, 7, 0],
    act2EndCam: [24, 13.5, 16],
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
    skyColorHex: '#081529',
    fogDensity: 0.0028,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      ssaCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

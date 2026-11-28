import * as THREE from 'three';
import { buildSaoPauloCityscape } from '../../cityscapes/bra/saoPauloCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildBowlExteriorShell,
  buildClassicFloodlights,
  buildOvalBowlStands,
  buildRunningTrackRing,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO CÍCERO POMPEU DE TOLEDO — MORUMBI (São Paulo FC)
 * - Obra-prima brutalista de Vilanova Artigas: tigela elíptica aberta (SEM teto!) em 3 anéis sobrepostos
 * - Pista atlética/perimetral vermelho-tricolor circulando o gramado
 * - 72 pórticos/pilares aparentes de concreto + piscinas do clube social no voo de drone!
 */
export function buildMorumbiStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.93;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#218842',
      darkGrassHex: '#196E34',
      confettiColor: 'rgba(220, 38, 38, 0.72)',
      surroundColorHex: '#7F1D1D',
    },
    37.8,
    56.5,
    'MORUMBI • ENTRE OS GRANDES ÉS O PRIMEIRO',
  );

  const innerRx = 50.5;
  const innerRz = 71.5;
  const curvePower = 3.6;

  // Pista perimetral vermelho-rubi clássica do Morumbi
  buildRunningTrackRing(root, bag, '#991B1B', innerRx - 0.3, innerRz - 0.3, curvePower);

  const concreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.78 }));
  const redSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cWhite = new THREE.Color('#F8FAFC');
  const cBlack = new THREE.Color('#111827');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  // 3 anéis sobrepostos sem cobertura (céu aberto monumental!)
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 12,
    riserY: 1.38,
    treadDist: 1.54,
    ringBreakAfterTier: 4,
    ringBreakGapY: 2.1,
    segments: 56,
    stepMatEven: redSeatMat,
    stepMatOdd: concreteMat,
    ribbonColorHex: '#DC2626',
    pickFanColor: (ang, tier) => {
      if (rivalClub && ang > 0.15 && ang < 0.62 && tier > 4 && Math.random() < 0.75) return cRival;
      const r = Math.random();
      return r < 0.44 ? cRed : r < 0.78 ? cWhite : cBlack;
    },
  });

  // 4 torres auxiliares externas fora do anel brutalista
  const outerRx = innerRx + 12 * 1.54 + 1.2;
  const outerRz = innerRz + 12 * 1.54 + 1.2;
  buildClassicFloodlights(
    root,
    bag,
    [
      [-66, -84],
      [66, -84],
      [-66, 84],
      [66, 84],
    ],
    34,
    '#94A3B8',
  );

  // Casca Brutalista Externa (64 pórticos de concreto aparente + faixa Tricolor)
  const facadeGroup = new THREE.Group();
  const brutalistMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.82 }));
  const shellDarkMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 }));
  const redStripeMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#DC2626' }));
  const whiteStripeMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#F8FAFC' }));

  buildBowlExteriorShell(facadeGroup, bag, {
    outerRx,
    outerRz,
    curvePower,
    heightY: 20.2,
    segments: 64,
    wallMat: shellDarkMat,
    ribMat: brutalistMat,
    ribWidth: 1.15,
    ribDepth: 3.1,
  });

  // Escudo/Faixa Tricolor iluminada na fachada externa Leste
  const bandRed = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.5, 1.4, 28)), redStripeMat);
  bandRed.position.set(outerRx + 2.2, 15.8, 0);
  const bandWhite = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.5, 1.4, 28)), whiteStripeMat);
  bandWhite.position.set(outerRx + 2.2, 14.2, 0);
  facadeGroup.add(bandRed, bandWhite);
  root.add(facadeGroup);

  const spCity = buildSaoPauloCityscape(bag, 'MORUMBI');
  root.add(spCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone sobrevoa as piscinas iluminadas do Clube Social do SPFC e mergulha no coliseu aberto!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [162, 58, -124],
    act1EndCam: [94, 36, -64],
    act1StartLook: [15, 10, 8],
    act1EndLook: [0, 8, 0],
    act2EndCam: [26, 14, -14],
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
    skyColorHex: '#0A1020',
    fogDensity: 0.0028,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      spCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

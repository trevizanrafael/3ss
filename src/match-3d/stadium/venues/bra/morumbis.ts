import * as THREE from 'three';
import { buildSaoPauloCityscape } from '../../cityscapes/bra/saoPauloCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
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

  // Pista perimetral vermelho-rubi clássica do Morumbi
  buildRunningTrackRing(root, bag, '#991B1B', 43.2, 60.2);

  const concreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.78 }));
  const redSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cWhite = new THREE.Color('#F8FAFC');
  const cBlack = new THREE.Color('#111827');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  // 3 anéis sobrepostos sem cobertura (céu aberto monumental!)
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 43.5,
    innerRz: 60.5,
    tiers: 12,
    riserY: 1.38,
    treadDist: 1.56,
    ringBreakAfterTier: 4,
    ringBreakGapY: 2.1,
    segments: 44,
    stepMatEven: redSeatMat,
    stepMatOdd: concreteMat,
    ribbonColorHex: '#DC2626',
    pickFanColor: (ang, tier) => {
      if (rivalClub && ang > 0.15 && ang < 0.62 && tier > 4 && Math.random() < 0.75) return cRival;
      const r = Math.random();
      return r < 0.44 ? cRed : r < 0.78 ? cWhite : cBlack;
    },
  });

  // Fita iluminada de refletores na borda do anel superior + 4 torres auxiliares
  const outerRx = 43.5 + 12 * 1.56 + 1.2;
  const outerRz = 60.5 + 12 * 1.56 + 1.2;
  buildClassicFloodlights(
    root,
    bag,
    [
      [-52, -66],
      [52, -66],
      [-52, 66],
      [52, 66],
    ],
    31,
    '#94A3B8',
  );

  // Casca Brutalista Externa (72 pórticos inclinados de concreto aparente + faixa Tricolor)
  const facadeGroup = new THREE.Group();
  const brutalistMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.82 }));
  const redStripeMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#DC2626' }));
  const whiteStripeMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#F8FAFC' }));

  const finGeo = bag.trackGeo(new THREE.BoxGeometry(1.15, 20.2, 3.2));
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, brutalistMat);
    fin.position.set(Math.sin(a) * (outerRx + 0.8), 10.1, Math.cos(a) * (outerRz + 0.8));
    fin.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(fin);
  }

  // Escudo/Faixa Tricolor iluminada na fachada externa Leste/Norte
  const bandRed = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.5, 1.4, 28)), redStripeMat);
  bandRed.position.set(outerRx + 1.6, 15.8, 0);
  const bandWhite = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.5, 1.4, 28)), whiteStripeMat);
  bandWhite.position.set(outerRx + 1.6, 14.2, 0);
  facadeGroup.add(bandRed, bandWhite);
  root.add(facadeGroup);

  const spCity = buildSaoPauloCityscape(bag, 'MORUMBI');
  root.add(spCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone sobrevoa as piscinas iluminadas do Clube Social do SPFC e mergulha no coliseu aberto!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [148, 56, -112],
    act1EndCam: [84, 34, -52],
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

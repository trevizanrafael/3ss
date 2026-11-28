import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildSulCityscape } from '../../cityscapes/bra/sulCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildRectCauldronStands,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ARENA DA BAIXADA — LIGGA ARENA / JOAQUIM AMÉRICO (Athletico Paranaense)
 * - "Caixa" urbana ultra-fechada e intimidadora em cinza-chumbo e vermelho rubro-negro
 * - Primeiro teto retrátil do Brasil: grandes vigas metálicas cruzando o topo da arena
 * - Fachada geométrica facetada cinza-escura no bairro Água Verde em Curitiba
 */
export function buildArenaDaBaixadaStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#1D8440',
      darkGrassHex: '#166B33',
      confettiColor: 'rgba(220, 38, 38, 0.78)',
      surroundColorHex: '#18181B',
    },
    36.4,
    54.8,
    'ARENA DA BAIXADA • CALDEIRÃO DO FURACÃO',
  );

  const charcoalMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#27272A', roughness: 0.62 }));
  const crimsonMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.58 }));
  const trussMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#52525B', roughness: 0.38, metalness: 0.68 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cBlack = new THREE.Color('#09090B');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#15803D');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 11,
    eastTiers: 10,
    northTiers: 10,
    southTiers: 10,
    baseDistX: 4.8,
    baseDistZ: 5.0,
    riserY: 1.46,
    treadDist: 1.42,
    matEven: charcoalMat,
    matOdd: crimsonMat,
    glassBarriers: true,
    pickFanColor: (side, x, _z, tier) => {
      if (rivalClub && side === 'S' && x > 15 && tier > 5 && Math.random() < 0.75) return cRival;
      return Math.random() < 0.52 ? cRed : cBlack;
    },
  });

  // Cobertura Oeste/Norte/Sul + Vigas Metálicas Altas do Teto Retrátil (y = 25.5, acima da câmera TV!)
  const westCanopy = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(20, 0.9, PITCH.LENGTH + 28)),
    charcoalMat,
  );
  westCanopy.position.set(-(PITCH.HALF_W + 12), 21.5, 0);
  root.add(westCanopy);

  for (const zSide of [-1, 1]) {
    const endCanopy = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(PITCH.WIDTH + 32, 0.9, 18)),
      charcoalMat,
    );
    endCanopy.position.set(0, 21.5, zSide * (PITCH.HALF_L + 11));
    root.add(endCanopy);
  }

  // Duas grandes vigas mestras do teto retrátil bem altas (y = 26.2) sem bloquear a câmera lateral
  for (const zTruss of [-28, 28]) {
    const beam = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(96, 1.4, 1.6)), trussMat);
    beam.position.set(0, 26.2, zTruss);
    root.add(beam);
  }

  // Casca Externa Brise-Soleil Cinza-Chumbo com Faixa Rubro-Negra Iluminada
  const facadeGroup = new THREE.Group();
  const redLedMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#EF4444' }));
  const boxW = PITCH.WIDTH + 38;
  const boxL = PITCH.LENGTH + 38;

  for (const sx of [-1, 1]) {
    const wall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.2, 22, boxL)), charcoalMat);
    wall.position.set(sx * (boxW / 2), 11, 0);
    const led = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.5, 0.9, boxL * 0.85)), redLedMat);
    led.position.set(sx * (boxW / 2), 18.5, 0);
    facadeGroup.add(wall, led);
  }
  for (const sz of [-1, 1]) {
    const wall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(boxW, 22, 2.2)), charcoalMat);
    wall.position.set(0, 11, sz * (boxL / 2));
    facadeGroup.add(wall);
  }
  root.add(facadeGroup);

  const sulCity = buildSulCityscape(bag, 'CURITIBA');
  root.add(sulCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-112, 48, -138],
    act1EndCam: [-58, 31, -76],
    act1StartLook: [0, 12, 0],
    act1EndLook: [0, 9, 6],
    act2EndCam: [24, 13.5, -14],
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
    skyColorHex: '#0A0A0F',
    fogDensity: 0.0031,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      sulCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

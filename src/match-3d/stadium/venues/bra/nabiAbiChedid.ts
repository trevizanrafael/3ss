import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildNorteInteriorCityscape } from '../../cityscapes/bra/norteInteriorCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildClassicFloodlights,
  buildRectCauldronStands,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO NABI ABI CHEDID — NABIZÃO (Red Bull Bragantino - Bragança Paulista/SP)
 * - Estádio intimista modernizado em vermelho-carmim, prata e azul-marinho
 * - Arquibancada Oeste coberta + colinas verdes da Serra da Mantiqueira visíveis nos cantos!
 */
export function buildNabiAbiChedidStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.87;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#228C45',
      darkGrassHex: '#197036',
      confettiColor: 'rgba(220, 38, 38, 0.75)',
      surroundColorHex: '#0F172A',
    },
    36.0,
    54.6,
    'NABI ABI CHEDID • MASSA BRUTA',
  );

  const redMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.56 }));
  const silverMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.52 }));
  const navyMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cWhite = new THREE.Color('#F8FAFC');
  const cRed = new THREE.Color('#DC2626');
  const cNavy = new THREE.Color('#1E293B');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 8,
    eastTiers: 7,
    northTiers: 6,
    southTiers: 6,
    baseDistX: 4.8,
    baseDistZ: 5.0,
    riserY: 1.34,
    treadDist: 1.44,
    matEven: silverMat,
    matOdd: redMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.48 ? cWhite : r < 0.82 ? cRed : cNavy;
    },
  });

  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(14.5, 0.65, PITCH.LENGTH - 12)),
    navyMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 10.6), 14.5, 0);
  root.add(westRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-44, -58],
      [44, -58],
      [-44, 58],
      [44, 58],
    ],
    26,
  );

  const facadeGroup = new THREE.Group();
  const westWall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.0, 14.0, PITCH.LENGTH)), navyMat);
  westWall.position.set(-(PITCH.HALF_W + 17.5), 7.0, 0);
  facadeGroup.add(westWall);
  root.add(facadeGroup);

  const bragCity = buildNorteInteriorCityscape(bag, 'BRAGANCA');
  root.add(bragCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-96, 40, -136],
    act1EndCam: [-52, 24, -64],
    act1StartLook: [0, 8, 0],
    act1EndLook: [0, 6, 4],
    act2EndCam: [23, 12.8, -14],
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
    skyColorHex: '#0A1322',
    fogDensity: 0.0027,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      bragCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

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
 * ESTÁDIO EVANDRO ALMEIDA — BAENÃO (Clube do Remo - Belém/PA)
 * - Caldeirão urbano ultra-compacto cravado no quarteirão da Av. Almirante Barroso
 * - Arquibancadas verticais em Azul-Marinho ("Fenômeno Azul") + Torre de Camarotes Envidraçada
 * - Túneis de mangueiras amazônicas e Baía do Guajará no voo de drone!
 */
export function buildBaenaoStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.92;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#218A42',
      darkGrassHex: '#176C32',
      confettiColor: 'rgba(30, 58, 138, 0.8)',
      surroundColorHex: '#0F172A',
    },
    35.8,
    54.4,
    'BAENÃO • O LEÃO AZUL DA AMAZÔNIA',
  );

  const navyMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.6 }));
  const darkNavyMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.68 }));
  const glassMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#38BDF8', transparent: true, opacity: 0.42, roughness: 0.14 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cNavy = new THREE.Color('#1E3A8A');
  const cRoyal = new THREE.Color('#2563EB');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#38BDF8');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 8,
    eastTiers: 8,
    northTiers: 7,
    southTiers: 7,
    baseDistX: 4.5,
    baseDistZ: 4.7,
    riserY: 1.42,
    treadDist: 1.38,
    matEven: navyMat,
    matOdd: darkNavyMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.56 ? cNavy : r < 0.82 ? cRoyal : cWhite;
    },
  });

  // Torre Moderna de Camarotes Envidraçados na lateral das Mercês / Almirante Barroso (-X)
  const vipTower = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(4.2, 16.5, 48)), glassMat);
  vipTower.position.set(-(PITCH.HALF_W + 16.2), 8.25, 0);
  const vipRoof = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(10.5, 0.7, 52)), darkNavyMat);
  vipRoof.position.set(-(PITCH.HALF_W + 13.5), 16.9, 0);
  root.add(vipTower, vipRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-43, -57],
      [43, -57],
      [-43, 57],
      [43, 57],
    ],
    26,
  );

  const facadeGroup = new THREE.Group();
  const wallW = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(1.8, 13.5, PITCH.LENGTH + 14)), navyMat);
  wallW.position.set(-(PITCH.HALF_W + 18.5), 6.75, 0);
  facadeGroup.add(wallW);
  root.add(facadeGroup);

  const belemCity = buildNorteInteriorCityscape(bag, 'BELEM');
  root.add(belemCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-112, 42, -118],
    act1EndCam: [-54, 25, -62],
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
    skyColorHex: '#071124',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      belemCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

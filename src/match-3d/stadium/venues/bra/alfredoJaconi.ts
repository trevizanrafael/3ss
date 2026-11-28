import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildSulCityscape } from '../../cityscapes/bra/sulCityscape';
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
 * ESTÁDIO ALFREDO JACONI (EC Juventude - Caxias do Sul/RS)
 * - Atmosfera lendária da Serra Gaúcha: Neblina fria e densa ("Neblina do Jaconi"!)
 * - Caldeirão retangular compacto estilo inglês em verde-esmeralda e branco cercado por araucárias!
 */
export function buildAlfredoJaconiStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.9;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#1E823E',
      darkGrassHex: '#156830',
      confettiColor: 'rgba(22, 163, 74, 0.78)',
      surroundColorHex: '#064E3B',
    },
    35.8,
    54.4,
    'ALFREDO JACONI • FORÇA JUVE • SERRA GAÚCHA',
  );

  const juveGreenMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.62 }));
  const whiteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cGreen = new THREE.Color('#16A34A');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#7F1D1D');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 8,
    eastTiers: 8,
    northTiers: 7,
    southTiers: 7,
    baseDistX: 4.6,
    baseDistZ: 4.8,
    riserY: 1.38,
    treadDist: 1.4,
    matEven: juveGreenMat,
    matOdd: whiteMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.58 ? cGreen : cWhite;
    },
  });

  // Coberturas estilo inglês em Oeste, Norte e Sul (preservando Leste p/ câmera TV!)
  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(14.5, 0.65, PITCH.LENGTH + 8)),
    juveGreenMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 10.2), 14.8, 0);
  root.add(westRoof);

  for (const sz of [-1, 1]) {
    const endRoof = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(PITCH.WIDTH + 14, 0.65, 13.0)),
      juveGreenMat,
    );
    endRoof.position.set(0, 13.6, sz * (PITCH.HALF_L + 9.6));
    root.add(endRoof);
  }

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
  const westWall = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(2.0, 14.8, PITCH.LENGTH + 14)),
    juveGreenMat,
  );
  westWall.position.set(-(PITCH.HALF_W + 17.2), 7.4, 0);
  facadeGroup.add(westWall);
  root.add(facadeGroup);

  const serraCity = buildSulCityscape(bag, 'SERRA_GAUCHA');
  root.add(serraCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-98, 38, -112],
    act1EndCam: [-52, 24, -60],
    act1StartLook: [0, 7, 0],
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
    // Marca registrada do Jaconi: céu acinzentado frio + neblina serrana autêntica!
    skyColorHex: '#1E293B',
    fogDensity: 0.0068,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      serraCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

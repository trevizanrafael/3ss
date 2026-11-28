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
 * ESTÁDIO JOSÉ MARIA DE CAMPOS MAIA — "MAIÃO" (Mirassol FC - Mirassol/SP)
 * - Charme autêntico do interior paulista na Série A:
 *   Arquibancadas em amarelo-ouro vibrante e verde, cobertura metálica social Oeste
 *   e muros baixos deixando ver o casario residencial ao redor!
 */
export function buildCamposMaiaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.86;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#249147',
      darkGrassHex: '#1A7537',
      confettiColor: 'rgba(250, 204, 21, 0.82)',
      surroundColorHex: '#14532D',
    },
    35.8,
    54.4,
    'CAMPOS MAIA • O LEÃO DA ALTA ARARAQUARENSE',
  );

  const yellowMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.6 }));
  const greenMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.64 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cYellow = new THREE.Color('#FACC15');
  const cGreen = new THREE.Color('#16A34A');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#F8FAFC');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 7,
    eastTiers: 6,
    northTiers: 5,
    southTiers: 5,
    baseDistX: 4.8,
    baseDistZ: 5.0,
    riserY: 1.32,
    treadDist: 1.44,
    matEven: yellowMat,
    matOdd: greenMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.66 ? cYellow : cGreen;
    },
  });

  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(13.5, 0.6, PITCH.LENGTH - 18)),
    greenMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 9.8), 13.2, 0);
  root.add(westRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-43, -57],
      [43, -57],
      [-43, 57],
      [43, 57],
    ],
    25,
  );

  const facadeGroup = new THREE.Group();
  const westWall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(1.8, 12.6, PITCH.LENGTH - 12)), yellowMat);
  westWall.position.set(-(PITCH.HALF_W + 16.0), 6.3, 0);
  facadeGroup.add(westWall);
  root.add(facadeGroup);

  const mirassolCity = buildNorteInteriorCityscape(bag, 'MIRASSOL');
  root.add(mirassolCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-94, 34, -108],
    act1EndCam: [-48, 22, -56],
    act1StartLook: [0, 6, 0],
    act1EndLook: [0, 5, 4],
    act2EndCam: [23, 12.5, -14],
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
    skyColorHex: '#0D1812',
    fogDensity: 0.0026,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      mirassolCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

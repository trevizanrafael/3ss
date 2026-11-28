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
 * ARENA CONDÁ (Associação Chapecoense de Futebol)
 * - Orgulho do Oeste Catarinense: 4 alas retangulares independentes em verde-alviverde e branco
 * - Ala Social Oeste coberta + Setores Leste/Norte/Sul descobertos com vista para as colinas e araucárias!
 */
export function buildArenaCondaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.89;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#228B44',
      darkGrassHex: '#197035',
      confettiColor: 'rgba(22, 163, 74, 0.78)',
      surroundColorHex: '#14532D',
    },
    36.2,
    54.8,
    'ARENA CONDÁ • VAMOS VAMOS CHAPE',
  );

  const chapeGreenMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.62 }));
  const whiteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cGreen = new THREE.Color('#16A34A');
  const cDarkGreen = new THREE.Color('#14532D');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 9,
    eastTiers: 8,
    northTiers: 7,
    southTiers: 7,
    baseDistX: 5.0,
    baseDistZ: 5.2,
    riserY: 1.36,
    treadDist: 1.45,
    matEven: chapeGreenMat,
    matOdd: whiteMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.56 ? cGreen : r < 0.85 ? cWhite : cDarkGreen;
    },
  });

  // Cobertura metálica sobre a Ala Social Oeste (-X)
  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(15.5, 0.65, PITCH.LENGTH - 4)),
    whiteMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 11.2), 15.8, 0);
  root.add(westRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-45, -59],
      [45, -59],
      [-45, 59],
      [45, 59],
    ],
    27,
  );

  const facadeGroup = new THREE.Group();
  const westFacade = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(2.2, 15.5, PITCH.LENGTH)),
    chapeGreenMat,
  );
  westFacade.position.set(-(PITCH.HALF_W + 18.8), 7.75, 0);
  facadeGroup.add(westFacade);
  root.add(facadeGroup);

  const sulCity = buildSulCityscape(bag, 'CHAPECO');
  root.add(sulCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-106, 42, -118],
    act1EndCam: [-56, 26, -64],
    act1StartLook: [0, 8, 0],
    act1EndLook: [0, 6, 4],
    act2EndCam: [24, 13.0, -14],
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
    skyColorHex: '#0A1A14',
    fogDensity: 0.0028,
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

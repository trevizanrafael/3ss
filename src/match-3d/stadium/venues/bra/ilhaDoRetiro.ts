import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildNorteInteriorCityscape } from '../../cityscapes/bra/norteInteriorCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildClassicFloodlights,
  buildOvalBowlStands,
  createThreeActDroneSampler,
  sampleUniformBowlRing,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO ADELMAR DA COSTA CARVALHO — ILHA DO RETIRO (Sport Club do Recife)
 * - Santuário tradicional pernambucano cercado pelos canais do Rio Capibaribe
 * - Arquibancada curva em concreto pintada em listras rubro-negras vibrantes + Sociais Oeste cobertas!
 */
export function buildIlhaDoRetiroStadium(params: VenueBuildParams): Stadium3DHandles {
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
      stripeCount: 16,
      lightGrassHex: '#228B43',
      darkGrassHex: '#186E33',
      confettiColor: 'rgba(220, 38, 38, 0.82)',
      surroundColorHex: '#7F1D1D',
    },
    36.8,
    55.4,
    'ILHA DO RETIRO • CAZÁ CAZÁ • LEÃO DA ILHA',
  );

  const redMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.72 }));
  const blackMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.76 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cBlack = new THREE.Color('#09090B');
  const cYellow = new THREE.Color('#FACC15');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#F8FAFC');

  const innerRx = 46.6;
  const innerRz = 66.8;
  const curvePower = 4.4;

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 10,
    riserY: 1.36,
    treadDist: 1.52,
    segments: 50,
    stepMatEven: redMat,
    stepMatOdd: blackMat,
    pickFanColor: (ang) => {
      if (rivalClub && Math.abs(ang) < 0.42 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.48 ? cRed : r < 0.88 ? cBlack : cYellow;
    },
  });

  // Cobertura histórica sobre as Sociais na lateral Oeste (-X)
  const socialRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(16.0, 0.7, PITCH.LENGTH - 18)),
    redMat,
  );
  socialRoof.position.set(-(innerRx + 7.2), 16.8, 0);
  root.add(socialRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-60, -76],
      [60, -76],
      [-60, 76],
      [60, 76],
    ],
    31,
  );

  const outerRx = innerRx + 10 * 1.52 + 1.2;
  const outerRz = innerRz + 10 * 1.52 + 1.2;
  const facadeGroup = new THREE.Group();
  const shellPts = sampleUniformBowlRing(outerRx + 0.8, outerRz + 0.8, 44, curvePower - 0.4);
  for (let i = 0; i < shellPts.length; i++) {
    const pt = shellPts[i];
    const w = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(pt.ds * 1.1, 15.0, 2.0)),
      i % 2 === 0 ? redMat : blackMat,
    );
    w.position.set(pt.x, 7.5, pt.z);
    w.rotation.y = pt.yaw;
    facadeGroup.add(w);
  }
  root.add(facadeGroup);

  const recifeCity = buildNorteInteriorCityscape(bag, 'RECIFE');
  root.add(recifeCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-162, 46, -122],
    act1EndCam: [-74, 30, -74],
    act1StartLook: [0, 8, 0],
    act1EndLook: [0, 6, 4],
    act2EndCam: [24, 13.2, -14],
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
    skyColorHex: '#120B14',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      recifeCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

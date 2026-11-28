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

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 38.8,
    innerRz: 55.8,
    tiers: 10,
    riserY: 1.36,
    treadDist: 1.52,
    segments: 40,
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
    bag.trackGeo(new THREE.BoxGeometry(15.5, 0.7, PITCH.LENGTH - 22)),
    redMat,
  );
  socialRoof.position.set(-(PITCH.HALF_W + 13.5), 16.8, 0);
  root.add(socialRoof);

  buildClassicFloodlights(
    root,
    bag,
    [
      [-48, -62],
      [48, -62],
      [-48, 62],
      [48, 62],
    ],
    29,
  );

  const facadeGroup = new THREE.Group();
  const wallGeo = bag.trackGeo(new THREE.BoxGeometry(9.2, 14.5, 2.2));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const tx = Math.cos(a) * 55.0;
    const tz = -Math.sin(a) * 72.0;
    const w = new THREE.Mesh(wallGeo, i % 2 === 0 ? redMat : blackMat);
    w.position.set(Math.sin(a) * 55.0, 7.25, Math.cos(a) * 72.0);
    w.rotation.y = Math.atan2(-tz, tx);
    facadeGroup.add(w);
  }
  root.add(facadeGroup);

  const recifeCity = buildNorteInteriorCityscape(bag, 'RECIFE');
  root.add(recifeCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-152, 42, -112],
    act1EndCam: [-64, 27, -60],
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

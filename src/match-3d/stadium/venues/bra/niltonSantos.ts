import * as THREE from 'three';
import { buildRioCityscape } from '../../cityscapes/bra/rioCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildOvalBowlStands,
  buildOvalRingRoof,
  buildRunningTrackRing,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO OLÍMPICO NILTON SANTOS — ENGENHÃO (Botafogo)
 * - Pista de atletismo olímpica AZUL-ROYAL contornando o gramado
 * - Arquibancadas alvinegras em 2 anéis
 * - Assinatura mundial: os GRANDES ARCOS METÁLICOS BRANCOS cruzando de Norte a Sul!
 */
export function buildNiltonSantosStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.88;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#228742',
      darkGrassHex: '#1B6E35',
      confettiColor: null,
      surroundColorHex: '#1D4ED8',
    },
    38.0,
    56.5,
    'ESTÁDIO NILTON SANTOS • ESTRELA SOLITÁRIA',
  );

  const innerRx = 52.0;
  const innerRz = 73.0;
  const curvePower = 3.4;

  // Pista Olímpica Azul-Royal característica do Engenhão!
  buildRunningTrackRing(root, bag, '#1D4ED8', innerRx - 0.3, innerRz - 0.3, curvePower);

  const blackSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 }));
  const whiteSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.68 }));
  const steelWhiteMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.32, metalness: 0.45 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cBlack = new THREE.Color('#111827');
  const cWhite = new THREE.Color('#F8FAFC');

  // Arquibancada mais afastada por conta da pista olímpica
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 9,
    riserY: 1.35,
    treadDist: 1.58,
    ringBreakAfterTier: 4,
    ringBreakGapY: 1.8,
    segments: 52,
    stepMatEven: blackSeatMat,
    stepMatOdd: whiteSeatMat,
    ribbonColorHex: '#F8FAFC',
    pickFanColor: () => (Math.random() < 0.56 ? cBlack : cWhite),
  });

  const outerRx = innerRx + 9 * 1.58 + 1.2;
  const outerRz = innerRz + 9 * 1.58 + 1.2;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    curvePower,
    canopyDepth: 14.5,
    heightY: 17.5,
    roofMat: steelWhiteMat,
    segments: 52,
    // No Engenhão as duas curvas Norte/Sul são mais abertas e as laterais são cobertas pelos arcos!
    skipAngleFn: (ang) => Math.abs(ang) < 0.48 || Math.abs(ang) > Math.PI - 0.48,
  });

  // ARCOS METÁLICOS MONUMENTAIS DO ENGENHÃO (Cruzando Norte-Sul sobre os Setores Oeste e Leste!)
  const archGroup = new THREE.Group();
  const segCount = 22;
  for (const archX of [-(outerRx + 1.2), outerRx + 1.2]) {
    for (let i = 0; i < segCount; i++) {
      const u0 = i / segCount - 0.5;
      const u1 = (i + 1) / segCount - 0.5;
      const z0 = u0 * 188;
      const z1 = u1 * 188;
      const y0 = 15.5 + (1 - 4 * u0 * u0) * 22.5;
      const y1 = 15.5 + (1 - 4 * u1 * u1) * 22.5;
      const dz = z1 - z0;
      const dy = y1 - y0;
      const len = Math.hypot(dz, dy);
      const beam = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(1.5, 1.5, len + 0.3)), steelWhiteMat);
      beam.position.set(archX, (y0 + y1) / 2, (z0 + z1) / 2);
      beam.rotation.x = -Math.atan2(dy, dz);
      archGroup.add(beam);
    }
  }
  root.add(archGroup);

  const rioCity = buildRioCityscape(bag, 'NILTON_SANTOS');
  root.add(rioCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-124, 64, -162],
    act1EndCam: [-72, 36, -92],
    act1StartLook: [8, 18, 65],
    act1EndLook: [0, 8, 8],
    act2EndCam: [24, 14, -16],
    act2EndLook: [-8, 1.8, 0],
  });

  return {
    root,
    ballMesh: pitchHandles.ballMesh,
    targetRingLeft: pitchHandles.targetRingLeft,
    targetRingRight: pitchHandles.targetRingRight,
    archPreset: 'ICONIC_CUSTOM',
    atmosphereIntensity01: intensity01,
    introDurationSec: 6.4,
    skyColorHex: '#081426',
    fogDensity: 0.003,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      rioCity.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

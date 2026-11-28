import * as THREE from 'three';
import { buildSaoPauloCityscape } from '../../cityscapes/bra/saoPauloCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildOvalBowlStands,
  buildOvalRingRoof,
  createThreeActDroneSampler,
  sampleUniformBowlRing,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ALLIANZ PARQUE — ARENA PALESTRA ITÁLIA (SE Palmeiras)
 * - Caldeirão vertical verde-esmeralda e branco encravado entre os espigões da Água Branca
 * - Casca externa em fitas horizontais curvas de aço inox escovado com fendas de LED verde
 * - Treliça metálica icônica do Anfiteatro no Gol Norte (-Z)
 */
export function buildAllianzParqueStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#1E8A42',
      darkGrassHex: '#166E33',
      confettiColor: 'rgba(22, 163, 74, 0.75)',
      surroundColorHex: '#0F291A',
    },
    36.8,
    55.2,
    'ALLIANZ PARQUE • A CASA DA FAMÍLIA PALMEIRAS',
  );

  const emeraldSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.58 }));
  const darkConcreteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72 }));
  const zincRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.65 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cGreen = new THREE.Color('#16A34A');
  const cDarkGreen = new THREE.Color('#14532D');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  const innerRx = 46.5;
  const innerRz = 66.6;
  const curvePower = 4.6;

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 11,
    riserY: 1.46,
    treadDist: 1.42,
    ringBreakAfterTier: 5,
    ringBreakGapY: 2.2,
    segments: 52,
    stepMatEven: emeraldSeatMat,
    stepMatOdd: darkConcreteMat,
    ribbonColorHex: '#22C55E',
    pickFanColor: (ang, tier) => {
      if (rivalClub && Math.abs(ang) < 0.42 && tier > 5 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.54 ? cGreen : r < 0.82 ? cWhite : cDarkGreen;
    },
  });

  const outerRx = innerRx + 11 * 1.42 + 1.2;
  const outerRz = innerRz + 11 * 1.42 + 1.2;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    curvePower,
    canopyDepth: 14.5,
    heightY: 20.8,
    roofMat: zincRoofMat,
    segments: 52,
  });

  // Treliça metálica icônica do Anfiteatro do Gol Norte (-Z)
  const steelMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.32, metalness: 0.72 }),
  );
  const northArch = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(38, 2.4, 2.2)), steelMat);
  northArch.position.set(0, 22.8, -(innerRz + 3.2));
  root.add(northArch);

  // Casca Externa em Fitas de Aço Inox Escovado + Fendas de LED Verde!
  const facadeGroup = new THREE.Group();
  const greenLedMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#22C55E' }));
  const shellPts = sampleUniformBowlRing(outerRx + 0.9, outerRz + 0.9, 44, curvePower - 0.4);
  for (const ry of [5.5, 10.2, 14.8, 19.2]) {
    for (let s = 0; s < shellPts.length; s++) {
      const pt = shellPts[s];
      const band = new THREE.Mesh(
        bag.trackGeo(new THREE.BoxGeometry(pt.ds * 1.1, 2.6, 0.65)),
        steelMat,
      );
      band.position.set(pt.x, ry, pt.z);
      band.rotation.y = pt.yaw;
      facadeGroup.add(band);

      if (s % 2 === 0) {
        const led = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(pt.ds * 0.92, 0.38, 0.72)),
          greenLedMat,
        );
        led.position.set(pt.x, ry - 1.55, pt.z);
        led.rotation.y = pt.yaw;
        facadeGroup.add(led);
      }
    }
  }
  root.add(facadeGroup);

  const spCity = buildSaoPauloCityscape(bag, 'ALLIANZ');
  root.add(spCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone vem sobre a Av. Francisco Matarazzo entre os prédios de Perdizes rumo ao Gol Norte!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-88, 56, -162],
    act1EndCam: [-52, 34, -98],
    act1StartLook: [0, 14, 0],
    act1EndLook: [0, 9, 8],
    act2EndCam: [24, 13.5, -15],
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
    skyColorHex: '#091512',
    fogDensity: 0.003,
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

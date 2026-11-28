import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildSulCityscape } from '../../cityscapes/bra/sulCityscape';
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
 * ESTÁDIO MAJOR ANTÔNIO COUTO PEREIRA (Coritiba FBC)
 * - Contraste histórico único do Alto da Glória:
 *   Anel curvo brutalista de 3 pavimentos em verde e branco (Norte, Leste e Sul)
 *   + Reta Social/Pro Tork moderna envidraçada e coberta na lateral Oeste (-X)!
 */
export function buildCoutoPereiraStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.91;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#208A42',
      darkGrassHex: '#176E34',
      confettiColor: 'rgba(22, 163, 74, 0.78)',
      surroundColorHex: '#14532D',
    },
    37.2,
    55.8,
    'COUTO PEREIRA • ALTO DA GLÓRIA',
  );

  const greenMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.65 }));
  const whiteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.62 }));
  const glassMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#38BDF8', transparent: true, opacity: 0.36, roughness: 0.15 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cGreen = new THREE.Color('#16A34A');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#DC2626');

  // Grande ferradura curva de 3 anéis (pula Oeste -X, onde entra a Reta Social Mauá!)
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 39.2,
    innerRz: 56.2,
    tiers: 11,
    riserY: 1.38,
    treadDist: 1.5,
    ringBreakAfterTier: 4,
    ringBreakGapY: 2.0,
    segments: 40,
    skipAngleFn: (ang) => ang < -0.96 && ang > -2.18,
    stepMatEven: greenMat,
    stepMatOdd: whiteMat,
    ribbonColorHex: '#15803D',
    pickFanColor: (ang, tier) => {
      if (rivalClub && Math.abs(ang) < 0.42 && tier > 5 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.55 ? cGreen : cWhite;
    },
  });

  // Reta Social / Pro Tork (Oeste -X) reta com camarotes envidraçados e cobertura!
  for (let t = 0; t < 9; t++) {
    const y = 1.4 + t * 1.45;
    const x = -(PITCH.HALF_W + 5.2 + t * 1.45);
    const step = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(1.6, 1.5, PITCH.LENGTH - 6)),
      t % 2 === 0 ? whiteMat : greenMat,
    );
    step.position.set(x, y - 0.35, 0);
    root.add(step);
    for (let z = -44; z <= 44; z += 2.2) {
      fanPositions.push({
        x: x + 0.1,
        baseY: y + 0.46,
        z,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.5 ? cWhite : cGreen,
      });
    }
  }

  const vipBoxes = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.6, 4.8, PITCH.LENGTH - 8)), glassMat);
  vipBoxes.position.set(-(PITCH.HALF_W + 17.5), 16.2, 0);
  const westRoof = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(17.5, 0.75, PITCH.LENGTH - 4)), whiteMat);
  westRoof.position.set(-(PITCH.HALF_W + 12.0), 19.4, 0);
  root.add(vipBoxes, westRoof);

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
  const ribGeo = bag.trackGeo(new THREE.BoxGeometry(1.1, 18.5, 2.5));
  for (let i = 0; i < 36; i++) {
    const a = -Math.PI + (i / 36) * Math.PI * 2;
    if (a < -0.96 && a > -2.18) continue;
    const rib = new THREE.Mesh(ribGeo, whiteMat);
    rib.position.set(Math.sin(a) * 56.5, 9.2, Math.cos(a) * 73.5);
    rib.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(rib);
  }
  root.add(facadeGroup);

  const sulCity = buildSulCityscape(bag, 'CURITIBA');
  root.add(sulCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-118, 46, -124],
    act1EndCam: [-62, 29, -68],
    act1StartLook: [0, 10, 0],
    act1EndLook: [0, 8, 6],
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
    skyColorHex: '#081510',
    fogDensity: 0.003,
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

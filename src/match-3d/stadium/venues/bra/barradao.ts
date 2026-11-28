import * as THREE from 'three';
import { buildSalvadorCityscape } from '../../cityscapes/bra/salvadorCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildBowlExteriorShell,
  buildClassicFloodlights,
  buildOvalBowlStands,
  createThreeActDroneSampler,
  createVenueBannerTexture,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ESTÁDIO MANOEL BARRADAS — BARRADÃO (EC Vitória)
 * - Caldeirão raiz escavado no vale verde de Canabrava:
 *   Ferradura única contínua, íngreme e 100% descoberta pintada em faixas rubro-negras!
 * - Abertura Norte (-Z) com o prédio de vestiários/camarotes e placar monumental!
 */
export function buildBarradaoStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#238B43',
      darkGrassHex: '#196F34',
      confettiColor: 'rgba(220, 38, 38, 0.8)',
      surroundColorHex: '#7F1D1D',
    },
    37.0,
    55.6,
    'BARRADÃO • SANTUÁRIO RUBRO-NEGRO',
  );

  const redStepMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.75 }));
  const blackStepMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cRed = new THREE.Color('#DC2626');
  const cBlack = new THREE.Color('#09090B');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#2563EB');

  const innerRx = 46.6;
  const innerRz = 66.8;
  const curvePower = 4.4;
  const isNorthOpening = (ang: number) => Math.abs(ang) > Math.PI - 0.52;

  // Ferradura única escavada no barranco, aberta no Norte (-Z -> |ang| > PI - 0.52) e SEM cobertura!
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx,
    innerRz,
    curvePower,
    tiers: 10,
    riserY: 1.38,
    treadDist: 1.52,
    segments: 50,
    skipAngleFn: isNorthOpening,
    stepMatEven: redStepMat,
    stepMatOdd: blackStepMat,
    pickFanColor: (ang) => {
      if (rivalClub && ang > 2.1 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.54 ? cRed : cBlack;
    },
  });

  // Prédio de Camarotes/Vestiários + Placar Rubro-Negro na abertura Norte (-Z)
  const northAdmin = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(36, 9.5, 8.5)), blackStepMat);
  northAdmin.position.set(0, 4.75, -(innerRz + 5.8));
  const bannerTex = bag.trackTex(
    createVenueBannerTexture('EC VITÓRIA • 1899', 'BEM-VINDO AO BARRADÃO', '#09090B', '#DC2626', '#F8FAFC'),
  );
  const scoreboard = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(24, 5.2, 0.8)),
    bag.trackMat(new THREE.MeshBasicMaterial({ map: bannerTex })),
  );
  scoreboard.position.set(0, 12.5, -(innerRz + 1.2));
  root.add(northAdmin, scoreboard);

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

  // Talude verde externo do vale onde o Barradão é encravado
  const outerRx = innerRx + 10 * 1.52 + 1.4;
  const outerRz = innerRz + 10 * 1.52 + 1.4;
  const facadeGroup = new THREE.Group();
  const bermMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.92 }));
  buildBowlExteriorShell(facadeGroup, bag, {
    outerRx,
    outerRz,
    curvePower,
    heightY: 14.5,
    segments: 44,
    wallMat: bermMat,
    skipAngleFn: isNorthOpening,
  });
  root.add(facadeGroup);

  const ssaCity = buildSalvadorCityscape(bag, 'BARRADAO');
  root.add(ssaCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone entra pela abertura Norte sobre o vale verde de Canabrava revelando a ferradura rubro-negra!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-26, 40, -162],
    act1EndCam: [-10, 26, -98],
    act1StartLook: [0, 8, 20],
    act1EndLook: [0, 6, 8],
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
    skyColorHex: '#120A10',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      ssaCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

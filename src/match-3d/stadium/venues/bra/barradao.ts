import * as THREE from 'three';
import { buildSalvadorCityscape } from '../../cityscapes/bra/salvadorCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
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

  // Ferradura única escavada no barranco, aberta no Norte (-Z -> |ang| > PI - 0.52) e SEM cobertura!
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 38.6,
    innerRz: 55.8,
    tiers: 10,
    riserY: 1.38,
    treadDist: 1.54,
    segments: 40,
    skipAngleFn: (ang) => Math.abs(ang) > Math.PI - 0.52,
    stepMatEven: redStepMat,
    stepMatOdd: blackStepMat,
    pickFanColor: (ang) => {
      if (rivalClub && ang > 2.1 && Math.random() < 0.72) return cRival;
      return Math.random() < 0.54 ? cRed : cBlack;
    },
  });

  // Prédio de Camarotes/Vestiários + Placar Rubro-Negro na abertura Norte (-Z)
  const northAdmin = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(34, 9.5, 8.5)), blackStepMat);
  northAdmin.position.set(0, 4.75, -62.5);
  const bannerTex = bag.trackTex(
    createVenueBannerTexture('EC VITÓRIA • 1899', 'BEM-VINDO AO BARRADÃO', '#09090B', '#DC2626', '#F8FAFC'),
  );
  const scoreboard = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(24, 5.2, 0.8)),
    bag.trackMat(new THREE.MeshBasicMaterial({ map: bannerTex })),
  );
  scoreboard.position.set(0, 12.5, -58.2);
  root.add(northAdmin, scoreboard);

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

  // Talude verde externo do vale onde o Barradão é encravado
  const facadeGroup = new THREE.Group();
  const bermMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.92 }));
  const bermGeo = bag.trackGeo(new THREE.BoxGeometry(9.5, 13.5, 4.5));
  for (let i = 0; i < 32; i++) {
    const a = -Math.PI + (i / 32) * Math.PI * 2;
    if (Math.abs(a) > Math.PI - 0.52) continue;
    const b = new THREE.Mesh(bermGeo, bermMat);
    b.position.set(Math.sin(a) * 55.5, 6.5, Math.cos(a) * 72.5);
    b.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(b);
  }
  root.add(facadeGroup);

  const ssaCity = buildSalvadorCityscape(bag, 'BARRADAO');
  root.add(ssaCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone entra pela abertura Norte sobre o vale verde de Canabrava revelando a ferradura rubro-negra!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-24, 38, -148],
    act1EndCam: [-10, 24, -82],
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

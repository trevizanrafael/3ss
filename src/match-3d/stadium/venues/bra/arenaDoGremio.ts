import * as THREE from 'three';
import { buildPortoAlegreCityscape } from '../../cityscapes/bra/portoAlegreCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildOvalBowlStands,
  buildOvalRingRoof,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ARENA DO GRÊMIO (Grêmio FBPA)
 * - Caldeirão moderno de padrão europeu em azul-celeste, preto e branco no Humaitá
 * - Setor Arquibancada Norte ("Geral do Grêmio") colado ao campo para a tradicional avalanche
 * - Fachada externa translúcida brilhando em azul-celeste intenso!
 */
export function buildArenaDoGremioStadium(params: VenueBuildParams): Stadium3DHandles {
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
      lightGrassHex: '#1F8842',
      darkGrassHex: '#176E34',
      confettiColor: 'rgba(56, 189, 248, 0.8)',
      surroundColorHex: '#0C192C',
    },
    36.8,
    55.2,
    'ARENA DO GRÊMIO • IMORTAL TRICOLOR',
  );

  const skyBlueSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.56 }));
  const darkSeatMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.68 }));
  const darkRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.6 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cCeleste = new THREE.Color('#38BDF8');
  const cBlack = new THREE.Color('#09090B');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#DC2626');

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 38.2,
    innerRz: 55.4,
    tiers: 12,
    riserY: 1.44,
    treadDist: 1.44,
    ringBreakAfterTier: 5,
    ringBreakGapY: 2.1,
    segments: 42,
    stepMatEven: skyBlueSeatMat,
    stepMatOdd: darkSeatMat,
    ribbonColorHex: '#38BDF8',
    pickFanColor: (ang, tier) => {
      if (rivalClub && Math.abs(ang) < 0.42 && tier > 6 && Math.random() < 0.74) return cRival;
      const r = Math.random();
      return r < 0.46 ? cCeleste : r < 0.76 ? cBlack : cWhite;
    },
  });

  const outerRx = 38.2 + 12 * 1.44 + 1.2;
  const outerRz = 55.4 + 12 * 1.44 + 1.2;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 15.2,
    heightY: 21.6,
    roofMat: darkRoofMat,
    segments: 42,
  });

  // Painéis Externos Azuis Iluminados da Arena do Grêmio + Esplanada
  const facadeGroup = new THREE.Group();
  const glowingBlueMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.55,
      roughness: 0.28,
    }),
  );
  const panelGeo = bag.trackGeo(new THREE.BoxGeometry(7.8, 17.5, 1.1));
  for (let s = 0; s < 40; s++) {
    const a = (s / 40) * Math.PI * 2;
    const p = new THREE.Mesh(panelGeo, s % 4 === 0 ? darkSeatMat : glowingBlueMat);
    p.position.set(Math.sin(a) * (outerRx + 0.9), 10.6, Math.cos(a) * (outerRz + 0.9));
    p.rotation.y = Math.atan2(Math.sin(a), Math.cos(a));
    facadeGroup.add(p);
  }
  root.add(facadeGroup);

  const poaCity = buildPortoAlegreCityscape(bag, 'HUMAITA');
  root.add(poaCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone vem sobre a Freeway BR-290 enquadrando a Arena iluminada em azul-celeste!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [92, 46, -152],
    act1EndCam: [54, 30, -82],
    act1StartLook: [0, 12, 0],
    act1EndLook: [0, 9, 6],
    act2EndCam: [24, 13.8, -15],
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
    skyColorHex: '#071224',
    fogDensity: 0.0028,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      poaCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

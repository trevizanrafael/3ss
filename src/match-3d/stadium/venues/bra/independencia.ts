import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildBeloHorizonteCityscape } from '../../cityscapes/bra/beloHorizonteCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildRectCauldronStands,
  createThreeActDroneSampler,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * ARENA INDEPENDÊNCIA — RAIMUNDO SAMPAIO (América Mineiro - Belo Horizonte/MG)
 * - Inconfundível arena de 3 lados cravada no bairro Horto em BH:
 *   Paredões verticais em verde, preto e branco (Oeste, Leste e Sul)
 *   + Fundo Norte (-Z) SEM arquibancada, fechado pelo icônico prédio translúcido iluminado de verde!
 */
export function buildIndependenciaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.9;

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#208A43',
      darkGrassHex: '#176E34',
      confettiColor: 'rgba(22, 163, 74, 0.8)',
      surroundColorHex: '#0F172A',
    },
    36.2,
    54.8,
    'ARENA INDEPENDÊNCIA • COELHÃO • HORTO',
  );

  const coelhoGreenMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.56 }));
  const blackMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.65 }));
  const glowingFacadeMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4ADE80',
      emissive: '#16A34A',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const cGreen = new THREE.Color('#16A34A');
  const cBlack = new THREE.Color('#09090B');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#2563EB');

  // 3 lados verticais (northTiers = 0 — fundo Norte aberto pro prédio de vestiários!)
  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 10,
    eastTiers: 9,
    northTiers: 0,
    southTiers: 9,
    baseDistX: 4.7,
    baseDistZ: 5.0,
    riserY: 1.46,
    treadDist: 1.4,
    matEven: coelhoGreenMat,
    matOdd: blackMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.72) return cRival;
      const r = Math.random();
      return r < 0.5 ? cGreen : r < 0.82 ? cBlack : cWhite;
    },
  });

  // Prédio Translúcido Verde dos Vestiários no Fundo Norte (-Z) + Coberturas Oeste e Sul
  const northGlassBlock = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(PITCH.WIDTH + 10, 12.5, 6.5)),
    glowingFacadeMat,
  );
  northGlassBlock.position.set(0, 6.25, -(PITCH.HALF_L + 9.2));

  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(17.5, 0.8, PITCH.LENGTH + 12)),
    blackMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 11.5), 18.8, 2);

  const southRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(PITCH.WIDTH + 22, 0.8, 16.5)),
    blackMat,
  );
  southRoof.position.set(0, 17.5, PITCH.HALF_L + 10.5);
  root.add(northGlassBlock, westRoof, southRoof);

  const facadeGroup = new THREE.Group();
  const westGreenScreen = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(1.5, 18.0, PITCH.LENGTH + 16)),
    glowingFacadeMat,
  );
  westGreenScreen.position.set(-(PITCH.HALF_W + 19.8), 9.0, 2);
  facadeGroup.add(westGreenScreen);
  root.add(facadeGroup);

  const bhCity = buildBeloHorizonteCityscape(bag, 'HORTO');
  root.add(bhCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-78, 42, -132],
    act1EndCam: [-38, 26, -72],
    act1StartLook: [0, 9, 10],
    act1EndLook: [0, 7, 8],
    act2EndCam: [23, 13.0, -14],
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
    skyColorHex: '#081410',
    fogDensity: 0.0029,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      bhCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

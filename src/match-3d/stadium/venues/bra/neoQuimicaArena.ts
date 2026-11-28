import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildSaoPauloCityscape } from '../../cityscapes/bra/saoPauloCityscape';
import { buildInstancedCrowd } from '../../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../../shared/pitchAndGoals';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';
import {
  buildRectCauldronStands,
  createThreeActDroneSampler,
  createVenueBannerTexture,
} from '../../shared/venuePrimitives';
import { CrowdSeatPoint, Stadium3DHandles, VenueBuildParams } from '../../types';

/**
 * NEO QUÍMICA ARENA — ARENA CORINTHIANS (SC Corinthians Paulista)
 * - Templo retangular monumental em mármore/cerâmica branca pura e preto
 * - Laterais Oeste e Leste altíssimas + Setores Norte e Sul abertos e colados ao gol (Gaviões!)
 * - Fachada Leste com o lendário Painel Gigante de LED externo (170m x 20m) + Prédio Oeste espelhado
 */
export function buildNeoQuimicaArenaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.95;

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
      darkGrassHex: '#187035',
      confettiColor: 'rgba(248, 250, 252, 0.8)',
      surroundColorHex: '#111827',
    },
    36.5,
    55.0,
    'NEO QUÍMICA ARENA • AQUI É CORINTHIANS',
  );

  const whiteMarbleMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.38 }));
  const darkSlateMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.65 }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cBlack = new THREE.Color('#09090B');
  const cWhite = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#16A34A');

  buildRectCauldronStands(root, bag, fanPositions, {
    westTiers: 12,
    eastTiers: 11,
    northTiers: 7,
    southTiers: 7,
    baseDistX: 4.9,
    baseDistZ: 5.0,
    riserY: 1.44,
    treadDist: 1.46,
    matEven: whiteMarbleMat,
    matOdd: darkSlateMat,
    glassBarriers: true,
    pickFanColor: (side, x) => {
      if (rivalClub && side === 'S' && x > 14 && Math.random() < 0.75) return cRival;
      // Setor Norte (-Z) super alvinegro compacto
      if (side === 'N') return Math.random() < 0.62 ? cBlack : cWhite;
      return Math.random() < 0.52 ? cWhite : cBlack;
    },
  });

  // Cobertura retangular branca monumental suspensa por treliças sobre o Setor Oeste (-X)
  // (Setor Leste +X fica livre de projeção baixa para manter visão limpa da câmera TV!)
  const westRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(22.5, 1.15, PITCH.LENGTH + 14)),
    whiteMarbleMat,
  );
  westRoof.position.set(-(PITCH.HALF_W + 13.5), 21.8, 0);
  const roofLightStrip = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(0.65, 0.45, PITCH.LENGTH + 8)),
    bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' })),
  );
  roofLightStrip.position.set(-(PITCH.HALF_W + 3.2), 21.1, 0);
  root.add(westRoof, roofLightStrip);

  // Fachada Externa Monumental: Painel Gigante de LED Leste + Prédio Oeste Espelhado!
  const facadeGroup = new THREE.Group();
  const glassWestMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.12, metalness: 0.85 }),
  );
  const ledTex = bag.trackTex(
    createVenueBannerTexture(
      'NEO QUÍMICA ARENA',
      'VAI CORINTHIANS • ITAQUERA',
      '#09090B',
      '#F8FAFC',
      '#FFFFFF',
    ),
  );
  const ledMat = bag.trackMat(new THREE.MeshBasicMaterial({ map: ledTex }));

  // Torres brancas laterais + Megatela de LED Leste (+X externo, em x = +58.5)
  const eastMarbleWall = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(2.4, 21.5, PITCH.LENGTH + 22)),
    whiteMarbleMat,
  );
  eastMarbleWall.position.set(PITCH.HALF_W + 23.2, 10.75, 0);

  const megaLedScreen = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.6, 13.5, 86)), ledMat);
  megaLedScreen.position.set(PITCH.HALF_W + 24.6, 11.5, 0);

  const westGlassBuilding = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(3.2, 21.5, PITCH.LENGTH + 18)),
    glassWestMat,
  );
  westGlassBuilding.position.set(-(PITCH.HALF_W + 24.0), 10.75, 0);

  facadeGroup.add(eastMarbleWall, megaLedScreen, westGlassBuilding);
  root.add(facadeGroup);

  const spCity = buildSaoPauloCityscape(bag, 'NEO_QUIMICA');
  root.add(spCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone parte da Esplanada Leste/Nordeste enquadrando o Painel Gigante de LED e a Estação Itaquera!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [132, 36, -108],
    act1EndCam: [82, 28, -44],
    act1StartLook: [52, 11, 0],
    act1EndLook: [12, 9, 0],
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
    skyColorHex: '#09090D',
    fogDensity: 0.0028,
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

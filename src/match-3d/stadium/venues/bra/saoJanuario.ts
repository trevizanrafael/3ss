import * as THREE from 'three';
import { PITCH } from '../../../physics/pitchConstants';
import { buildRioCityscape } from '../../cityscapes/bra/rioCityscape';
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
 * ESTÁDIO VASCO DA GAMA — SÃO JANUÁRIO ("O Gigante da Colina", 1927)
 * - Arquibancada clássica em ferradura aberta para a Social Histórica (Oeste -X)
 * - Fachada Neocolonial tombada branca e preta com arcos, torreões e Cruzes de Malta vermelhas!
 */
export function buildSaoJanuarioStadium(params: VenueBuildParams): Stadium3DHandles {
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
      stripeCount: 16,
      lightGrassHex: '#23823F',
      darkGrassHex: '#1C6B33',
      confettiColor: 'rgba(248, 250, 252, 0.85)',
      surroundColorHex: '#E2E8F0',
    },
    37.4,
    56.0,
    'SÃO JANUÁRIO • GIGANTE DA COLINA',
  );

  const whiteMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65 }));
  const blackMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 }));
  const crossRedMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#DC2626' }));

  const fanPositions: CrowdSeatPoint[] = [];
  const cWhite = new THREE.Color('#F8FAFC');
  const cBlack = new THREE.Color('#111827');
  const cRed = new THREE.Color('#DC2626');

  // Ferradura Clássica contornando Norte, Leste e Sul (abre no Oeste -X para a Social Neocolonial!)
  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 46.6,
    innerRz: 66.8,
    curvePower: 4.4,
    tiers: 8,
    riserY: 1.36,
    treadDist: 1.52,
    segments: 50,
    skipAngleFn: (ang) => ang < -0.9 && ang > -2.24,
    stepMatEven: whiteMat,
    stepMatOdd: blackMat,
    pickFanColor: () => {
      const r = Math.random();
      return r < 0.5 ? cBlack : r < 0.92 ? cWhite : cRed;
    },
  });

  // Tribuna Social Reta Histórica no Oeste (-X) alinhada com as pontas da ferradura!
  const westStartX = PITCH.HALF_W + 11.6;
  for (let t = 0; t < 6; t++) {
    const y = 2.2 + t * 1.35;
    const x = -(westStartX + t * 1.45);
    const step = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(1.6, 1.35, 86)),
      t % 2 === 0 ? whiteMat : blackMat,
    );
    step.position.set(x, y - 0.3, 0);
    root.add(step);
    for (let z = -40; z <= 40; z += 2.1) {
      fanPositions.push({
        x: x + 0.15,
        baseY: y + 0.48,
        z,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.6 ? cWhite : cBlack,
      });
    }
  }

  const socialRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(13.5, 0.7, 88)),
    whiteMat,
  );
  socialRoof.position.set(-(westStartX + 4.4), 13.6, 0);
  root.add(socialRoof);

  // FACHADA NEOCOLONIAL TOMBADA NA AV. ROBERTO DINAMITE (Oeste -X) — protagonista do Drone!
  const facadeGroup = new THREE.Group();
  const fX = -(westStartX + 12.1);
  const palaceWall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.4, 14.5, 90)), whiteMat);
  palaceWall.position.set(fX, 7.25, 0);
  const centralPediment = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(3.2, 18.5, 24)), whiteMat);
  centralPediment.position.set(fX - 0.7, 9.25, 0);
  const blackTrim = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(3.4, 1.4, 90.5)), blackMat);
  blackTrim.position.set(fX - 0.1, 13.8, 0);
  facadeGroup.add(palaceWall, centralPediment, blackTrim);

  // Arcos escuros neocoloniais + Cruz de Malta vermelha central
  const archGeo = bag.trackGeo(new THREE.BoxGeometry(0.5, 5.2, 2.8));
  for (let az = -39; az <= 39; az += 6) {
    const arch = new THREE.Mesh(archGeo, blackMat);
    arch.position.set(fX - 1.3, 3.2, az);
    facadeGroup.add(arch);
  }
  const crossV = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.5, 4.4, 1.3)), crossRedMat);
  crossV.position.set(fX - 2.45, 14.2, 0);
  const crossH = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.5, 1.3, 4.4)), crossRedMat);
  crossH.position.set(fX - 2.45, 14.2, 0);
  facadeGroup.add(crossV, crossH);

  const bannerTex = bag.trackTex(
    createVenueBannerTexture('CLUB DE REGATAS VASCO DA GAMA', 'ESTÁDIO SÃO JANUÁRIO • 1927', '#111827', '#DC2626', '#F8FAFC'),
  );
  const facadeSign = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(42, 4.8)),
    bag.trackMat(new THREE.MeshBasicMaterial({ map: bannerTex })),
  );
  facadeSign.position.set(fX - 2.4, 9.2, 0);
  facadeSign.rotation.y = -Math.PI / 2;
  facadeGroup.add(facadeSign);
  root.add(facadeGroup);

  buildClassicFloodlights(
    root,
    bag,
    [
      [56, -74],
      [56, 74],
      [-58, -74],
      [-58, 74],
    ],
    28,
    '#E2E8F0',
  );

  const rioCity = buildRioCityscape(bag, 'SAO_JANUARIO');
  root.add(rioCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone encara de frente a Fachada Neocolonial de São Januário na Av. Roberto Dinamite com o Rio ao fundo!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-138, 44, -76],
    act1EndCam: [-86, 25, -24],
    act1StartLook: [-34, 10, 28],
    act1EndLook: [-22, 8, 0],
    act2EndCam: [22, 13, -15],
    act2EndLook: [-8, 2, 0],
  });

  return {
    root,
    ballMesh: pitchHandles.ballMesh,
    targetRingLeft: pitchHandles.targetRingLeft,
    targetRingRight: pitchHandles.targetRingRight,
    archPreset: 'ICONIC_CUSTOM',
    atmosphereIntensity01: intensity01,
    introDurationSec: 6.4,
    skyColorHex: '#0A1628',
    fogDensity: 0.0031,
    sampleIntroCamera,
    setExteriorVisible: (v) => {
      rioCity.visible = v;
      facadeGroup.visible = v;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

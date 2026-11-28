import * as THREE from 'three';
import { buildRioCityscape } from '../../cityscapes/bra/rioCityscape';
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
 * ESTÁDIO JORNALISTA MÁRIO FILHO — MARACANÃ (Flamengo, Fluminense & Finais)
 * - Tigela elíptica contínua de 60 segmentos em 2 grandes anéis com cadeiras no mosaico celeste/azul/branco
 * - Casca externa histórica tombada (cilindro elíptico sólido cinza-azulado + 60 costelas de concreto + Rampa do Bellini)
 * - Cobertura branca tensionada em membrana PTFE com cabos radiais tensores e anel de iluminação contínua!
 */
export function buildMaracanaStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const intensity01 = 0.96;

  const isFlu = club.id.includes('fluminense');
  const isFla = club.id.includes('flamengo');

  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 18,
      lightGrassHex: '#228B44',
      darkGrassHex: '#1B7337',
      confettiColor: 'rgba(248, 250, 252, 0.75)',
      surroundColorHex: '#162436',
    },
    37.6,
    56.4,
    isFlu
      ? 'MARACANÃ • VENCE O FLUMINENSE'
      : isFla
        ? 'MARACANÃ • NAÇÃO RUBRO-NEGRA'
        : 'ESTÁDIO DO MARACANÃ • RIO DE JANEIRO',
  );

  // Cadeiras clássicas do Novo Maracanã (mosaico em azul-celeste, azul-marinho e branco)
  const maracanaSkySeat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.62 }),
  );
  const maracanaDeepBlueSeat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.66 }),
  );
  const whiteMembraneMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.3, metalness: 0.08 }),
  );

  const fanPositions: CrowdSeatPoint[] = [];
  const c1 = new THREE.Color(isFlu ? '#7F1D1D' : isFla ? '#DC2626' : club.primaryColor || '#FACC15');
  const c2 = new THREE.Color(isFlu ? '#15803D' : isFla ? '#111827' : club.secondaryColor || '#1D4ED8');
  const c3 = new THREE.Color('#F8FAFC');
  const cRival = new THREE.Color(rivalClub?.primaryColor || '#FACC15');

  buildOvalBowlStands(root, bag, fanPositions, {
    innerRx: 40.4,
    innerRz: 57.8,
    tiers: 12,
    riserY: 1.32,
    treadDist: 1.58,
    ringBreakAfterTier: 5,
    ringBreakGapY: 2.0,
    segments: 60,
    stepMatEven: maracanaSkySeat,
    stepMatOdd: maracanaDeepBlueSeat,
    ribbonColorHex: isFlu ? '#16A34A' : isFla ? '#DC2626' : '#38BDF8',
    pickFanColor: (ang) => {
      // No Maracanã em clássicos, o Setor Sul (+Z, |ang| < 0.62) recebe a torcida visitante/dividida!
      if (rivalClub && Math.abs(ang) < 0.58 && Math.random() < 0.76) return cRival;
      const r = Math.random();
      return r < 0.46 ? c1 : r < 0.84 ? c2 : c3;
    },
  });

  // Cobertura Branca Tensionada do Maracanã com Cabos Radiais!
  const outerRx = 40.4 + 12 * 1.58 + 1.4;
  const outerRz = 57.8 + 12 * 1.58 + 1.4;
  buildOvalRingRoof(root, bag, {
    outerRx,
    outerRz,
    canopyDepth: 16.8,
    heightY: 20.6,
    roofMat: whiteMembraneMat,
    segments: 60,
    withRadialCables: true,
  });

  // Fachada Externa Tombada Sólida: Cilindro elíptico azul-acinzentado + 60 Costelas + Rampa Monumental do Bellini!
  const facadeGroup = new THREE.Group();
  const shellWallMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.72 }),
  );
  const ribMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.62 }),
  );

  // Parede curva externa fechando todo o corpo do Maracanã
  const shellCylinder = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(outerRz + 0.4, outerRz - 1.8, 20.2, 60, 1, true)),
    shellWallMat,
  );
  shellCylinder.scale.set((outerRx + 0.4) / (outerRz + 0.4), 1, 1);
  shellCylinder.position.y = 10.1;
  facadeGroup.add(shellCylinder);

  const ribGeo = bag.trackGeo(new THREE.BoxGeometry(0.95, 20.4, 2.2));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const tx = Math.cos(a) * outerRx;
    const tz = -Math.sin(a) * outerRz;
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.set(Math.sin(a) * (outerRx + 0.8), 10.2, Math.cos(a) * (outerRz + 0.8));
    rib.rotation.y = Math.atan2(-tz, tx);
    facadeGroup.add(rib);
  }

  // Rampa Monumental do Bellini (Acesso Leste/Norte clássico do Maracanã)
  const ramp = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(14, 1.2, 42)), ribMat);
  ramp.position.set(-48, 5.2, -74);
  ramp.rotation.x = 0.22;
  ramp.rotation.y = 0.45;
  facadeGroup.add(ramp);

  root.add(facadeGroup);

  const rioCity = buildRioCityscape(bag, 'MARACANA');
  root.add(rioCity);
  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  // Drone vem do Norte sobre o Maracanãzinho olhando o Maracanã inteiro com o Cristo Redentor ao fundo Sul!
  const sampleIntroCamera = createThreeActDroneSampler({
    act1StartCam: [-105, 62, -155],
    act1EndCam: [-58, 34, -85],
    act1StartLook: [0, 18, 95],
    act1EndLook: [0, 8, 12],
    act2EndCam: [24, 14, -18],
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
    skyColorHex: '#081226',
    fogDensity: 0.0028,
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

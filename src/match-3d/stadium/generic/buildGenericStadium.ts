import * as THREE from 'three';
import { ClubData } from '../../../data/clubs/types';
import { CompetitionTheme } from '../../../data/world/competitionThemes';
import { PITCH } from '../../physics/pitchConstants';
import { buildInstancedCrowd } from '../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../shared/pitchAndGoals';
import { StadiumResourceBag } from '../shared/stadiumDisposer';
import {
  CrowdSeatPoint,
  Stadium3DHandles,
  StadiumArchPreset,
  StadiumAtmosphereContext,
  VenueBuildParams,
} from '../types';

export function resolveGenericArchitecture(
  club: ClubData,
  theme: CompetitionTheme,
  ctx?: StadiumAtmosphereContext,
): { preset: Exclude<StadiumArchPreset, 'ICONIC_CUSTOM'>; intensity01: number; isBigFinal: boolean } {
  const id = ctx?.competitionId ?? theme.id;
  const stageUpper = (ctx?.stageLabel ?? '').toUpperCase();
  const isFinal =
    stageUpper.includes('FINAL') &&
    !stageUpper.includes('SEMI') &&
    !stageUpper.includes('QUARTA') &&
    !stageUpper.includes('OITAVA');
  const isKnockout =
    isFinal ||
    stageUpper.includes('SEMI') ||
    stageUpper.includes('QUARTA') ||
    stageUpper.includes('OITAVA') ||
    stageUpper.includes('MATA');

  if (
    id === 'WORLD_CUP' ||
    (isFinal &&
      (id === 'LIBERTADORES' ||
        id === 'CHAMPIONS_LEAGUE' ||
        id === 'COPA_AMERICA' ||
        id === 'EURO_CUP' ||
        id === 'SUL_AMERICANA' ||
        id === 'EUROPA_LEAGUE'))
  ) {
    return { preset: 'MONUMENTAL_FINAL', intensity01: 1.0, isBigFinal: true };
  }

  const isSecondDiv =
    id === 'BRA_2' ||
    id === 'ARG_2' ||
    id === 'ENG_2' ||
    id === 'ESP_2' ||
    id === 'ITA_2' ||
    id === 'GER_2' ||
    id === 'FRA_2' ||
    id === 'POR_2';

  if (isSecondDiv && club.squadAvgOvr < 74) {
    return { preset: 'COMPACT_LOWER', intensity01: ctx?.isRivalry ? 0.55 : 0.34, isBigFinal: false };
  }

  const isSouthAmerica =
    id === 'BRA_1' ||
    id === 'ARG_1' ||
    id === 'LIBERTADORES' ||
    id === 'SUL_AMERICANA' ||
    id === 'CONMEBOL_POOL' ||
    id === 'COPA_AMERICA' ||
    id === 'WCQ_CONMEBOL';

  if (isSouthAmerica) {
    const intensity =
      id === 'LIBERTADORES' ? (isKnockout ? 0.96 : 0.88) : ctx?.isRivalry ? 0.86 : 0.68;
    return { preset: 'CALDEIRAO_SULAMERICANO', intensity01: intensity, isBigFinal: isFinal };
  }

  const intensity =
    id === 'CHAMPIONS_LEAGUE' || id === 'EURO_CUP'
      ? isKnockout
        ? 0.95
        : 0.86
      : ctx?.isRivalry
        ? 0.82
        : 0.65;
  return { preset: 'EUROPEAN_ARENA_ROOF', intensity01: intensity, isBigFinal: isFinal };
}

export function buildGenericStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle, atmosphereCtx } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();
  const { preset, intensity01, isBigFinal } = resolveGenericArchitecture(
    club,
    theme,
    atmosphereCtx,
  );

  const pitchHandles = attachPitchGoalsAndAdboards(root, bag, club, theme, rivalClub, derbyTitle, {
    stripeCount: preset === 'COMPACT_LOWER' ? 14 : 18,
    lightGrassHex:
      preset === 'COMPACT_LOWER' ? '#257A42' : preset === 'MONUMENTAL_FINAL' ? '#218842' : '#23823F',
    darkGrassHex:
      preset === 'COMPACT_LOWER' ? '#1E6837' : preset === 'MONUMENTAL_FINAL' ? '#1A7136' : '#1D6F35',
    confettiColor:
      preset === 'MONUMENTAL_FINAL'
        ? 'rgba(254, 240, 138, 0.78)'
        : preset === 'CALDEIRAO_SULAMERICANO'
          ? 'rgba(248, 250, 252, 0.78)'
          : null,
    surroundColorHex:
      preset === 'MONUMENTAL_FINAL'
        ? '#161124'
        : preset === 'CALDEIRAO_SULAMERICANO'
          ? '#0E161E'
          : preset === 'COMPACT_LOWER'
            ? '#1A202C'
            : '#111622',
  });

  const standMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color:
        preset === 'COMPACT_LOWER'
          ? '#263040'
          : preset === 'MONUMENTAL_FINAL'
            ? '#18142C'
            : '#162033',
      roughness: 0.75,
    }),
  );
  const roofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: preset === 'MONUMENTAL_FINAL' ? '#1E1B38' : '#0E1726',
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  const accentStripMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: theme.accentPrimary }));

  const fanPositions: CrowdSeatPoint[] = [];
  const colPrimary = new THREE.Color(club.primaryColor || '#E11D48');
  const colSecondary = new THREE.Color(club.secondaryColor || '#F8FAFC');
  const colRivalPrimary = new THREE.Color(rivalClub?.primaryColor || colPrimary);
  const colRivalSecondary = new THREE.Color(rivalClub?.secondaryColor || colSecondary);
  const colNeutral = new THREE.Color('#1E293B');

  const tierCount =
    preset === 'COMPACT_LOWER'
      ? 4
      : preset === 'CALDEIRAO_SULAMERICANO'
        ? 9
        : preset === 'EUROPEAN_ARENA_ROOF'
          ? 8
          : 11;
  const stepRiseY =
    preset === 'CALDEIRAO_SULAMERICANO' ? 1.42 : preset === 'MONUMENTAL_FINAL' ? 1.38 : 1.24;
  const stepRunDist = preset === 'CALDEIRAO_SULAMERICANO' ? 1.48 : 1.72;
  const baseStandDist =
    preset === 'CALDEIRAO_SULAMERICANO' ? 5.6 : preset === 'COMPACT_LOWER' ? 7.2 : 6.2;
  const fanStepX = preset === 'COMPACT_LOWER' ? 2.65 : 1.95;
  const fanStepZ = preset === 'COMPACT_LOWER' ? 2.85 : 2.15;
  const nsWidth = preset === 'COMPACT_LOWER' ? PITCH.WIDTH - 4 : PITCH.WIDTH + 22;
  const ewLength = preset === 'COMPACT_LOWER' ? PITCH.LENGTH - 6 : PITCH.LENGTH + 18;

  for (let tier = 0; tier < tierCount; tier++) {
    const upperDeckGapY =
      (preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') && tier >= 5 ? 1.8 : 0;
    const y = 1.15 + tier * stepRiseY + upperDeckGapY;
    const offset = baseStandDist + tier * stepRunDist;

    const nsStepGeo = bag.trackGeo(new THREE.BoxGeometry(nsWidth, 1.32, 1.85));
    const ewStepGeo = bag.trackGeo(new THREE.BoxGeometry(1.85, 1.32, ewLength));

    const nsStep = new THREE.Mesh(nsStepGeo, standMat);
    nsStep.position.set(0, y - 0.4, -(PITCH.HALF_L + offset));
    root.add(nsStep);
    const sStep = nsStep.clone();
    sStep.position.z = PITCH.HALF_L + offset;
    root.add(sStep);

    const ewStep = new THREE.Mesh(ewStepGeo, standMat);
    ewStep.position.set(-(PITCH.HALF_W + offset), y - 0.4, 0);
    root.add(ewStep);
    const eStep = ewStep.clone();
    eStep.position.x = PITCH.HALF_W + offset;
    root.add(eStep);

    if ((preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') && tier === 5) {
      const rNS = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(nsWidth, 0.55, 0.25)), accentStripMat);
      rNS.position.set(0, y - 1.1, -(PITCH.HALF_L + offset - 0.9));
      const rS = rNS.clone();
      rS.position.z = PITCH.HALF_L + offset - 0.9;
      const rEW = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.25, 0.55, ewLength)), accentStripMat);
      rEW.position.set(-(PITCH.HALF_W + offset - 0.9), y - 1.1, 0);
      const rE = rEW.clone();
      rE.position.x = PITCH.HALF_W + offset - 0.9;
      root.add(rNS, rS, rEW, rE);
    }

    for (let x = -PITCH.HALF_W; x <= PITCH.HALF_W; x += fanStepX) {
      for (const zSign of [-1, 1]) {
        const isAway = isBigFinal ? zSign === -1 : Boolean(rivalClub) && zSign === -1 && x > 8;
        const roll = Math.random();
        const col = isAway
          ? roll < 0.58 ? colRivalPrimary : roll < 0.86 ? colRivalSecondary : colNeutral
          : roll < 0.58 ? colPrimary : roll < 0.86 ? colSecondary : colNeutral;
        fanPositions.push({
          x: x + (Math.random() - 0.5) * 0.45,
          baseY: y + 0.45,
          z: zSign * (PITCH.HALF_L + offset),
          phase: Math.random() * Math.PI * 2,
          color: col,
        });
      }
    }

    for (let z = -(PITCH.HALF_L - 4); z <= PITCH.HALF_L - 4; z += fanStepZ) {
      for (const xSign of [-1, 1]) {
        const isAwayHalf = isBigFinal && z < 0;
        const roll = Math.random();
        const col = isAwayHalf
          ? roll < 0.56 ? colRivalPrimary : roll < 0.85 ? colRivalSecondary : colNeutral
          : roll < 0.56 ? colPrimary : roll < 0.85 ? colSecondary : colNeutral;
        fanPositions.push({
          x: xSign * (PITCH.HALF_W + offset),
          baseY: y + 0.45,
          z: z + (Math.random() - 0.5) * 0.45,
          phase: Math.random() * Math.PI * 2,
          color: col,
        });
      }
    }
  }

  const crowd = buildInstancedCrowd(root, bag, fanPositions);
  const flareMeshes: THREE.Mesh[] = [];
  const ribbonMeshes: THREE.Mesh[] = [];

  if (preset === 'COMPACT_LOWER') {
    const fenceMat = bag.trackMat(
      new THREE.MeshBasicMaterial({ color: '#94A3B8', wireframe: true, transparent: true, opacity: 0.25 }),
    );
    const fenceGeo = bag.trackGeo(new THREE.PlaneGeometry(PITCH.WIDTH - 4, 3.2, 26, 4));
    for (const sz of [-1, 1]) {
      const fence = new THREE.Mesh(fenceGeo, fenceMat);
      fence.position.set(0, 1.6, sz * (PITCH.HALF_L + 5.6));
      root.add(fence);
    }
  }

  if (preset === 'CALDEIRAO_SULAMERICANO') {
    const ribbonGeo = bag.trackGeo(new THREE.PlaneGeometry(2.1, 14.5));
    const rMat1 = bag.trackMat(
      new THREE.MeshBasicMaterial({ color: club.primaryColor || '#E11D48', side: THREE.DoubleSide, transparent: true, opacity: 0.88 }),
    );
    const rMat2 = bag.trackMat(
      new THREE.MeshBasicMaterial({ color: club.secondaryColor || '#F8FAFC', side: THREE.DoubleSide, transparent: true, opacity: 0.88 }),
    );
    for (const [rx, idx] of [[-18, 0], [-6, 1], [6, 0], [18, 1]] as const) {
      const rib = new THREE.Mesh(ribbonGeo, idx % 2 === 0 ? rMat1 : rMat2);
      rib.position.set(rx, 7.6, PITCH.HALF_L + 12.2);
      rib.rotation.x = 0.72;
      root.add(rib);
      ribbonMeshes.push(rib);
    }

    if (intensity01 >= 0.84) {
      const flareGeo = bag.trackGeo(new THREE.SphereGeometry(1.35, 12, 12));
      const flareMat = bag.trackMat(
        new THREE.MeshBasicMaterial({
          color: theme.id === 'LIBERTADORES' ? '#F59E0B' : club.primaryColor || '#EF4444',
          transparent: true,
          opacity: 0.42,
        }),
      );
      for (const fx of [-20, -4, 14]) {
        const fl = new THREE.Mesh(flareGeo, flareMat);
        fl.position.set(fx, 6.2, PITCH.HALF_L + 10.5);
        root.add(fl);
        flareMeshes.push(fl);
      }
    }
  }

  if (preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') {
    const topY = 1.15 + tierCount * stepRiseY + 3.2;
    const outerOffset = baseStandDist + tierCount * stepRunDist;
    const canopyDepth = 13.5;
    const nsRoofGeo = bag.trackGeo(new THREE.BoxGeometry(nsWidth + 14, 0.75, canopyDepth));
    const ewRoofGeo = bag.trackGeo(new THREE.BoxGeometry(canopyDepth, 0.75, ewLength + 14));
    const ledStripNSGeo = bag.trackGeo(new THREE.BoxGeometry(nsWidth - 4, 0.35, 0.45));
    const ledStripEWGeo = bag.trackGeo(new THREE.BoxGeometry(0.45, 0.35, ewLength - 4));
    const roofLightMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' }));

    for (const sz of [-1, 1]) {
      const roof = new THREE.Mesh(nsRoofGeo, roofMat);
      roof.position.set(0, topY, sz * (PITCH.HALF_L + outerOffset - canopyDepth * 0.42));
      const lightStrip = new THREE.Mesh(ledStripNSGeo, roofLightMat);
      lightStrip.position.set(0, topY - 0.45, sz * (PITCH.HALF_L + outerOffset - canopyDepth * 0.85));
      root.add(roof, lightStrip);
    }
    for (const sx of [-1]) {
      const roof = new THREE.Mesh(ewRoofGeo, roofMat);
      roof.position.set(sx * (PITCH.HALF_W + outerOffset - canopyDepth * 0.42), topY, 0);
      const lightStrip = new THREE.Mesh(ledStripEWGeo, roofLightMat);
      lightStrip.position.set(sx * (PITCH.HALF_W + outerOffset - canopyDepth * 0.85), topY - 0.45, 0);
      root.add(roof, lightStrip);
    }
  } else {
    const towerPoleMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 }));
    const lampGlowMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' }));
    const towerH = preset === 'COMPACT_LOWER' ? 22 : 30;
    const towerX = PITCH.HALF_W + 13;
    const towerZ = PITCH.HALF_L + 13;
    const poleGeo = bag.trackGeo(new THREE.BoxGeometry(1.15, towerH, 1.15));
    const panelGeo = bag.trackGeo(new THREE.BoxGeometry(5.2, 3.0, 0.7));

    for (const [tx, tz] of [[-towerX, -towerZ], [towerX, -towerZ], [-towerX, towerZ], [towerX, towerZ]] as const) {
      const pole = new THREE.Mesh(poleGeo, towerPoleMat);
      pole.position.set(tx, towerH / 2, tz);
      const panel = new THREE.Mesh(panelGeo, lampGlowMat);
      panel.position.set(tx, towerH + 0.3, tz);
      panel.lookAt(0, 0, 0);
      root.add(pole, panel);
    }
  }

  if (preset === 'MONUMENTAL_FINAL') {
    const plinthMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.3 }));
    const goldMat = bag.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FACC15',
        roughness: 0.18,
        metalness: 0.85,
        emissive: '#713F12',
        emissiveIntensity: 0.35,
      }),
    );
    const plinth = new THREE.Mesh(bag.trackGeo(new THREE.CylinderGeometry(0.65, 0.75, 1.05, 16)), plinthMat);
    plinth.position.set(PITCH.HALF_W + 2.2, 0.52, 0);
    const stem = new THREE.Mesh(bag.trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 0.62, 14)), goldMat);
    stem.position.set(PITCH.HALF_W + 2.2, 1.35, 0);
    const globe = new THREE.Mesh(bag.trackGeo(new THREE.SphereGeometry(0.34, 16, 16)), goldMat);
    globe.position.set(PITCH.HALF_W + 2.2, 1.78, 0);
    root.add(plinth, stem, globe);
  }

  return {
    root,
    ballMesh: pitchHandles.ballMesh,
    targetRingLeft: pitchHandles.targetRingLeft,
    targetRingRight: pitchHandles.targetRingRight,
    archPreset: preset,
    atmosphereIntensity01: intensity01,
    introDurationSec: 4.6,
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      flareMeshes.forEach((fl, i) => fl.scale.setScalar(1 + Math.sin(timeSec * 6.5 + i * 2.1) * 0.28));
      if (cameraPos) {
        ribbonMeshes.forEach((rb) => {
          rb.visible = rb.position.distanceTo(cameraPos) > 14.0;
        });
      }
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

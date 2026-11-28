import * as THREE from 'three';
import { ClubData } from '../../data/clubs/types';
import { AnyCompetitionId, CompetitionTheme } from '../../data/world/competitionThemes';
import { PITCH } from '../physics/pitchConstants';

export type StadiumArchPreset =
  | 'COMPACT_LOWER'
  | 'CALDEIRAO_SULAMERICANO'
  | 'EUROPEAN_ARENA_ROOF'
  | 'MONUMENTAL_FINAL';

export interface StadiumAtmosphereContext {
  competitionId?: AnyCompetitionId;
  stageLabel?: string;
  isRivalry?: boolean;
}

export interface Stadium3DHandles {
  root: THREE.Group;
  ballMesh: THREE.Mesh;
  targetRingLeft: THREE.Mesh;
  targetRingRight: THREE.Mesh;
  archPreset: StadiumArchPreset;
  atmosphereIntensity01: number;
  updateDynamicElements: (
    timeSec: number,
    netRipple: number,
    netHitPoint: THREE.Vector3,
    celebrating: boolean,
    showCornerTargets: boolean,
    cameraPos?: THREE.Vector3,
  ) => void;
  dispose: () => void;
}

export function resolveStadiumArchitecture(
  club: ClubData,
  theme: CompetitionTheme,
  ctx?: StadiumAtmosphereContext,
): { preset: StadiumArchPreset; intensity01: number; isBigFinal: boolean } {
  const id = ctx?.competitionId ?? theme.id;
  const stageUpper = (ctx?.stageLabel ?? '').toUpperCase();
  const isFinal = stageUpper.includes('FINAL') && !stageUpper.includes('SEMI') && !stageUpper.includes('QUARTA') && !stageUpper.includes('OITAVA');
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
    return {
      preset: 'COMPACT_LOWER',
      intensity01: ctx?.isRivalry ? 0.55 : 0.34,
      isBigFinal: false,
    };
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
      id === 'LIBERTADORES'
        ? isKnockout
          ? 0.96
          : 0.88
        : ctx?.isRivalry
          ? 0.86
          : 0.68;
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

function createStripedPitchTexture(preset: StadiumArchPreset): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 2048;
  const ctx = cv.getContext('2d')!;

  const stripes = preset === 'COMPACT_LOWER' ? 14 : 18;
  const bandH = cv.height / stripes;
  const cLight =
    preset === 'COMPACT_LOWER'
      ? '#257A42'
      : preset === 'MONUMENTAL_FINAL'
        ? '#218842'
        : '#23823F';
  const cDark =
    preset === 'COMPACT_LOWER'
      ? '#1E6837'
      : preset === 'MONUMENTAL_FINAL'
        ? '#1A7136'
        : '#1D6F35';

  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? cLight : cDark;
    ctx.fillRect(0, i * bandH, cv.width, bandH + 1);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 4500; i++) {
    ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 3);
  }

  const totalW = PITCH.WIDTH + 10;
  const totalL = PITCH.LENGTH + 10;
  const mx = (xMeters: number) => ((xMeters + totalW / 2) / totalW) * cv.width;
  const mz = (zMeters: number) => ((zMeters + totalL / 2) / totalL) * cv.height;

  // Papel picado branco nas bordas externas nos Caldeirões Sul-Americanos e Finais!
  if (preset === 'CALDEIRAO_SULAMERICANO' || preset === 'MONUMENTAL_FINAL') {
    ctx.fillStyle = preset === 'MONUMENTAL_FINAL' ? 'rgba(254, 240, 138, 0.78)' : 'rgba(248, 250, 252, 0.78)';
    for (let i = 0; i < 650; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const onEnd = Math.random() < 0.55;
      const wx = onEnd
        ? (Math.random() - 0.5) * PITCH.WIDTH
        : side * (PITCH.HALF_W + 0.5 + Math.random() * 2.8);
      const wz = onEnd
        ? side * (PITCH.HALF_L + 0.5 + Math.random() * 2.8)
        : (Math.random() - 0.5) * PITCH.LENGTH;
      ctx.fillRect(mx(wx), mz(wz), 3, 3);
    }
  }

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 4.5;

  const x0 = mx(-PITCH.HALF_W);
  const x1 = mx(PITCH.HALF_W);
  const z0 = mz(-PITCH.HALF_L);
  const z1 = mz(PITCH.HALF_L);
  ctx.strokeRect(x0, z0, x1 - x0, z1 - z0);

  const zMid = mz(0);
  ctx.beginPath();
  ctx.moveTo(x0, zMid);
  ctx.lineTo(x1, zMid);
  ctx.stroke();

  const centerR = 9.15;
  ctx.beginPath();
  for (let s = 0; s <= 64; s++) {
    const ang = (s / 64) * Math.PI * 2;
    const px = mx(Math.cos(ang) * centerR);
    const pz = mz(Math.sin(ang) * centerR);
    if (s === 0) ctx.moveTo(px, pz);
    else ctx.lineTo(px, pz);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(mx(0), zMid, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const penSpotDist = PITCH.PENALTY_SPOT_DIST;
  const dSpotToBoxLine = PITCH.PENALTY_BOX_D - penSpotDist;
  const arcRadiusMeters = 9.15;
  const halfArcAngle = Math.acos(dSpotToBoxLine / arcRadiusMeters);

  for (const dir of [-1, 1]) {
    const zGoal = dir * PITCH.HALF_L;
    const zBox = dir * (PITCH.HALF_L - PITCH.PENALTY_BOX_D);
    const zSix = dir * (PITCH.HALF_L - PITCH.SIX_YARD_D);
    const zPen = dir * (PITCH.HALF_L - penSpotDist);

    const bx0 = mx(-PITCH.PENALTY_BOX_W / 2);
    const bx1 = mx(PITCH.PENALTY_BOX_W / 2);
    ctx.strokeRect(bx0, Math.min(mz(zGoal), mz(zBox)), bx1 - bx0, Math.abs(mz(zBox) - mz(zGoal)));

    const sx0 = mx(-PITCH.SIX_YARD_W / 2);
    const sx1 = mx(PITCH.SIX_YARD_W / 2);
    ctx.strokeRect(sx0, Math.min(mz(zGoal), mz(zSix)), sx1 - sx0, Math.abs(mz(zSix) - mz(zGoal)));

    ctx.beginPath();
    ctx.arc(mx(0), mz(zPen), 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    const steps = 40;
    for (let s = 0; s <= steps; s++) {
      const a = -halfArcAngle + (s / steps) * (halfArcAngle * 2);
      const wx = Math.sin(a) * arcRadiusMeters;
      const wz = zPen - dir * Math.cos(a) * arcRadiusMeters;
      if (s === 0) ctx.moveTo(mx(wx), mz(wz));
      else ctx.lineTo(mx(wx), mz(wz));
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createMatchBallTexture(accentColor: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#111827';
  for (const [cx, cy, r] of [
    [64, 64, 28],
    [192, 64, 28],
    [128, 128, 30],
    [64, 192, 28],
    [192, 192, 28],
  ] as const) {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const ang = (k * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdboardTexture(
  club: ClubData,
  theme: CompetitionTheme,
  rivalClub?: ClubData,
  derbyTitle?: string,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = theme.bannerBg || '#0D1017';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = theme.accentPrimary;
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillStyle = theme.accentSecondary;
  ctx.fillRect(0, 118, 1024, 10);

  ctx.font = '900 40px "Barlow Condensed", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.accentPrimary;
  ctx.fillText(`★ ${theme.shortLabel}`, 28, 66);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(derbyTitle ? derbyTitle.slice(0, 26).toUpperCase() : club.name.toUpperCase(), 470, 66);
  ctx.fillStyle = theme.accentSecondary;
  const matchupText = rivalClub
    ? `${club.shortName} × ${rivalClub.shortName}`
    : club.shortName;
  ctx.fillText(matchupText, 855, 66);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function buildGoalWithDeformableNet(zSign: -1 | 1): {
  group: THREE.Group;
  backNetGeo: THREE.PlaneGeometry;
  basePositions: Float32Array;
} {
  const group = new THREE.Group();
  const gz = zSign * PITCH.HALF_L;
  const hw = PITCH.GOAL_HALF_W;
  const gh = PITCH.GOAL_HEIGHT;
  const depth = PITCH.GOAL_DEPTH;
  const pr = PITCH.POST_RADIUS;

  const postMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.25,
    metalness: 0.35,
  });
  const supportMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });

  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, gh, 16), postMat);
    post.position.set(sx * hw, gh / 2, gz);
    group.add(post);

    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, gh, 10), supportMat);
    backBar.position.set(sx * hw, gh / 2, gz + zSign * depth);
    group.add(backBar);
  }

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, hw * 2 + pr * 2, 16), postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, gh, gz);
  group.add(crossbar);

  const netMat = new THREE.MeshBasicMaterial({
    color: '#E2E8F0',
    wireframe: true,
    transparent: true,
    opacity: 0.48,
  });

  const backNetGeo = new THREE.PlaneGeometry(hw * 2, gh, 18, 10);
  const backNet = new THREE.Mesh(backNetGeo, netMat);
  backNet.position.set(0, gh / 2, gz + zSign * depth);
  group.add(backNet);

  const sideNetGeo = new THREE.PlaneGeometry(depth, gh, 8, 8);
  for (const sx of [-1, 1]) {
    const sideNet = new THREE.Mesh(sideNetGeo, netMat);
    sideNet.rotation.y = Math.PI / 2;
    sideNet.position.set(sx * hw, gh / 2, gz + (zSign * depth) / 2);
    group.add(sideNet);
  }

  const topNetGeo = new THREE.PlaneGeometry(hw * 2, depth, 14, 6);
  const topNet = new THREE.Mesh(topNetGeo, netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(0, gh, gz + (zSign * depth) / 2);
  group.add(topNet);

  const basePositions = new Float32Array(backNetGeo.attributes.position.array);
  return { group, backNetGeo, basePositions };
}

export function buildStadium3D(
  club: ClubData,
  theme: CompetitionTheme,
  rivalClub?: ClubData,
  derbyTitle?: string,
  atmosphereCtx?: StadiumAtmosphereContext,
): Stadium3DHandles {
  const root = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const { preset, intensity01, isBigFinal } = resolveStadiumArchitecture(
    club,
    theme,
    atmosphereCtx,
  );

  // 1. Gramado Oficial 105m × 68m + Papel Picado em Caldeirões/Finais
  const pitchTex = createStripedPitchTexture(preset);
  textures.push(pitchTex);
  const pitchGeo = new THREE.PlaneGeometry(PITCH.WIDTH + 10, PITCH.LENGTH + 10);
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.88 });
  geometries.push(pitchGeo);
  materials.push(pitchMat);

  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.receiveShadow = true;
  root.add(pitchMesh);

  const surroundColor =
    preset === 'MONUMENTAL_FINAL'
      ? '#161124'
      : preset === 'CALDEIRAO_SULAMERICANO'
        ? '#0E161E'
        : preset === 'COMPACT_LOWER'
          ? '#1A202C'
          : '#111622';
  const surroundGeo = new THREE.PlaneGeometry(PITCH.WIDTH + 110, PITCH.LENGTH + 110);
  const surroundMat = new THREE.MeshStandardMaterial({ color: surroundColor, roughness: 0.92 });
  geometries.push(surroundGeo);
  materials.push(surroundMat);
  const surround = new THREE.Mesh(surroundGeo, surroundMat);
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = -0.02;
  root.add(surround);

  // Bandeirinhas de Escanteio
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const flagClothMat = new THREE.MeshBasicMaterial({
    color: theme.accentPrimary,
    side: THREE.DoubleSide,
  });
  materials.push(flagPoleMat, flagClothMat);
  const cornerPoleGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8);
  const cornerClothGeo = new THREE.PlaneGeometry(0.42, 0.3);
  geometries.push(cornerPoleGeo, cornerClothGeo);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(cornerPoleGeo, flagPoleMat);
      pole.position.set(sx * PITCH.HALF_W, 0.75, sz * PITCH.HALF_L);
      root.add(pole);

      const cloth = new THREE.Mesh(cornerClothGeo, flagClothMat);
      cloth.position.set(sx * PITCH.HALF_W + sx * 0.21, 1.32, sz * PITCH.HALF_L);
      root.add(cloth);
    }
  }

  // 2. Gols Norte e Sul
  const northGoal = buildGoalWithDeformableNet(-1);
  const southGoal = buildGoalWithDeformableNet(1);
  root.add(northGoal.group);
  root.add(southGoal.group);

  const ringGeo = new THREE.TorusGeometry(0.68, 0.065, 12, 28);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
  geometries.push(ringGeo);
  materials.push(ringMat);

  const targetRingLeft = new THREE.Mesh(ringGeo, ringMat);
  targetRingLeft.position.set(-PITCH.GOAL_HALF_W + 0.85, PITCH.GOAL_HEIGHT - 0.78, -PITCH.HALF_L + 0.05);
  const targetRingRight = new THREE.Mesh(ringGeo, ringMat);
  targetRingRight.position.set(PITCH.GOAL_HALF_W - 0.85, PITCH.GOAL_HEIGHT - 0.78, -PITCH.HALF_L + 0.05);
  root.add(targetRingLeft, targetRingRight);

  // 3. Placas Publicitárias LED ao redor do gramado
  const adTex = createAdboardTexture(club, theme, rivalClub, derbyTitle);
  textures.push(adTex);
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    emissive: '#111827',
    roughness: 0.35,
  });
  materials.push(adMat);

  const sideAdGeo = new THREE.BoxGeometry(0.25, 0.95, PITCH.LENGTH + 3);
  const endAdGeo = new THREE.BoxGeometry(PITCH.WIDTH + 4, 0.95, 0.25);
  geometries.push(sideAdGeo, endAdGeo);
  for (const sx of [-1, 1]) {
    const ad = new THREE.Mesh(sideAdGeo, adMat);
    ad.position.set(sx * (PITCH.HALF_W + 3.6), 0.48, 0);
    root.add(ad);
  }
  for (const sz of [-1, 1]) {
    const adEnd = new THREE.Mesh(endAdGeo, adMat);
    adEnd.position.set(0, 0.48, sz * (PITCH.HALF_L + 4.4));
    root.add(adEnd);
  }

  // 4. ARQUITETURA PERSONALIZADA DO ESTÁDIO (4 Modelos Distintos: Série B vs Caldeirão vs Arena Europeia vs Final Monumental!)
  const standMat = new THREE.MeshStandardMaterial({
    color:
      preset === 'COMPACT_LOWER'
        ? '#263040'
        : preset === 'MONUMENTAL_FINAL'
          ? '#18142C'
          : '#162033',
    roughness: 0.75,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: preset === 'MONUMENTAL_FINAL' ? '#1E1B38' : '#0E1726',
    roughness: 0.45,
    metalness: 0.35,
  });
  const accentStripMat = new THREE.MeshBasicMaterial({ color: theme.accentPrimary });
  materials.push(standMat, roofMat, accentStripMat);

  const fanGeo = new THREE.BoxGeometry(0.48, 0.74, 0.44);
  const fanMat = new THREE.MeshLambertMaterial({ color: '#FFFFFF' });
  geometries.push(fanGeo);
  materials.push(fanMat);

  const fanPositions: { x: number; baseY: number; z: number; phase: number; color: THREE.Color }[] = [];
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

  const stepRiseY = preset === 'CALDEIRAO_SULAMERICANO' ? 1.42 : preset === 'MONUMENTAL_FINAL' ? 1.38 : 1.24;
  const stepRunDist = preset === 'CALDEIRAO_SULAMERICANO' ? 1.48 : 1.72;
  const baseStandDist = preset === 'CALDEIRAO_SULAMERICANO' ? 5.6 : preset === 'COMPACT_LOWER' ? 7.2 : 6.2;
  const fanStepX = preset === 'COMPACT_LOWER' ? 2.65 : 1.95;
  const fanStepZ = preset === 'COMPACT_LOWER' ? 2.85 : 2.15;

  const nsWidth = preset === 'COMPACT_LOWER' ? PITCH.WIDTH - 4 : PITCH.WIDTH + 22;
  const ewLength = preset === 'COMPACT_LOWER' ? PITCH.LENGTH - 6 : PITCH.LENGTH + 18;

  for (let tier = 0; tier < tierCount; tier++) {
    // Separação entre 1º e 2º anel nas Arenas Europeias e Monumentais
    const upperDeckGapY =
      (preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') && tier >= 5 ? 1.8 : 0;
    const y = 1.15 + tier * stepRiseY + upperDeckGapY;
    const offset = baseStandDist + tier * stepRunDist;

    const nsStepGeo = new THREE.BoxGeometry(nsWidth, 1.32, 1.85);
    const ewStepGeo = new THREE.BoxGeometry(1.85, 1.32, ewLength);
    geometries.push(nsStepGeo, ewStepGeo);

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

    // Faixa LED intermediária entre o 1º e 2º anel (Arenas Europeias & Finais Monumentais!)
    if ((preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') && tier === 5) {
      const ribbonNS = new THREE.Mesh(new THREE.BoxGeometry(nsWidth, 0.55, 0.25), accentStripMat);
      ribbonNS.position.set(0, y - 1.1, -(PITCH.HALF_L + offset - 0.9));
      root.add(ribbonNS);
      const ribbonS = ribbonNS.clone();
      ribbonS.position.z = PITCH.HALF_L + offset - 0.9;
      root.add(ribbonS);

      const ribbonEW = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.55, ewLength), accentStripMat);
      ribbonEW.position.set(-(PITCH.HALF_W + offset - 0.9), y - 1.1, 0);
      root.add(ribbonEW);
      const ribbonE = ribbonEW.clone();
      ribbonE.position.x = PITCH.HALF_W + offset - 0.9;
      root.add(ribbonE);
    }

    for (let x = -PITCH.HALF_W; x <= PITCH.HALF_W; x += fanStepX) {
      for (const zSign of [-1, 1]) {
        // Em Final Única Monumental, torcida meio a meio (50% Norte / 50% Sul)!
        const isAwaySector = isBigFinal
          ? zSign === -1
          : Boolean(rivalClub) && zSign === -1 && x > 8;
        const roll = Math.random();
        const col = isAwaySector
          ? roll < 0.58
            ? colRivalPrimary
            : roll < 0.86
              ? colRivalSecondary
              : colNeutral
          : roll < 0.58
            ? colPrimary
            : roll < 0.86
              ? colSecondary
              : colNeutral;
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
        const isAwayHalfInFinal = isBigFinal && z < 0;
        const roll = Math.random();
        const col = isAwayHalfInFinal
          ? roll < 0.56
            ? colRivalPrimary
            : roll < 0.85
              ? colRivalSecondary
              : colNeutral
          : roll < 0.56
            ? colPrimary
            : roll < 0.85
              ? colSecondary
              : colNeutral;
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

  const crowdInstanced = new THREE.InstancedMesh(fanGeo, fanMat, fanPositions.length);
  const dummy = new THREE.Object3D();
  fanPositions.forEach((fp, idx) => {
    dummy.position.set(fp.x, fp.baseY, fp.z);
    dummy.lookAt(0, 0, 0);
    dummy.updateMatrix();
    crowdInstanced.setMatrixAt(idx, dummy.matrix);
    crowdInstanced.setColorAt(idx, fp.color);
  });
  crowdInstanced.instanceMatrix.needsUpdate = true;
  if (crowdInstanced.instanceColor) crowdInstanced.instanceColor.needsUpdate = true;
  root.add(crowdInstanced);

  // DETALHES ESPECÍFICOS POR ARQUITETURA:
  const flareMeshes: THREE.Mesh[] = [];
  const ribbonMeshes: THREE.Mesh[] = [];

  if (preset === 'COMPACT_LOWER') {
    // Alambrado de proteção atrás dos gols estilo Série B / Interior!
    const fenceMat = new THREE.MeshBasicMaterial({
      color: '#94A3B8',
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const fenceGeo = new THREE.PlaneGeometry(PITCH.WIDTH - 4, 3.2, 26, 4);
    materials.push(fenceMat);
    geometries.push(fenceGeo);
    for (const sz of [-1, 1]) {
      const fence = new THREE.Mesh(fenceGeo, fenceMat);
      fence.position.set(0, 1.6, sz * (PITCH.HALF_L + 5.6));
      root.add(fence);
    }
  }

  if (preset === 'CALDEIRAO_SULAMERICANO') {
    // Tirantes verticais (Barras!) nas cores do clube descendo pela arquibancada Sul + Sinalizadores em jogos quentes!
    const ribbonGeo = new THREE.PlaneGeometry(2.1, 14.5);
    const rMat1 = new THREE.MeshBasicMaterial({
      color: club.primaryColor || '#E11D48',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const rMat2 = new THREE.MeshBasicMaterial({
      color: club.secondaryColor || '#F8FAFC',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    geometries.push(ribbonGeo);
    materials.push(rMat1, rMat2);

    for (const [rx, idx] of [
      [-18, 0],
      [-6, 1],
      [6, 0],
      [18, 1],
    ] as const) {
      const rib = new THREE.Mesh(ribbonGeo, idx % 2 === 0 ? rMat1 : rMat2);
      rib.position.set(rx, 7.6, PITCH.HALF_L + 12.2);
      rib.rotation.x = 0.72;
      root.add(rib);
      ribbonMeshes.push(rib);
    }

    if (intensity01 >= 0.84) {
      const flareGeo = new THREE.SphereGeometry(1.35, 12, 12);
      const flareMat = new THREE.MeshBasicMaterial({
        color: theme.id === 'LIBERTADORES' ? '#F59E0B' : club.primaryColor || '#EF4444',
        transparent: true,
        opacity: 0.42,
      });
      geometries.push(flareGeo);
      materials.push(flareMat);
      for (const fx of [-20, -4, 14]) {
        const fl = new THREE.Mesh(flareGeo, flareMat);
        fl.position.set(fx, 6.2, PITCH.HALF_L + 10.5);
        root.add(fl);
        flareMeshes.push(fl);
      }
    }
  }

  if (preset === 'EUROPEAN_ARENA_ROOF' || preset === 'MONUMENTAL_FINAL') {
    // Cobertura Metálica Perimetral Suspensa + Fita Contínua de Refletores de Teto!
    const topY = 1.15 + tierCount * stepRiseY + 3.2;
    const outerOffset = baseStandDist + tierCount * stepRunDist;
    const canopyDepth = 13.5;

    const nsRoofGeo = new THREE.BoxGeometry(nsWidth + 14, 0.75, canopyDepth);
    const ewRoofGeo = new THREE.BoxGeometry(canopyDepth, 0.75, ewLength + 14);
    const ledStripNSGeo = new THREE.BoxGeometry(nsWidth - 4, 0.35, 0.45);
    const ledStripEWGeo = new THREE.BoxGeometry(0.45, 0.35, ewLength - 4);
    const roofLightMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
    geometries.push(nsRoofGeo, ewRoofGeo, ledStripNSGeo, ledStripEWGeo);
    materials.push(roofLightMat);

    for (const sz of [-1, 1]) {
      const roof = new THREE.Mesh(nsRoofGeo, roofMat);
      roof.position.set(0, topY, sz * (PITCH.HALF_L + outerOffset - canopyDepth * 0.42));
      root.add(roof);

      const lightStrip = new THREE.Mesh(ledStripNSGeo, roofLightMat);
      lightStrip.position.set(0, topY - 0.45, sz * (PITCH.HALF_L + outerOffset - canopyDepth * 0.85));
      root.add(lightStrip);
    }

    // Cobertura apenas no lado Oeste (-X, de frente pra câmera TV!) + Norte/Sul p/ NUNCA obstruir a câmera lateral +X!
    for (const sx of [-1]) {
      const roof = new THREE.Mesh(ewRoofGeo, roofMat);
      roof.position.set(sx * (PITCH.HALF_W + outerOffset - canopyDepth * 0.42), topY, 0);
      root.add(roof);

      const lightStrip = new THREE.Mesh(ledStripEWGeo, roofLightMat);
      lightStrip.position.set(sx * (PITCH.HALF_W + outerOffset - canopyDepth * 0.85), topY - 0.45, 0);
      root.add(lightStrip);
    }
  } else {
    // 4 Torres Clássicas de Refletores nas esquinas (Série B e Caldeirão Sul-Americano!)
    const towerPoleMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
    materials.push(towerPoleMat, lampGlowMat);

    const towerH = preset === 'COMPACT_LOWER' ? 22 : 30;
    const towerX = PITCH.HALF_W + 13;
    const towerZ = PITCH.HALF_L + 13;
    const poleGeo = new THREE.BoxGeometry(1.15, towerH, 1.15);
    const panelGeo = new THREE.BoxGeometry(5.2, 3.0, 0.7);
    geometries.push(poleGeo, panelGeo);

    for (const [tx, tz] of [
      [-towerX, -towerZ],
      [towerX, -towerZ],
      [-towerX, towerZ],
      [towerX, towerZ],
    ] as const) {
      const pole = new THREE.Mesh(poleGeo, towerPoleMat);
      pole.position.set(tx, towerH / 2, tz);
      root.add(pole);

      const panel = new THREE.Mesh(panelGeo, lampGlowMat);
      panel.position.set(tx, towerH + 0.3, tz);
      panel.lookAt(0, 0, 0);
      root.add(panel);
    }
  }

  // Pedestal Oficial com a Taça Dourada na Beira do Gramado em GRANDES FINAIS e COPA DO MUNDO!
  if (preset === 'MONUMENTAL_FINAL') {
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      roughness: 0.18,
      metalness: 0.85,
      emissive: '#713F12',
      emissiveIntensity: 0.35,
    });
    const plinthGeo = new THREE.CylinderGeometry(0.65, 0.75, 1.05, 16);
    const stemGeo = new THREE.CylinderGeometry(0.16, 0.28, 0.62, 14);
    const globeGeo = new THREE.SphereGeometry(0.34, 16, 16);
    materials.push(plinthMat, goldMat);
    geometries.push(plinthGeo, stemGeo, globeGeo);

    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(PITCH.HALF_W + 2.2, 0.52, 0);
    const stem = new THREE.Mesh(stemGeo, goldMat);
    stem.position.set(PITCH.HALF_W + 2.2, 1.35, 0);
    const globe = new THREE.Mesh(globeGeo, goldMat);
    globe.position.set(PITCH.HALF_W + 2.2, 1.78, 0);
    root.add(plinth, stem, globe);
  }

  // 5. Bola Oficial 3D
  const ballTex = createMatchBallTexture(theme.accentPrimary);
  textures.push(ballTex);
  const ballGeo = new THREE.SphereGeometry(PITCH.BALL_RADIUS, 24, 24);
  const ballMat = new THREE.MeshStandardMaterial({
    map: ballTex,
    roughness: 0.35,
    metalness: 0.05,
  });
  geometries.push(ballGeo);
  materials.push(ballMat);
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.castShadow = true;
  ballMesh.position.set(0, PITCH.BALL_RADIUS, 0);
  root.add(ballMesh);

  let lastCelebrationState = false;

  let hadCameraCulledFans = false;

  const updateDynamicElements = (
    timeSec: number,
    netRipple: number,
    netHitPoint: THREE.Vector3,
    celebrating: boolean,
    showCornerTargets: boolean,
    cameraPos?: THREE.Vector3,
  ) => {
    targetRingLeft.visible = showCornerTargets;
    targetRingRight.visible = showCornerTargets;
    if (showCornerTargets) {
      const s = 1 + Math.sin(timeSec * 5) * 0.07;
      targetRingLeft.scale.setScalar(s);
      targetRingRight.scale.setScalar(s);
    }

    if (flareMeshes.length > 0) {
      flareMeshes.forEach((fl, i) => {
        const pulse = 1 + Math.sin(timeSec * 6.5 + i * 2.1) * 0.28;
        fl.scale.setScalar(pulse);
      });
    }

    if (ribbonMeshes.length > 0 && cameraPos) {
      ribbonMeshes.forEach((rb) => {
        const dCam = rb.position.distanceTo(cameraPos);
        rb.visible = dCam > 14.0;
      });
    }

    for (const [goalObj, sign] of [
      [northGoal, -1],
      [southGoal, 1],
    ] as const) {
      const posAttr = goalObj.backNetGeo.attributes.position as THREE.BufferAttribute;
      const base = goalObj.basePositions;
      const isThisGoal = sign === -1 ? netHitPoint.z < 0 : netHitPoint.z > 0;

      if (netRipple > 0.01 && isThisGoal) {
        const wave = Math.sin(timeSec * 28) * 0.35 + 0.65;
        for (let i = 0; i < posAttr.count; i++) {
          const vx = base[i * 3];
          const vy = base[i * 3 + 1] + PITCH.GOAL_HEIGHT / 2;
          const dist = Math.hypot(vx - netHitPoint.x, vy - netHitPoint.y);
          const falloff = Math.max(0, 1 - dist / 3.4);
          posAttr.setZ(i, base[i * 3 + 2] + sign * falloff * netRipple * 0.95 * wave);
        }
        posAttr.needsUpdate = true;
      } else if (posAttr.getZ(Math.floor(posAttr.count / 2)) !== 0) {
        for (let i = 0; i < posAttr.count; i++) {
          posAttr.setZ(i, base[i * 3 + 2]);
        }
        posAttr.needsUpdate = true;
      }
    }

    // Oculta automaticamente qualquer torcedor próximo à lente da câmera (< 11m) p/ NUNCA tampar a visão!
    const camNearStands =
      Boolean(cameraPos) &&
      (Math.abs(cameraPos!.x) > PITCH.HALF_W - 2.0 || Math.abs(cameraPos!.z) > PITCH.HALF_L - 2.0);
    const idleBounceAmp = celebrating ? 0.38 : intensity01 > 0.85 ? 0.07 : 0;

    if (idleBounceAmp > 0 || lastCelebrationState || camNearStands || hadCameraCulledFans) {
      lastCelebrationState = idleBounceAmp > 0;
      let culledNow = false;
      const freq = celebrating ? 9.2 : 4.2;

      fanPositions.forEach((fp, idx) => {
        if (cameraPos) {
          const dx = fp.x - cameraPos.x;
          const dy = fp.baseY - cameraPos.y;
          const dz = fp.z - cameraPos.z;
          const horizSq = dx * dx + dz * dz;
          if (horizSq + dy * dy < 121.0 || (horizSq < 64.0 && dy > -3.2)) {
            dummy.position.set(fp.x, fp.baseY, fp.z);
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            crowdInstanced.setMatrixAt(idx, dummy.matrix);
            culledNow = true;
            return;
          }
        }
        const jump = idleBounceAmp > 0 ? Math.abs(Math.sin(timeSec * freq + fp.phase)) * idleBounceAmp : 0;
        dummy.position.set(fp.x, fp.baseY + jump, fp.z);
        dummy.scale.setScalar(1);
        dummy.lookAt(0, 0, 0);
        dummy.updateMatrix();
        crowdInstanced.setMatrixAt(idx, dummy.matrix);
      });

      hadCameraCulledFans = culledNow;
      crowdInstanced.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    root,
    ballMesh,
    targetRingLeft,
    targetRingRight,
    archPreset: preset,
    atmosphereIntensity01: intensity01,
    updateDynamicElements,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

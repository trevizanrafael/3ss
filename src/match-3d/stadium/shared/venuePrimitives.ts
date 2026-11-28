import * as THREE from 'three';
import { PITCH } from '../../physics/pitchConstants';
import { CrowdSeatPoint, CustomIntroCameraFrame } from '../types';
import { StadiumResourceBag } from './stadiumDisposer';

export function createVenueBannerTexture(
  headline: string,
  subline: string,
  bgHex = '#0B0B0D',
  accentHex = '#F8FAFC',
  textHex = '#F8FAFC',
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 192;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 1024, 16);
  ctx.fillRect(0, 176, 1024, 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  ctx.font = '900 54px "Barlow Condensed", sans-serif';
  ctx.fillText(headline, 512, 80);

  ctx.fillStyle = accentHex;
  ctx.font = '700 28px "Barlow Condensed", sans-serif';
  ctx.fillText(subline, 512, 138);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const MIN_SAFE_BOWL_RX = 46.4;
export const MIN_SAFE_BOWL_RZ = 66.4;
export const DEFAULT_BOWL_POWER = 4.3;

export interface BowlRingVertex {
  ang: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  yaw: number;
  ds: number;
}

/**
 * Amostra `segs` pontos igualmente espaçados em comprimento de arco ao longo de uma
 * Super-Elipse (Curva de Lamé de estádio: |x/rx|^p + |z/rz|^p = 1).
 * Com p ~ 4.2 e rx >= 46.4 / rz >= 66.4, o anel contorna suavemente os 4 cantos
 * a mais de 6.8m das bandeirinhas de escanteio e placas de publicidade, NUNCA invadindo o gramado
 * nem obstruindo a câmera TV Lateral (+X)!
 */
export function sampleUniformBowlRing(
  rx: number,
  rz: number,
  segs: number,
  power = DEFAULT_BOWL_POWER,
): BowlRingVertex[] {
  const denseN = Math.max(360, segs * 12);
  const exp = 2 / Math.max(2.0, power);
  const rawX = new Float64Array(denseN + 1);
  const rawZ = new Float64Array(denseN + 1);
  const cumLen = new Float64Array(denseN + 1);

  for (let i = 0; i <= denseN; i++) {
    const theta = -Math.PI + (i / denseN) * Math.PI * 2;
    const s = Math.sin(theta);
    const c = Math.cos(theta);
    rawX[i] = rx * Math.sign(s) * Math.pow(Math.abs(s), exp);
    rawZ[i] = rz * Math.sign(c) * Math.pow(Math.abs(c), exp);
    if (i > 0) {
      cumLen[i] = cumLen[i - 1] + Math.hypot(rawX[i] - rawX[i - 1], rawZ[i] - rawZ[i - 1]);
    }
  }

  const totalLen = cumLen[denseN];
  const ds = totalLen / segs;

  const interpAtLen = (targetS: number): [number, number] => {
    let wrapped = targetS % totalLen;
    if (wrapped < 0) wrapped += totalLen;
    let lo = 0;
    let hi = denseN;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= wrapped) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(1e-6, cumLen[hi] - cumLen[lo]);
    const t = (wrapped - cumLen[lo]) / segLen;
    return [rawX[lo] + (rawX[hi] - rawX[lo]) * t, rawZ[lo] + (rawZ[hi] - rawZ[lo]) * t];
  };

  const out: BowlRingVertex[] = [];
  const delta = ds * 0.25;
  for (let s = 0; s < segs; s++) {
    const arcS = s * ds;
    const [x, z] = interpAtLen(arcS);
    const [xPrev, zPrev] = interpAtLen(arcS - delta);
    const [xNext, zNext] = interpAtLen(arcS + delta);
    const dtx = xNext - xPrev;
    const dtz = zNext - zPrev;
    const tLen = Math.max(1e-6, Math.hypot(dtx, dtz));
    const tx = dtx / tLen;
    const tz = dtz / tLen;
    // Percorrendo theta de -PI -> 0 -> +PI (sentido horário visto de cima: N -> W -> S -> E),
    // a normal unitária apontando PARA FORA do estádio é (-tz, tx).
    const nx = -tz;
    const nz = tx;
    const yaw = Math.atan2(-tz, tx);
    const ang = Math.atan2(x / rx, z / rz);
    out.push({ ang, x, z, tx, tz, nx, nz, yaw, ds });
  }

  return out;
}

function evalSegmentBetweenVertices(
  v0: BowlRingVertex,
  v1: BowlRingVertex,
  offsetOut: number,
): { mx: number; mz: number; chord: number; yaw: number; midAng: number } {
  const x0 = v0.x + v0.nx * offsetOut;
  const z0 = v0.z + v0.nz * offsetOut;
  const x1 = v1.x + v1.nx * offsetOut;
  const z1 = v1.z + v1.nz * offsetOut;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const mx = 0.5 * (x0 + x1);
  const mz = 0.5 * (z0 + z1);
  const chord = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dz, dx);
  // Ângulo médio cuidado no salto +-PI (Norte)
  let dAng = v1.ang - v0.ang;
  if (dAng > Math.PI) dAng -= Math.PI * 2;
  if (dAng < -Math.PI) dAng += Math.PI * 2;
  let midAng = v0.ang + 0.5 * dAng;
  if (midAng > Math.PI) midAng -= Math.PI * 2;
  if (midAng < -Math.PI) midAng += Math.PI * 2;
  return { mx, mz, chord, yaw, midAng };
}

export interface OvalBowlOptions {
  innerRx: number;
  innerRz: number;
  curvePower?: number;
  tiers: number;
  riserY?: number;
  treadDist?: number;
  ringBreakAfterTier?: number;
  ringBreakGapY?: number;
  segments?: number;
  /** Permite abrir uma ferradura! Ex.: p/ Fonte Nova abrir Sul (+Z, ang ~ 0), ou Oeste (-X, ang ~ -PI/2) */
  skipAngleFn?: (angleRad: number) => boolean;
  /** Reduz altura no lado Leste (+X, ang ~ +PI/2) se necessário */
  maxTierAtAngleFn?: (angleRad: number) => number;
  stepMatEven: THREE.Material;
  stepMatOdd?: THREE.Material;
  ribbonColorHex?: string;
  pickFanColor: (angleRad: number, tier: number) => THREE.Color;
}

/**
 * Constrói arquibancadas super-elípticas / ovais / ferradura sólidas e contínuas
 * (Maracanã, Morumbi, Mineirão, Beira-Rio, Fonte Nova, Barradão, Allianz, Arena do Grêmio, MRV...).
 * Garante folga total fora das 4 bandeirinhas de escanteio, traves, placas de publicidade e câmera TV!
 */
export function buildOvalBowlStands(
  root: THREE.Group,
  bag: StadiumResourceBag,
  fanPositions: CrowdSeatPoint[],
  opts: OvalBowlOptions,
): void {
  const segs = opts.segments ?? 56;
  const riserY = opts.riserY ?? 1.32;
  const tread = opts.treadDist ?? 1.56;
  const safeRx = Math.max(MIN_SAFE_BOWL_RX, opts.innerRx);
  const safeRz = Math.max(MIN_SAFE_BOWL_RZ, opts.innerRz);
  const power = opts.curvePower ?? DEFAULT_BOWL_POWER;

  const verts = sampleUniformBowlRing(safeRx, safeRz, segs, power);

  const ribbonMat = opts.ribbonColorHex
    ? bag.trackMat(new THREE.MeshBasicMaterial({ color: opts.ribbonColorHex }))
    : null;
  const concourseWallMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1A2230', roughness: 0.82 }),
  );
  const muretaMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78 }),
  );

  for (let s = 0; s < segs; s++) {
    const v0 = verts[s];
    const v1 = verts[(s + 1) % segs];
    const baseSeg = evalSegmentBetweenVertices(v0, v1, 0);
    const ang = baseSeg.midAng;
    if (opts.skipAngleFn?.(ang)) continue;

    const maxTiersHere = opts.maxTierAtAngleFn ? opts.maxTierAtAngleFn(ang) : opts.tiers;

    for (let t = 0; t < maxTiersHere; t++) {
      const gapY =
        opts.ringBreakAfterTier !== undefined && t > opts.ringBreakAfterTier
          ? opts.ringBreakGapY ?? 2.0
          : 0;
      const y = 1.15 + t * riserY + gapY;
      const offsetOut = t * tread;
      const seg = evalSegmentBetweenVertices(v0, v1, offsetOut);
      // Overlap de 10% entre gomos vizinhos fecha todas as quinas convexas sem frestas!
      const chordLen = seg.chord * 1.1;

      // Mureta perimetral inferior sólida ao redor do gramado (t === 0)
      if (t === 0) {
        const murSeg = evalSegmentBetweenVertices(v0, v1, -tread * 0.44);
        const mureta = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(murSeg.chord * 1.1, 1.35, 0.55)),
          muretaMat,
        );
        mureta.position.set(murSeg.mx, 0.65, murSeg.mz);
        mureta.rotation.y = murSeg.yaw;
        root.add(mureta);
      }

      const stepH = riserY + 0.36;
      const stepGeo = bag.trackGeo(new THREE.BoxGeometry(chordLen, stepH, tread + 0.44));
      const mat = t % 2 === 0 ? opts.stepMatEven : (opts.stepMatOdd ?? opts.stepMatEven);
      const step = new THREE.Mesh(stepGeo, mat);
      step.position.set(seg.mx, y - 0.35, seg.mz);
      step.rotation.y = seg.yaw;
      root.add(step);

      // Parede estrutural escura de camarotes/circulação fechando o vão entre o 1º e o 2º anel!
      if (opts.ringBreakAfterTier !== undefined && t === opts.ringBreakAfterTier + 1) {
        const breakH = (opts.ringBreakGapY ?? 2.0) + riserY + 0.4;
        const wallSeg = evalSegmentBetweenVertices(v0, v1, offsetOut - tread * 0.35);
        const ringWall = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(wallSeg.chord * 1.1, breakH, tread + 0.6)),
          concourseWallMat,
        );
        ringWall.position.set(wallSeg.mx, y - breakH * 0.52, wallSeg.mz);
        ringWall.rotation.y = wallSeg.yaw;
        root.add(ringWall);

        if (ribbonMat) {
          const ribSeg = evalSegmentBetweenVertices(v0, v1, offsetOut - tread * 0.72);
          const rib = new THREE.Mesh(
            bag.trackGeo(new THREE.BoxGeometry(ribSeg.chord * 1.1, 0.62, 0.28)),
            ribbonMat,
          );
          rib.position.set(ribSeg.mx, y - 0.95, ribSeg.mz);
          rib.rotation.y = ribSeg.yaw;
          root.add(rib);
        }
      }

      // Parede de coroamento no topo do último degrau (fecha a transição até a cobertura!)
      if (t === maxTiersHere - 1) {
        const crownSeg = evalSegmentBetweenVertices(v0, v1, offsetOut + tread * 0.48);
        const backWall = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(crownSeg.chord * 1.1, 3.6, 0.9)),
          concourseWallMat,
        );
        backWall.position.set(crownSeg.mx, y + 1.35, crownSeg.mz);
        backWall.rotation.y = crownSeg.yaw;
        root.add(backWall);
      }

      const fansInSeg = Math.max(3, Math.floor(seg.chord / 1.85));
      for (let f = 0; f < fansInSeg; f++) {
        const u = ((f + 0.5) / fansInSeg - 0.5) * (seg.chord * 0.9);
        const fx = seg.mx + Math.cos(seg.yaw) * u;
        const fz = seg.mz - Math.sin(seg.yaw) * u;
        fanPositions.push({
          x: fx,
          baseY: y + 0.48,
          z: fz,
          phase: Math.random() * Math.PI * 2,
          color: opts.pickFanColor(ang, t),
        });
      }
    }
  }
}

/**
 * Constrói cobertura anelar super-elíptica/ferradura contínua preservando o cone de visão da câmera TV Lateral (+X)!
 */
export function buildOvalRingRoof(
  root: THREE.Group,
  bag: StadiumResourceBag,
  opts: {
    outerRx: number;
    outerRz: number;
    curvePower?: number;
    canopyDepth: number;
    heightY: number;
    roofMat: THREE.Material;
    lightHex?: string;
    segments?: number;
    skipAngleFn?: (angleRad: number) => boolean;
    withRadialCables?: boolean;
  },
): void {
  const segs = opts.segments ?? 56;
  const power = Math.max(2.6, (opts.curvePower ?? DEFAULT_BOWL_POWER) - 0.45);
  const verts = sampleUniformBowlRing(opts.outerRx, opts.outerRz, segs, power);
  const lightMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: opts.lightHex ?? '#FFFBEB' }));
  const cableMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.4, metalness: 0.7 }),
  );

  for (let s = 0; s < segs; s++) {
    const v0 = verts[s];
    const v1 = verts[(s + 1) % segs];
    const midSeg = evalSegmentBetweenVertices(v0, v1, -opts.canopyDepth * 0.46);
    const ang = midSeg.midAng;
    // Abre janela limpa no setor Leste central (+X, ang próximo de +PI/2) p/ NUNCA tampar a câmera TV!
    if (ang > 0.68 && ang < 2.46) continue;
    if (opts.skipAngleFn?.(ang)) continue;

    const slab = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(midSeg.chord * 1.12, 0.62, opts.canopyDepth)),
      opts.roofMat,
    );
    slab.position.set(midSeg.mx, opts.heightY, midSeg.mz);
    slab.rotation.y = midSeg.yaw;
    root.add(slab);

    // Anel luminoso interno contínuo na borda da cobertura
    const innerSeg = evalSegmentBetweenVertices(v0, v1, -opts.canopyDepth * 0.92);
    const lamp = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(innerSeg.chord * 1.1, 0.34, 0.52)),
      lightMat,
    );
    lamp.position.set(innerSeg.mx, opts.heightY - 0.38, innerSeg.mz);
    lamp.rotation.y = innerSeg.yaw;
    root.add(lamp);

    if (opts.withRadialCables && s % 2 === 0) {
      const cab = new THREE.Mesh(
        bag.trackGeo(new THREE.BoxGeometry(0.16, 0.16, opts.canopyDepth * 1.05)),
        cableMat,
      );
      cab.position.set(midSeg.mx, opts.heightY - 0.42, midSeg.mz);
      cab.rotation.y = midSeg.yaw;
      root.add(cab);
    }
  }
}

/** Constrói casca/parede externa curva contínua acompanhando exatamente a super-elipse do estádio */
export function buildBowlExteriorShell(
  facadeGroup: THREE.Group,
  bag: StadiumResourceBag,
  opts: {
    outerRx: number;
    outerRz: number;
    curvePower?: number;
    heightY: number;
    segments?: number;
    wallMat?: THREE.Material;
    ribMat?: THREE.Material;
    ribWidth?: number;
    ribDepth?: number;
    ribEvery?: number;
    skipAngleFn?: (angleRad: number) => boolean;
  },
): void {
  const segs = opts.segments ?? 56;
  const power = Math.max(2.6, (opts.curvePower ?? DEFAULT_BOWL_POWER) - 0.45);
  const verts = sampleUniformBowlRing(opts.outerRx, opts.outerRz, segs, power);
  const ribEvery = opts.ribEvery ?? 1;
  const ribGeo = opts.ribMat
    ? bag.trackGeo(
        new THREE.BoxGeometry(opts.ribWidth ?? 0.95, opts.heightY + 0.4, opts.ribDepth ?? 2.4),
      )
    : null;

  for (let s = 0; s < segs; s++) {
    const v0 = verts[s];
    const v1 = verts[(s + 1) % segs];
    const seg = evalSegmentBetweenVertices(v0, v1, 0.5);
    if (opts.skipAngleFn?.(seg.midAng)) continue;

    if (opts.wallMat) {
      const panel = new THREE.Mesh(
        bag.trackGeo(new THREE.BoxGeometry(seg.chord * 1.1, opts.heightY, 1.1)),
        opts.wallMat,
      );
      panel.position.set(seg.mx, opts.heightY * 0.5, seg.mz);
      panel.rotation.y = seg.yaw;
      facadeGroup.add(panel);
    }

    if (opts.ribMat && ribGeo && s % ribEvery === 0) {
      const ribSeg = evalSegmentBetweenVertices(v0, v1, 1.2);
      const rib = new THREE.Mesh(ribGeo, opts.ribMat);
      rib.position.set(ribSeg.mx, opts.heightY * 0.5 + 0.1, ribSeg.mz);
      rib.rotation.y = ribSeg.yaw;
      facadeGroup.add(rib);
    }
  }
}

/** Pista Olímpica / Perimetral Super-Elíptica (Azul p/ Nilton Santos, Vermelha/Tricolor p/ Morumbi!) */
export function buildRunningTrackRing(
  root: THREE.Group,
  bag: StadiumResourceBag,
  trackHex: string,
  outerRx: number,
  outerRz: number,
  curvePower = 3.5,
): void {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1024;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 1024, 1024);

  const exp = 2 / Math.max(2.0, curvePower);
  const drawSuperEllipse = (scale: number, fill: string | null, stroke: string | null) => {
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const th = (i / 240) * Math.PI * 2;
      const s = Math.sin(th);
      const c = Math.cos(th);
      const px = 512 + Math.sign(s) * Math.pow(Math.abs(s), exp) * 490 * scale;
      const pz = 512 + Math.sign(c) * Math.pow(Math.abs(c), exp) * 490 * scale;
      if (i === 0) ctx.moveTo(px, pz);
      else ctx.lineTo(px, pz);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  };

  drawSuperEllipse(1.0, trackHex, 'rgba(248, 250, 252, 0.65)');
  ctx.lineWidth = 2.2;
  for (let lane = 1; lane <= 7; lane++) {
    drawSuperEllipse(1.0 - lane * 0.022, null, 'rgba(248, 250, 252, 0.42)');
  }

  const tex = bag.trackTex(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  const safeRx = Math.max(MIN_SAFE_BOWL_RX, outerRx);
  const safeRz = Math.max(MIN_SAFE_BOWL_RZ, outerRz);
  const geo = bag.trackGeo(new THREE.PlaneGeometry(safeRx * 2.08, safeRz * 2.08));
  const mat = bag.trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.012;
  root.add(mesh);
}

/** Constrói 4 arquibancadas retangulares de caldeirão com alturas independentes por setor */
export function buildRectCauldronStands(
  root: THREE.Group,
  bag: StadiumResourceBag,
  fanPositions: CrowdSeatPoint[],
  opts: {
    westTiers: number;
    eastTiers: number;
    northTiers: number;
    southTiers: number;
    baseDistX?: number;
    baseDistZ?: number;
    riserY?: number;
    treadDist?: number;
    westStartY?: number;
    matEven: THREE.Material;
    matOdd?: THREE.Material;
    glassBarriers?: boolean;
    pickFanColor: (side: 'W' | 'E' | 'N' | 'S', x: number, z: number, tier: number) => THREE.Color;
  },
): void {
  const baseX = opts.baseDistX ?? 5.2;
  const baseZ = opts.baseDistZ ?? 5.4;
  const riser = opts.riserY ?? 1.38;
  const tread = opts.treadDist ?? 1.48;
  const westY0 = opts.westStartY ?? 1.2;

  if (opts.glassBarriers) {
    const wallMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 }));
    const glassMat = bag.trackMat(
      new THREE.MeshStandardMaterial({ color: '#BAE6FD', transparent: true, opacity: 0.26, roughness: 0.15 }),
    );
    const wGeo = bag.trackGeo(new THREE.BoxGeometry(0.16, 0.65, PITCH.LENGTH + 6));
    const gGeo = bag.trackGeo(new THREE.BoxGeometry(0.08, 1.1, PITCH.LENGTH + 6));
    for (const sx of [-1, 1]) {
      const m1 = new THREE.Mesh(wGeo, wallMat);
      m1.position.set(sx * (PITCH.HALF_W + 4.1), 0.32, 0);
      const m2 = new THREE.Mesh(gGeo, glassMat);
      m2.position.set(sx * (PITCH.HALF_W + 4.1), 1.2, 0);
      root.add(m1, m2);
    }
  }

  // Oeste (-X)
  for (let t = 0; t < opts.westTiers; t++) {
    const y = westY0 + t * riser;
    const x = -(PITCH.HALF_W + baseX + t * tread);
    const step = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(tread + 0.2, riser + 0.1, PITCH.LENGTH + 8)),
      t % 2 === 0 ? opts.matEven : (opts.matOdd ?? opts.matEven),
    );
    step.position.set(x, y - 0.35, 0);
    root.add(step);
    for (let z = -49; z <= 49; z += 2.05) {
      fanPositions.push({
        x: x + 0.1,
        baseY: y + 0.46,
        z: z + (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        color: opts.pickFanColor('W', x, z, t),
      });
    }
  }

  // Leste (+X)
  for (let t = 0; t < opts.eastTiers; t++) {
    const y = 1.2 + t * riser;
    const x = PITCH.HALF_W + baseX + t * tread;
    const step = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(tread + 0.2, riser + 0.1, PITCH.LENGTH + 8)),
      t % 2 === 0 ? opts.matEven : (opts.matOdd ?? opts.matEven),
    );
    step.position.set(x, y - 0.35, 0);
    root.add(step);
    for (let z = -49; z <= 49; z += 2.05) {
      fanPositions.push({
        x: x - 0.1,
        baseY: y + 0.46,
        z: z + (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        color: opts.pickFanColor('E', x, z, t),
      });
    }
  }

  // Norte (-Z) & Sul (+Z)
  for (const [side, tiers, zSign] of [
    ['N', opts.northTiers, -1],
    ['S', opts.southTiers, 1],
  ] as const) {
    for (let t = 0; t < tiers; t++) {
      const y = 1.2 + t * riser;
      const z = zSign * (PITCH.HALF_L + baseZ + t * tread);
      const step = new THREE.Mesh(
        bag.trackGeo(new THREE.BoxGeometry(PITCH.WIDTH + 14, riser + 0.1, tread + 0.2)),
        t % 2 === 0 ? opts.matEven : (opts.matOdd ?? opts.matEven),
      );
      step.position.set(0, y - 0.35, z);
      root.add(step);
      for (let x = -34; x <= 34; x += 2.0) {
        fanPositions.push({
          x: x + (Math.random() - 0.5) * 0.35,
          baseY: y + 0.46,
          z,
          phase: Math.random() * Math.PI * 2,
          color: opts.pickFanColor(side, x, z, t),
        });
      }
    }
  }
}

export function buildClassicFloodlights(
  root: THREE.Group,
  bag: StadiumResourceBag,
  coords: [number, number][],
  height = 28,
  poleHex = '#CBD5E1',
): void {
  const poleMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: poleHex, roughness: 0.45 }));
  const lampMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' }));
  const poleGeo = bag.trackGeo(new THREE.BoxGeometry(1.1, height, 1.1));
  const headGeo = bag.trackGeo(new THREE.BoxGeometry(5.2, 2.8, 0.75));

  for (const [tx, tz] of coords) {
    const p = new THREE.Mesh(poleGeo, poleMat);
    p.position.set(tx, height / 2, tz);
    const h = new THREE.Mesh(headGeo, lampMat);
    h.position.set(tx, height + 0.3, tz);
    h.lookAt(0, 0, 0);
    root.add(p, h);
  }
}

export function createThreeActDroneSampler(waypoints: {
  act1StartCam: [number, number, number];
  act1EndCam: [number, number, number];
  act1StartLook: [number, number, number];
  act1EndLook: [number, number, number];
  act2EndCam: [number, number, number];
  act2EndLook: [number, number, number];
}): (elapsedSec: number, totalDurationSec: number, lineX: number) => CustomIntroCameraFrame {
  const camOut = new THREE.Vector3();
  const lookOut = new THREE.Vector3();

  return (elapsedSec, totalDurationSec, lineX) => {
    if (elapsedSec < 2.85) {
      const t = elapsedSec / 2.85;
      const s = t * t * (3 - 2 * t);
      camOut.set(
        waypoints.act1StartCam[0] + (waypoints.act1EndCam[0] - waypoints.act1StartCam[0]) * s,
        waypoints.act1StartCam[1] + (waypoints.act1EndCam[1] - waypoints.act1StartCam[1]) * s,
        waypoints.act1StartCam[2] + (waypoints.act1EndCam[2] - waypoints.act1StartCam[2]) * s,
      );
      lookOut.set(
        waypoints.act1StartLook[0] + (waypoints.act1EndLook[0] - waypoints.act1StartLook[0]) * s,
        waypoints.act1StartLook[1] + (waypoints.act1EndLook[1] - waypoints.act1StartLook[1]) * s,
        waypoints.act1StartLook[2] + (waypoints.act1EndLook[2] - waypoints.act1StartLook[2]) * s,
      );
      return { camPos: camOut, lookAt: lookOut, showExteriorCity: true };
    }

    if (elapsedSec < 4.65) {
      const t = (elapsedSec - 2.85) / 1.8;
      const s = t * t * (3 - 2 * t);
      camOut.set(
        waypoints.act1EndCam[0] + (waypoints.act2EndCam[0] - waypoints.act1EndCam[0]) * s,
        waypoints.act1EndCam[1] + (waypoints.act2EndCam[1] - waypoints.act1EndCam[1]) * s,
        waypoints.act1EndCam[2] + (waypoints.act2EndCam[2] - waypoints.act1EndCam[2]) * s,
      );
      lookOut.set(
        waypoints.act1EndLook[0] + (waypoints.act2EndLook[0] - waypoints.act1EndLook[0]) * s,
        waypoints.act1EndLook[1] + (waypoints.act2EndLook[1] - waypoints.act1EndLook[1]) * s,
        waypoints.act1EndLook[2] + (waypoints.act2EndLook[2] - waypoints.act1EndLook[2]) * s,
      );
      return { camPos: camOut, lookAt: lookOut, showExteriorCity: t < 0.72 };
    }

    const rem = Math.max(0.2, totalDurationSec - 4.65);
    const t3 = Math.min(1, (elapsedSec - 4.65) / rem);
    const panZ = -9.0 + t3 * 14.5;
    camOut.set(lineX + 6.4, 1.85, panZ);
    lookOut.set(lineX, 1.35, panZ - 1.2);
    return { camPos: camOut, lookAt: lookOut, showExteriorCity: false, usePitchLineupShot: true };
  };
}

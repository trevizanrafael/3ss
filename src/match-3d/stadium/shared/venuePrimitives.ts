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

export interface OvalBowlOptions {
  innerRx: number;
  innerRz: number;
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
 * Constrói arquibancadas elípticas / circulares / ferradura sólidas e contínuas (Maracanã, Morumbi, Mineirão, Beira-Rio, Fonte Nova, Barradão...).
 * Convenção:
 * - (x, z) = (sin(ang) * rx, cos(ang) * rz)
 * - Tangente à elipse = (tx, tz) = (cos(ang) * rx, -sin(ang) * rz)
 * - Em Three.js, para que o eixo +X local (`chordLen`) alinhe com (tx, tz) e +Z local aponte para fora da elipse:
 *   `yaw = Math.atan2(-tz, tx)`!
 */
export function buildOvalBowlStands(
  root: THREE.Group,
  bag: StadiumResourceBag,
  fanPositions: CrowdSeatPoint[],
  opts: OvalBowlOptions,
): void {
  const segs = opts.segments ?? 52;
  const riserY = opts.riserY ?? 1.32;
  const tread = opts.treadDist ?? 1.58;
  const dAng = (Math.PI * 2) / segs;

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
    const ang = -Math.PI + (s + 0.5) * dAng;
    if (opts.skipAngleFn?.(ang)) continue;

    const maxTiersHere = opts.maxTierAtAngleFn ? opts.maxTierAtAngleFn(ang) : opts.tiers;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);

    for (let t = 0; t < maxTiersHere; t++) {
      const gapY =
        opts.ringBreakAfterTier !== undefined && t > opts.ringBreakAfterTier
          ? opts.ringBreakGapY ?? 2.0
          : 0;
      const y = 1.15 + t * riserY + gapY;
      const rx = opts.innerRx + t * tread;
      const rz = opts.innerRz + t * tread;

      const x = sinA * rx;
      const z = cosA * rz;
      const tx = cosA * rx;
      const tz = -sinA * rz;
      // Overlap de 14% entre gomos vizinhos garante parede curva 100% contínua e sem frestas!
      const chordLen = Math.hypot(tx, tz) * dAng * 1.14;
      const yaw = Math.atan2(-tz, tx);

      // Mureta perimetral inferior sólida encostando no gramado (t === 0)
      if (t === 0) {
        const mureta = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(chordLen, 1.35, 0.55)),
          muretaMat,
        );
        mureta.position.set(sinA * (rx - tread * 0.45), 0.65, cosA * (rz - tread * 0.45));
        mureta.rotation.y = yaw;
        root.add(mureta);
      }

      const stepH = riserY + 0.36;
      const stepGeo = bag.trackGeo(new THREE.BoxGeometry(chordLen, stepH, tread + 0.42));
      const mat = t % 2 === 0 ? opts.stepMatEven : (opts.stepMatOdd ?? opts.stepMatEven);
      const step = new THREE.Mesh(stepGeo, mat);
      step.position.set(x, y - 0.35, z);
      step.rotation.y = yaw;
      root.add(step);

      // Parede estrutural escura de camarotes/circulação fechando o vão entre o 1º e o 2º anel!
      if (opts.ringBreakAfterTier !== undefined && t === opts.ringBreakAfterTier + 1) {
        const breakH = (opts.ringBreakGapY ?? 2.0) + riserY + 0.4;
        const ringWall = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(chordLen, breakH, tread + 0.6)),
          concourseWallMat,
        );
        ringWall.position.set(
          sinA * (rx - tread * 0.35),
          y - breakH * 0.52,
          cosA * (rz - tread * 0.35),
        );
        ringWall.rotation.y = yaw;
        root.add(ringWall);

        if (ribbonMat) {
          const rib = new THREE.Mesh(
            bag.trackGeo(new THREE.BoxGeometry(chordLen, 0.62, 0.28)),
            ribbonMat,
          );
          rib.position.set(sinA * (rx - tread * 0.72), y - 0.95, cosA * (rz - tread * 0.72));
          rib.rotation.y = yaw;
          root.add(rib);
        }
      }

      // Parede de coroamento no topo do último degrau (fecha a transição até a cobertura!)
      if (t === maxTiersHere - 1) {
        const backWall = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(chordLen, 3.6, 0.9)),
          concourseWallMat,
        );
        backWall.position.set(
          sinA * (rx + tread * 0.48),
          y + 1.35,
          cosA * (rz + tread * 0.48),
        );
        backWall.rotation.y = yaw;
        root.add(backWall);
      }

      const fansInSeg = Math.max(3, Math.floor(chordLen / 1.85));
      for (let f = 0; f < fansInSeg; f++) {
        const u = ((f + 0.5) / fansInSeg - 0.5) * (chordLen * 0.88);
        const fx = x + Math.cos(yaw) * u;
        const fz = z - Math.sin(yaw) * u;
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
 * Constrói cobertura anelar elíptica/ferradura contínua preservando o cone de visão da câmera TV Lateral (+X)!
 */
export function buildOvalRingRoof(
  root: THREE.Group,
  bag: StadiumResourceBag,
  opts: {
    outerRx: number;
    outerRz: number;
    canopyDepth: number;
    heightY: number;
    roofMat: THREE.Material;
    lightHex?: string;
    segments?: number;
    skipAngleFn?: (angleRad: number) => boolean;
    withRadialCables?: boolean;
  },
): void {
  const segs = opts.segments ?? 52;
  const dAng = (Math.PI * 2) / segs;
  const lightMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: opts.lightHex ?? '#FFFBEB' }));
  const cableMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.4, metalness: 0.7 }),
  );

  for (let s = 0; s < segs; s++) {
    const ang = -Math.PI + (s + 0.5) * dAng;
    // Abre janela limpa no setor Leste central (+X, ang próximo de +PI/2) p/ NUNCA tampar a câmera TV!
    if (ang > 0.72 && ang < 2.42) continue;
    if (opts.skipAngleFn?.(ang)) continue;

    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const midRx = opts.outerRx - opts.canopyDepth * 0.46;
    const midRz = opts.outerRz - opts.canopyDepth * 0.46;
    const x = sinA * midRx;
    const z = cosA * midRz;
    const tx = cosA * midRx;
    const tz = -sinA * midRz;
    const chord = Math.hypot(tx, tz) * dAng * 1.14;
    const yaw = Math.atan2(-tz, tx);

    const slab = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(chord, 0.62, opts.canopyDepth)),
      opts.roofMat,
    );
    slab.position.set(x, opts.heightY, z);
    slab.rotation.y = yaw;
    root.add(slab);

    // Anel luminoso interno contínuo na borda da cobertura
    const innerRx = opts.outerRx - opts.canopyDepth * 0.92;
    const innerRz = opts.outerRz - opts.canopyDepth * 0.92;
    const innerTx = cosA * innerRx;
    const innerTz = -sinA * innerRz;
    const innerChord = Math.hypot(innerTx, innerTz) * dAng * 1.12;
    const innerYaw = Math.atan2(-innerTz, innerTx);

    const lamp = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(innerChord, 0.34, 0.52)),
      lightMat,
    );
    lamp.position.set(sinA * innerRx, opts.heightY - 0.38, cosA * innerRz);
    lamp.rotation.y = innerYaw;
    root.add(lamp);

    if (opts.withRadialCables && s % 2 === 0) {
      const cab = new THREE.Mesh(
        bag.trackGeo(new THREE.BoxGeometry(0.16, 0.16, opts.canopyDepth * 1.05)),
        cableMat,
      );
      cab.position.set(x, opts.heightY - 0.42, z);
      cab.rotation.y = yaw;
      root.add(cab);
    }
  }
}

/** Pista Olímpica / Perimetral Ovalada (Azul p/ Nilton Santos, Vermelha/Tricolor p/ Morumbi!) */
export function buildRunningTrackRing(
  root: THREE.Group,
  bag: StadiumResourceBag,
  trackHex: string,
  outerRx: number,
  outerRz: number,
): void {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = trackHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.lineWidth = 2;
  for (let r = 175; r <= 242; r += 11) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = bag.trackTex(new THREE.CanvasTexture(cv));
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = bag.trackGeo(new THREE.PlaneGeometry(outerRx * 2.1, outerRz * 2.1));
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

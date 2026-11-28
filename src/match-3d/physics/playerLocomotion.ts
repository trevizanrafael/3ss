import * as THREE from 'three';
import { CareerPlayer } from '../../domains/player/playerTypes';
import { playBallKickSfx } from '../audio/matchAudio';
import { LivePitchInput } from '../input/usePitchInput';
import { KickKind } from '../types';
import { BALL_AERO, BallState } from './ballPhysics';
import { PITCH } from './pitchConstants';

type ChargeIntent = 'SHOT' | 'PASS' | 'THROUGH' | 'CROSS' | null;

export interface PlayerPitchState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facingYaw: number;
  stamina: number;
  maxStamina: number;
  powerCharge01: number;
  chargeIntent: ChargeIntent;
  chargingFinesse: boolean;
  chargingChip: boolean;
  windupTimer: number;
  lockedPower01: number;
  lockedIntent: 'SHOT' | 'CROSS' | null;
  suppressButtonsUntilRelease: boolean;
  fakeShotAnimTimer: number;
  lastKickUsedLeftFoot: boolean;
  hudPower01: number;
  hudPowerHoldTimer: number;
  kickAnimTimer: number;
  slideTimer: number;
}

export interface UserDefenderContestInfo {
  dist: number;
  strength: number;
  tackling: number;
}

/**
 * Curva progressiva de atributo (38..99 -> 0..1 com expoente 1.32):
 * Faz um novato 67 OVR sentir o desafio real da liga, enquanto cada upgrade rumo a 85-92+ OVR é nítido!
 */
export function attrCurve01(attrValue: number): number {
  return Math.pow(Math.max(0, Math.min(1, (attrValue - 38) / 61)), 1.32);
}

const tmpForward = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const tmpWish = new THREE.Vector3();

export function createInitialPlayerPitchState(startStamina = 100): PlayerPitchState {
  const cap = Math.max(25, Math.min(100, startStamina));
  return {
    pos: new THREE.Vector3(0, 0, -11),
    vel: new THREE.Vector3(0, 0, 0),
    facingYaw: 0,
    stamina: cap,
    maxStamina: cap,
    powerCharge01: 0,
    chargeIntent: null,
    chargingFinesse: false,
    chargingChip: false,
    windupTimer: 0,
    lockedPower01: 0,
    lockedIntent: null,
    suppressButtonsUntilRelease: false,
    fakeShotAnimTimer: 0,
    lastKickUsedLeftFoot: false,
    hudPower01: 0,
    hudPowerHoldTimer: 0,
    kickAnimTimer: 0,
    slideTimer: 0,
  };
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Escolhe automaticamente o MELHOR CANTO ABERTO DO GOL longe do goleiro!
 * Só força o outro canto se você inclinar bastante o analógico (> 58%) de propósito.
 */
function pickSmartBestCornerSign(
  ballPos: THREE.Vector3,
  gkPos: THREE.Vector3,
  stickMoveX: number,
): -1 | 1 {
  if (stickMoveX < -0.58) return -1;
  if (stickMoveX > 0.58) return 1;

  // Mede o corredor livre à esquerda (-4.5 .. gk.x) vs à direita (gk.x .. +4.5)
  const openLeft = gkPos.x - -PITCH.GOAL_HALF_W;
  const openRight = PITCH.GOAL_HALF_W - gkPos.x;

  if (Math.abs(openRight - openLeft) > 0.35) {
    return openRight > openLeft ? 1 : -1;
  }
  // Se o goleiro estiver centralizado, bate cruzado no canto mais amplo!
  if (Math.abs(stickMoveX) > 0.2) {
    return stickMoveX < 0 ? -1 : 1;
  }
  return ballPos.x >= 0 ? -1 : 1;
}

/**
 * Calcula chute tenso de linha reta/curva controlada SEM NUNCA virar balão de cobertura de longe!
 */
function solveTenseShotVelocity(
  startPos: THREE.Vector3,
  targetX: number,
  targetY: number,
  horizSpeed: number,
  spinX: number,
  spinY: number,
): THREE.Vector3 {
  const goalZ = -PITCH.HALF_L;
  const distZ = Math.max(3.5, Math.abs(goalZ - startPos.z));
  const estT = distZ / Math.max(15, horizSpeed * 0.94);

  let vx = (targetX - startPos.x) / estT;
  const maxVx = horizSpeed * 0.72;
  vx = Math.max(-maxVx, Math.min(maxVx, vx));
  const vz = -Math.sqrt(Math.max(130, horizSpeed * horizSpeed - vx * vx));

  // Limita vy máximo para que chutes de longe sejam SEMPRE tensos (teto máx ~2.85m, nunca balão!)
  const rawVy = (targetY - startPos.y - 0.5 * BALL_AERO.GRAVITY * estT * estT) / estT;
  let vy = Math.max(0.9, Math.min(8.6, rawVy));

  for (let iter = 0; iter < 2; iter++) {
    let px = startPos.x;
    let py = startPos.y;
    let pz = startPos.z;
    let svx = vx;
    let svy = vy;
    let svz = vz;
    let sSpinX = spinX;
    let sSpinY = spinY;
    const h = 1 / 120;
    let elapsed = 0;

    for (let step = 0; step < 190 && pz > goalZ; step++) {
      svy += BALL_AERO.GRAVITY * h;
      const drag = 1 - BALL_AERO.AIR_DRAG * h;
      svx *= drag;
      svy *= drag;
      svz *= drag;

      const cx = sSpinY * svz;
      const cy = -sSpinX * svz;
      const cz = sSpinX * svy - sSpinY * svx;
      svx += cx * BALL_AERO.MAGNUS_COEFF * h;
      svy += cy * BALL_AERO.MAGNUS_COEFF * h;
      svz += cz * BALL_AERO.MAGNUS_COEFF * h;

      const decay = 1 - 0.35 * h;
      sSpinX *= decay;
      sSpinY *= decay;

      px += svx * h;
      py += svy * h;
      pz += svz * h;
      elapsed += h;
    }

    if (elapsed > 0.04) {
      vx += ((targetX - px) / elapsed) * 0.94;
      vy = Math.max(0.9, Math.min(8.8, vy + ((targetY - py) / elapsed) * 0.85));
    }
  }

  return new THREE.Vector3(vx, vy, vz);
}

export function stepPlayerAndBallControl(
  pState: PlayerPitchState,
  player: CareerPlayer,
  ball: BallState,
  input: LivePitchInput,
  camYaw: number,
  teammatePos: THREE.Vector3,
  teammateVel: THREE.Vector3,
  gkPos: THREE.Vector3,
  dt: number,
  nearestContest: UserDefenderContestInfo | null = null,
): {
  kicked: KickKind | null;
  calledForBall: 'PASS' | 'THROUGH' | 'CROSS' | null;
  commandedMateShoot: boolean;
  triggeredFakeShotDirX: number | null;
  throughBallTarget: THREE.Vector3 | null;
} {
  const attrs = player.attributes;
  pState.kickAnimTimer = Math.max(0, pState.kickAnimTimer - dt);
  pState.slideTimer = Math.max(0, pState.slideTimer - dt);
  pState.fakeShotAnimTimer = Math.max(0, pState.fakeShotAnimTimer - dt);

  if (
    pState.suppressButtonsUntilRelease &&
    !input.shootHeld &&
    !input.passHeld &&
    !input.throughHeld &&
    !input.lobHeld
  ) {
    pState.suppressButtonsUntilRelease = false;
  }

  if (pState.hudPowerHoldTimer > 0) {
    pState.hudPowerHoldTimer = Math.max(0, pState.hudPowerHoldTimer - dt);
    if (pState.hudPowerHoldTimer <= 0 && pState.chargeIntent === null && pState.windupTimer <= 0) {
      pState.hudPower01 = 0;
    }
  }

  // 1. Movimentação relativa à câmera
  tmpForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();
  tmpRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();

  tmpWish
    .set(0, 0, 0)
    .addScaledVector(tmpRight, input.moveX)
    .addScaledVector(tmpForward, -input.moveZ);

  const wishMag = Math.min(1, tmpWish.length());
  if (wishMag > 0.01) tmpWish.normalize();

  const agility01 = attrCurve01(attrs.agility);
  const sprint01 = attrCurve01(attrs.sprintSpeed);
  const drib01 = attrCurve01(attrs.dribbling);
  const accel01 = attrCurve01(attrs.acceleration);

  // Mesma régua física de velocidade da IA: sem bola corre mais que conduzindo; craques 88+ sobram!
  const baseJogSpeed = 5.45 + agility01 * 1.45;
  const maxSprintSpeed = 7.75 + sprint01 * 2.85;
  const canSprint = input.sprintHeld && pState.stamina > 5 && pState.slideTimer <= 0;

  const fatigueCapFactor = 0.88 + (pState.maxStamina / 100) * 0.12;
  let targetSpeed =
    wishMag *
    (canSprint
      ? maxSprintSpeed * fatigueCapFactor
      : input.closeControlHeld
        ? baseJogSpeed * 0.76
        : baseJogSpeed);

  if (ball.ownerId === 'USER' && pState.fakeShotAnimTimer <= 0) {
    const dribbleEfficiency = 0.865 + drib01 * 0.095;
    targetSpeed *= dribbleEfficiency;

    // Disputa física ombro a ombro: marcador colado (< 1.6m) testa Força + Equilíbrio!
    if (nearestContest && nearestContest.dist < 1.6) {
      const myBody = attrs.strength * 0.58 + attrs.balance * 0.42;
      const jostle01 =
        Math.max(0, (1.6 - nearestContest.dist) / 1.2) *
        Math.max(0.15, Math.min(1.3, (nearestContest.strength - myBody + 26) / 50));
      targetSpeed *= 1 - jostle01 * 0.12;
    }
  }

  if (pState.slideTimer > 0) {
    pState.vel.multiplyScalar(Math.max(0, 1 - 1.55 * dt));
    // Varredura contínua de desarme durante TODO o deslize do carrinho!
    const slideDistNow = Math.hypot(ball.pos.x - pState.pos.x, ball.pos.z - pState.pos.z);
    const slideReachNow = 1.85 + attrCurve01(attrs.tackling) * 0.58;
    if (
      pState.slideTimer > 0.1 &&
      slideDistNow < slideReachNow &&
      ball.pos.y < 1.35 &&
      ball.ownerId !== 'USER' &&
      ball.ownerId !== 'AWAY_GK' &&
      ball.ownerId !== 'HOME_GK' &&
      !(ball.lastTouchBy === 'USER' && ball.touchCooldown > 0.05)
    ) {
      const lungeDir = new THREE.Vector3(Math.sin(pState.facingYaw), 0, Math.cos(pState.facingYaw));
      ball.ownerId = 'USER';
      ball.lastTouchBy = 'USER';
      ball.lastTouchTeam = 'HOME';
      ball.touchCooldown = 0.32;
      ball.spin.set(0, 0, 0);
      ball.vel.set(lungeDir.x * 7.5, 0, lungeDir.z * 7.5);
      playBallKickSfx(0.56);
    }
  } else if (pState.fakeShotAnimTimer > 0) {
    if (pState.fakeShotAnimTimer < 0.22) {
      pState.vel.multiplyScalar(Math.max(0, 1 - 1.5 * dt));
    }
  } else {
    const accelRate = 10.2 + accel01 * 9.2;
    pState.vel.x += (tmpWish.x * targetSpeed - pState.vel.x) * Math.min(1, accelRate * dt);
    pState.vel.z += (tmpWish.z * targetSpeed - pState.vel.z) * Math.min(1, accelRate * dt);
  }

  pState.pos.addScaledVector(pState.vel, dt);
  pState.pos.x = Math.max(-PITCH.HALF_W - 1.5, Math.min(PITCH.HALF_W + 1.5, pState.pos.x));
  pState.pos.z = Math.max(-PITCH.HALF_L - 1.5, Math.min(PITCH.HALF_L + 1.5, pState.pos.z));

  // Regra FIFA: enquanto o goleiro rival segura a bola nas mãos, você deve dar espaço fora da grande área!
  if (ball.ownerId === 'AWAY_GK' && pState.pos.z < -PITCH.HALF_L + 18.5) {
    pState.pos.z = Math.min(-PITCH.HALF_L + 18.5, pState.pos.z + 9.5 * dt);
    if (pState.vel.z < 0) pState.vel.z = 0;
  }

  const enduranceFactor = 1.25 - (attrs.stamina / 99) * 0.55;
  if (canSprint && wishMag > 0.2) {
    pState.stamina = Math.max(0, pState.stamina - 7.2 * enduranceFactor * dt);
  } else {
    pState.stamina = Math.min(pState.maxStamina, pState.stamina + 4.2 * dt);
  }

  const horizSpeed = Math.hypot(pState.vel.x, pState.vel.z);
  if (horizSpeed > 0.25) {
    const desiredYaw = Math.atan2(pState.vel.x, pState.vel.z);
    const turnRate = pState.fakeShotAnimTimer > 0 ? 24 : 11.5 + (attrs.agility / 99) * 7;
    pState.facingYaw += shortestAngleDiff(pState.facingYaw, desiredYaw) * Math.min(1, turnRate * dt);
  }

  // 2. Domínio magnético de passe amigo e condução da bola
  const isIncomingFriendlyPass =
    ball.ownerId === null &&
    ball.lastTouchTeam === 'HOME' &&
    ball.lastTouchBy !== null &&
    ball.lastTouchBy !== 'USER';

  // Micro-assistência de posicionamento p/ fechar na linha de recepção quando um companheiro toca pra você!
  if (isIncomingFriendlyPass && pState.slideTimer <= 0) {
    const rawDist = Math.hypot(ball.pos.x - pState.pos.x, ball.pos.z - pState.pos.z);
    const ballHorizSpd = Math.hypot(ball.vel.x, ball.vel.z);
    if (rawDist < 3.6 && rawDist > 0.35 && ball.pos.y < 2.1 && ballHorizSpd > 2.2) {
      const toPlayerX = pState.pos.x - ball.pos.x;
      const toPlayerZ = pState.pos.z - ball.pos.z;
      const approaching = toPlayerX * ball.vel.x + toPlayerZ * ball.vel.z > -2.5;
      if (approaching) {
        const pullStep = Math.min(rawDist * 0.45, 4.4 * dt);
        pState.pos.x += ((ball.pos.x - pState.pos.x) / rawDist) * pullStep;
        pState.pos.z += ((ball.pos.z - pState.pos.z) / rawDist) * pullStep;
      }
    }
  }

  const distToBall = Math.hypot(ball.pos.x - pState.pos.x, ball.pos.z - pState.pos.z);
  const isOpponentPassInFlight =
    ball.ownerId === null && ball.lastTouchTeam === 'AWAY' && ball.lastTouchBy !== null;
  const controlRadius = isIncomingFriendlyPass
    ? 1.58 + attrCurve01(attrs.ballControl) * 0.48
    : isOpponentPassInFlight
      ? 0.98 + attrCurve01(attrs.interceptions) * 0.48 + attrCurve01(attrs.ballControl) * 0.16
      : 0.98 + attrCurve01(attrs.ballControl) * 0.42;
  const maxTrapHeight = isIncomingFriendlyPass ? 2.05 : 1.6;

  const isProtectedAwayGkKick =
    ball.lastTouchBy === 'AWAY_GK' && ball.pos.z < -PITCH.HALF_L + 22.0;

  if (
    !isProtectedAwayGkKick &&
    ball.ownerId === null &&
    ball.touchCooldown <= 0 &&
    distToBall < controlRadius &&
    ball.pos.y < maxTrapHeight
  ) {
    ball.ownerId = 'USER';
    ball.lastTouchBy = 'USER';
    ball.lastTouchTeam = 'HOME';
    ball.spin.set(0, 0, 0);
  } else if (
    // DESARME AUTOMÁTICO POR CONTATO DIRETO: se você fechar o corpo em cima da bola do adversário, você rouba!
    ball.ownerId !== null &&
    ball.ownerId.startsWith('AWAY_') &&
    ball.ownerId !== 'AWAY_GK' &&
    ball.touchCooldown <= 0 &&
    distToBall < 1.32 + (attrs.tackling / 99) * 0.35 &&
    ball.pos.y < 1.5
  ) {
    ball.ownerId = 'USER';
    ball.lastTouchBy = 'USER';
    ball.lastTouchTeam = 'HOME';
    ball.touchCooldown = 0.38;
    ball.spin.set(0, 0, 0);
    playBallKickSfx(0.45);
  }

  if (ball.ownerId === 'USER') {
    const footSide = player.preferredFoot === 'ESQUERDA' ? -0.14 : 0.14;
    const leadDist =
      pState.fakeShotAnimTimer > 0
        ? 0.52
        : input.closeControlHeld
          ? 0.48
          : canSprint
            ? 0.74
            : 0.58;
    const sinY = Math.sin(pState.facingYaw);
    const cosY = Math.cos(pState.facingYaw);

    const targetBx = pState.pos.x + sinY * leadDist + cosY * footSide;
    const targetBz = pState.pos.z + cosY * leadDist - sinY * footSide;

    const snapRate = pState.fakeShotAnimTimer > 0 ? 34 : 22;
    ball.pos.x += (targetBx - ball.pos.x) * Math.min(1, snapRate * dt);
    ball.pos.z += (targetBz - ball.pos.z) * Math.min(1, snapRate * dt);
    ball.pos.y = PITCH.BALL_RADIUS;
    ball.vel.copy(pState.vel);
  }

  // 3. Ações com bola vs Sem bola (A pede passe na hora!)
  let kicked: KickKind | null = null;
  let calledForBall: 'PASS' | 'THROUGH' | 'CROSS' | null = null;
  let commandedMateShoot = false;
  let triggeredFakeShotDirX: number | null = null;
  let throughBallTarget: THREE.Vector3 | null = null;

  const canStrike =
    ball.ownerId === 'USER' ||
    (ball.ownerId === null && distToBall < 1.45 && ball.pos.y < 1.85);

  // FINGIR CHUTE (B depois A, ou X depois A)
  if (
    canStrike &&
    (pState.chargeIntent === 'SHOT' ||
      pState.chargeIntent === 'CROSS' ||
      pState.windupTimer > 0) &&
    input.passJustPressed
  ) {
    const fakedDirX = pState.pos.x >= 0 ? -1 : 1;
    pState.chargeIntent = null;
    pState.windupTimer = 0;
    pState.powerCharge01 = 0;
    pState.chargingFinesse = false;
    pState.chargingChip = false;
    pState.hudPower01 = 0;
    pState.hudPowerHoldTimer = 0;
    pState.suppressButtonsUntilRelease = true;
    pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';

    const cutDir = new THREE.Vector3();
    if (wishMag > 0.16) {
      cutDir.copy(tmpWish);
    } else {
      const sideSign = player.preferredFoot === 'ESQUERDA' ? -1 : 1;
      const cutYaw = pState.facingYaw + sideSign * 1.02;
      cutDir.set(Math.sin(cutYaw), 0, Math.cos(cutYaw)).normalize();
    }

    const burstSpd = 8.2 + (attrs.dribbling / 99) * 2.5 + (attrs.agility / 99) * 1.1;
    pState.vel.set(cutDir.x * burstSpd, 0, cutDir.z * burstSpd);
    pState.facingYaw = Math.atan2(cutDir.x, cutDir.z);
    pState.fakeShotAnimTimer = 0.34;
    ball.ownerId = 'USER';
    ball.lastTouchBy = 'USER';
    ball.lastTouchTeam = 'HOME';
    playBallKickSfx(0.28);
    triggeredFakeShotDirX = fakedDirX;

    return {
      kicked: null,
      calledForBall: null,
      commandedMateShoot: false,
      triggeredFakeShotDirX,
      throughBallTarget: null,
    };
  }

  const executeStrike = (
    intent: 'SHOT' | 'PASS' | 'THROUGH' | 'CROSS',
    power: number,
    isFinesse: boolean,
    isChip: boolean,
  ) => {
    const baseAim = wishMag > 0.18 ? tmpWish.clone() : tmpForward.clone();
    const finSkill = attrCurve01(attrs.finishing);
    const balSkill = attrCurve01(attrs.balance);
    const shotPwrSkill = attrCurve01(attrs.shotPower);
    const distFromGoalLine = Math.max(3.5, Math.abs(-PITCH.HALF_L - ball.pos.z));

    ball.ownerId = null;
    ball.lastTouchBy = 'USER';
    ball.lastTouchTeam = 'HOME';
    ball.touchCooldown = 0.24;

    if (intent === 'SHOT') {
      // MIRA SEMI-ASSISTIDA REALISTA: premia equilíbrio corporal, ângulo limpo, espaço livre da zaga e evolução de OVR!
      const bestSide = pickSmartBestCornerSign(ball.pos, gkPos, input.moveX);
      const longSkill = attrCurve01(attrs.longShots);
      const effectiveSkill =
        distFromGoalLine > 16.5 ? finSkill * 0.38 + longSkill * 0.62 : finSkill;

      const toGoalLen = Math.max(1, Math.hypot(-ball.pos.x, -PITCH.HALF_L - ball.pos.z));
      const gDirX = -ball.pos.x / toGoalLen;
      const gDirZ = (-PITCH.HALF_L - ball.pos.z) / toGoalLen;
      const faceX = Math.sin(pState.facingYaw);
      const faceZ = Math.cos(pState.facingYaw);
      const bodyAlign01 = Math.max(0, Math.min(1, (faceX * gDirX + faceZ * gDirZ + 0.15) / 1.15));
      const angleOpen01 = Math.max(0.28, Math.abs(gDirZ));
      const sprintPenalty = (canSprint && horizSpeed > 7.1 ? 1.0 : 0.0) * (1.15 - balSkill * 0.42);
      const defPressurePenalty =
        nearestContest && nearestContest.dist < 2.25
          ? ((2.25 - nearestContest.dist) / 2.25) * (1.28 - balSkill * 0.65)
          : 0;
      const stickAim01 = Math.min(1, Math.abs(input.moveX) / 0.72);

      if (isChip) {
        // CAVADINHA (LB + B): Parábola gravitacional pura (sobe redondinha e cai de cima pra baixo no gol!)
        pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';
        const errorX =
          (Math.random() - 0.5) *
          ((1 - finSkill) * 1.55 + sprintPenalty * 0.65 + defPressurePenalty * 0.9);
        const targetX = bestSide * (1.75 + finSkill * 1.12) + errorX;
        const dx = targetX - ball.pos.x;
        const dz = -PITCH.HALF_L + 0.95 - ball.pos.z;
        const rawDist = Math.max(3.8, Math.hypot(dx, dz));
        const dirX = dx / rawDist;
        const dirZ = dz / rawDist;

        const g = Math.abs(BALL_AERO.GRAVITY);
        const carryDist = Math.min(rawDist + 0.6, 6.2 + power * 13.5);
        const overChip = power > 0.8 ? (power - 0.8) * 7.5 : 0;
        const peakH = 2.25 + power * 1.05 + overChip;

        const vy0 = Math.sqrt(2 * g * Math.max(1.2, peakH - ball.pos.y));
        const tUp = vy0 / g;
        const tDown = Math.sqrt((2 * Math.max(0.4, peakH - 0.55)) / g);
        const totalFlightT = (tUp + tDown) * 0.94;
        const horizSpd = carryDist / totalFlightT;

        ball.vel.set(dirX * horizSpd, vy0, dirZ * horizSpd);
        ball.spin.set(0, 0, 0);
        pState.facingYaw = Math.atan2(dirX, dirZ);
        kicked = 'CHIP_SHOT';
        playBallKickSfx(0.42 + power * 0.25);
      } else if (isFinesse) {
        // CHUTE COLOCADO CHAPADO (RB + B) — FÍSICA REAL DE FORA PRA DENTRO + PERNA DE TRÁS CORRETA:
        let targetCornerSign: -1 | 1;
        if (ball.pos.x < -0.9) {
          targetCornerSign = 1;
        } else if (ball.pos.x > 0.9) {
          targetCornerSign = -1;
        } else if (input.moveX > 0.22) {
          targetCornerSign = 1;
        } else if (input.moveX < -0.22) {
          targetCornerSign = -1;
        } else {
          targetCornerSign = player.preferredFoot === 'ESQUERDA' ? -1 : 1;
        }

        pState.lastKickUsedLeftFoot = targetCornerSign === -1;

        const farPenalty =
          distFromGoalLine > 17.5
            ? (distFromGoalLine - 17.5) * (distFromGoalLine > 27 ? 0.28 : 0.16)
            : 0;
        const dispersion =
          (1 - effectiveSkill) * 1.95 +
          sprintPenalty * 0.95 +
          (1 - bodyAlign01) * (1.28 - balSkill * 0.45) +
          defPressurePenalty * 1.35 +
          farPenalty;
        const cornerTuck =
          (2.05 + effectiveSkill * 1.15 + stickAim01 * 0.45) *
          (0.7 + 0.3 * bodyAlign01) *
          (0.75 + 0.25 * angleOpen01);
        const targetX = targetCornerSign * cornerTuck + (Math.random() - 0.5) * dispersion;

        const overLift = power > 0.78 ? (power - 0.78) * 13.5 : 0;
        const targetY =
          0.65 +
          power * 1.92 +
          overLift +
          (Math.random() - 0.42) * ((1 - effectiveSkill) * 0.7 + defPressurePenalty * 0.45);

        const horizSpd = (23.8 + shotPwrSkill * 9.8) * (0.68 + power * 0.34);
        const distanceSpinScale = Math.max(0.65, Math.min(1.08, 22 / distFromGoalLine));
        const spinY = targetCornerSign * (17.5 + effectiveSkill * 6.8) * distanceSpinScale;
        const spinX = -2.0;

        const solvedVel = solveTenseShotVelocity(
          ball.pos,
          targetX,
          targetY,
          horizSpd,
          spinX,
          spinY,
        );
        ball.vel.copy(solvedVel);
        ball.spin.set(spinX, spinY, 0);
        pState.facingYaw = Math.atan2(solvedVel.x, solvedVel.z);
        kicked = 'FINESSE_SHOT';
        playBallKickSfx(0.58 + power * 0.36);
      } else {
        // CHUTE FORTE (B): letal se você limpar o lance e bater equilibrado na área; difícil prensado ou de longe com OVR baixo!
        pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';
        const distPenalty =
          distFromGoalLine > 16.0
            ? (distFromGoalLine - 16.0) * (distFromGoalLine > 26.5 ? 0.27 : 0.15)
            : 0;
        const dispersion =
          (1 - effectiveSkill) * 2.35 +
          sprintPenalty * 1.1 +
          (1 - bodyAlign01) * (1.42 - balSkill * 0.48) +
          defPressurePenalty * 1.5 +
          distPenalty;
        const cornerReach =
          (1.48 + effectiveSkill * 1.32 + stickAim01 * 0.62) *
          (0.66 + 0.34 * bodyAlign01) *
          (0.72 + 0.28 * angleOpen01);
        const targetX = bestSide * cornerReach + (Math.random() - 0.5) * dispersion;

        const overPowerLift =
          power > 0.76 ? (power - 0.76) * 15.0 * (1.35 - effectiveSkill * 0.6) : 0;
        const targetY =
          0.42 +
          power * 2.08 +
          overPowerLift +
          (Math.random() - 0.4) *
            ((1 - effectiveSkill) * 0.82 + sprintPenalty * 0.35 + defPressurePenalty * 0.5);

        const maxShotSpd = 24.5 + shotPwrSkill * 14.5;
        const horizSpd = maxShotSpd * (0.62 + power * 0.38);
        const spinX = -3.4;
        const spinY = (Math.random() - 0.5) * 2.2;

        const solvedVel = solveTenseShotVelocity(
          ball.pos,
          targetX,
          targetY,
          horizSpd,
          spinX,
          spinY,
        );
        ball.vel.copy(solvedVel);
        ball.spin.set(spinX, spinY, 0);
        pState.facingYaw = Math.atan2(solvedVel.x, solvedVel.z);
        kicked = 'POWER_SHOT';
        playBallKickSfx(0.62 + power * 0.38);
      }
    } else if (intent === 'PASS') {
      pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';
      const toMate = new THREE.Vector3(
        teammatePos.x + teammateVel.x * 0.25 - ball.pos.x,
        0,
        teammatePos.z + teammateVel.z * 0.25 - ball.pos.z,
      );
      const mateDist = toMate.length();
      const mateDir = mateDist > 0.4 ? toMate.clone().normalize() : baseAim.clone();

      const align = baseAim.dot(mateDir);
      const dir =
        align > 0.48
          ? baseAim.clone().lerp(mateDir, 0.84).normalize()
          : align > 0.12 && wishMag < 0.22
            ? mateDir
            : baseAim.clone();

      const spd = 15.5 + power * (14.5 + (attrs.shortPass / 99) * 4.5);
      ball.pos.y = PITCH.BALL_RADIUS;
      ball.vel.set(dir.x * spd, 0, dir.z * spd);
      ball.spin.set(0, 0, 0);
      pState.facingYaw = Math.atan2(dir.x, dir.z);
      kicked = 'GROUND_PASS';
      playBallKickSfx(0.42 + power * 0.35);
    } else if (intent === 'THROUGH') {
      pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';
      const leadDepth = 6.2 + power * 9.5;
      // Mantém o corredor real do companheiro (sem puxar pontas pro meio da zaga!)
      const rawTx = teammatePos.x + teammateVel.x * 0.52 + (wishMag > 0.25 ? baseAim.x * 2.2 : 0);
      const idealTx = Math.max(-PITCH.HALF_W + 2.8, Math.min(PITCH.HALF_W - 2.8, rawTx));
      const idealTz = Math.max(
        -PITCH.HALF_L + 5.0,
        Math.min(PITCH.HALF_L - 6, teammatePos.z - leadDepth),
      );

      throughBallTarget = new THREE.Vector3(idealTx, 0, idealTz);
      const dx = idealTx - ball.pos.x;
      const dz = idealTz - ball.pos.z;
      const passDist = Math.max(2.0, Math.hypot(dx, dz));
      const dirX = dx / passDist;
      const dirZ = dz / passDist;

      const solvedSpd = Math.min(29.5, Math.max(19.0, 17.5 + power * 11.5));
      ball.pos.y = PITCH.BALL_RADIUS;
      ball.vel.set(dirX * solvedSpd, 0, dirZ * solvedSpd);
      ball.spin.set(0, 0, 0);
      pState.facingYaw = Math.atan2(dirX, dirZ);
      kicked = 'THROUGH_BALL';
      playBallKickSfx(0.5 + power * 0.35);
    } else if (intent === 'CROSS') {
      pState.lastKickUsedLeftFoot = player.preferredFoot === 'ESQUERDA';
      const desiredRange = 10.5 + power * (26.0 + (attrs.longPass / 99) * 6.0);
      let dir = baseAim.clone();

      const mateBoxSpot = new THREE.Vector3(
        teammatePos.x + teammateVel.x * 0.55,
        0,
        Math.max(-PITCH.HALF_L + 6.0, Math.min(teammatePos.z - 2.5, -PITCH.HALF_L + 13.0)),
      );
      const toBoxMate = mateBoxSpot.clone().sub(new THREE.Vector3(ball.pos.x, 0, ball.pos.z));
      if (toBoxMate.length() > 3) {
        const mateSpotDir = toBoxMate.clone().normalize();
        const onWing = Math.abs(ball.pos.x) > 11.0 && ball.pos.z < -PITCH.HALF_L + 30.0;
        if (baseAim.dot(mateSpotDir) > 0.5 || (onWing && wishMag < 0.22)) {
          dir = dir.lerp(mateSpotDir, 0.78).normalize();
        }
      }

      const horizSpd = 14.0 + power * (16.5 + (attrs.longPass / 99) * 4.0);
      const flightTime = Math.min(1.85, Math.max(0.55, desiredRange / horizSpd));
      const loftY = Math.min(
        13.2,
        Math.max(5.6, 0.5 * Math.abs(BALL_AERO.GRAVITY) * flightTime * 0.88),
      );

      const inwardSpinY = ball.pos.x > 3 ? 9.5 : ball.pos.x < -3 ? -9.5 : 0;
      ball.vel.set(dir.x * horizSpd, loftY, dir.z * horizSpd);
      ball.spin.set(-4.5, inwardSpinY, 0);
      pState.facingYaw = Math.atan2(dir.x, dir.z);
      kicked = 'LOB_CROSS';
      playBallKickSfx(0.52 + power * 0.42);
    }

    pState.kickAnimTimer = 0.28;
  };

  if (pState.windupTimer > 0) {
    if (!canStrike) {
      pState.windupTimer = 0;
      pState.lockedIntent = null;
    } else {
      pState.windupTimer -= dt;
      if (pState.windupTimer <= 0 && pState.lockedIntent) {
        const intent = pState.lockedIntent;
        const pwr = pState.lockedPower01;
        const fin = pState.chargingFinesse || input.finesseHeld;
        const chp = pState.chargingChip || input.chipHeld;
        pState.lockedIntent = null;
        pState.chargingFinesse = false;
        pState.chargingChip = false;
        executeStrike(intent, pwr, fin, chp);
      }
    }
    return { kicked, calledForBall, commandedMateShoot, triggeredFakeShotDirX, throughBallTarget };
  }

  if (canStrike && !pState.suppressButtonsUntilRelease) {
    if (pState.chargeIntent === null) {
      if (input.shootHeld) {
        pState.chargeIntent = 'SHOT';
        pState.powerCharge01 = 0.08;
        pState.chargingFinesse = input.finesseHeld;
        pState.chargingChip = input.chipHeld;
      } else if (input.passHeld) {
        pState.chargeIntent = 'PASS';
        pState.powerCharge01 = 0.1;
      } else if (input.throughHeld) {
        pState.chargeIntent = 'THROUGH';
        pState.powerCharge01 = 0.1;
      } else if (input.lobHeld) {
        pState.chargeIntent = 'CROSS';
        pState.powerCharge01 = 0.1;
      }
    }

    if (pState.chargeIntent !== null) {
      const chargeSpeed =
        pState.chargeIntent === 'SHOT'
          ? 1.65
          : pState.chargeIntent === 'CROSS'
            ? 1.85
            : 2.45;
      pState.powerCharge01 = Math.min(1, pState.powerCharge01 + dt * chargeSpeed);
      if (pState.chargeIntent === 'SHOT') {
        if (input.finesseHeld) pState.chargingFinesse = true;
        if (input.chipHeld) pState.chargingChip = true;
      }
      pState.hudPower01 = pState.powerCharge01;
      pState.hudPowerHoldTimer = 0.38;

      const stillHeld =
        (pState.chargeIntent === 'SHOT' && input.shootHeld) ||
        (pState.chargeIntent === 'PASS' && input.passHeld) ||
        (pState.chargeIntent === 'THROUGH' && input.throughHeld) ||
        (pState.chargeIntent === 'CROSS' && input.lobHeld);

      if (!stillHeld || pState.powerCharge01 >= 0.995) {
        const intent = pState.chargeIntent;
        const power = Math.max(0.16, pState.powerCharge01);
        pState.chargeIntent = null;
        pState.powerCharge01 = 0;
        pState.hudPower01 = power;
        pState.hudPowerHoldTimer = 0.38;

        if (intent === 'SHOT' || intent === 'CROSS') {
          pState.windupTimer = 0.135;
          pState.lockedPower01 = power;
          pState.lockedIntent = intent;
        } else {
          const fin = pState.chargingFinesse;
          const chp = pState.chargingChip;
          pState.chargingFinesse = false;
          pState.chargingChip = false;
          executeStrike(intent, power, fin, chp);
        }
      }
    }
  } else if (!canStrike && !pState.suppressButtonsUntilRelease) {
    // SEM A BOLA:
    // - Se um COMPANHEIRO está com a bola: A pede passe no pé, Y pede enfiada, X pede cruzamento/virada, B pede chute!
    // - Se um ADVERSÁRIO está com a bola: A dá o BOTE em pé, X dá o CARRINHO!
    pState.chargeIntent = null;
    pState.powerCharge01 = 0;
    pState.chargingFinesse = false;
    pState.chargingChip = false;

    const teammateHasBall =
      ball.ownerId === 'MATE' ||
      (ball.ownerId !== null && ball.ownerId.startsWith('HOME_') && ball.ownerId !== 'USER');
    const opponentHasBall =
      ball.ownerId !== null && ball.ownerId.startsWith('AWAY_') && ball.ownerId !== 'AWAY_GK';

    if (teammateHasBall && input.shootJustPressed) {
      commandedMateShoot = true;
    } else if (opponentHasBall && input.passJustPressed) {
      // BOTE / DESARME EM PÉ (A quando defendendo!)
      const predBallX = ball.pos.x + ball.vel.x * 0.12;
      const predBallZ = ball.pos.z + ball.vel.z * 0.12;
      const lungeYaw =
        distToBall > 0.15
          ? Math.atan2(predBallX - pState.pos.x, predBallZ - pState.pos.z)
          : pState.facingYaw;
      pState.facingYaw = lungeYaw;
      pState.kickAnimTimer = 0.24;
      const tackleReach = 1.95 + (attrs.tackling / 99) * 0.55;
      if (distToBall <= tackleReach) {
        ball.ownerId = 'USER';
        ball.lastTouchBy = 'USER';
        ball.lastTouchTeam = 'HOME';
        ball.touchCooldown = 0.32;
        ball.spin.set(0, 0, 0);
        playBallKickSfx(0.48);
      } else if (distToBall < 4.8) {
        pState.vel.x += Math.sin(lungeYaw) * 5.0;
        pState.vel.z += Math.cos(lungeYaw) * 5.0;
      }
    } else if (input.passJustPressed) {
      calledForBall = 'PASS';
    } else if (input.throughJustPressed && !opponentHasBall) {
      calledForBall = 'THROUGH';
    } else if (input.lobOrSlideJustPressed) {
      if (teammateHasBall) {
        calledForBall = 'CROSS';
      } else if (pState.slideTimer <= 0 && distToBall < 5.6 && (opponentHasBall || ball.ownerId === null)) {
        const predX = ball.pos.x + ball.vel.x * 0.18;
        const predZ = ball.pos.z + ball.vel.z * 0.18;
        const lungeYaw =
          distToBall > 0.15
            ? Math.atan2(predX - pState.pos.x, predZ - pState.pos.z)
            : pState.facingYaw;
        pState.facingYaw = lungeYaw;
        pState.slideTimer = 0.46;
        const slideBoost = Math.max(horizSpeed * 1.35, 11.8 + (attrs.tackling / 99) * 1.6);
        pState.vel.set(Math.sin(lungeYaw) * slideBoost, 0, Math.cos(lungeYaw) * slideBoost);
        playBallKickSfx(0.32);
      } else if (!opponentHasBall) {
        calledForBall = 'CROSS';
      }
    }
  }

  return { kicked, calledForBall, commandedMateShoot, triggeredFakeShotDirX, throughBallTarget };
}

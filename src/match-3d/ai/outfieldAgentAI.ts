import * as THREE from 'three';
import { ClubData, SquadPosition } from '../../data/clubs/types';
import { PitchLineupPlayer } from '../../features/career-hub/match-day/buildMatchLineup';
import {
  CareerPlayer,
  HairStyleCode,
} from '../../domains/player/playerTypes';
import { PositionCode } from '../../shared/types/common';
import {
  animatePitchActor,
  createPitchFootballerActor,
  PitchActorInstance,
  PitchPoseState,
} from '../actors/pitchActorRig';
import { playBallKickSfx } from '../audio/matchAudio';
import { BALL_AERO, BallState } from '../physics/ballPhysics';
import { PITCH } from '../physics/pitchConstants';
import { TacticalFormationSpec, TacticalSlotSpec } from './tacticalFormations';
import {
  AssignedAgentDirective,
  TacticalParticipantSnapshot,
  TeamTacticalCoordinatorState,
} from './teamCoordinatorAI';

export interface OutfieldAIAgent {
  id: string;
  teamSide: 'HOME' | 'AWAY';
  attackDir: -1 | 1;
  shirtName: string;
  jersey: number;
  ovr: number;
  slot: TacticalSlotSpec;
  profile: CareerPlayer;
  actor: PitchActorInstance;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facingYaw: number;
  maxSprintSpeed: number;
  baseJogSpeed: number;
  kickAnimTimer: number;
  slideTimer: number;
  tackleCooldown: number;
  fakeShotFreezeTimer: number;
  decisionTimer: number;
  carryTime: number;
  minHoldTime: number;
  /** Tempo cercando de perto antes de dar o bote (evita roubar instantaneamente sem dar tempo de pensar!) */
  engageTimer: number;
}

export interface OutfieldStepEvents {
  passedToId: string | null;
  shotTakenBy: string | null;
}

const SKIN_PALETTE = ['#F5CBA7', '#E0AC69', '#C68642', '#8D5524', '#5C3818', '#F1C27D'];
const HAIR_STYLES: HairStyleCode[] = [
  'CURTO',
  'DEGRADE',
  'TOPETE',
  'ARREPIADO',
  'AFRO',
  'TRANCA',
  'RASPADO',
  'COQUE',
  'MOICANO',
];
const HAIR_COLORS = ['#111827', '#1F2937', '#451A03', '#92400E', '#D97706', '#090D16'];
const BOOT_COLORS = ['#F8FAFC', '#10B981', '#F59E0B', '#38BDF8', '#EF4444', '#A855F7'];

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function clampAttr(v: number): number {
  return Math.max(42, Math.min(97, Math.round(v)));
}

function buildAttributesFromOvrAndRole(
  ovr: number,
  role: SquadPosition,
): CareerPlayer['attributes'] {
  const isFast = role === 'PE' || role === 'PD' || role === 'LE' || role === 'LD' || role === 'ATA';
  const isFinisher = role === 'ATA' || role === 'SA' || role === 'PE' || role === 'PD';
  const isPlaymaker = role === 'MEI' || role === 'MC' || role === 'VOL';
  const isDefender = role === 'ZAG' || role === 'LE' || role === 'LD' || role === 'VOL';

  return {
    acceleration: clampAttr(ovr + (isFast ? 5 : -2)),
    sprintSpeed: clampAttr(ovr + (isFast ? 6 : -2)),
    agility: clampAttr(ovr + (isFast || isPlaymaker ? 3 : -3)),
    balance: clampAttr(ovr),
    stamina: clampAttr(ovr + 3),
    strength: clampAttr(ovr + (isDefender ? 5 : -1)),
    finishing: clampAttr(ovr + (isFinisher ? 4 : isPlaymaker ? -4 : -14)),
    shotPower: clampAttr(ovr + (isFinisher ? 3 : 0)),
    longShots: clampAttr(ovr + (isPlaymaker || isFinisher ? 2 : -10)),
    positioning: clampAttr(ovr + 2),
    shortPass: clampAttr(ovr + (isPlaymaker ? 5 : 1)),
    longPass: clampAttr(ovr + (isPlaymaker ? 4 : 0)),
    dribbling: clampAttr(ovr + (isFast || isPlaymaker ? 3 : -6)),
    ballControl: clampAttr(ovr + 2),
    tackling: clampAttr(ovr + (isDefender ? 6 : -14)),
    interceptions: clampAttr(ovr + (isDefender ? 5 : -10)),
  };
}

export function createOutfieldAgentsForTeam(
  teamSide: 'HOME' | 'AWAY',
  attackDir: -1 | 1,
  renderClub: ClubData,
  formation: TacticalFormationSpec,
  starters: PitchLineupPlayer[],
  userSlotIndex: number | null,
): OutfieldAIAgent[] {
  const outfieldStarters = starters.filter((s) => s.slotLabel !== 'GK' && !s.isUserPro);
  const usedStarterIds = new Set<string>();
  const agents: OutfieldAIAgent[] = [];

  for (const slot of formation.outfieldSlots) {
    if (teamSide === 'HOME' && userSlotIndex === slot.slotIndex) {
      continue; // Esse slot pertence ao jogador controlado pelo usuário!
    }

    const picked =
      outfieldStarters.find(
        (p) => !usedStarterIds.has(p.id) && p.slotLabel === slot.roleLabel,
      ) ??
      outfieldStarters.find(
        (p) => !usedStarterIds.has(p.id) && slot.acceptedPositions.includes(p.slotLabel),
      ) ??
      outfieldStarters.find((p) => !usedStarterIds.has(p.id));

    if (picked) usedStarterIds.add(picked.id);

    const h = hashStr(`${teamSide}_${slot.slotIndex}_${picked?.id ?? slot.roleLabel}`);
    const shirtName = (picked?.displayName ?? slot.roleLabel).slice(0, 12).toUpperCase();
    const jersey = picked?.jersey ?? slot.slotIndex + 2;
    const ovr = picked?.ovr ?? renderClub.squadAvgOvr;
    const posCode: PositionCode =
      slot.roleLabel === 'GK' ? 'ZAG' : (slot.roleLabel as PositionCode);
    const attrs = buildAttributesFromOvrAndRole(ovr, slot.roleLabel);

    const profile: CareerPlayer = {
      fullName: picked?.displayName ?? `${slot.roleLabel} #${jersey}`,
      shirtName,
      shirtNumber: jersey,
      age: 20 + (h % 12),
      birthDay: 1 + (h % 27),
      birthMonth: 1 + (h % 12),
      birthYear: 2002,
      nationality: renderClub.country,
      startingLeagueCountry: 'BRA',
      position: posCode,
      preferredFoot: slot.atkRelX < -0.2 ? 'ESQUERDA' : 'DIREITA',
      heightCm: slot.roleLabel === 'ZAG' ? 186 + (h % 7) : 175 + (h % 12),
      weightKg: slot.roleLabel === 'ZAG' ? 81 + (h % 7) : 71 + (h % 9),
      appearance: {
        skinTone: SKIN_PALETTE[h % SKIN_PALETTE.length],
        hairStyle: HAIR_STYLES[(h >> 3) % HAIR_STYLES.length],
        hairColor: HAIR_COLORS[(h >> 6) % HAIR_COLORS.length],
        facialHair: h % 3 === 0 ? 'BARBA_BAIXA' : 'LIMPO',
        eyeColor: '#2B2118',
        shirtTuck: h % 4 === 0 ? 'DENTRO_CALCAO' : 'SOLTA',
        sleeveStyle: h % 5 === 0 ? 'LONGA' : 'CURTA',
        sockHeight: h % 3 === 0 ? 'ALTO' : 'PADRAO',
        accessory: 'NENHUM',
        bootColor: BOOT_COLORS[(h >> 4) % BOOT_COLORS.length],
      },
      attributes: attrs,
      attributeXp: {
        acceleration: 0, sprintSpeed: 0, agility: 0, balance: 0, stamina: 0, strength: 0,
        finishing: 0, shotPower: 0, longShots: 0, positioning: 0, shortPass: 0, longPass: 0,
        dribbling: 0, ballControl: 0, tackling: 0, interceptions: 0,
      },
      overall: ovr,
      reputationStars: 2,
      stamina: 100,
      careerTotals: { matches: 0, goals: 0, assists: 0, threeStarMatches: 0, trophies: 0 },
    };

    const actor = createPitchFootballerActor(profile, renderClub);
    const id = `${teamSide}_${slot.slotIndex + 2}`;

    // Mesma régua física de velocidade do jogador: no mesmo nível de OVR, zagueiros sem bola acompanham!
    const spCurve = Math.pow(Math.max(0, Math.min(1, (attrs.sprintSpeed - 38) / 61)), 1.32);
    const agCurve = Math.pow(Math.max(0, Math.min(1, (attrs.agility - 38) / 61)), 1.32);
    const maxSprintSpeed = 7.65 + spCurve * 2.75;
    const baseJogSpeed = 5.35 + agCurve * 1.35;

    agents.push({
      id,
      teamSide,
      attackDir,
      shirtName,
      jersey,
      ovr,
      slot,
      profile,
      actor,
      pos: new THREE.Vector3(0, 0, 0),
      vel: new THREE.Vector3(0, 0, 0),
      facingYaw: attackDir === -1 ? Math.PI : 0,
      maxSprintSpeed,
      baseJogSpeed,
      kickAnimTimer: 0,
      slideTimer: 0,
      tackleCooldown: 0,
      fakeShotFreezeTimer: 0,
      decisionTimer: 0.15,
      carryTime: 0,
      minHoldTime: 0.3,
      engageTimer: 0,
    });
  }

  return agents;
}

function shortestYawDiff(from: number, to: number): number {
  let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Avalia segurança da linha de passe (Cover Shadow + Tempo de Interceptação dos 10 adversários) -> 0..1!
 */
export function evaluatePassLaneSafety01(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  passSpeed: number,
  opponents: TacticalParticipantSnapshot[],
): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.2) return 0.05;

  let safety = 1.0;
  for (const opp of opponents) {
    const relX = opp.pos.x - fromX;
    const relZ = opp.pos.z - fromZ;
    const proj = (relX * dx + relZ * dz) / dist;
    if (proj <= 0.25 || proj >= dist + 1.4) continue;

    const perpDist = Math.abs(relX * dz - relZ * dx) / dist;
    // Se há um adversário colado no corredor frontal (< 1.55m da linha), bloqueia passe rasteiro!
    if (perpDist < 1.55 && proj < dist - 0.6) {
      return 0.0;
    }

    const avgBallSpd = Math.max(12.5, passSpeed - 0.5 * BALL_AERO.GRASS_FRICTION * (proj / passSpeed));
    const ballTimeAtProj = proj / avgBallSpd;
    const oppReachTime = Math.max(0, perpDist - 1.18) / Math.max(6.2, opp.maxSprintSpeed * 0.96);

    const margin = oppReachTime - ballTimeAtProj;
    if (margin < 0.08) {
      return 0.02; // Sombra de marcação fechada -> seria interceptado!
    }
    if (margin < 0.42) {
      safety = Math.min(safety, 0.2 + ((margin - 0.08) / 0.34) * 0.72);
    }
  }

  return safety;
}

function solveAIShotVelocity(
  startPos: THREE.Vector3,
  goalZ: number,
  targetX: number,
  targetY: number,
  horizSpeed: number,
): THREE.Vector3 {
  const dz = goalZ - startPos.z;
  const distZ = Math.max(3.5, Math.abs(dz));
  const zSign = dz < 0 ? -1 : 1;
  const estT = distZ / Math.max(15, horizSpeed * 0.93);

  let vx = (targetX - startPos.x) / estT;
  const maxVx = horizSpeed * 0.7;
  vx = Math.max(-maxVx, Math.min(maxVx, vx));
  const vz = zSign * Math.sqrt(Math.max(120, horizSpeed * horizSpeed - vx * vx));

  const rawVy = (targetY - startPos.y - 0.5 * BALL_AERO.GRAVITY * estT * estT) / estT;
  const vy = Math.max(1.0, Math.min(8.4, rawVy));
  return new THREE.Vector3(vx, vy, vz);
}

function executeAgentPass(
  agent: OutfieldAIAgent,
  ball: BallState,
  targetX: number,
  targetZ: number,
  loftMode: 'GROUND' | 'CHIP_OVER' | 'HIGH_LOFT',
  exactToUser = false,
): void {
  ball.ownerId = null;
  ball.lastTouchBy = agent.id;
  ball.lastTouchTeam = agent.teamSide;
  ball.touchCooldown = 0.26;

  const dx = targetX - ball.pos.x;
  const dz = targetZ - ball.pos.z;
  const dist = Math.max(1.5, Math.hypot(dx, dz));
  const dirX = dx / dist;
  const dirZ = dz / dist;

  const passAccuracy = agent.profile.attributes.shortPass / 99;
  const jitter = exactToUser ? 0 : (1 - passAccuracy) * (loftMode !== 'GROUND' ? 0.75 : 0.28);
  const aimX = dirX + (Math.random() - 0.5) * (jitter / Math.max(8, dist));
  const aimZ = dirZ + (Math.random() - 0.5) * (jitter / Math.max(8, dist));
  const aimLen = Math.max(0.01, Math.hypot(aimX, aimZ));
  const nx = aimX / aimLen;
  const nz = aimZ / aimLen;

  if (loftMode === 'HIGH_LOFT') {
    const horizSpd = Math.min(25.5, Math.max(15.0, dist * 0.92));
    const tFlight = dist / horizSpd;
    const loftY = Math.min(11.4, Math.max(5.6, 0.5 * Math.abs(BALL_AERO.GRAVITY) * tFlight * 0.88));
    ball.vel.set(nx * horizSpd, loftY, nz * horizSpd);
    ball.spin.set(-3.2, 0, 0);
  } else if (loftMode === 'CHIP_OVER') {
    // Passe cavado meia-altura p/ encobrir o interceptador no meio do caminho e cair macio no seu pé!
    const horizSpd = Math.min(24.0, Math.max(15.5, 11.5 + dist * 0.45));
    const tFlight = dist / horizSpd;
    const loftY = Math.min(7.4, Math.max(4.4, 0.5 * Math.abs(BALL_AERO.GRAVITY) * tFlight * 0.82));
    ball.vel.set(nx * horizSpd, loftY, nz * horizSpd);
    ball.spin.set(-2.0, 0, 0);
  } else {
    // PASSE RASTEIRO TENSO ESTILO FIFA (vy = 0 colado na grama, forte e rápido no pé!)
    const spd = Math.min(29.5, Math.max(19.0, 15.0 + dist * 0.52));
    ball.pos.y = PITCH.BALL_RADIUS;
    ball.vel.set(nx * spd, 0, nz * spd);
    ball.spin.set(0, 0, 0);
  }

  agent.facingYaw = Math.atan2(nx, nz);
  agent.kickAnimTimer = 0.26;
  agent.carryTime = 0;
  playBallKickSfx(loftMode !== 'GROUND' ? 0.54 : 0.48);
}

function executeAgentShot(
  agent: OutfieldAIAgent,
  ball: BallState,
  oppGkPos: THREE.Vector3,
): void {
  const goalZ = agent.attackDir * PITCH.HALF_L;
  const distToGoal = Math.hypot(ball.pos.x, goalZ - ball.pos.z);
  const openLeft = oppGkPos.x - -PITCH.GOAL_HALF_W;
  const openRight = PITCH.GOAL_HALF_W - oppGkPos.x;
  const side = openRight >= openLeft ? 1 : -1;

  const finCurve = Math.pow(Math.max(0, Math.min(1, (agent.profile.attributes.finishing - 38) / 61)), 1.32);
  const longCurve = Math.pow(Math.max(0, Math.min(1, (agent.profile.attributes.longShots - 38) / 61)), 1.32);
  const pwrCurve = Math.pow(Math.max(0, Math.min(1, (agent.profile.attributes.shotPower - 38) / 61)), 1.32);

  const effectiveSkill = distToGoal > 16.5 ? finCurve * 0.3 + longCurve * 0.7 : finCurve;
  const distScatter =
    distToGoal > 16.0 ? (distToGoal - 16.0) * (0.24 - longCurve * 0.1) : 0;
  const scatter = (1 - effectiveSkill) * 2.35 + distScatter;
  const targetX = side * (1.72 + effectiveSkill * 1.05) + (Math.random() - 0.5) * scatter;
  const targetY = 0.5 + Math.random() * (1.75 + (1 - effectiveSkill) * 0.65);
  const horizSpd = 23.2 + pwrCurve * 11.2;

  const solved = solveAIShotVelocity(ball.pos, goalZ, targetX, targetY, horizSpd);
  ball.ownerId = null;
  ball.lastTouchBy = agent.id;
  ball.lastTouchTeam = agent.teamSide;
  ball.touchCooldown = 0.34;
  ball.vel.copy(solved);
  ball.spin.set(-2.5, (Math.random() - 0.5) * 3.0, 0);

  agent.facingYaw = Math.atan2(solved.x, solved.z);
  agent.kickAnimTimer = 0.3;
  agent.carryTime = 0;
  playBallKickSfx(0.76);
}

/**
 * Seleciona automaticamente o melhor companheiro na direção em que o USUÁRIO apontou o analógico + força!
 * (Estilo passe semi-assistido do FIFA: toque curto pega o mais próximo no cone; barra cheia pega o mais fundo!)
 */
export function selectBestTeammateForUserKick(
  userPos: THREE.Vector3,
  aimDirX: number,
  aimDirZ: number,
  hasExplicitStickAim: boolean,
  power01: number,
  intent: 'PASS' | 'THROUGH' | 'CROSS',
  homeAgents: OutfieldAIAgent[],
  opponents: TacticalParticipantSnapshot[],
): OutfieldAIAgent | null {
  if (homeAgents.length === 0) return null;

  const idealDist =
    intent === 'PASS'
      ? 8 + power01 * 24
      : intent === 'THROUGH'
        ? 11 + power01 * 24
        : 14 + power01 * 28;

  let best: OutfieldAIAgent | null = null;
  let bestScore = -999;

  for (const mate of homeAgents) {
    const dx = mate.pos.x - userPos.x;
    const dz = mate.pos.z - userPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.2 || dist > 56) continue;

    const dirX = dx / dist;
    const dirZ = dz / dist;
    const dot = dirX * aimDirX + dirZ * aimDirZ;

    // Se o jogador inclinou o analógico, exige estar dentro de um cone amplo (~75°); senão busca à frente!
    if (hasExplicitStickAim && dot < 0.22) continue;
    if (!hasExplicitStickAim && dot < -0.15) continue;

    const distDiff = Math.abs(dist - idealDist);
    const distScore = Math.max(0, 1 - distDiff / 24);
    const laneSafety = evaluatePassLaneSafety01(
      userPos.x,
      userPos.z,
      mate.pos.x,
      mate.pos.z,
      19,
      opponents,
    );

    const score =
      dot * 0.58 +
      distScore * 0.22 +
      laneSafety * 0.24 +
      (userPos.z < -PITCH.HALF_L + 18.5 &&
      Math.abs(userPos.x) > 3.8 &&
      Math.abs(mate.pos.x) < 9.2 &&
      mate.pos.z < -PITCH.HALF_L + 17.5
        ? 0.34
        : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }

  if (best) return best;

  // Fallback: companheiro mais alinhado na direção apontada
  return [...homeAgents].sort((a, b) => {
    const da = Math.hypot(a.pos.x - userPos.x, a.pos.z - userPos.z);
    const db = Math.hypot(b.pos.x - userPos.x, b.pos.z - userPos.z);
    const dotA = ((a.pos.x - userPos.x) * aimDirX + (a.pos.z - userPos.z) * aimDirZ) / Math.max(1, da);
    const dotB = ((b.pos.x - userPos.x) * aimDirX + (b.pos.z - userPos.z) * aimDirZ) / Math.max(1, db);
    return dotB - dotA;
  })[0];
}

/**
 * Executa 1 frame de física, marcação, separação Boids e Utility AI para todos os jogadores de linha de um time!
 */
export function stepOutfieldAgentsTeam(
  agents: OutfieldAIAgent[],
  coord: TeamTacticalCoordinatorState,
  ball: BallState,
  allTeammateSnapshots: TacticalParticipantSnapshot[],
  opponentSnapshots: TacticalParticipantSnapshot[],
  oppGkPos: THREE.Vector3,
  userQueuedCall: 'PASS' | 'THROUGH' | 'CROSS' | null,
  userCommandedShoot: boolean,
  userPos: THREE.Vector3,
  userVel: THREE.Vector3,
  userTriggeredFakeShotDirX: number | null,
  dt: number,
  timeSec: number,
  userPlayer?: CareerPlayer,
): OutfieldStepEvents {
  const events: OutfieldStepEvents = { passedToId: null, shotTakenBy: null };
  const goalZ = coord.attackDir * PITCH.HALF_L;

  for (const ag of agents) {
    ag.kickAnimTimer = Math.max(0, ag.kickAnimTimer - dt);
    ag.slideTimer = Math.max(0, ag.slideTimer - dt);
    ag.tackleCooldown = Math.max(0, ag.tackleCooldown - dt);
    ag.fakeShotFreezeTimer = Math.max(0, ag.fakeShotFreezeTimer - dt);

    // Se o usuário aplicou Fingir Chute (B -> A) perto de um marcador rival, o marcador toma o corte no contrapé!
    if (
      ag.teamSide === 'AWAY' &&
      userTriggeredFakeShotDirX !== null &&
      Math.hypot(ag.pos.x - userPos.x, ag.pos.z - userPos.z) < 4.5
    ) {
      ag.fakeShotFreezeTimer = 0.42;
      ag.vel.x = userTriggeredFakeShotDirX * 4.2;
    }

    const distToBall = Math.hypot(ball.pos.x - ag.pos.x, ball.pos.z - ag.pos.z);

    // Proteção FIFA de Reposição do Goleiro / Tiro de Meta:
    // Nenhum adversário pode bloquear ou interceptar a saída do goleiro dentro dos primeiros 22m!
    const isProtectedGkDistribution =
      (ball.lastTouchBy === 'HOME_GK' && ag.teamSide === 'AWAY' && ball.pos.z > PITCH.HALF_L - 22.0) ||
      (ball.lastTouchBy === 'AWAY_GK' && ag.teamSide === 'HOME' && ball.pos.z < -PITCH.HALF_L + 22.0);

    // 0. Bloqueio Físico de Chutes na Zaga (impede que chutes atravessem marcadores plantados na frente!)
    const ballHorizSpd = Math.hypot(ball.vel.x, ball.vel.z);
    if (
      !isProtectedGkDistribution &&
      ball.ownerId === null &&
      ball.lastTouchTeam !== null &&
      ball.lastTouchTeam !== ag.teamSide &&
      ballHorizSpd > 15.5 &&
      ball.pos.y < 1.68 &&
      ag.tackleCooldown <= 0
    ) {
      const prevBx = ball.pos.x - ball.vel.x * dt;
      const prevBz = ball.pos.z - ball.vel.z * dt;
      const segDx = ball.pos.x - prevBx;
      const segDz = ball.pos.z - prevBz;
      const segLenSq = segDx * segDx + segDz * segDz;
      const projT =
        segLenSq > 0.0001
          ? Math.max(0, Math.min(1, ((ag.pos.x - prevBx) * segDx + (ag.pos.z - prevBz) * segDz) / segLenSq))
          : 1;
      const closestX = prevBx + segDx * projT;
      const closestZ = prevBz + segDz * projT;
      const segDist = Math.hypot(ag.pos.x - closestX, ag.pos.z - closestZ);
      const inFrontOfShot = (ag.pos.x - prevBx) * ball.vel.x + (ag.pos.z - prevBz) * ball.vel.z > 0.2;

      if (segDist < 0.78 && inFrontOfShot) {
        const pushAngle = Math.atan2(closestX - ag.pos.x, closestZ - ag.pos.z) + (Math.random() - 0.5) * 0.6;
        const deflectSpd = 7.5 + Math.random() * 4.5;
        ball.pos.x = closestX;
        ball.pos.z = closestZ;
        ball.vel.set(Math.sin(pushAngle) * deflectSpd, 1.4 + Math.random() * 2.2, Math.cos(pushAngle) * deflectSpd);
        ball.spin.multiplyScalar(0.25);
        ball.lastTouchBy = ag.id;
        ball.lastTouchTeam = ag.teamSide;
        ball.touchCooldown = 0.22;
        ag.kickAnimTimer = 0.22;
        ag.tackleCooldown = 0.65;
        playBallKickSfx(0.6);
      }
    }

    // 1. Domínio de bola solta / interceptação
    const canClaimLoose =
      !isProtectedGkDistribution &&
      ball.ownerId === null &&
      ball.touchCooldown <= 0 &&
      distToBall < 1.25 &&
      ball.pos.y < 1.85 &&
      !(ball.lastTouchBy === ag.id && ball.touchCooldown > 0.02);

    if (canClaimLoose) {
      const wasFriendlyPass = ball.lastTouchTeam === ag.teamSide && ball.lastTouchBy !== ag.id;
      const inTapInBox =
        wasFriendlyPass &&
        Math.abs(goalZ - ag.pos.z) < 16.0 &&
        Math.abs(ag.pos.x) < 12.0;

      ball.ownerId = ag.id;
      ball.lastTouchBy = ag.id;
      ball.lastTouchTeam = ag.teamSide;
      ball.spin.set(0, 0, 0);
      ag.carryTime = 0;
      // Se recebeu cruzamento rasteiro / cutback na cara do gol, bate DE PRIMEIRA sem segurar a bola!
      ag.decisionTimer = inTapInBox ? 0.015 : 0.12;
      ag.minHoldTime = inTapInBox ? 0.015 : 0.2 + Math.random() * 0.18;
    }

    // 2. COM A BOLA NO PÉ: Condução Agressiva ao Gol + Utility AI Inteligente!
    if (ball.ownerId !== ag.id && ag.carryTime > 0) {
      ag.carryTime = 0;
      ag.tackleCooldown = Math.max(ag.tackleCooldown, 0.85);
    }

    if (ball.ownerId === ag.id) {
      ag.carryTime += dt;
      ag.decisionTimer -= dt;

      // 2A. Pedido de bola do Usuário (A / Y / X) ou Chute (B):
      // Se houver adversário no meio da linha rasteira, dá um toque de lado p/ abrir ângulo OU cava por cima dele!
      if (ag.teamSide === 'HOME') {
        if (userCommandedShoot && Math.abs(goalZ - ag.pos.z) < 32) {
          executeAgentShot(ag, ball, oppGkPos);
          events.shotTakenBy = ag.id;
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }

        if (userQueuedCall !== null && ag.carryTime >= 0.05) {
          const uSpd = Math.hypot(userVel.x, userVel.z);
          const rawDistToUser = Math.hypot(userPos.x - ag.pos.x, userPos.z - ag.pos.z);
          const estPassSpd = Math.min(30.5, Math.max(21.5, 16.5 + rawDistToUser * 0.5));
          const leadT = Math.min(0.75, (rawDistToUser / estPassSpd) * 0.75);

          let tx = userPos.x + userVel.x * leadT;
          let tz = userPos.z + userVel.z * leadT;
          let loftMode: 'GROUND' | 'CHIP_OVER' | 'HIGH_LOFT' = 'GROUND';

          if (userQueuedCall === 'THROUGH') {
            // Enfiada inteligente fugindo do zagueiro mais próximo de você!
            let markerPullX = 0;
            let closestToUser = 9.0;
            for (const opp of opponentSnapshots) {
              const d = Math.hypot(opp.pos.x - userPos.x, opp.pos.z - userPos.z);
              if (d < closestToUser && d > 0.2) {
                closestToUser = d;
                markerPullX = ((userPos.x - opp.pos.x) / d) * 2.6;
              }
            }
            const leadZ = uSpd > 1.8 ? Math.min(-5.8, userVel.z * 0.95) : -7.4;
            tx = Math.max(
              -PITCH.HALF_W + 2.8,
              Math.min(PITCH.HALF_W - 2.8, userPos.x + userVel.x * 0.55 + markerPullX),
            );
            tz = Math.max(-PITCH.HALF_L + 5.0, userPos.z + leadZ);
          } else if (userQueuedCall === 'CROSS') {
            tx = userPos.x + userVel.x * 0.45;
            tz = Math.max(-PITCH.HALF_L + 6.0, userPos.z + userVel.z * 0.45);
            loftMode = 'HIGH_LOFT';
          }

          const directLaneSafe = evaluatePassLaneSafety01(
            ag.pos.x,
            ag.pos.z,
            tx,
            tz,
            estPassSpd,
            opponentSnapshots,
          );

          // Se houver um adversário trancando a linha rasteira direta:
          // 1) Tenta achar janela lateral deslocada (±2.4m no espaço do usuário);
          // 2) Se ainda bloqueado e o companheiro acabou de pegar na bola (< 0.36s), conduz de lado p/ abrir ângulo!
          // 3) Se já carregou >= 0.36s (ou está pressionado) e distância > 9m, dá um toque cavado (CHIP_OVER) sobre o bote!
          let shouldHoldToOpenAngle = false;
          if (loftMode === 'GROUND' && directLaneSafe < 0.32) {
            const altLeftSafe = evaluatePassLaneSafety01(
              ag.pos.x,
              ag.pos.z,
              tx - 2.4,
              tz,
              estPassSpd,
              opponentSnapshots,
            );
            const altRightSafe = evaluatePassLaneSafety01(
              ag.pos.x,
              ag.pos.z,
              tx + 2.4,
              tz,
              estPassSpd,
              opponentSnapshots,
            );

            if (altLeftSafe >= 0.38 || altRightSafe >= 0.38) {
              tx += altLeftSafe >= altRightSafe ? -2.4 : 2.4;
            } else if (ag.carryTime < 0.38) {
              shouldHoldToOpenAngle = true;
              const toUserAng = Math.atan2(tx - ag.pos.x, tz - ag.pos.z);
              const sideStepSign = ag.pos.x > 0 ? -1 : 1;
              const perpAng = toUserAng + sideStepSign * (Math.PI / 2);
              ag.vel.x += (Math.sin(perpAng) * ag.maxSprintSpeed * 0.88 - ag.vel.x) * Math.min(1, 14 * dt);
              ag.vel.z += (Math.cos(perpAng) * ag.maxSprintSpeed * 0.88 - ag.vel.z) * Math.min(1, 14 * dt);
              ag.pos.addScaledVector(ag.vel, dt);
              ag.facingYaw = Math.atan2(ag.vel.x, ag.vel.z);
              ball.pos.set(
                ag.pos.x + Math.sin(ag.facingYaw) * 0.54,
                PITCH.BALL_RADIUS,
                ag.pos.z + Math.cos(ag.facingYaw) * 0.54,
              );
              ball.vel.copy(ag.vel);
            } else if (rawDistToUser > 8.5) {
              loftMode = 'CHIP_OVER';
            }
          }

          if (shouldHoldToOpenAngle) {
            ag.actor.root.position.copy(ag.pos);
            ag.actor.root.rotation.y = ag.facingYaw;
            animatePitchActor(ag.actor, 'RUN', Math.hypot(ag.vel.x, ag.vel.z), 0, false, dt, timeSec);
            continue;
          }

          executeAgentPass(ag, ball, tx, tz, loftMode, true);
          coord.lockedPassReceiverId = 'USER';
          coord.lockedPassTimer = 2.2;
          events.passedToId = 'USER';
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }
      }

      // 2B. Senso Real de Perigo Frontal (`dangerInFront` num cone amplo de ±72°!)
      // Se houver marcador à frente (< 8.2m), o jogador SENTE O PERIGO e toca a bola antes de trombar!
      let nearestOppDist = 99;
      let nearestOppX = ag.pos.x;
      let nearestOppZ = ag.pos.z;
      let dangerInFrontDist = 45;

      const aimGoalX = Math.max(-6, Math.min(6, ag.pos.x * 0.35));
      const toGoalDx = aimGoalX - ag.pos.x;
      const toGoalDz = goalZ - ag.pos.z;
      const distToGoalCenter = Math.max(1, Math.hypot(toGoalDx, toGoalDz));
      const goalDirX = toGoalDx / distToGoalCenter;
      const goalDirZ = toGoalDz / distToGoalCenter;

      for (const opp of opponentSnapshots) {
        const ox = opp.pos.x - ag.pos.x;
        const oz = opp.pos.z - ag.pos.z;
        const d = Math.hypot(ox, oz);
        if (d < nearestOppDist) {
          nearestOppDist = d;
          nearestOppX = opp.pos.x;
          nearestOppZ = opp.pos.z;
        }
        if (d > 0.2) {
          const dotGoal = (ox / d) * goalDirX + (oz / d) * goalDirZ;
          if (dotGoal > 0.3 && d < dangerInFrontDist) {
            dangerInFrontDist = d;
          }
        }
      }

      const distZToGoal = Math.abs(goalZ - ag.pos.z);
      const inFinalThird = distZToGoal < 37.0;
      const mustGoVertical =
        ag.teamSide === 'AWAY' && (inFinalThird || coord.consecutivePasses >= 4);

      // No terço final (ou após 4 passes seguidos do adversário), o time tem CORAGEM DE ATACAR:
      // NÃO recua só porque viu um marcador a 7m — parte pra cima em direção à área e chuta!
      const dangerThresholdFront = mustGoVertical ? 3.5 : 7.8;
      const dangerThresholdClose = mustGoVertical ? 2.4 : 4.2;

      const hasTrueOpenBreakaway =
        dangerInFrontDist > (mustGoVertical ? 4.4 : 8.5) &&
        nearestOppDist > (mustGoVertical ? 2.8 : 4.6);
      const feelingDanger =
        dangerInFrontDist < dangerThresholdFront || nearestOppDist < dangerThresholdClose;

      let evadeX = 0;
      let evadeZ = 0;
      if (nearestOppDist < 4.8 && nearestOppDist > 0.1) {
        const awayScale = ((4.8 - nearestOppDist) / 4.8) * 7.2;
        evadeX = ((ag.pos.x - nearestOppX) / nearestOppDist) * awayScale;
        // No terço final, desvia PRO LADO buscando ângulo de chute, NUNCA andando pra trás!
        evadeZ = mustGoVertical
          ? 0
          : ((ag.pos.z - nearestOppZ) / nearestOppDist) * awayScale * 0.4;
      }

      const dribDirX = goalDirX * 14.0 + evadeX;
      const dribDirZ = distZToGoal < 3.5 ? 0 : goalDirZ * 16.5 + evadeZ;
      const dribLen = Math.max(0.01, Math.hypot(dribDirX, dribDirZ));
      const dribSpd =
        (hasTrueOpenBreakaway || mustGoVertical
          ? ag.maxSprintSpeed * 0.93
          : ag.baseJogSpeed * 1.02) *
        (0.86 + (ag.profile.attributes.dribbling / 99) * 0.08);

      ag.vel.x += ((dribDirX / dribLen) * dribSpd - ag.vel.x) * Math.min(1, 11 * dt);
      ag.vel.z += ((dribDirZ / dribLen) * dribSpd - ag.vel.z) * Math.min(1, 11 * dt);
      ag.pos.addScaledVector(ag.vel, dt);
      ag.pos.x = Math.max(-PITCH.HALF_W + 1.4, Math.min(PITCH.HALF_W - 1.4, ag.pos.x));
      ag.pos.z = Math.max(-PITCH.HALF_L + 3.0, Math.min(PITCH.HALF_L - 3.0, ag.pos.z));

      if (Math.hypot(ag.vel.x, ag.vel.z) > 0.25) {
        ag.facingYaw +=
          shortestYawDiff(ag.facingYaw, Math.atan2(ag.vel.x, ag.vel.z)) * Math.min(1, 13 * dt);
      }

      ball.pos.set(
        ag.pos.x + Math.sin(ag.facingYaw) * 0.56,
        PITCH.BALL_RADIUS,
        ag.pos.z + Math.cos(ag.facingYaw) * 0.56,
      );
      ball.vel.copy(ag.vel);

      // 2C. Utility AI: Chuta de dentro e da entrada da área; no terço final busca passe PRA FRENTE (nunca fica cozinhando atrás!)
      const underHeavyPressure = nearestOppDist < 2.8;
      if (ag.decisionTimer <= 0 && (ag.carryTime >= ag.minHoldTime || feelingDanger)) {
        ag.decisionTimer = 0.11;

        const distToGoal = Math.hypot(ag.pos.x, goalZ - ag.pos.z);
        const liveBallProg = (ball.pos.z * coord.attackDir) / PITCH.HALF_L;
        const oppOffsideProg = Math.max(
          0.05,
          liveBallProg,
          ...opponentSnapshots.map((o) => (o.pos.z * coord.attackDir) / PITCH.HALF_L),
        );

        let immediateBlock = false;
        for (const opp of opponentSnapshots) {
          const ox = opp.pos.x - ag.pos.x;
          const oz = opp.pos.z - ag.pos.z;
          const d = Math.hypot(ox, oz);
          if (d < 2.6 && (ox * goalDirX + oz * goalDirZ) / Math.max(0.1, d) > 0.8) {
            immediateBlock = true;
            break;
          }
        }

        // 1) Finalização Imediata: SÓ é 1ª opção dentro da área limpa (< 15.8m)!
        // Fora da área (16..25m), prioriza INFILTRAR (enfiada, tabela, cutback ou conduzir p/ área),
        // arriscando chute de longe apenas raramente com quem tem alto longShots!
        const cleanInsideBoxFinish = distToGoal < 15.8 && Math.abs(ag.pos.x) < 13.5 && !immediateBlock;
        const rareSpecialistLongShot =
          !immediateBlock &&
          distToGoal >= 15.8 &&
          distToGoal < 24.5 &&
          Math.abs(ag.pos.x) < 13.5 &&
          ag.profile.attributes.longShots >= 76 &&
          Math.random() < 0.08 + ((ag.profile.attributes.longShots - 74) / 25) * 0.1;

        if (cleanInsideBoxFinish || rareSpecialistLongShot) {
          executeAgentShot(ag, ball, oppGkPos);
          coord.consecutivePasses = 0;
          events.shotTakenBy = ag.id;
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }

        // 2) Infiltração Inteligente: Cutback da linha de fundo, Enfiada Diagonal no facão, Tabela 1-2 e Cruzamento!
        let bestTarget: {
          id: string;
          isUser: boolean;
          tx: number;
          tz: number;
          loftMode: 'GROUND' | 'CHIP_OVER' | 'HIGH_LOFT';
          utility: number;
        } | null = null;

        const onAttackingWing = Math.abs(ag.pos.x) > 13.5 && distZToGoal < 26.0;
        const inCutbackCorridor = Math.abs(ag.pos.x) > 6.2 && distZToGoal < 17.5;

        for (const mate of allTeammateSnapshots) {
          if (mate.id === ag.id) continue;
          const dMate = Math.hypot(mate.pos.x - ag.pos.x, mate.pos.z - ag.pos.z);
          if (dMate < 3.4 || dMate > 48) continue;

          const mateProg = (mate.pos.z * coord.attackDir) / PITCH.HALF_L;
          const myProg = (ag.pos.z * coord.attackDir) / PITCH.HALF_L;
          if (mateProg > myProg + 0.01 && mateProg > oppOffsideProg + 0.012) {
            continue;
          }

          const progGain = (mate.pos.z - ag.pos.z) * coord.attackDir;

          // Permite passe pra trás quando for CUTBACK dentro da área; bloqueia recuo inútil pro meio-campo!
          const isMateInCentralBox =
            Math.abs(goalZ - mate.pos.z) < 17.5 && Math.abs(mate.pos.x) < 10.5;
          if (
            !isMateInCentralBox &&
            (inFinalThird || mustGoVertical) &&
            progGain < -1.5 &&
            nearestOppDist > 1.9
          ) {
            continue;
          }

          let mateNearestOpp = 99;
          let mateMarkerOffsetX = 0;
          for (const opp of opponentSnapshots) {
            const dOpp = Math.hypot(opp.pos.x - mate.pos.x, opp.pos.z - mate.pos.z);
            if (dOpp < mateNearestOpp) {
              mateNearestOpp = dOpp;
              if (dOpp > 0.2 && dOpp < 7.5) {
                mateMarkerOffsetX = ((mate.pos.x - opp.pos.x) / dOpp) * 2.1;
              }
            }
          }

          // Passe firme rasteiro no pé (ou tabela 1-2 na entrada da área)
          const estSpd = Math.min(30.0, Math.max(20.5, 16.0 + dMate * 0.5));
          const leadTime = (dMate / estSpd) * 0.72;
          const footTx = mate.pos.x + mate.vel.x * leadTime;
          const footTz = mate.pos.z + mate.vel.z * leadTime;
          const laneSafe = evaluatePassLaneSafety01(
            ag.pos.x,
            ag.pos.z,
            footTx,
            footTz,
            estSpd,
            opponentSnapshots,
          );

          // 2A. CUTBACK LETAL (Fundo/Lateral da área -> Rola rasteiro pra trás na marca do pênalti!)
          if (inCutbackCorridor && isMateInCentralBox && mateNearestOpp > 1.6) {
            if (laneSafe >= 0.26) {
              const uCutback = 0.96 + laneSafe * 0.24 + (mate.isUser ? 0.16 : 0);
              if (!bestTarget || uCutback > bestTarget.utility) {
                bestTarget = {
                  id: mate.id,
                  isUser: mate.isUser,
                  tx: footTx,
                  tz: footTz,
                  loftMode: 'GROUND',
                  utility: uCutback,
                };
              }
            } else if (dMate > 6.5 && mateNearestOpp > 2.3) {
              const uChipCutback = 0.88 + (mate.isUser ? 0.15 : 0);
              if (!bestTarget || uChipCutback > bestTarget.utility) {
                bestTarget = {
                  id: mate.id,
                  isUser: mate.isUser,
                  tx: footTx,
                  tz: footTz,
                  loftMode: 'CHIP_OVER',
                  utility: uChipCutback,
                };
              }
            }
          }

          const minRequiredLaneSafe =
            mustGoVertical && (progGain > 2.0 || isMateInCentralBox) ? 0.2 : 0.35;
          const minMateSpace = mustGoVertical && (progGain > 2.0 || isMateInCentralBox) ? 1.35 : 2.1;

          if (laneSafe >= minRequiredLaneSafe && mateNearestOpp > minMateSpace) {
            const progScore =
              progGain >= 0
                ? Math.min(0.66, (progGain / 18) * (mustGoVertical ? 1.5 : 1.05))
                : Math.max(-0.48, progGain / 14);
            const voronoiScore = Math.min(0.32, mateNearestOpp / 22);
            const boxEntryBonus = isMateInCentralBox ? 0.28 : 0;
            const userStarBonus = mate.isUser && mateNearestOpp > 2.6 ? 0.24 : 0;
            const safetyOutletBonus =
              !inFinalThird && !mustGoVertical && feelingDanger && mateNearestOpp > 4.5
                ? 0.18
                : 0;

            const uPass =
              laneSafe * 0.38 +
              progScore +
              voronoiScore +
              boxEntryBonus +
              userStarBonus +
              safetyOutletBonus;

            if (!bestTarget || uPass > bestTarget.utility) {
              bestTarget = {
                id: mate.id,
                isUser: mate.isUser,
                tx: footTx,
                tz: footTz,
                loftMode: 'GROUND',
                utility: uPass,
              };
            }
          }

          // 2B. Bola Enfiada Rasteira Diagonal no Facão (infiltrando dentro da área!)
          const isRunner =
            mate.id === coord.depthRunnerId ||
            mate.slot.line === 'FWD' ||
            ((inFinalThird || mustGoVertical) && mate.slot.line === 'MID') ||
            (mate.isUser && mate.vel.z * coord.attackDir > 1.4);

          if (isRunner && progGain > 0.5 && mateProg <= oppOffsideProg + 0.008 && dMate < 42) {
            const leadMeters = distZToGoal < 26 ? 5.8 : 7.4;
            const thrTx = Math.max(
              -PITCH.HALF_W + 3.2,
              Math.min(PITCH.HALF_W - 3.2, mate.pos.x + mate.vel.x * 0.45 + mateMarkerOffsetX),
            );
            const thrTz = Math.max(
              -PITCH.HALF_L + 4.8,
              Math.min(PITCH.HALF_L - 4.8, mate.pos.z + coord.attackDir * leadMeters),
            );

            const thrSafe = evaluatePassLaneSafety01(
              ag.pos.x,
              ag.pos.z,
              thrTx,
              thrTz,
              25.5,
              opponentSnapshots,
            );
            let spaceAhead = 99;
            for (const opp of opponentSnapshots) {
              spaceAhead = Math.min(
                spaceAhead,
                Math.hypot(opp.pos.x - thrTx, opp.pos.z - thrTz),
              );
            }

            const minThrSafe = inFinalThird || mustGoVertical ? 0.22 : 0.4;
            if (thrSafe >= minThrSafe && spaceAhead > 2.4) {
              const intoBoxBonus = Math.abs(goalZ - thrTz) < 17.5 ? 0.22 : 0;
              const uThr =
                thrSafe * 0.42 +
                (inFinalThird || mustGoVertical ? 0.56 : 0.38) +
                intoBoxBonus +
                Math.min(0.26, spaceAhead / 20) +
                (mate.isUser ? 0.22 : 0);

              if (!bestTarget || uThr > bestTarget.utility) {
                bestTarget = {
                  id: mate.id,
                  isUser: mate.isUser,
                  tx: thrTx,
                  tz: thrTz,
                  loftMode: 'GROUND',
                  utility: uThr,
                };
              }
            }
          }

          // 2C. Cruzamento na área só quando está bem aberto na ala (> 13.5m) e sem cutback rasteiro limpo!
          const mateNearBox = Math.abs(goalZ - mate.pos.z) < 20.0 && Math.abs(mate.pos.x) < 13.0;
          if (onAttackingWing && mateNearBox) {
            const crossTx = mate.pos.x + mate.vel.x * 0.35;
            const crossTz = goalZ - coord.attackDir * (8.2 + Math.random() * 3.2);
            const uCross = 0.78 + (mate.isUser ? 0.16 : 0) + Math.min(0.15, mateNearestOpp / 20);
            if (!bestTarget || uCross > bestTarget.utility) {
              bestTarget = {
                id: mate.id,
                isUser: mate.isUser,
                tx: crossTx,
                tz: crossTz,
                loftMode: 'HIGH_LOFT',
                utility: uCross,
              };
            }
          }
        }

        // 3) Se há infiltração/cutback melhor que conduzir, TOCA A BOLA!
        // Se não há passe melhor e há corredor aberto, INFILTRA DRIBLANDO PRA DENTRO DA ÁREA!
        const ownGoalDist = Math.abs(-goalZ - ag.pos.z);
        const dribbleUtility = hasTrueOpenBreakaway
          ? 0.78 + Math.min(0.14, (dangerInFrontDist - 4.5) / 25)
          : (inFinalThird || mustGoVertical) && !underHeavyPressure
            ? 0.64
            : feelingDanger
              ? 0.22
              : 0.46 - ag.carryTime * 0.12;

        if (bestTarget && bestTarget.utility > dribbleUtility) {
          executeAgentPass(
            ag,
            ball,
            bestTarget.tx,
            bestTarget.tz,
            bestTarget.loftMode,
            bestTarget.isUser,
          );
          coord.consecutivePasses += 1;
          coord.lockedPassReceiverId = bestTarget.id;
          coord.lockedPassTimer = 2.1;
          events.passedToId = bestTarget.id;
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }

        // 4) Fallback na meia-lua (< 21.5m): se já tentou infiltrar, está sendo fechado na entrada da área e tem visão do gol, finaliza!
        if (
          distToGoal < 21.5 &&
          Math.abs(ag.pos.x) < 15.0 &&
          !immediateBlock &&
          (feelingDanger || coord.consecutivePasses >= 6)
        ) {
          executeAgentShot(ag, ball, oppGkPos);
          coord.consecutivePasses = 0;
          events.shotTakenBy = ag.id;
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }

        if (underHeavyPressure && ownGoalDist < 17.5 && ag.carryTime > 0.35) {
          const clearSide = ag.pos.x >= 0 ? 15 : -15;
          executeAgentPass(ag, ball, clearSide, ag.pos.z + coord.attackDir * 36, 'HIGH_LOFT');
          ag.actor.root.position.copy(ag.pos);
          ag.actor.root.rotation.y = ag.facingYaw;
          animatePitchActor(ag.actor, 'KICK', 0, 0, false, dt, timeSec);
          continue;
        }
      }
    } else if (ag.fakeShotFreezeTimer > 0) {
      ag.pos.addScaledVector(ag.vel, dt);
      ag.vel.multiplyScalar(Math.max(0, 1 - 4.8 * dt));
    } else {
      // 3. SEM A BOLA: Cercar com Inteligência (Jockey) dando espaço realista + Bote só no contato real!
      const dir: AssignedAgentDirective | undefined = coord.directives.get(ag.id);
      const targetX = dir ? dir.targetPos.x : ag.pos.x;
      const targetZ = dir ? dir.targetPos.z : ag.pos.z;
      const duty = dir?.duty ?? 'ZONAL_ANCHOR';

      const dx = targetX - ag.pos.x;
      const dz = targetZ - ag.pos.z;
      const dist = Math.hypot(dx, dz);

      let desiredSpd = 0;
      if (duty === 'FETCH_LOOSE' || duty === 'DEPTH_RUNNER' || duty === 'BOX_CRASH') {
        desiredSpd = dist > 0.2 ? ag.maxSprintSpeed : 0;
      } else if (duty === 'FIRST_DEFENDER') {
        // Corre de longe p/ fechar a zona, mas reduz p/ velocidade de contenção (Jockey) perto p/ NÃO grudar nas costas!
        desiredSpd =
          dist > 4.5
            ? ag.maxSprintSpeed * 0.92
            : dist > 0.35
              ? Math.min(ag.baseJogSpeed * 1.02, 2.4 + dist * 0.95)
              : 0;
      } else {
        desiredSpd =
          dist > 5.5
            ? Math.min(ag.maxSprintSpeed * 0.9, dist * 1.35)
            : dist > 0.45
              ? Math.min(ag.baseJogSpeed, dist * 2.1)
              : 0;
      }

      let wishVx = dist > 0.08 ? (dx / dist) * desiredSpd : 0;
      let wishVz = dist > 0.08 ? (dz / dist) * desiredSpd : 0;

      if (duty !== 'FETCH_LOOSE') {
        for (const tm of allTeammateSnapshots) {
          if (tm.id === ag.id) continue;
          const sx = ag.pos.x - tm.pos.x;
          const sz = ag.pos.z - tm.pos.z;
          const sd = Math.hypot(sx, sz);
          if (sd > 0.01 && sd < 2.6) {
            const push = ((2.6 - sd) / 2.6) * 3.6;
            wishVx += (sx / sd) * push;
            wishVz += (sz / sd) * push;
          }
        }
      }

      const accel = 11.0 + (ag.profile.attributes.acceleration / 99) * 5.2;
      ag.vel.x += (wishVx - ag.vel.x) * Math.min(1, accel * dt);
      ag.vel.z += (wishVz - ag.vel.z) * Math.min(1, accel * dt);
      ag.pos.addScaledVector(ag.vel, dt);
      ag.pos.x = Math.max(-PITCH.HALF_W + 0.8, Math.min(PITCH.HALF_W - 0.8, ag.pos.x));
      ag.pos.z = Math.max(-PITCH.HALF_L + 1.2, Math.min(PITCH.HALF_L - 1.2, ag.pos.z));

      const spdNow = Math.hypot(ag.vel.x, ag.vel.z);
      if ((duty === 'FIRST_DEFENDER' || duty === 'SECOND_DEFENDER') && distToBall < 4.2) {
        ag.facingYaw +=
          shortestYawDiff(ag.facingYaw, Math.atan2(ball.pos.x - ag.pos.x, ball.pos.z - ag.pos.z)) *
          Math.min(1, 14 * dt);
      } else if (spdNow > 0.5) {
        ag.facingYaw +=
          shortestYawDiff(ag.facingYaw, Math.atan2(ag.vel.x, ag.vel.z)) * Math.min(1, 11 * dt);
      } else {
        ag.facingYaw +=
          shortestYawDiff(ag.facingYaw, Math.atan2(ball.pos.x - ag.pos.x, ball.pos.z - ag.pos.z)) *
          Math.min(1, 8 * dt);
      }

      // 4. BOTE JUSTO E REALISTA (Só rouba em contato real < 0.96m e após cercar por 0.6s, NUNCA de longe!)
      const oppHasBall =
        ball.ownerId !== null &&
        ball.ownerId !== 'HOME_GK' &&
        ball.ownerId !== 'AWAY_GK' &&
        ball.ownerId !== 'SET_PIECE_HOLD' &&
        (ag.teamSide === 'HOME'
          ? ball.ownerId.startsWith('AWAY_')
          : ball.ownerId === 'USER' || ball.ownerId.startsWith('HOME_'));

      if (oppHasBall && distToBall < 2.5) {
        ag.engageTimer += dt;
      } else {
        ag.engageTimer = 0;
      }

      const isAgainstUser = ball.ownerId === 'USER';
      const ownGoalZ = -coord.attackDir * PITCH.HALF_L;
      const inOwnPenaltyZone = Math.abs(ownGoalZ - ball.pos.z) < 20.0;
      const tackleRadius = isAgainstUser ? (inOwnPenaltyZone ? 1.12 : 1.04) : 1.14;
      const minEngage = inOwnPenaltyZone ? 0.22 : 0.36;
      const readyToLunge = !isAgainstUser || ag.engageTimer >= minEngage || distToBall < 0.78;

      if (
        oppHasBall &&
        readyToLunge &&
        ag.tackleCooldown <= 0 &&
        ball.touchCooldown <= 0 &&
        distToBall < tackleRadius
      ) {
        const defGoalSide =
          Math.abs(ownGoalZ - ag.pos.z) <= Math.abs(ownGoalZ - ball.pos.z) + 0.75;

        ag.tackleCooldown = 0.95;
        ag.kickAnimTimer = 0.24;
        const defDuelPower =
          ag.profile.attributes.tackling * 0.68 + ag.profile.attributes.strength * 0.32;
        const userProtectPower = userPlayer
          ? userPlayer.attributes.dribbling * 0.52 +
            userPlayer.attributes.strength * 0.26 +
            userPlayer.attributes.balance * 0.22
          : 68;
        const duelDelta = (defDuelPower - userProtectPower) / 40;

        const winChance = isAgainstUser
          ? defGoalSide
            ? Math.max(0.22, Math.min(0.82, 0.54 + duelDelta * 0.32))
            : Math.max(0.08, Math.min(0.45, 0.2 + duelDelta * 0.22))
          : 0.54 + (ag.profile.attributes.tackling / 99) * 0.26;

        if (Math.random() < winChance) {
          ball.ownerId = ag.id;
          ball.lastTouchBy = ag.id;
          ball.lastTouchTeam = ag.teamSide;
          ball.touchCooldown = 0.34;
          ball.spin.set(0, 0, 0);
          ag.carryTime = 0;
          ag.decisionTimer = 0.14;
          ag.minHoldTime = 0.22;
          playBallKickSfx(0.46);
        }
      }
    }

    ag.actor.root.position.copy(ag.pos);
    ag.actor.root.rotation.y = ag.facingYaw;
    const renderSpd = Math.hypot(ag.vel.x, ag.vel.z);
    const pose: PitchPoseState =
      ag.slideTimer > 0
        ? 'SLIDE'
        : ag.kickAnimTimer > 0
          ? 'KICK'
          : renderSpd > 0.22
            ? 'RUN'
            : 'IDLE';

    animatePitchActor(
      ag.actor,
      pose,
      renderSpd,
      0,
      ag.profile.preferredFoot === 'ESQUERDA',
      dt,
      timeSec,
    );
  }

  return events;
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ClubData, FullSquadPlayer, KitVisualSpec } from '../../data/clubs/types';
import { AnyCompetitionId, getCompetitionTheme } from '../../data/world/competitionThemes';
import { loadClubFullSquad } from '../../data/world/squadLoader';
import { Played3DMatchStatsInput } from '../../domains/match-sim/matchSimulator';
import { CareerPlayer } from '../../domains/player/playerTypes';
import {
  buildNonClashingAwayClub,
  resolvePrimaryRivalForClub,
} from '../../domains/rivalry/resolvePrimaryRival';
import { resolveRivalryMatchContext } from '../../domains/rivalry/rivalryEngine';
import { buildTeamMatchLineup } from '../../features/career-hub/match-day/buildMatchLineup';
import { createGoalkeeperAI, stepGoalkeeperAI } from '../actors/goalkeeperAI';
import {
  animatePitchActor,
  createPitchFootballerActor,
  PitchActorInstance,
  PitchPoseState,
} from '../actors/pitchActorRig';
import {
  createOutfieldAgentsForTeam,
  evaluatePassLaneSafety01,
  selectBestTeammateForUserKick,
  stepOutfieldAgentsTeam,
} from '../ai/outfieldAgentAI';
import {
  computeKickoffSlotPosition,
  findBestSlotIndexForPosition,
  selectClubTacticalFormation,
} from '../ai/tacticalFormations';
import {
  createTeamTacticalCoordinator,
  stepTeamTacticalCoordinator,
  TacticalParticipantSnapshot,
} from '../ai/teamCoordinatorAI';
import {
  createLiveCrowdAmbience,
  playBallKickSfx,
  playCrowdNearMissSfx,
  playCrowdSaveApplauseSfx,
  playGoalRoarSfx,
  playPostClangSfx,
  playWhistleSfx,
} from '../audio/matchAudio';
import { PitchInputCollector } from '../input/usePitchInput';
import { BALL_AERO, createInitialBallState, stepBallPhysics } from '../physics/ballPhysics';
import { PITCH } from '../physics/pitchConstants';
import {
  attrCurve01,
  createInitialPlayerPitchState,
  stepPlayerAndBallControl,
  UserDefenderContestInfo,
} from '../physics/playerLocomotion';
import {
  applyReplayFrameAndCamera,
  GoalReplayRecorder,
  ReplayActorSnapshot,
  ReplayCameraAngle,
  ReplayFrameSnapshot,
} from '../replay/goalReplaySystem';
import { buildStadium3D } from '../stadium/buildStadium3D';
import {
  Match11v11HudOverlay,
  Match11v11HudSnapshot,
  MatchCameraPreset,
  RadarDisplayMode,
  RadarDotSnapshot,
} from './Match11v11HudOverlay';

interface KitVisualOverride {
  primaryColor: string;
  secondaryColor: string;
  pattern?: ClubData['pattern'];
  spec?: KitVisualSpec;
}

interface Match11v11ArenaModalProps {
  player: CareerPlayer;
  club: ClubData;
  opponentClub?: ClubData;
  myKitOverride?: KitVisualOverride;
  opponentKitOverride?: KitVisualOverride;
  isUserVenueHome?: boolean;
  venueStadiumName?: string;
  matchBannerTitle?: string;
  isCareerMatch?: boolean;
  competitionId?: AnyCompetitionId;
  onCompleteCareerMatch?: (
    stats: Played3DMatchStatsInput,
    simulatedRestFromMinute?: number,
  ) => void;
  onExit: () => void;
}

type ActiveSetPiece = {
  kind: 'CORNER' | 'GOAL_KICK' | 'THROW_IN';
  team: 'HOME' | 'AWAY';
  takerId: string;
  spot: THREE.Vector3;
  timer: number;
};

type ActiveKickoffState = {
  team: 'HOME' | 'AWAY';
  takerId: string;
  graceTimer: number;
  whistleBlown: boolean;
  aiWaitTimer: number;
};

type ActiveReplayPlayback = {
  frames: ReplayFrameSnapshot[];
  shotOrigin: THREE.Vector3;
  goalZ: number;
  secondPassStartCursor: number;
  passNumber: 1 | 2;
  cursor: number;
  scorerText: string;
  replayKind: 'GOAL' | 'HIGHLIGHT' | 'INSTANT';
  postReplayAction: 'KICKOFF' | 'RESUME_LIVE';
  nextKickoffTeam: 'HOME' | 'AWAY';
};

const CAMERA_CYCLE: MatchCameraPreset[] = ['BROADCAST_TV', 'PRO_TACTICAL', 'PRO_CLOSE'];
const RADAR_CYCLE: RadarDisplayMode[] = ['AUTO_FADE', 'ALWAYS_VISIBLE', 'HIDDEN'];
const REPLAY_ANGLE_CYCLE: ReplayCameraAngle[] = ['BEHIND_WIDE', 'TV_BROADCAST', 'BEHIND_GOAL'];

function shortestYawDelta(from: number, to: number): number {
  let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export const Match11v11ArenaModal: React.FC<Match11v11ArenaModalProps> = ({
  player,
  club,
  opponentClub,
  myKitOverride,
  opponentKitOverride,
  isUserVenueHome = true,
  venueStadiumName,
  matchBannerTitle,
  isCareerMatch = false,
  competitionId,
  onCompleteCareerMatch,
  onExit,
}) => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const myKitPrimary = myKitOverride?.primaryColor;
  const myKitSecondary = myKitOverride?.secondaryColor;
  const myKitPattern = myKitOverride?.pattern;
  const myKitSpec = myKitOverride?.spec;
  const oppKitPrimary = opponentKitOverride?.primaryColor;
  const oppKitSecondary = opponentKitOverride?.secondaryColor;
  const oppKitPattern = opponentKitOverride?.pattern;
  const oppKitSpec = opponentKitOverride?.spec;

  const derby = useMemo(() => {
    if (!opponentClub) {
      return resolvePrimaryRivalForClub(club);
    }
    const myRendered: ClubData =
      myKitPrimary && myKitSecondary
        ? {
            ...club,
            primaryColor: myKitPrimary,
            secondaryColor: myKitSecondary,
            pattern: myKitPattern ?? club.pattern,
            kitOverrideSpec: myKitSpec,
          }
        : club;
    const oppCandidate: ClubData =
      oppKitPrimary && oppKitSecondary
        ? {
            ...opponentClub,
            primaryColor: oppKitPrimary,
            secondaryColor: oppKitSecondary,
            pattern: oppKitPattern ?? opponentClub.pattern,
            kitOverrideSpec: oppKitSpec,
          }
        : opponentClub;

    return {
      homeClub: myRendered,
      rivalClub: opponentClub,
      awayRenderClub: buildNonClashingAwayClub(myRendered, oppCandidate),
      derbyName: matchBannerTitle ?? `${club.shortName} × ${opponentClub.shortName}`,
      tier: 'LOCAL' as const,
    };
  }, [
    club,
    opponentClub,
    myKitPrimary,
    myKitSecondary,
    myKitPattern,
    myKitSpec,
    oppKitPrimary,
    oppKitSecondary,
    oppKitPattern,
    oppKitSpec,
    matchBannerTitle,
  ]);
  const compTheme = getCompetitionTheme(competitionId ?? club.leagueId);

  const [loadedSquads, setLoadedSquads] = useState<{
    home: FullSquadPlayer[];
    away: FullSquadPlayer[];
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadClubFullSquad(derby.homeClub.id),
      loadClubFullSquad(derby.rivalClub.id),
    ]).then(([home, away]) => {
      if (active) setLoadedSquads({ home, away });
    });
    return () => {
      active = false;
    };
  }, [derby.homeClub.id, derby.rivalClub.id]);

  const homeFormation = useMemo(
    () => selectClubTacticalFormation(derby.homeClub, player.position),
    [derby.homeClub, player.position],
  );
  const awayFormation = useMemo(
    () => selectClubTacticalFormation(derby.rivalClub, null),
    [derby.rivalClub],
  );

  const initialCap = Math.max(25, Math.min(100, player.stamina));
  const [hud, setHud] = useState<Match11v11HudSnapshot>({
    homeGoals: 0,
    awayGoals: 0,
    userGoals: 0,
    userAssists: 0,
    matchMinute: 0,
    matchSecond: 0,
    stoppageMinutes: 2,
    inStoppageTime: false,
    half: 1,
    paused: false,
    pauseTab: 'MAIN',
    pauseMenuIndex: 0,
    isReplayActive: false,
    replayKind: 'GOAL',
    replayPass: 1,
    replayAngle: 'BEHIND_WIDE',
    replayScorerText: '',
    wipeProgress01: 0,
    introActive: true,
    stamina: initialCap,
    maxStamina: initialCap,
    powerPct: 0,
    cameraPreset: 'BROADCAST_TV',
    radarMode: 'AUTO_FADE',
    homeFormationLabel: homeFormation.id,
    awayFormationLabel: awayFormation.id,
    scorebugTicker: null,
    ballX: 0,
    ballZ: 0,
    userX: 0,
    radarDots: [],
    stats: {
      homePossessionPct: 50,
      awayPossessionPct: 50,
      homeShots: 0,
      awayShots: 0,
      homePasses: 0,
      awayPasses: 0,
      homeTackles: 0,
      awayTackles: 0,
      homeSaves: 0,
      awaySaves: 0,
      homeCorners: 0,
      awayCorners: 0,
      userPasses: 0,
      userTackles: 0,
    },
  });

  const controlsRef = useRef<{
    resume: () => void;
    togglePause: () => void;
    openSettingsTab: (tab: 'MAIN' | 'SETTINGS') => void;
    launchInstantReplay: () => void;
    cycleReplayAngle: () => void;
    cycleCamera: () => void;
    cycleRadarMode: () => void;
    skipReplay: () => void;
    skipIntro: () => void;
    restartMatch: () => void;
    confirmCareerFinish: () => void;
    simulateRestOfMatch: () => void;
  }>({
    resume: () => {},
    togglePause: () => {},
    openSettingsTab: () => {},
    launchInstantReplay: () => {},
    cycleReplayAngle: () => {},
    cycleCamera: () => {},
    cycleRadarMode: () => {},
    skipReplay: () => {},
    skipIntro: () => {},
    restartMatch: () => {},
    confirmCareerFinish: () => {},
    simulateRestOfMatch: () => {},
  });

  const callbacksRef = useRef({
    onExit,
    onCompleteCareerMatch,
    player,
    isCareerMatch,
    club,
    venueStadiumName,
  });
  callbacksRef.current = {
    onExit,
    onCompleteCareerMatch,
    player,
    isCareerMatch,
    club,
    venueStadiumName,
  };

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || !loadedSquads) return;

    const activePlayer = callbacksRef.current.player;
    const rawUserClub = callbacksRef.current.club;
    const activeVenueStadiumName = callbacksRef.current.venueStadiumName;
    const homeClub = derby.homeClub;
    const rivalClub = derby.rivalClub;
    const awayRenderClub = derby.awayRenderClub;

    const homeLineup = buildTeamMatchLineup(loadedSquads.home, activePlayer, 'TITULAR', true);
    const awayLineup = buildTeamMatchLineup(loadedSquads.away, null, null, false);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(50, 1, 0.2, 760);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#E0F2FE', '#14532D', 1.28));
    const floodMain = new THREE.DirectionalLight('#FFFBEB', 1.75);
    floodMain.position.set(24, 42, 28);
    scene.add(floodMain);
    const floodRim = new THREE.DirectionalLight('#60A5FA', 0.85);
    floodRim.position.set(-28, 34, -40);
    scene.add(floodRim);

    const stadiumHostClub = isUserVenueHome === false ? rivalClub : rawUserClub;
    const stadiumGuestClub = isUserVenueHome === false ? rawUserClub : rivalClub;
    const isDerbyRivalry = Boolean(
      resolveRivalryMatchContext(rawUserClub.id, rivalClub.id, isUserVenueHome, false),
    );
    const stadium = buildStadium3D(stadiumHostClub, compTheme, stadiumGuestClub, derby.derbyName, {
      competitionId: compTheme.id,
      stageLabel: derby.derbyName,
      venueStadiumName: activeVenueStadiumName,
      isNeutralVenue: Boolean(activeVenueStadiumName),
      isRivalry: isDerbyRivalry,
    });
    const baseSkyHex = stadium.skyColorHex ?? '#071226';
    const baseFogDensity = stadium.fogDensity ?? 0.0034;
    const matchFog = new THREE.FogExp2(baseSkyHex, baseFogDensity);
    scene.background = new THREE.Color(baseSkyHex);
    scene.fog = matchFog;
    scene.add(stadium.root);
    const crowdAmbience = createLiveCrowdAmbience(stadium.atmosphereIntensity01);

    const userSlotIdx = findBestSlotIndexForPosition(homeFormation, activePlayer.position);
    const userSlotSpec = homeFormation.outfieldSlots[userSlotIdx];
    const userActor = createPitchFootballerActor(activePlayer, homeClub);
    scene.add(userActor.root);

    const homeAgents = createOutfieldAgentsForTeam(
      'HOME',
      -1,
      homeClub,
      homeFormation,
      homeLineup.starters,
      userSlotIdx,
    );
    homeAgents.forEach((a) => scene.add(a.actor.root));

    const awayAgents = createOutfieldAgentsForTeam(
      'AWAY',
      1,
      awayRenderClub,
      awayFormation,
      awayLineup.starters,
      null,
    );
    awayAgents.forEach((a) => scene.add(a.actor.root));

    const homeGkStarter = homeLineup.starters.find((s) => s.slotLabel === 'GK');
    const awayGkStarter = awayLineup.starters.find((s) => s.slotLabel === 'GK');

    const homeGk = createGoalkeeperAI(homeClub, {
      goalSideSign: 1,
      ownerTag: 'HOME_GK',
      teamSide: 'HOME',
      kitColor: '#10B981',
      fullName: homeGkStarter?.displayName ?? 'Goleiro Casa',
      shirtName: homeGkStarter?.displayName ?? 'GOLEIRO',
      jersey: homeGkStarter?.jersey ?? 1,
      ovr: homeGkStarter?.ovr ?? homeClub.squadAvgOvr,
    });
    scene.add(homeGk.actor.root);

    const awayGk = createGoalkeeperAI(awayRenderClub, {
      goalSideSign: -1,
      ownerTag: 'AWAY_GK',
      teamSide: 'AWAY',
      kitColor: '#F59E0B',
      fullName: awayGkStarter?.displayName ?? 'Goleiro Rival',
      shirtName: awayGkStarter?.displayName ?? 'GOLEIRO',
      jersey: awayGkStarter?.jersey ?? 1,
      ovr: awayGkStarter?.ovr ?? rivalClub.squadAvgOvr,
    });
    scene.add(awayGk.actor.root);

    const allOrderedActors: PitchActorInstance[] = [
      userActor,
      homeGk.actor,
      awayGk.actor,
      ...homeAgents.map((a) => a.actor),
      ...awayAgents.map((a) => a.actor),
    ];
    const replayRecorder = new GoalReplayRecorder(allOrderedActors.length, 300);
    const liveActorStatesBuffer: ReplayActorSnapshot[] = allOrderedActors.map(() => ({
      x: 0,
      z: 0,
      yaw: 0,
      pose: 'IDLE',
      speed: 0,
      animParam: 0,
      useLeftFoot: false,
    }));

    const ringGeo = new THREE.RingGeometry(0.54, 0.72, 36);
    const userRingMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const userRing = new THREE.Mesh(ringGeo, userRingMat);
    userRing.rotation.x = -Math.PI / 2;
    userRing.position.y = 0.03;
    scene.add(userRing);

    const carrierRingGeo = new THREE.RingGeometry(0.48, 0.62, 32);
    const carrierRingMat = new THREE.MeshBasicMaterial({
      color: '#2DBE60',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const carrierRing = new THREE.Mesh(carrierRingGeo, carrierRingMat);
    carrierRing.rotation.x = -Math.PI / 2;
    carrierRing.position.y = 0.025;
    scene.add(carrierRing);

    const passTargetRingGeo = new THREE.RingGeometry(0.62, 0.74, 28);
    const passTargetRingMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.58,
    });
    const passTargetRing = new THREE.Mesh(passTargetRingGeo, passTargetRingMat);
    passTargetRing.rotation.x = -Math.PI / 2;
    passTargetRing.position.y = 0.024;
    passTargetRing.visible = false;
    scene.add(passTargetRing);

    const homeCoord = createTeamTacticalCoordinator('HOME', -1, homeFormation);
    const awayCoord = createTeamTacticalCoordinator('AWAY', 1, awayFormation);

    const ball = createInitialBallState(0, 0);
    const pState = createInitialPlayerPitchState(activePlayer.stamina);
    const inputCollector = new PitchInputCollector();
    inputCollector.attach(host);

    const actorNameMap = new Map<string, string>();
    actorNameMap.set('USER', `#${activePlayer.shirtNumber} ${activePlayer.shirtName}`);
    actorNameMap.set('HOME_GK', `#${homeGk.jersey} ${homeGk.shirtName}`);
    actorNameMap.set('AWAY_GK', `#${awayGk.jersey} ${awayGk.shirtName}`);
    homeAgents.forEach((a) => actorNameMap.set(a.id, `#${a.jersey} ${a.shirtName}`));
    awayAgents.forEach((a) => actorNameMap.set(a.id, `#${a.jersey} ${a.shirtName}`));

    let homeGoals = 0;
    let awayGoals = 0;
    let userGoals = 0;
    let userAssists = 0;
    let matchClockSeconds = 0;
    let half: 1 | 2 | 'HT' | 'FT' = 1;
    let stoppageMinutes = 1 + Math.floor(Math.random() * 2);
    let halfTimeBreakTimer = 0;
    let fullTimeCoastTimer = 0;

    // Estatísticas Ao Vivo estilo FIFA
    let homePossTime = 1.0;
    let awayPossTime = 1.0;
    let homeShots = 0;
    let awayShots = 0;
    let homePasses = 0;
    let awayPasses = 0;
    let homeTackles = 0;
    let awayTackles = 0;
    let homeSaves = 0;
    let awaySaves = 0;
    let homeCorners = 0;
    let awayCorners = 0;
    let userPasses = 0;
    let userTackles = 0;

    let paused = false;
    let pauseTab: 'MAIN' | 'SETTINGS' = 'MAIN';
    let pauseMenuIndex = 0;

    let cameraPreset: MatchCameraPreset = 'BROADCAST_TV';
    let radarMode: RadarDisplayMode = 'AUTO_FADE';
    let replayAngle: ReplayCameraAngle = 'BEHIND_WIDE';
    let camYaw = Math.PI / 2;
    let camPitch = 0.28;
    let manualAimOffsetYaw = 0;
    const smoothCamPos = new THREE.Vector3(41.5, 23.0, 0);
    const smoothCamLook = new THREE.Vector3(0, 0.7, 0);

    let celebrationTimer = 0;
    let celebrationElapsed = 0;
    let celebSpecialKind: 'NONE' | 'SLIDE' | 'JUMP' = 'NONE';
    let celebSpecialTimer = 0;
    let postGoalRecordFramesLeft = 0;
    let pendingGoalScorerBanner = '';
    let pendingKickoffTeam: 'HOME' | 'AWAY' = 'AWAY';
    let activeReplay: ActiveReplayPlayback | null = null;
    let activeSetPiece: ActiveSetPiece | null = null;
    let activeKickoff: ActiveKickoffState | null = null;
    let postSceneGraceTimer = 0.55;
    let introTimer = stadium.introDurationSec;
    let introElapsed = 0;
    let wipeTimer = 0;
    const wipeDuration = 0.44;
    let highlightReplayCooldown = 0;
    let recentPostHitTimer = 0;
    let recentDivingSaveTimer = 0;
    let recentSaveClubShort = '';
    let lastLiveBallSpeed = 0;

    const triggerBroadcastWipe = () => {
      wipeTimer = wipeDuration;
    };

    let tickerTimer = 0;
    let tickerObj: { text: string; color: string } | null = null;

    let userQueuedCall: 'PASS' | 'THROUGH' | 'CROSS' | null = null;
    let userQueuedCallTimer = 0;
    let lastHomePasserId: string | null = null;
    let penultimateHomeTouchId: string | null = null;
    let prevBallLastTouch: string | null = null;
    let prevBallOwnerTeam: 'HOME' | 'AWAY' | null = 'HOME';

    const showTicker = (text: string, color: string, dur = 1.6) => {
      tickerObj = { text, color };
      tickerTimer = dur;
    };

    const restoreLiveActorTransforms = () => {
      userActor.root.position.copy(pState.pos);
      userActor.root.rotation.y = pState.facingYaw;
      homeGk.actor.root.position.copy(homeGk.pos);
      awayGk.actor.root.position.copy(awayGk.pos);
      homeAgents.forEach((a) => {
        a.actor.root.position.copy(a.pos);
        a.actor.root.rotation.y = a.facingYaw;
      });
      awayAgents.forEach((a) => {
        a.actor.root.position.copy(a.pos);
        a.actor.root.rotation.y = a.facingYaw;
      });
      stadium.ballMesh.position.copy(ball.pos);
      stadium.ballMesh.quaternion.copy(ball.quat);
    };

    const setupKickoff = (kickingTeam: 'HOME' | 'AWAY') => {
      activeSetPiece = null;
      activeReplay = null;
      replayRecorder.clear();

      const homePrimaryUserKickoff =
        kickingTeam === 'HOME' && (userSlotSpec.line === 'FWD' || userSlotSpec.roleLabel === 'MEI');

      const userStart = computeKickoffSlotPosition(
        userSlotSpec,
        -1,
        kickingTeam === 'HOME',
        homePrimaryUserKickoff,
      );
      pState.pos.copy(userStart);
      pState.vel.set(0, 0, 0);
      pState.facingYaw = homePrimaryUserKickoff ? 0 : Math.PI;
      pState.chargeIntent = null;
      pState.powerCharge01 = 0;
      pState.windupTimer = 0;
      pState.fakeShotAnimTimer = 0;
      pState.hudPower01 = 0;
      pState.hudPowerHoldTimer = 0;
      pState.suppressButtonsUntilRelease = true;
      postSceneGraceTimer = 0.58;

      let assignedHomeKicker = homePrimaryUserKickoff;
      let homeAiKickerId: string | null = null;
      for (const ag of homeAgents) {
        const isKicker =
          kickingTeam === 'HOME' &&
          !assignedHomeKicker &&
          (ag.slot.roleLabel === 'ATA' || ag.slot.line === 'FWD');
        if (isKicker) {
          assignedHomeKicker = true;
          homeAiKickerId = ag.id;
        }
        ag.pos.copy(computeKickoffSlotPosition(ag.slot, -1, kickingTeam === 'HOME', isKicker));
        ag.vel.set(0, 0, 0);
        ag.facingYaw = isKicker ? 0 : Math.PI;
        ag.carryTime = 0;
        ag.engageTimer = 0;
      }

      let assignedAwayKicker = false;
      let awayAiKickerId: string | null = null;
      for (const ag of awayAgents) {
        const isKicker =
          kickingTeam === 'AWAY' &&
          !assignedAwayKicker &&
          (ag.slot.roleLabel === 'ATA' || ag.slot.line === 'FWD');
        if (isKicker) {
          assignedAwayKicker = true;
          awayAiKickerId = ag.id;
        }
        ag.pos.copy(computeKickoffSlotPosition(ag.slot, 1, kickingTeam === 'AWAY', isKicker));
        ag.vel.set(0, 0, 0);
        ag.facingYaw = isKicker ? Math.PI : 0;
        ag.carryTime = 0;
        ag.engageTimer = 0;
      }

      homeGk.pos.set(0, 0, PITCH.HALF_L - 0.85);
      homeGk.vel.set(0, 0, 0);
      homeGk.diveTimer = 0;
      awayGk.pos.set(0, 0, -PITCH.HALF_L + 0.85);
      awayGk.vel.set(0, 0, 0);
      awayGk.diveTimer = 0;

      ball.pos.set(0, PITCH.BALL_RADIUS, 0);
      ball.vel.set(0, 0, 0);
      ball.spin.set(0, 0, 0);
      ball.enteredGoalSide = null;
      ball.touchCooldown = 0.25;
      ball.lastTouchTeam = kickingTeam;
      ball.ownerId = 'SET_PIECE_HOLD';

      let kickoffTakerId: string;
      if (kickingTeam === 'HOME') {
        if (homePrimaryUserKickoff) {
          kickoffTakerId = 'USER';
          pState.pos.set(-0.62, 0, 0.36);
        } else {
          const kicker =
            homeAgents.find((a) => a.id === homeAiKickerId) ??
            homeAgents.find((a) => Math.hypot(a.pos.x, a.pos.z) < 2.5) ??
            homeAgents[0];
          kickoffTakerId = kicker ? kicker.id : 'USER';
          if (kicker) kicker.pos.set(-0.62, 0, 0.36);
        }
      } else {
        const kicker =
          awayAgents.find((a) => a.id === awayAiKickerId) ??
          awayAgents.find((a) => Math.hypot(a.pos.x, a.pos.z) < 2.5) ??
          awayAgents[0];
        kickoffTakerId = kicker.id;
        kicker.pos.set(0.62, 0, -0.36);
      }
      ball.lastTouchBy = kickoffTakerId;

      activeKickoff = {
        team: kickingTeam,
        takerId: kickoffTakerId,
        graceTimer: 0.56,
        whistleBlown: false,
        aiWaitTimer: 0.62,
      };

      homeCoord.smoothBallPos.set(0, 0, 0);
      awayCoord.smoothBallPos.set(0, 0, 0);
      homeCoord.consecutivePasses = 0;
      awayCoord.consecutivePasses = 0;
      userQueuedCall = null;
      userQueuedCallTimer = 0;
      celebrationTimer = 0;
      celebrationElapsed = 0;
      celebSpecialKind = 'NONE';
      celebSpecialTimer = 0;
      postGoalRecordFramesLeft = 0;
    };

    const prepareSetPieceFromOut = (exitPos: THREE.Vector3) => {
      const receivingTeam: 'HOME' | 'AWAY' = ball.lastTouchTeam === 'HOME' ? 'AWAY' : 'HOME';
      ball.enteredGoalSide = null;
      ball.vel.set(0, 0, 0);
      ball.spin.set(0, 0, 0);
      ball.ownerId = 'SET_PIECE_HOLD';
      ball.touchCooldown = 0.3;
      playWhistleSfx(false);

      if (exitPos.z < -PITCH.HALF_L + 0.3) {
        if (ball.lastTouchTeam === 'HOME') {
          const sideSign = exitPos.x >= 0 ? 1 : -1;
          const spot = new THREE.Vector3(sideSign * 5.2, PITCH.BALL_RADIUS, -PITCH.HALF_L + 5.4);
          ball.pos.copy(spot);
          awayGk.pos.set(spot.x, 0, spot.z - 1.3);
          awayGk.vel.set(0, 0, 0);

          if (pState.pos.z < -PITCH.HALF_L + 19.5) {
            pState.pos.z = -PITCH.HALF_L + 20.5;
            pState.vel.set(0, 0, 0);
          }
          homeAgents.forEach((a) => {
            if (a.pos.z < -PITCH.HALF_L + 19.5) {
              a.pos.z = -PITCH.HALF_L + 21.0;
              a.vel.set(0, 0, 0);
            }
          });
          awayAgents.forEach((a, idx) => {
            if (a.slot.line === 'DEF') {
              a.pos.set((idx - 1.5) * 14.5, 0, -PITCH.HALF_L + 13.5);
              a.vel.set(0, 0, 0);
            }
          });

          activeSetPiece = { kind: 'GOAL_KICK', team: 'AWAY', takerId: 'AWAY_GK', spot, timer: 0.9 };
          showTicker(`TIRO DE META • ${rivalClub.shortName}`, '#9498A3', 1.2);
          return;
        } else {
          homeCorners += 1;
          const cornerX = exitPos.x >= 0 ? PITCH.HALF_W - 0.55 : -PITCH.HALF_W + 0.55;
          const cornerZ = -PITCH.HALF_L + 0.55;
          const spot = new THREE.Vector3(cornerX, PITCH.BALL_RADIUS, cornerZ);
          ball.pos.copy(spot);

          const taker =
            [...homeAgents]
              .filter((a) => a.slot.roleLabel !== 'ZAG' && a.slot.roleLabel !== 'ATA')
              .sort(
                (a, b) =>
                  Math.hypot(a.pos.x - cornerX, a.pos.z - cornerZ) -
                  Math.hypot(b.pos.x - cornerX, b.pos.z - cornerZ),
              )[0] ?? homeAgents[0];

          taker.pos.set(cornerX + Math.sign(cornerX) * 0.95, 0, cornerZ - 0.55);
          taker.vel.set(0, 0, 0);
          taker.facingYaw = Math.atan2(0 - taker.pos.x, -PITCH.HALF_L + 10.5 - taker.pos.z);

          pState.pos.set(-Math.sign(cornerX) * 1.8, 0, -PITCH.HALF_L + 11.2);
          pState.vel.set(0, 0, 0);
          pState.facingYaw = Math.atan2(cornerX - pState.pos.x, cornerZ - pState.pos.z);

          const boxSpots: [number, number][] = [
            [Math.sign(cornerX) * 4.2, -PITCH.HALF_L + 7.5],
            [0.5, -PITCH.HALF_L + 9.2],
            [-Math.sign(cornerX) * 4.8, -PITCH.HALF_L + 10.2],
            [Math.sign(cornerX) * 6.5, -PITCH.HALF_L + 15.5],
            [-3.5, -PITCH.HALF_L + 18.5],
          ];
          let bIdx = 0;
          for (const ag of homeAgents) {
            if (ag.id === taker.id) continue;
            if (bIdx < boxSpots.length) {
              ag.pos.set(boxSpots[bIdx][0], 0, boxSpots[bIdx][1]);
              ag.vel.set(0, 0, 0);
              bIdx += 1;
            } else {
              ag.pos.set(ag.slot.defRelX * 22, 0, -8);
              ag.vel.set(0, 0, 0);
            }
          }

          awayAgents.forEach((ag, idx) => {
            if (idx < 6) {
              ag.pos.set((idx - 2.5) * 3.1, 0, -PITCH.HALF_L + 7.2 + (idx % 2) * 2.6);
              ag.vel.set(0, 0, 0);
            } else {
              ag.pos.set((idx - 7.5) * 8, 0, -PITCH.HALF_L + 19.5);
              ag.vel.set(0, 0, 0);
            }
          });
          awayGk.pos.set(Math.sign(cornerX) * 0.6, 0, -PITCH.HALF_L + 0.9);

          activeSetPiece = { kind: 'CORNER', team: 'HOME', takerId: taker.id, spot, timer: 1.1 };
          showTicker(`ESCANTEIO • ${homeClub.shortName}`, compTheme.accentPrimary, 1.3);
          return;
        }
      }

      if (exitPos.z > PITCH.HALF_L - 0.3) {
        if (ball.lastTouchTeam === 'AWAY') {
          const sideSign = exitPos.x >= 0 ? 1 : -1;
          const spot = new THREE.Vector3(sideSign * 5.2, PITCH.BALL_RADIUS, PITCH.HALF_L - 5.4);
          ball.pos.copy(spot);
          homeGk.pos.set(spot.x, 0, spot.z + 1.3);
          homeGk.vel.set(0, 0, 0);

          awayAgents.forEach((a) => {
            if (a.pos.z > PITCH.HALF_L - 19.5) {
              a.pos.z = PITCH.HALF_L - 21.0;
              a.vel.set(0, 0, 0);
            }
          });
          homeAgents.forEach((a, idx) => {
            if (a.slot.line === 'DEF') {
              a.pos.set((idx - 1.5) * 14.5, 0, PITCH.HALF_L - 13.5);
              a.vel.set(0, 0, 0);
            }
          });

          activeSetPiece = { kind: 'GOAL_KICK', team: 'HOME', takerId: 'HOME_GK', spot, timer: 0.9 };
          showTicker(`TIRO DE META • ${homeClub.shortName}`, '#2DBE60', 1.2);
          return;
        } else {
          awayCorners += 1;
          const cornerX = exitPos.x >= 0 ? PITCH.HALF_W - 0.55 : -PITCH.HALF_W + 0.55;
          const cornerZ = PITCH.HALF_L - 0.55;
          const spot = new THREE.Vector3(cornerX, PITCH.BALL_RADIUS, cornerZ);
          ball.pos.copy(spot);

          const taker =
            [...awayAgents]
              .filter((a) => a.slot.roleLabel !== 'ZAG' && a.slot.roleLabel !== 'ATA')
              .sort(
                (a, b) =>
                  Math.hypot(a.pos.x - cornerX, a.pos.z - cornerZ) -
                  Math.hypot(b.pos.x - cornerX, b.pos.z - cornerZ),
              )[0] ?? awayAgents[0];

          taker.pos.set(cornerX + Math.sign(cornerX) * 0.95, 0, cornerZ + 0.55);
          taker.vel.set(0, 0, 0);
          taker.facingYaw = Math.atan2(0 - taker.pos.x, PITCH.HALF_L - 10.5 - taker.pos.z);

          const boxSpots: [number, number][] = [
            [Math.sign(cornerX) * 4.2, PITCH.HALF_L - 7.5],
            [0.0, PITCH.HALF_L - 9.4],
            [-Math.sign(cornerX) * 4.8, PITCH.HALF_L - 10.4],
            [Math.sign(cornerX) * 5.8, PITCH.HALF_L - 14.5],
            [-3.5, PITCH.HALF_L - 17.5],
          ];
          let bIdx = 0;
          for (const ag of awayAgents) {
            if (ag.id === taker.id) continue;
            if (bIdx < boxSpots.length) {
              ag.pos.set(boxSpots[bIdx][0], 0, boxSpots[bIdx][1]);
              ag.vel.set(0, 0, 0);
              bIdx += 1;
            } else {
              ag.pos.set(ag.slot.defRelX * 22, 0, 8);
              ag.vel.set(0, 0, 0);
            }
          }

          homeAgents.forEach((ag, idx) => {
            if (idx < 6) {
              ag.pos.set((idx - 2.5) * 3.1, 0, PITCH.HALF_L - 7.2 - (idx % 2) * 2.6);
              ag.vel.set(0, 0, 0);
            }
          });
          homeGk.pos.set(Math.sign(cornerX) * 0.6, 0, PITCH.HALF_L - 0.9);

          activeSetPiece = { kind: 'CORNER', team: 'AWAY', takerId: taker.id, spot, timer: 1.1 };
          showTicker(`ESCANTEIO • ${rivalClub.shortName}`, '#EF4444', 1.3);
          return;
        }
      }

      const sideX = exitPos.x >= 0 ? PITCH.HALF_W - 0.25 : -PITCH.HALF_W + 0.25;
      const clampedZ = Math.max(-PITCH.HALF_L + 6, Math.min(PITCH.HALF_L - 6, exitPos.z));
      const spot = new THREE.Vector3(sideX, 1.55, clampedZ);
      ball.pos.copy(spot);

      const pool = receivingTeam === 'HOME' ? homeAgents : awayAgents;
      const oppPool = receivingTeam === 'HOME' ? awayAgents : homeAgents;
      const thrower = [...pool].sort(
        (a, b) =>
          Math.hypot(a.pos.x - sideX, a.pos.z - clampedZ) -
          Math.hypot(b.pos.x - sideX, b.pos.z - clampedZ),
      )[0];

      thrower.pos.set(sideX + Math.sign(sideX) * 0.55, 0, clampedZ);
      thrower.vel.set(0, 0, 0);
      thrower.facingYaw = Math.atan2(-Math.sign(sideX), 0);

      oppPool.forEach((o) => {
        const d = Math.hypot(o.pos.x - sideX, o.pos.z - clampedZ);
        if (d < 5.0) {
          o.pos.x -= Math.sign(sideX) * (5.2 - d);
          o.vel.set(0, 0, 0);
        }
      });

      activeSetPiece = { kind: 'THROW_IN', team: receivingTeam, takerId: thrower.id, spot, timer: 0.68 };
      showTicker(
        `LATERAL • ${receivingTeam === 'HOME' ? homeClub.shortName : rivalClub.shortName}`,
        '#9498A3',
        1.0,
      );
    };

    const executeSetPieceDelivery = (
      sp: ActiveSetPiece,
      homeSnapshots: TacticalParticipantSnapshot[],
      awaySnapshots: TacticalParticipantSnapshot[],
    ) => {
      ball.ownerId = null;
      ball.lastTouchBy = sp.takerId;
      ball.lastTouchTeam = sp.team;
      ball.touchCooldown = 0.32;

      if (sp.kind === 'CORNER') {
        const goalZ = sp.team === 'HOME' ? -PITCH.HALF_L : PITCH.HALF_L;
        const atkDir = sp.team === 'HOME' ? -1 : 1;
        const taker =
          (sp.team === 'HOME' ? homeAgents : awayAgents).find((a) => a.id === sp.takerId) ??
          homeAgents[0];

        const distToUser = Math.hypot(pState.pos.x - sp.spot.x, pState.pos.z - sp.spot.z);
        if (sp.team === 'HOME' && userQueuedCall === 'PASS' && distToUser < 19.0) {
          const dx = pState.pos.x - sp.spot.x;
          const dz = pState.pos.z - sp.spot.z;
          const d = Math.max(1, Math.hypot(dx, dz));
          ball.pos.set(sp.spot.x - Math.sign(sp.spot.x) * 0.4, PITCH.BALL_RADIUS, sp.spot.z + 0.4);
          ball.vel.set((dx / d) * 22.0, 0, (dz / d) * 22.0);
          ball.spin.set(0, 0, 0);
          homeCoord.lockedPassReceiverId = 'USER';
          homeCoord.lockedPassTimer = 2.0;
          userQueuedCall = null;
        } else {
          const targetX =
            sp.team === 'HOME' && Math.abs(pState.pos.x) < 11 && pState.pos.z < -PITCH.HALF_L + 17
              ? pState.pos.x
              : (Math.random() - 0.5) * 5.0;
          const targetZ =
            sp.team === 'HOME' && Math.abs(pState.pos.x) < 11 && pState.pos.z < -PITCH.HALF_L + 17
              ? pState.pos.z
              : goalZ - atkDir * (8.2 + Math.random() * 3.2);

          const dx = targetX - sp.spot.x;
          const dz = targetZ - sp.spot.z;
          const dist = Math.max(8, Math.hypot(dx, dz));
          const horizSpd = Math.min(23.5, Math.max(16.5, dist * 0.72));
          const tFlight = dist / horizSpd;
          const vy0 = 0.5 * Math.abs(BALL_AERO.GRAVITY) * tFlight * 0.92;
          const curveSpinY = sp.spot.x > 0 ? 7.5 * -atkDir : -7.5 * -atkDir;

          ball.pos.set(
            sp.spot.x - Math.sign(sp.spot.x) * 0.35,
            PITCH.BALL_RADIUS + 0.05,
            sp.spot.z - atkDir * 0.35,
          );
          ball.vel.set((dx / dist) * horizSpd, Math.min(11.8, Math.max(7.8, vy0)), (dz / dist) * horizSpd);
          ball.spin.set(-3.5, curveSpinY, 0);

          if (sp.team === 'HOME') {
            homeCoord.lockedPassReceiverId = 'USER';
            homeCoord.lockedPassTimer = 2.2;
          }
        }
        taker.kickAnimTimer = 0.32;
        playBallKickSfx(0.72);
      } else if (sp.kind === 'GOAL_KICK') {
        const mates = sp.team === 'HOME' ? homeSnapshots : awaySnapshots;
        const opps = sp.team === 'HOME' ? awaySnapshots : homeSnapshots;
        const atkDir = sp.team === 'HOME' ? -1 : 1;

        let safeShort: TacticalParticipantSnapshot | null = null;
        for (const m of mates) {
          const d = Math.hypot(m.pos.x - sp.spot.x, m.pos.z - sp.spot.z);
          if (d < 8 || d > 28) continue;
          const safe = evaluatePassLaneSafety01(sp.spot.x, sp.spot.z, m.pos.x, m.pos.z, 24, opps);
          if (safe >= 0.78) {
            safeShort = m;
            break;
          }
        }

        if (safeShort) {
          const dx = safeShort.pos.x - sp.spot.x;
          const dz = safeShort.pos.z - sp.spot.z;
          const d = Math.max(1, Math.hypot(dx, dz));
          ball.pos.y = PITCH.BALL_RADIUS;
          ball.vel.set((dx / d) * 24.0, 0, (dz / d) * 24.0);
          ball.spin.set(0, 0, 0);
          const coord = sp.team === 'HOME' ? homeCoord : awayCoord;
          coord.lockedPassReceiverId = safeShort.id;
          coord.lockedPassTimer = 2.0;
        } else {
          const targetX = (Math.random() - 0.5) * 18;
          const targetZ = sp.spot.z + atkDir * 44;
          const dx = targetX - sp.spot.x;
          const dz = targetZ - sp.spot.z;
          const d = Math.max(10, Math.hypot(dx, dz));
          ball.vel.set((dx / d) * 23.5, 10.6, (dz / d) * 23.5);
          ball.spin.set(-3.0, 0, 0);
        }
        playBallKickSfx(0.76);
      } else {
        const mates = sp.team === 'HOME' ? homeSnapshots : awaySnapshots;
        const opps = sp.team === 'HOME' ? awaySnapshots : homeSnapshots;
        const thrower =
          (sp.team === 'HOME' ? homeAgents : awayAgents).find((a) => a.id === sp.takerId) ??
          homeAgents[0];

        let target: TacticalParticipantSnapshot | null = null;
        let bestScore = -999;
        for (const m of mates) {
          if (m.id === sp.takerId) continue;
          const d = Math.hypot(m.pos.x - sp.spot.x, m.pos.z - sp.spot.z);
          if (d < 3.5 || d > 28) continue;
          const safe = evaluatePassLaneSafety01(sp.spot.x, sp.spot.z, m.pos.x, m.pos.z, 21, opps);
          const score = safe * 10 - d * 0.15 + (m.isUser ? 3.2 : 0);
          if (score > bestScore) {
            bestScore = score;
            target = m;
          }
        }

        const tx = target ? target.pos.x : 0;
        const tz = target ? target.pos.z : sp.spot.z;
        const dx = tx - sp.spot.x;
        const dz = tz - sp.spot.z;
        const dist = Math.max(2, Math.hypot(dx, dz));
        ball.pos.set(sp.spot.x - Math.sign(sp.spot.x) * 0.5, PITCH.BALL_RADIUS, sp.spot.z);
        ball.vel.set((dx / dist) * (18.5 + dist * 0.35), 0, (dz / dist) * (18.5 + dist * 0.35));
        ball.spin.set(0, 0, 0);
        if (target) {
          const coord = sp.team === 'HOME' ? homeCoord : awayCoord;
          coord.lockedPassReceiverId = target.id;
          coord.lockedPassTimer = 2.0;
        }
        thrower.kickAnimTimer = 0.25;
        playBallKickSfx(0.38);
      }

      activeSetPiece = null;
    };

    const finishIntroToKickoff = () => {
      if (introTimer <= 0) return;
      introTimer = 0;
      stadium.setExteriorVisible?.(false);
      matchFog.density = baseFogDensity;
      triggerBroadcastWipe();
      setupKickoff('HOME');
      pState.suppressButtonsUntilRelease = true;
      postSceneGraceTimer = 0.62;
    };

    setupKickoff('HOME');

    controlsRef.current = {
      resume: () => {
        paused = false;
        pauseTab = 'MAIN';
      },
      togglePause: () => {
        if (half !== 'FT' && introTimer <= 0) {
          paused = !paused;
          pauseTab = 'MAIN';
          pauseMenuIndex = 0;
        }
      },
      openSettingsTab: (tab) => {
        pauseTab = tab;
        pauseMenuIndex = 0;
      },
      launchInstantReplay: () => {
        const clip = replayRecorder.extractClip('INSTANT');
        if (clip.frames.length > 10) {
          triggerBroadcastWipe();
          replayAngle = 'BEHIND_WIDE';
          activeReplay = {
            frames: clip.frames,
            shotOrigin: clip.shotOrigin,
            goalZ: clip.goalZ,
            secondPassStartCursor: 0,
            passNumber: 1,
            cursor: 0,
            scorerText: 'REPLAY INSTANTÂNEO DA PARTIDA',
            replayKind: 'INSTANT',
            postReplayAction: 'RESUME_LIVE',
            nextKickoffTeam: 'HOME',
          };
        }
      },
      cycleReplayAngle: () => {
        const idx = (REPLAY_ANGLE_CYCLE.indexOf(replayAngle) + 1) % REPLAY_ANGLE_CYCLE.length;
        replayAngle = REPLAY_ANGLE_CYCLE[idx];
      },
      cycleCamera: () => {
        const nextIdx = (CAMERA_CYCLE.indexOf(cameraPreset) + 1) % CAMERA_CYCLE.length;
        cameraPreset = CAMERA_CYCLE[nextIdx];
      },
      cycleRadarMode: () => {
        const nextIdx = (RADAR_CYCLE.indexOf(radarMode) + 1) % RADAR_CYCLE.length;
        radarMode = RADAR_CYCLE[nextIdx];
      },
      skipReplay: () => {
        if (!activeReplay) return;
        const postAction = activeReplay.postReplayAction;
        const nextTeam = activeReplay.nextKickoffTeam;
        activeReplay = null;
        triggerBroadcastWipe();
        pState.suppressButtonsUntilRelease = true;
        pState.chargeIntent = null;
        pState.powerCharge01 = 0;
        postSceneGraceTimer = 0.56;
        if (postAction === 'RESUME_LIVE') {
          restoreLiveActorTransforms();
        } else {
          setupKickoff(nextTeam);
        }
      },
      skipIntro: () => {
        finishIntroToKickoff();
      },
      restartMatch: () => {
        paused = false;
        pauseTab = 'MAIN';
        pauseMenuIndex = 0;
        homeGoals = 0;
        awayGoals = 0;
        userGoals = 0;
        userAssists = 0;
        homePossTime = 1;
        awayPossTime = 1;
        homeShots = 0;
        awayShots = 0;
        homePasses = 0;
        awayPasses = 0;
        homeTackles = 0;
        awayTackles = 0;
        homeSaves = 0;
        awaySaves = 0;
        homeCorners = 0;
        awayCorners = 0;
        userPasses = 0;
        userTackles = 0;
        matchClockSeconds = 0;
        half = 1;
        fullTimeCoastTimer = 0;
        stoppageMinutes = 1 + Math.floor(Math.random() * 2);
        pState.stamina = pState.maxStamina;
        setupKickoff('HOME');
      },
      confirmCareerFinish: () => {
        const totPoss = Math.max(1, homePossTime + awayPossTime);
        const myPossPct = Math.round((homePossTime / totPoss) * 100);
        if (callbacksRef.current.onCompleteCareerMatch) {
          callbacksRef.current.onCompleteCareerMatch({
            myTeamGoals: homeGoals,
            opponentGoals: awayGoals,
            userGoals,
            userAssists,
            userPasses,
            userTackles,
            myShots: homeShots,
            oppShots: awayShots,
            myPossessionPct: myPossPct,
            staminaRemaining: pState.stamina,
            minutesPlayed: 90,
          });
        } else {
          callbacksRef.current.onExit();
        }
      },
      simulateRestOfMatch: () => {
        const totPoss = Math.max(1, homePossTime + awayPossTime);
        const myPossPct = Math.round((homePossTime / totPoss) * 100);
        const curMin = Math.min(89, Math.max(1, Math.floor(matchClockSeconds / 60)));
        if (callbacksRef.current.onCompleteCareerMatch) {
          callbacksRef.current.onCompleteCareerMatch(
            {
              myTeamGoals: homeGoals,
              opponentGoals: awayGoals,
              userGoals,
              userAssists,
              userPasses,
              userTackles,
              myShots: homeShots,
              oppShots: awayShots,
              myPossessionPct: myPossPct,
              staminaRemaining: pState.stamina,
              minutesPlayed: curMin,
            },
            curMin,
          );
        } else {
          callbacksRef.current.onExit();
        }
      },
    };

    const syncSize = () => {
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(240, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    let prevMs = performance.now();
    let hudSyncAcc = 0;
    let rafId = 0;

    const tick = (nowMs: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (nowMs - prevMs) * 0.001));
      prevMs = nowMs;
      const timeSec = nowMs * 0.001;

      const inp = inputCollector.sample(dt);
      if (wipeTimer > 0) {
        wipeTimer = Math.max(0, wipeTimer - dt);
      }
      const currentWipeProgress01 = wipeTimer > 0 ? 1 - wipeTimer / wipeDuration : 0;

      // Atualiza som vivo contínuo da arquibancada (sobe quando a bola chega perto da área!)
      const distBallToNearestGoal = Math.min(
        Math.abs(-PITCH.HALF_L - ball.pos.z),
        Math.abs(PITCH.HALF_L - ball.pos.z),
      );
      const boxDanger01 = Math.max(0, Math.min(1, 1 - (distBallToNearestGoal - 8) / 24));
      crowdAmbience.update(boxDanger01, paused || half === 'FT');

      // 0. CERIMÔNIA DE ENTRADA EM CAMPO / APRESENTAÇÃO DO ESTÁDIO (100% Passável no [A]!)
      if (introTimer > 0) {
        introTimer -= dt;
        introElapsed += dt;
        userRing.visible = false;
        carrierRing.visible = false;
        passTargetRing.visible = false;

        if (
          introElapsed > 0.25 &&
          (inp.passJustPressed || inp.shootJustPressed || inp.exitOrFinishJustPressed)
        ) {
          finishIntroToKickoff();
        } else if (introTimer <= 0) {
          introTimer = 0;
          stadium.setExteriorVisible?.(false);
          matchFog.density = baseFogDensity;
          triggerBroadcastWipe();
          setupKickoff('HOME');
        } else {
          // 22 titulares perfeitamente alinhados ombro a ombro na mesma linha X (incluindo o seu craque!)
          const walkStartOffset = stadium.sampleIntroCamera ? 2.6 : 0;
          const walkProg = Math.max(0, Math.min(1, (introElapsed - walkStartOffset) / 2.2));
          const lineX = 16.5 - walkProg * 5.2;
          const isWalking = introElapsed >= walkStartOffset && introElapsed < walkStartOffset + 2.2;
          const walkSpd = isWalking ? 2.1 : 0;
          const faceCamYaw = Math.PI / 2;

          homeGk.actor.root.position.set(lineX, 0, -11.6);
          homeGk.actor.root.rotation.y = faceCamYaw;
          animatePitchActor(homeGk.actor, isWalking ? 'RUN' : 'IDLE', walkSpd, 0, false, dt, timeSec);

          // Insere seu craque exatamente na fila dos 10 jogadores de linha (todos cravados em x = lineX!)
          const homeOutfieldLine = [
            ...homeAgents.slice(0, Math.min(userSlotIdx, homeAgents.length)),
            null, // slot exato do seu jogador na fila!
            ...homeAgents.slice(Math.min(userSlotIdx, homeAgents.length)),
          ];
          homeOutfieldLine.forEach((agOrUser, idx) => {
            const zSlot = -10.55 + idx * 0.96;
            if (agOrUser === null) {
              userActor.root.position.set(lineX, 0, zSlot);
              userActor.root.rotation.y = faceCamYaw;
              animatePitchActor(
                userActor,
                isWalking ? 'RUN' : 'IDLE',
                walkSpd,
                0,
                activePlayer.preferredFoot === 'ESQUERDA',
                dt,
                timeSec,
              );
            } else {
              agOrUser.actor.root.position.set(lineX, 0, zSlot);
              agOrUser.actor.root.rotation.y = faceCamYaw;
              animatePitchActor(
                agOrUser.actor,
                isWalking ? 'RUN' : 'IDLE',
                walkSpd,
                0,
                false,
                dt,
                timeSec,
              );
            }
          });

          awayGk.actor.root.position.set(lineX, 0, 2.0);
          awayGk.actor.root.rotation.y = faceCamYaw;
          animatePitchActor(awayGk.actor, isWalking ? 'RUN' : 'IDLE', walkSpd, 0, false, dt, timeSec);

          awayAgents.forEach((a, idx) => {
            const zSlot = 3.05 + idx * 0.96;
            a.actor.root.position.set(lineX, 0, zSlot);
            a.actor.root.rotation.y = faceCamYaw;
            animatePitchActor(a.actor, isWalking ? 'RUN' : 'IDLE', walkSpd, 0, false, dt, timeSec);
          });

          stadium.ballMesh.position.set(PITCH.HALF_W - 2.0, 0.95, 0);

          if (stadium.sampleIntroCamera) {
            const droneFrame = stadium.sampleIntroCamera(
              introElapsed,
              stadium.introDurationSec,
              lineX,
            );
            stadium.setExteriorVisible?.(droneFrame.showExteriorCity);
            matchFog.density = droneFrame.showExteriorCity ? 0.0011 : baseFogDensity;
            camera.position.copy(droneFrame.camPos);
            camera.lookAt(droneFrame.lookAt);
          } else {
            stadium.setExteriorVisible?.(false);
            matchFog.density = baseFogDensity;
            if (introElapsed < 2.3) {
              const t1 = introElapsed / 2.3;
              camera.position.set(36 - t1 * 6, 26 - t1 * 8, -24 + t1 * 16);
              camera.lookAt(0, 3.0 - t1 * 1.2, 0);
            } else {
              const t2 = Math.min(1, (introElapsed - 2.3) / 2.3);
              const panZ = -8.5 + t2 * 14.0;
              camera.position.set(lineX + 6.4, 1.85, panZ);
              camera.lookAt(lineX, 1.35, panZ - 1.2);
            }
          }
          stadium.updateDynamicElements(timeSec, 0, ball.netHitPoint, true, false, camera.position);

          renderer.render(scene, camera);
          hudSyncAcc += dt;
          if (hudSyncAcc >= 0.04) {
            hudSyncAcc = 0;
            setHud((prev) => ({
              ...prev,
              introActive: true,
              wipeProgress01: currentWipeProgress01,
            }));
          }
          rafId = requestAnimationFrame(tick);
          return;
        }
      }

      // 1. MODO REPLAY (Gol em 2 Ângulos OU Lance de Quase-Gol / Grande Defesa em 1 Ângulo!)
      if (activeReplay) {
        if (inp.throughJustPressed || inp.resetBallJustPressed) {
          controlsRef.current.cycleReplayAngle();
        }
        if (inp.passJustPressed || inp.shootJustPressed || inp.exitOrFinishJustPressed) {
          controlsRef.current.skipReplay();
        } else {
          userRing.visible = false;
          carrierRing.visible = false;
          passTargetRing.visible = false;

          const playbackFps =
            activeReplay.replayKind === 'HIGHLIGHT'
              ? 46.0
              : activeReplay.passNumber === 2
                ? 39.0
                : 52.0;
          activeReplay.cursor += dt * playbackFps;
          const idx = Math.min(
            activeReplay.frames.length - 1,
            Math.floor(activeReplay.cursor),
          );
          const frame = activeReplay.frames[idx];
          const prog01 = idx / Math.max(1, activeReplay.frames.length - 1);

          applyReplayFrameAndCamera(
            frame,
            prog01,
            activeReplay.shotOrigin,
            activeReplay.goalZ,
            replayAngle,
            allOrderedActors,
            stadium.ballMesh,
            camera,
            dt,
            timeSec,
          );
          stadium.updateDynamicElements(
            timeSec,
            frame.netRipple,
            frame.netHitPoint,
            activeReplay.replayKind === 'GOAL' && prog01 > 0.72,
            false,
            camera.position,
          );

          if (activeReplay.cursor >= activeReplay.frames.length + 12) {
            if (activeReplay.replayKind === 'GOAL' && activeReplay.passNumber === 1) {
              // Inicia automaticamente a 2ª Passagem em novo ângulo (Atrás do Gol em Câmera Lenta)!
              activeReplay.passNumber = 2;
              activeReplay.cursor = activeReplay.secondPassStartCursor;
              replayAngle = 'BEHIND_GOAL';
            } else {
              controlsRef.current.skipReplay();
            }
          }
        }

        renderer.render(scene, camera);
        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.04) {
          hudSyncAcc = 0;
          setHud((prev) => ({
            ...prev,
            introActive: false,
            isReplayActive: Boolean(activeReplay),
            replayKind: activeReplay?.replayKind ?? 'GOAL',
            replayPass: activeReplay?.passNumber ?? 1,
            replayAngle,
            replayScorerText: activeReplay?.scorerText ?? '',
            wipeProgress01: currentWipeProgress01,
          }));
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      userRing.visible = true;

      // 2. MENU TELA CHEIA ESTILO FIFA (Start/Esc abre, D-Pad navega, A confirma, B volta!)
      if (inp.exitOrFinishJustPressed) {
        if (half === 'FT') {
          if (callbacksRef.current.isCareerMatch) {
            controlsRef.current.confirmCareerFinish();
          } else {
            callbacksRef.current.onExit();
          }
          return;
        }
        paused = !paused;
        pauseTab = 'MAIN';
        pauseMenuIndex = 0;
      }

      if (paused || half === 'FT') {
        const careerMode = callbacksRef.current.isCareerMatch;
        const optionCount =
          pauseTab === 'SETTINGS' ? 3 : half === 'FT' ? (careerMode ? 3 : 4) : 5;

        if (inp.menuUpJustPressed) {
          pauseMenuIndex = (pauseMenuIndex - 1 + optionCount) % optionCount;
        } else if (inp.menuDownJustPressed) {
          pauseMenuIndex = (pauseMenuIndex + 1) % optionCount;
        } else if (inp.passJustPressed) {
          if (pauseTab === 'SETTINGS') {
            if (pauseMenuIndex === 0) controlsRef.current.cycleCamera();
            else if (pauseMenuIndex === 1) controlsRef.current.cycleRadarMode();
            else controlsRef.current.openSettingsTab('MAIN');
          } else if (half === 'FT') {
            if (careerMode) {
              if (pauseMenuIndex === 0) {
                controlsRef.current.confirmCareerFinish();
                return;
              } else if (pauseMenuIndex === 1) controlsRef.current.launchInstantReplay();
              else controlsRef.current.openSettingsTab('SETTINGS');
            } else {
              if (pauseMenuIndex === 0) controlsRef.current.restartMatch();
              else if (pauseMenuIndex === 1) controlsRef.current.launchInstantReplay();
              else if (pauseMenuIndex === 2) controlsRef.current.openSettingsTab('SETTINGS');
              else {
                callbacksRef.current.onExit();
                return;
              }
            }
          } else {
            if (pauseMenuIndex === 0) paused = false;
            else if (pauseMenuIndex === 1) controlsRef.current.launchInstantReplay();
            else if (pauseMenuIndex === 2) controlsRef.current.openSettingsTab('SETTINGS');
            else if (pauseMenuIndex === 3) {
              if (careerMode) {
                controlsRef.current.simulateRestOfMatch();
                return;
              } else {
                controlsRef.current.restartMatch();
              }
            } else {
              callbacksRef.current.onExit();
              return;
            }
          }
        } else if (inp.shootJustPressed) {
          if (pauseTab === 'SETTINGS') {
            controlsRef.current.openSettingsTab('MAIN');
          } else if (paused && half !== 'FT') {
            paused = false;
          }
        }

        renderer.render(scene, camera);
        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.04) {
          hudSyncAcc = 0;
          const totalPoss = Math.max(1, homePossTime + awayPossTime);
          const homePct = Math.round((homePossTime / totalPoss) * 100);
          setHud((prev) => ({
            ...prev,
            half,
            paused,
            pauseTab,
            pauseMenuIndex,
            cameraPreset,
            radarMode,
            isReplayActive: false,
            stats: {
              homePossessionPct: homePct,
              awayPossessionPct: 100 - homePct,
              homeShots,
              awayShots,
              homePasses,
              awayPasses,
              homeTackles,
              awayTackles,
              homeSaves,
              awaySaves,
              homeCorners,
              awayCorners,
              userPasses,
              userTackles,
            },
          }));
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (inp.resetBallJustPressed) {
        controlsRef.current.cycleCamera();
      }

      if (tickerTimer > 0) {
        tickerTimer -= dt;
        if (tickerTimer <= 0) tickerObj = null;
      }

      // Contabiliza Posse de Bola e Desarmes ao Vivo!
      const currOwnerTeam: 'HOME' | 'AWAY' | null =
        ball.ownerId === 'USER' || (ball.ownerId && ball.ownerId.startsWith('HOME_'))
          ? 'HOME'
          : ball.ownerId && ball.ownerId.startsWith('AWAY_')
            ? 'AWAY'
            : null;

      if (currOwnerTeam === 'HOME') homePossTime += dt;
      else if (currOwnerTeam === 'AWAY') awayPossTime += dt;

      if (currOwnerTeam && prevBallOwnerTeam && currOwnerTeam !== prevBallOwnerTeam) {
        if (currOwnerTeam === 'HOME' && ball.ownerId !== 'HOME_GK') {
          homeTackles += 1;
          if (ball.ownerId === 'USER') userTackles += 1;
        } else if (currOwnerTeam === 'AWAY' && ball.ownerId !== 'AWAY_GK') {
          awayTackles += 1;
        }
      }
      if (currOwnerTeam) prevBallOwnerTeam = currOwnerTeam;

      if (ball.lastTouchBy && ball.lastTouchBy !== prevBallLastTouch) {
        if (ball.lastTouchTeam === 'HOME') {
          penultimateHomeTouchId = lastHomePasserId;
          lastHomePasserId = ball.lastTouchBy;
        } else {
          penultimateHomeTouchId = null;
          lastHomePasserId = null;
        }
        prevBallLastTouch = ball.lastTouchBy;
      }

      // 3. CRONÔMETRO + ACRÉSCIMOS NATURAIS (Só apita quando a bola está calma na faixa central ou parada!)
      if (fullTimeCoastTimer > 0) {
        fullTimeCoastTimer -= dt;
        pState.vel.multiplyScalar(0.9);
        stepBallPhysics(ball, dt);
        if (fullTimeCoastTimer <= 0) {
          half = 'FT';
          pauseTab = 'MAIN';
          pauseMenuIndex = 0;
        }
      } else if (half === 'HT') {
        halfTimeBreakTimer -= dt;
        pState.vel.multiplyScalar(0.9);
        if (halfTimeBreakTimer <= 0) {
          half = 2;
          matchClockSeconds = 45 * 60;
          stoppageMinutes = 1 + Math.floor(Math.random() * 2);
          pState.stamina = Math.min(pState.maxStamina, pState.stamina + 20);
          setupKickoff('AWAY');
          showTicker('2º TEMPO • AGUARDANDO APITO', '#C8A45D', 1.5);
        }
      } else if ((half === 1 || half === 2) && celebrationTimer <= 0 && !activeKickoff) {
        matchClockSeconds += dt * 23.5;
        const regLimitSec = (half === 1 ? 45 : 90) * 60;
        const targetEndSec = regLimitSec + stoppageMinutes * 60;
        const hardMaxSec = targetEndSec + 2.0 * 60;

        if (matchClockSeconds >= targetEndSec) {
          const inCalmMidfield =
            Math.abs(ball.pos.z) < 17.5 && Math.hypot(ball.vel.x, ball.vel.z) < 12.0;
          const deadBallSafe =
            activeSetPiece?.kind === 'GOAL_KICK' || activeSetPiece?.kind === 'THROW_IN';

          if (inCalmMidfield || deadBallSafe || matchClockSeconds >= hardMaxSec) {
            activeSetPiece = null;
            playWhistleSfx(true);
            if (half === 1) {
              half = 'HT';
              halfTimeBreakTimer = 1.6;
              showTicker('FIM DO 1º TEMPO', '#C8A45D', 1.6);
            } else {
              fullTimeCoastTimer = 1.3;
              showTicker('APITO FINAL!', '#C8A45D', 1.3);
            }
          }
        }
      }

      if (cameraPreset === 'BROADCAST_TV') {
        camYaw = Math.PI / 2;
      } else {
        manualAimOffsetYaw = Math.max(
          -1.05,
          Math.min(1.05, manualAimOffsetYaw - inp.lookDeltaX * 0.95),
        );
        if (Math.abs(inp.lookDeltaX) < 0.001) {
          manualAimOffsetYaw *= Math.max(0, 1 - 2.0 * dt);
        }
        camPitch = Math.max(0.14, Math.min(0.52, camPitch + inp.lookDeltaY * 0.7));

        const lookFocusX =
          ball.ownerId === 'USER'
            ? pState.pos.x * 0.25
            : ball.pos.x * 0.72 + pState.pos.x * 0.28;
        const lookFocusZ =
          ball.ownerId === 'USER'
            ? -PITCH.HALF_L
            : Math.min(pState.pos.z - 6, ball.pos.z * 0.8 - 6);
        const dxCam = lookFocusX - pState.pos.x;
        const dzCam = lookFocusZ - pState.pos.z;
        const autoYaw = Math.atan2(-dxCam, -dzCam) + manualAimOffsetYaw;
        camYaw += shortestYawDelta(camYaw, autoYaw) * Math.min(1, 6.8 * dt);
      }

      const userMaxSpd = 7.75 + attrCurve01(activePlayer.attributes.sprintSpeed) * 2.85;
      const homeSnapshots: TacticalParticipantSnapshot[] = [
        {
          id: 'USER',
          isUser: true,
          slot: userSlotSpec,
          pos: pState.pos,
          vel: pState.vel,
          maxSprintSpeed: userMaxSpd,
        },
        ...homeAgents.map((a) => ({
          id: a.id,
          isUser: false,
          slot: a.slot,
          pos: a.pos,
          vel: a.vel,
          maxSprintSpeed: a.maxSprintSpeed,
        })),
      ];
      const awaySnapshots: TacticalParticipantSnapshot[] = awayAgents.map((a) => ({
        id: a.id,
        isUser: false,
        slot: a.slot,
        pos: a.pos,
        vel: a.vel,
        maxSprintSpeed: a.maxSprintSpeed,
      }));

      const fwdX = -Math.sin(camYaw);
      const fwdZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);
      const rawWishX = rightX * inp.moveX + fwdX * -inp.moveZ;
      const rawWishZ = rightZ * inp.moveX + fwdZ * -inp.moveZ;
      const rawWishLen = Math.hypot(rawWishX, rawWishZ);
      const aimX = rawWishLen > 0.18 ? rawWishX / rawWishLen : Math.sin(pState.facingYaw);
      const aimZ = rawWishLen > 0.18 ? rawWishZ / rawWishLen : Math.cos(pState.facingYaw);

      const activePassIntent =
        pState.chargeIntent === 'THROUGH'
          ? 'THROUGH'
          : pState.chargeIntent === 'CROSS' || pState.lockedIntent === 'CROSS'
            ? 'CROSS'
            : 'PASS';

      const selectedMate = selectBestTeammateForUserKick(
        pState.pos,
        aimX,
        aimZ,
        rawWishLen > 0.18,
        pState.powerCharge01 > 0 ? pState.powerCharge01 : 0.45,
        activePassIntent,
        homeAgents,
        awaySnapshots,
      );

      if (ball.ownerId === 'USER' && selectedMate) {
        passTargetRing.visible = true;
        passTargetRing.position.set(selectedMate.pos.x, 0.024, selectedMate.pos.z);
      } else {
        passTargetRing.visible = false;
      }

      if (celebrationTimer > 0) {
        celebrationTimer -= dt;
        celebrationElapsed += dt;
        stepBallPhysics(ball, dt);

        if (ball.enteredGoalSide === 'NORTH') {
          // COMEMORAÇÃO JOGÁVEL: Você corre livre pelo gramado/torcida e pode soltar Joelhada (X) ou Salto (Y)!
          if (celebSpecialTimer > 0) {
            celebSpecialTimer = Math.max(0, celebSpecialTimer - dt);
            if (celebSpecialKind === 'SLIDE') {
              pState.vel.multiplyScalar(Math.max(0, 1 - 1.8 * dt));
            } else {
              pState.vel.multiplyScalar(Math.max(0, 1 - 4.0 * dt));
            }
            if (celebSpecialTimer <= 0) celebSpecialKind = 'NONE';
          } else {
            const wishLen = Math.min(1, rawWishLen);
            const cSpd = wishLen * 9.8;
            const cDirX = wishLen > 0.05 ? rawWishX / rawWishLen : 0;
            const cDirZ = wishLen > 0.05 ? rawWishZ / rawWishLen : 0;
            pState.vel.x += (cDirX * cSpd - pState.vel.x) * Math.min(1, 12 * dt);
            pState.vel.z += (cDirZ * cSpd - pState.vel.z) * Math.min(1, 12 * dt);

            if (Math.hypot(pState.vel.x, pState.vel.z) > 0.3) {
              pState.facingYaw = Math.atan2(pState.vel.x, pState.vel.z);
            }

            if (inp.lobOrSlideJustPressed) {
              celebSpecialKind = 'SLIDE';
              celebSpecialTimer = 1.05;
              const boostYaw = pState.facingYaw;
              pState.vel.set(Math.sin(boostYaw) * 10.2, 0, Math.cos(boostYaw) * 10.2);
              playBallKickSfx(0.32);
            } else if (inp.throughJustPressed) {
              celebSpecialKind = 'JUMP';
              celebSpecialTimer = 0.92;
              playBallKickSfx(0.35);
            }
          }

          pState.pos.addScaledVector(pState.vel, dt);
          pState.pos.x = Math.max(-PITCH.HALF_W - 3.0, Math.min(PITCH.HALF_W + 3.0, pState.pos.x));
          pState.pos.z = Math.max(-PITCH.HALF_L - 3.5, Math.min(PITCH.HALF_L + 2.0, pState.pos.z));

          // Os 4 companheiros mais próximos correm até você comemorando juntos!
          const celebrators = [...homeAgents]
            .sort(
              (a, b) =>
                Math.hypot(a.pos.x - pState.pos.x, a.pos.z - pState.pos.z) -
                Math.hypot(b.pos.x - pState.pos.x, b.pos.z - pState.pos.z),
            )
            .slice(0, 4);

          homeAgents.forEach((ag, idx) => {
            if (celebrators.includes(ag)) {
              const offsetAng = idx * 1.4;
              const tx = pState.pos.x + Math.cos(offsetAng) * 2.4;
              const tz = pState.pos.z + Math.sin(offsetAng) * 2.4;
              const dx = tx - ag.pos.x;
              const dz = tz - ag.pos.z;
              const d = Math.hypot(dx, dz);
              const sp = d > 1.2 ? 8.2 : 0;
              ag.vel.x = d > 0.2 ? (dx / d) * sp : 0;
              ag.vel.z = d > 0.2 ? (dz / d) * sp : 0;
              ag.pos.addScaledVector(ag.vel, dt);
              if (sp > 0.3) ag.facingYaw = Math.atan2(ag.vel.x, ag.vel.z);
              ag.actor.root.position.copy(ag.pos);
              ag.actor.root.rotation.y = ag.facingYaw;
              animatePitchActor(ag.actor, 'CELEBRATE', sp, 0, false, dt, timeSec);
            } else {
              ag.vel.multiplyScalar(0.9);
              ag.actor.root.position.copy(ag.pos);
              animatePitchActor(ag.actor, 'IDLE', 0, 0, false, dt, timeSec);
            }
          });

          // Apertar A após 0.65s encerra a comemoração na hora e abre o Replay Duplo!
          if (celebrationElapsed > 0.65 && inp.passJustPressed) {
            celebrationTimer = 0;
            pState.suppressButtonsUntilRelease = true;
            postSceneGraceTimer = 0.45;
          }
        } else {
          // Gol do adversário: breve reação antes do replay
          pState.vel.multiplyScalar(0.9);
          pState.pos.addScaledVector(pState.vel, dt);
          if (celebrationElapsed > 0.5 && inp.passJustPressed) {
            celebrationTimer = 0;
            pState.suppressButtonsUntilRelease = true;
            postSceneGraceTimer = 0.45;
          }
        }

        if (celebrationTimer <= 0) {
          const clip = replayRecorder.extractClip('GOAL');
          if (clip.frames.length > 24) {
            triggerBroadcastWipe();
            replayAngle = 'BEHIND_WIDE';
            activeReplay = {
              frames: clip.frames,
              shotOrigin: clip.shotOrigin,
              goalZ: clip.goalZ,
              secondPassStartCursor: clip.secondPassStartCursor,
              passNumber: 1,
              cursor: 0,
              scorerText: pendingGoalScorerBanner,
              replayKind: 'GOAL',
              postReplayAction: 'KICKOFF',
              nextKickoffTeam: pendingKickoffTeam,
            };
          } else {
            setupKickoff(pendingKickoffTeam);
          }
        }
      } else if (activeKickoff) {
        if (
          pState.suppressButtonsUntilRelease &&
          !inp.shootHeld &&
          !inp.passHeld &&
          !inp.throughHeld &&
          !inp.lobHeld
        ) {
          pState.suppressButtonsUntilRelease = false;
        }
        postSceneGraceTimer = Math.max(0, postSceneGraceTimer - dt);

        ball.pos.set(0, PITCH.BALL_RADIUS, 0);
        ball.vel.set(0, 0, 0);
        ball.spin.set(0, 0, 0);
        ball.ownerId = 'SET_PIECE_HOLD';

        if (!activeKickoff.whistleBlown) {
          activeKickoff.graceTimer -= dt;
          if (activeKickoff.graceTimer <= 0) {
            activeKickoff.whistleBlown = true;
            playWhistleSfx(false);
            if (activeKickoff.takerId === 'USER') {
              showTicker('SAÍDA AUTORIZADA • APERTE [A] PARA TOCAR', '#2DBE60', 2.6);
            } else {
              showTicker(
                `SAÍDA DE BOLA • ${activeKickoff.team === 'HOME' ? homeClub.shortName : rivalClub.shortName}`,
                activeKickoff.team === 'HOME' ? '#2DBE60' : '#9498A3',
                1.3,
              );
            }
          }
        }

        const defaultHomeKickoffMate =
          [...homeAgents]
            .filter((a) => a.pos.z > 2.0)
            .sort(
              (a, b) =>
                Math.hypot(a.pos.x, a.pos.z - 11.5) - Math.hypot(b.pos.x, b.pos.z - 11.5),
            )[0] ?? homeAgents[0];

        if (activeKickoff.takerId === 'USER') {
          // Batedor no centro NÃO pode sair andando/conduzindo! Só ajusta postura e escolhe receptor p/ tocar no [A]!
          pState.vel.set(0, 0, 0);
          const kickoffTarget =
            rawWishLen > 0.22 && selectedMate ? selectedMate : defaultHomeKickoffMate;

          if (kickoffTarget) {
            passTargetRing.visible = true;
            passTargetRing.position.set(kickoffTarget.pos.x, 0.024, kickoffTarget.pos.z);
            const dirToMateYaw = Math.atan2(kickoffTarget.pos.x, kickoffTarget.pos.z);
            pState.facingYaw += shortestYawDelta(pState.facingYaw, dirToMateYaw) * Math.min(1, 12 * dt);
            // Mantém os pés posicionados atrás da linha da bola na própria metade (z >= 0.28)
            const standX = Math.max(-0.78, Math.min(0.78, -Math.sin(pState.facingYaw) * 0.64));
            const standZ = Math.max(0.28, Math.min(0.82, -Math.cos(pState.facingYaw) * 0.64));
            pState.pos.set(standX, 0, standZ);
          }

          const readyForKick =
            activeKickoff.whistleBlown &&
            postSceneGraceTimer <= 0 &&
            !pState.suppressButtonsUntilRelease;

          if (
            readyForKick &&
            kickoffTarget &&
            (inp.passJustPressed || inp.throughJustPressed || inp.lobOrSlideJustPressed)
          ) {
            const dx = kickoffTarget.pos.x;
            const dz = kickoffTarget.pos.z;
            const d = Math.max(2.0, Math.hypot(dx, dz));
            const passSpd = Math.min(25.0, Math.max(19.5, 15.5 + d * 0.45));
            ball.ownerId = null;
            ball.lastTouchBy = 'USER';
            ball.lastTouchTeam = 'HOME';
            ball.touchCooldown = 0.26;
            ball.pos.set(0, PITCH.BALL_RADIUS, 0);
            ball.vel.set((dx / d) * passSpd, 0, (dz / d) * passSpd);
            pState.facingYaw = Math.atan2(dx, dz);
            pState.kickAnimTimer = 0.28;
            pState.suppressButtonsUntilRelease = true;
            homeCoord.lockedPassReceiverId = kickoffTarget.id;
            homeCoord.lockedPassTimer = 2.1;
            homePasses += 1;
            userPasses += 1;
            playBallKickSfx(0.54);
            activeKickoff = null;
          }
        } else {
          passTargetRing.visible = false;
          // Você não é o batedor: pode apenas se movimentar levemente na própria metade (z >= 1.8m e fora do círculo rival)
          const wishLen = Math.min(1, rawWishLen);
          const moveSpd = wishLen * 6.4;
          const vx = wishLen > 0.06 ? (rawWishX / rawWishLen) * moveSpd : 0;
          const vz = wishLen > 0.06 ? (rawWishZ / rawWishLen) * moveSpd : 0;
          pState.vel.x += (vx - pState.vel.x) * Math.min(1, 10 * dt);
          pState.vel.z += (vz - pState.vel.z) * Math.min(1, 10 * dt);
          pState.pos.addScaledVector(pState.vel, dt);
          pState.pos.x = Math.max(-PITCH.HALF_W + 1.5, Math.min(PITCH.HALF_W - 1.5, pState.pos.x));
          pState.pos.z = Math.max(1.8, Math.min(PITCH.HALF_L - 2.0, pState.pos.z));
          if (activeKickoff.team === 'AWAY') {
            const rad = Math.hypot(pState.pos.x, pState.pos.z);
            if (rad < 9.6) {
              const ang = Math.atan2(pState.pos.x, Math.max(0.5, pState.pos.z));
              pState.pos.x = Math.sin(ang) * 9.6;
              pState.pos.z = Math.max(1.8, Math.cos(ang) * 9.6);
            }
          }
          if (Math.hypot(pState.vel.x, pState.vel.z) > 0.25) {
            pState.facingYaw = Math.atan2(pState.vel.x, pState.vel.z);
          }

          if (activeKickoff.whistleBlown) {
            activeKickoff.aiWaitTimer -= dt;
            const userAskedOnHomeKickoff =
              activeKickoff.team === 'HOME' &&
              !pState.suppressButtonsUntilRelease &&
              postSceneGraceTimer <= 0 &&
              inp.passJustPressed;

            if (userAskedOnHomeKickoff || activeKickoff.aiWaitTimer <= 0) {
              const pool = activeKickoff.team === 'HOME' ? homeAgents : awayAgents;
              const kicker = pool.find((a) => a.id === activeKickoff?.takerId) ?? pool[0];
              let tx = 0;
              let tz = activeKickoff.team === 'HOME' ? 12 : -12;
              let receiverId: string | null = null;

              if (userAskedOnHomeKickoff) {
                tx = pState.pos.x;
                tz = pState.pos.z;
                receiverId = 'USER';
              } else {
                const backMates = pool
                  .filter(
                    (a) =>
                      a.id !== kicker.id &&
                      (activeKickoff?.team === 'HOME' ? a.pos.z > 4.0 : a.pos.z < -4.0),
                  )
                  .sort(
                    (a, b) =>
                      Math.hypot(a.pos.x, Math.abs(a.pos.z) - 12) -
                      Math.hypot(b.pos.x, Math.abs(b.pos.z) - 12),
                  );
                const chosen = backMates[0] ?? pool.find((a) => a.id !== kicker.id) ?? kicker;
                tx = chosen.pos.x;
                tz = chosen.pos.z;
                receiverId = chosen.id;
              }

              const d = Math.max(2.0, Math.hypot(tx, tz));
              const passSpd = Math.min(25.0, Math.max(19.5, 15.5 + d * 0.45));
              ball.ownerId = null;
              ball.lastTouchBy = kicker.id;
              ball.lastTouchTeam = activeKickoff.team;
              ball.touchCooldown = 0.26;
              ball.pos.set(0, PITCH.BALL_RADIUS, 0);
              ball.vel.set((tx / d) * passSpd, 0, (tz / d) * passSpd);
              kicker.facingYaw = Math.atan2(tx, tz);
              kicker.kickAnimTimer = 0.28;
              const coord = activeKickoff.team === 'HOME' ? homeCoord : awayCoord;
              coord.lockedPassReceiverId = receiverId;
              coord.lockedPassTimer = 2.1;
              if (activeKickoff.team === 'HOME') homePasses += 1;
              else awayPasses += 1;
              playBallKickSfx(0.52);
              activeKickoff = null;
            }
          }
        }

        homeAgents.forEach((a) => {
          a.actor.root.position.copy(a.pos);
          a.actor.root.rotation.y = a.facingYaw;
          animatePitchActor(a.actor, a.kickAnimTimer > 0 ? 'KICK' : 'IDLE', 0, 0, false, dt, timeSec);
        });
        awayAgents.forEach((a) => {
          a.actor.root.position.copy(a.pos);
          a.actor.root.rotation.y = a.facingYaw;
          animatePitchActor(a.actor, a.kickAnimTimer > 0 ? 'KICK' : 'IDLE', 0, 0, false, dt, timeSec);
        });
        homeGk.actor.root.position.copy(homeGk.pos);
        awayGk.actor.root.position.copy(awayGk.pos);
      } else if (activeSetPiece) {
        stepPlayerAndBallControl(
          pState,
          activePlayer,
          ball,
          inp,
          camYaw,
          selectedMate ? selectedMate.pos : new THREE.Vector3(0, 0, -25),
          selectedMate ? selectedMate.vel : new THREE.Vector3(),
          awayGk.pos,
          dt,
        );
        // No Tiro de Meta, todos os adversários devem permanecer fora da grande área (> 20.5m)!
        if (activeSetPiece.kind === 'GOAL_KICK') {
          if (activeSetPiece.team === 'AWAY' && pState.pos.z < -PITCH.HALF_L + 20.5) {
            pState.pos.z = -PITCH.HALF_L + 20.5;
            if (pState.vel.z < 0) pState.vel.z = 0;
          }
          if (activeSetPiece.team === 'HOME') {
            awayAgents.forEach((a) => {
              if (a.pos.z > PITCH.HALF_L - 20.5) {
                a.pos.z = PITCH.HALF_L - 20.5;
                a.vel.set(0, 0, 0);
              }
            });
          }
        }
        if (inp.passJustPressed) {
          userQueuedCall = 'PASS';
          if (activeSetPiece.team === 'HOME') activeSetPiece.timer = Math.min(activeSetPiece.timer, 0.05);
        } else if (inp.lobOrSlideJustPressed && activeSetPiece.team === 'HOME') {
          activeSetPiece.timer = Math.min(activeSetPiece.timer, 0.05);
        }

        homeAgents.forEach((a) => {
          a.actor.root.position.copy(a.pos);
          a.actor.root.rotation.y = a.facingYaw;
          animatePitchActor(
            a.actor,
            a.id === activeSetPiece?.takerId ? 'CHARGE' : 'IDLE',
            0,
            0.6,
            false,
            dt,
            timeSec,
          );
        });
        awayAgents.forEach((a) => {
          a.actor.root.position.copy(a.pos);
          a.actor.root.rotation.y = a.facingYaw;
          animatePitchActor(
            a.actor,
            a.id === activeSetPiece?.takerId ? 'CHARGE' : 'IDLE',
            0,
            0.6,
            false,
            dt,
            timeSec,
          );
        });
        homeGk.actor.root.position.copy(homeGk.pos);
        awayGk.actor.root.position.copy(awayGk.pos);

        activeSetPiece.timer -= dt;
        if (activeSetPiece.timer <= 0) {
          executeSetPieceDelivery(activeSetPiece, homeSnapshots, awaySnapshots);
        }
      } else if ((half === 1 || half === 2) && fullTimeCoastTimer <= 0) {
        const refMatePos = selectedMate ? selectedMate.pos : new THREE.Vector3(0, 0, -25);
        const refMateVel = selectedMate ? selectedMate.vel : new THREE.Vector3(0, 0, 0);

        let nearestContest: UserDefenderContestInfo | null = null;
        for (const aw of awayAgents) {
          const d = Math.hypot(aw.pos.x - pState.pos.x, aw.pos.z - pState.pos.z);
          if (!nearestContest || d < nearestContest.dist) {
            nearestContest = {
              dist: d,
              strength: aw.profile.attributes.strength,
              tackling: aw.profile.attributes.tackling,
            };
          }
        }

        const userStep = stepPlayerAndBallControl(
          pState,
          activePlayer,
          ball,
          inp,
          camYaw,
          refMatePos,
          refMateVel,
          awayGk.pos,
          dt,
          nearestContest,
        );

        if (userStep.kicked === 'POWER_SHOT' || userStep.kicked === 'FINESSE_SHOT' || userStep.kicked === 'CHIP_SHOT') {
          homeShots += 1;
        } else if (userStep.kicked === 'GROUND_PASS' || userStep.kicked === 'THROUGH_BALL' || userStep.kicked === 'LOB_CROSS') {
          homePasses += 1;
          userPasses += 1;
          if (selectedMate) {
            homeCoord.lockedPassReceiverId = selectedMate.id;
            homeCoord.lockedPassTimer = 2.2;
          }
        }

        if (userStep.calledForBall !== null) {
          userQueuedCall = userStep.calledForBall;
          userQueuedCallTimer = 1.9;
        } else if (userQueuedCallTimer > 0) {
          userQueuedCallTimer = Math.max(0, userQueuedCallTimer - dt);
          if (userQueuedCallTimer <= 0 || ball.ownerId === 'USER') {
            userQueuedCall = null;
          }
        }

        const opponentHasBall = ball.ownerId !== null && ball.ownerId.startsWith('AWAY_');
        const userHoldingTeamPress = opponentHasBall && inp.finesseHeld;

        stepTeamTacticalCoordinator(
          homeCoord,
          ball,
          homeSnapshots,
          awaySnapshots,
          userHoldingTeamPress,
          dt,
        );
        const userChargingShotNow =
          ball.ownerId === 'USER' && (pState.chargeIntent === 'SHOT' || pState.windupTimer > 0);
        stepTeamTacticalCoordinator(
          awayCoord,
          ball,
          awaySnapshots,
          homeSnapshots,
          false,
          dt,
          userChargingShotNow,
        );

        const homeStepEvents = stepOutfieldAgentsTeam(
          homeAgents,
          homeCoord,
          ball,
          homeSnapshots,
          awaySnapshots,
          awayGk.pos,
          userQueuedCall,
          userStep.commandedMateShoot,
          pState.pos,
          pState.vel,
          userStep.triggeredFakeShotDirX,
          dt,
          timeSec,
          activePlayer,
        );
        if (homeStepEvents.passedToId) homePasses += 1;
        if (homeStepEvents.shotTakenBy) homeShots += 1;

        if (ball.lastTouchBy !== null && ball.lastTouchBy !== 'USER' && userQueuedCall !== null) {
          if (homeCoord.lockedPassReceiverId === 'USER' && ball.ownerId === null) {
            userQueuedCall = null;
            userQueuedCallTimer = 0;
          }
        }

        const awayStepEvents = stepOutfieldAgentsTeam(
          awayAgents,
          awayCoord,
          ball,
          awaySnapshots,
          homeSnapshots,
          homeGk.pos,
          null,
          false,
          pState.pos,
          pState.vel,
          userStep.triggeredFakeShotDirX,
          dt,
          timeSec,
          activePlayer,
        );
        if (awayStepEvents.passedToId) awayPasses += 1;
        if (awayStepEvents.shotTakenBy) awayShots += 1;

        const pickSafeGkOutlet = (
          gkPos: THREE.Vector3,
          mates: TacticalParticipantSnapshot[],
          opps: TacticalParticipantSnapshot[],
          fallbackZ: number,
        ): { pos: THREE.Vector3; isShortSafe: boolean } => {
          let closestOppToGk = 99;
          for (const o of opps) {
            closestOppToGk = Math.min(closestOppToGk, Math.hypot(o.pos.x - gkPos.x, o.pos.z - gkPos.z));
          }
          // Só permite passe rasteiro curto se não houver NENHUM rival pressionando a saída (< 16m)!
          if (closestOppToGk >= 16.0) {
            for (const m of mates) {
              const d = Math.hypot(m.pos.x - gkPos.x, m.pos.z - gkPos.z);
              if (d < 10 || d > 28) continue;
              let mateSpace = 99;
              for (const o of opps) {
                mateSpace = Math.min(mateSpace, Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z));
              }
              if (
                mateSpace >= 8.0 &&
                evaluatePassLaneSafety01(gkPos.x, gkPos.z, m.pos.x, m.pos.z, 24, opps) >= 0.86
              ) {
                return { pos: m.pos, isShortSafe: true };
              }
            }
          }
          return {
            pos: new THREE.Vector3((Math.random() - 0.5) * 18, 0, fallbackZ),
            isShortSafe: false,
          };
        };

        const gkSkillAway = Math.max(0.54, Math.min(0.86, (rivalClub.squadAvgOvr - 48) / 38));
        const gkSkillHome = Math.max(0.5, Math.min(0.8, (homeClub.squadAvgOvr - 50) / 40));

        highlightReplayCooldown = Math.max(0, highlightReplayCooldown - dt);
        recentPostHitTimer = Math.max(0, recentPostHitTimer - dt);
        recentDivingSaveTimer = Math.max(0, recentDivingSaveTimer - dt);
        if (ball.ownerId === null) {
          lastLiveBallSpeed = Math.max(lastLiveBallSpeed * 0.96, ball.vel.length());
        } else {
          lastLiveBallSpeed = 0;
        }

        const awayOutlet = pickSafeGkOutlet(awayGk.pos, awaySnapshots, homeSnapshots, -4);
        const awaySave = stepGoalkeeperAI(
          awayGk,
          ball,
          awayOutlet.pos,
          userStep.triggeredFakeShotDirX,
          gkSkillAway,
          dt,
          timeSec,
          'MATCH_VS_USER',
          awayOutlet.isShortSafe,
        );
        if (awaySave.madeSave) {
          awaySaves += 1;
          if (awayGk.diveTimer > 0) {
            playCrowdSaveApplauseSfx();
            recentDivingSaveTimer = 1.45;
            recentSaveClubShort = rivalClub.shortName;
          }
        }

        const homeOutlet = pickSafeGkOutlet(homeGk.pos, homeSnapshots, awaySnapshots, 4);
        const homeSave = stepGoalkeeperAI(
          homeGk,
          ball,
          homeOutlet.pos,
          null,
          gkSkillHome,
          dt,
          timeSec,
          'MATCH_VS_AI',
          homeOutlet.isShortSafe,
        );
        if (homeSave.madeSave) {
          homeSaves += 1;
          if (homeGk.diveTimer > 0) {
            playCrowdSaveApplauseSfx();
            recentDivingSaveTimer = 1.45;
            recentSaveClubShort = homeClub.shortName;
          }
        }

        const ballEvents = stepBallPhysics(ball, dt);

        if (ballEvents.hitPost) {
          playPostClangSfx();
          playCrowdNearMissSfx();
          recentPostHitTimer = 1.8;
          showTicker('EXPLODIU NA TRAVE!', '#FACC15', 1.25);
        }

        if (ballEvents.scoredNorthGoal) {
          playGoalRoarSfx();
          homeGoals += 1;
          const scorerId = ball.lastTouchBy ?? 'USER';
          const scorerLabel = actorNameMap.get(scorerId) ?? homeClub.shortName;
          const assistId =
            penultimateHomeTouchId && penultimateHomeTouchId !== scorerId
              ? penultimateHomeTouchId
              : null;

          if (scorerId === 'USER') userGoals += 1;
          if (assistId === 'USER') userAssists += 1;

          pendingGoalScorerBanner = `GOL DO ${homeClub.shortName} • ${scorerLabel}${
            assistId ? ` (ASSIST: ${actorNameMap.get(assistId)})` : ''
          }`;
          pendingKickoffTeam = 'AWAY';
          celebrationElapsed = 0;
          celebSpecialKind = 'NONE';
          celebSpecialTimer = 0;
          postGoalRecordFramesLeft = 42;
          showTicker(
            `⚽ GOL! ${scorerLabel} • CORRA P/ COMEMORAR ([X] JOELHADA • [Y] SALTO • [A] REPLAY)`,
            '#2DBE60',
            4.1,
          );
          celebrationTimer = 4.1;
        } else if (ballEvents.scoredSouthGoal) {
          playGoalRoarSfx();
          playWhistleSfx(true);
          awayGoals += 1;
          const scorerId = ball.lastTouchBy ?? '';
          const scorerLabel = actorNameMap.get(scorerId) ?? rivalClub.shortName;
          pendingGoalScorerBanner = `GOL DO ${rivalClub.shortName} • ${scorerLabel}`;
          pendingKickoffTeam = 'HOME';
          celebrationElapsed = 0;
          postGoalRecordFramesLeft = 42;
          showTicker(`GOL DO ${rivalClub.shortName} • ${scorerLabel}`, '#EF4444', 1.8);
          celebrationTimer = 1.7;
        } else if (ballEvents.wentOutOfBounds) {
          const exitPos = ball.pos.clone();
          const exitedEndLine = Math.abs(exitPos.z) > PITCH.HALF_L - 0.45;
          const wasDivingSaveOut = exitedEndLine && recentDivingSaveTimer > 0;
          const wasCloseNearMiss =
            exitedEndLine &&
            !wasDivingSaveOut &&
            (recentPostHitTimer > 0 ||
              (lastLiveBallSpeed >= 18.0 &&
                Math.abs(exitPos.x) < PITCH.GOAL_HALF_W + 2.0 &&
                exitPos.y < PITCH.GOAL_HEIGHT + 1.5));

          if (wasCloseNearMiss && recentPostHitTimer <= 0) {
            playCrowdNearMissSfx();
          }

          // Prepara o Tiro de Meta / Escanteio por baixo e, se foi Quase-Gol ou Defesaça, roda Replay Curto de TV!
          prepareSetPieceFromOut(exitPos);

          if ((wasDivingSaveOut || wasCloseNearMiss) && highlightReplayCooldown <= 0) {
            const hClip = replayRecorder.extractClip('HIGHLIGHT');
            if (hClip.frames.length > 22) {
              highlightReplayCooldown = 16.0;
              recentDivingSaveTimer = 0;
              recentPostHitTimer = 0;
              triggerBroadcastWipe();
              replayAngle = 'BEHIND_GOAL';
              activeReplay = {
                frames: hClip.frames,
                shotOrigin: hClip.shotOrigin,
                goalZ: hClip.goalZ,
                secondPassStartCursor: 0,
                passNumber: 1,
                cursor: 0,
                scorerText: wasDivingSaveOut
                  ? `DEFESA ESPETACULAR! • ${recentSaveClubShort}`
                  : 'QUASE GOL! • TIROU TINTA DA TRAVE',
                replayKind: 'HIGHLIGHT',
                postReplayAction: 'RESUME_LIVE',
                nextKickoffTeam: 'HOME',
              };
            }
          }
        }
      }

      stadium.ballMesh.position.copy(ball.pos);
      stadium.ballMesh.quaternion.copy(ball.quat);

      userRing.position.set(pState.pos.x, 0.03, pState.pos.z);
      userRingMat.color.set(userQueuedCall ? '#38BDF8' : '#FACC15');
      const ringPulse = userQueuedCall ? 1 + Math.sin(timeSec * 14) * 0.18 : 1;
      userRing.scale.setScalar(ringPulse);

      if (ball.ownerId && ball.ownerId !== 'USER' && ball.ownerId !== 'SET_PIECE_HOLD') {
        const ownerAgent =
          homeAgents.find((a) => a.id === ball.ownerId) ??
          awayAgents.find((a) => a.id === ball.ownerId);
        const ownerPos = ownerAgent
          ? ownerAgent.pos
          : ball.ownerId === 'HOME_GK'
            ? homeGk.pos
            : awayGk.pos;
        carrierRing.visible = true;
        carrierRing.position.set(ownerPos.x, 0.025, ownerPos.z);
        carrierRingMat.color.set(ball.ownerId.startsWith('HOME_') ? '#2DBE60' : '#EF4444');
      } else {
        carrierRing.visible = false;
      }

      userActor.root.position.copy(pState.pos);
      userActor.root.rotation.y = pState.facingYaw;

      const uSpeed = Math.hypot(pState.vel.x, pState.vel.z);
      const fakeShotProgress =
        pState.fakeShotAnimTimer > 0 ? 1 - pState.fakeShotAnimTimer / 0.34 : 0;

      const celebJumpProgress =
        celebSpecialKind === 'JUMP' && celebSpecialTimer > 0
          ? 1 - celebSpecialTimer / 0.92
          : 0;

      const userPose: PitchPoseState =
        celebrationTimer > 0 && ball.enteredGoalSide === 'NORTH'
          ? celebSpecialKind === 'SLIDE'
            ? 'CELEBRATE_SLIDE'
            : celebSpecialKind === 'JUMP'
              ? 'CELEBRATE_JUMP'
              : 'CELEBRATE'
          : pState.slideTimer > 0
            ? 'SLIDE'
            : pState.fakeShotAnimTimer > 0
              ? 'FAKE_SHOT'
              : pState.kickAnimTimer > 0
                ? 'KICK'
                : pState.chargeIntent !== null || pState.windupTimer > 0
                  ? 'CHARGE'
                  : uSpeed > 0.2
                    ? 'RUN'
                    : 'IDLE';

      const animParam =
        userPose === 'CELEBRATE_JUMP'
          ? celebJumpProgress
          : userPose === 'FAKE_SHOT'
            ? fakeShotProgress
            : pState.windupTimer > 0
              ? pState.lockedPower01
              : pState.powerCharge01;

      const finesseChargeLeftFoot =
        ball.pos.x < -0.9
          ? false
          : ball.pos.x > 0.9
            ? true
            : inp.moveX > 0.22
              ? false
              : inp.moveX < -0.22
                ? true
                : activePlayer.preferredFoot === 'ESQUERDA';

      const animUseLeftFoot =
        userPose === 'KICK' || userPose === 'FAKE_SHOT'
          ? pState.lastKickUsedLeftFoot
          : userPose === 'CHARGE' && (pState.chargingFinesse || inp.finesseHeld)
            ? finesseChargeLeftFoot
            : activePlayer.preferredFoot === 'ESQUERDA';

      animatePitchActor(
        userActor,
        userPose,
        uSpeed,
        animParam,
        animUseLeftFoot,
        dt,
        timeSec,
      );

      const shouldRecordReplayNow =
        !activeSetPiece &&
        !activeKickoff &&
        (half === 1 || half === 2) &&
        (celebrationTimer <= 0 || postGoalRecordFramesLeft > 0);
      if (celebrationTimer > 0 && postGoalRecordFramesLeft > 0) {
        postGoalRecordFramesLeft -= 1;
      }

      if (shouldRecordReplayNow) {
        liveActorStatesBuffer[0].x = pState.pos.x;
        liveActorStatesBuffer[0].z = pState.pos.z;
        liveActorStatesBuffer[0].yaw = pState.facingYaw;
        liveActorStatesBuffer[0].pose = userPose;
        liveActorStatesBuffer[0].speed = uSpeed;
        liveActorStatesBuffer[0].animParam = animParam;
        liveActorStatesBuffer[0].useLeftFoot = animUseLeftFoot;

        liveActorStatesBuffer[1].x = homeGk.pos.x;
        liveActorStatesBuffer[1].z = homeGk.pos.z;
        liveActorStatesBuffer[1].yaw = homeGk.actor.root.rotation.y;
        liveActorStatesBuffer[1].pose =
          homeGk.diveDir !== 0 ? (homeGk.diveDir === 1 ? 'GK_DIVE_LEFT' : 'GK_DIVE_RIGHT') : 'GK_READY';
        liveActorStatesBuffer[1].speed = Math.hypot(homeGk.vel.x, homeGk.vel.z);
        liveActorStatesBuffer[1].animParam = homeGk.diveHeight01;
        liveActorStatesBuffer[1].useLeftFoot = false;

        liveActorStatesBuffer[2].x = awayGk.pos.x;
        liveActorStatesBuffer[2].z = awayGk.pos.z;
        liveActorStatesBuffer[2].yaw = awayGk.actor.root.rotation.y;
        liveActorStatesBuffer[2].pose =
          awayGk.diveDir !== 0 ? (awayGk.diveDir === -1 ? 'GK_DIVE_LEFT' : 'GK_DIVE_RIGHT') : 'GK_READY';
        liveActorStatesBuffer[2].speed = Math.hypot(awayGk.vel.x, awayGk.vel.z);
        liveActorStatesBuffer[2].animParam = awayGk.diveHeight01;
        liveActorStatesBuffer[2].useLeftFoot = false;

        let cursorIdx = 3;
        for (const ag of homeAgents) {
          const sp = Math.hypot(ag.vel.x, ag.vel.z);
          liveActorStatesBuffer[cursorIdx].x = ag.pos.x;
          liveActorStatesBuffer[cursorIdx].z = ag.pos.z;
          liveActorStatesBuffer[cursorIdx].yaw = ag.facingYaw;
          liveActorStatesBuffer[cursorIdx].pose =
            ag.kickAnimTimer > 0 ? 'KICK' : sp > 0.22 ? 'RUN' : 'IDLE';
          liveActorStatesBuffer[cursorIdx].speed = sp;
          liveActorStatesBuffer[cursorIdx].animParam = 0;
          liveActorStatesBuffer[cursorIdx].useLeftFoot = ag.profile.preferredFoot === 'ESQUERDA';
          cursorIdx += 1;
        }
        for (const ag of awayAgents) {
          const sp = Math.hypot(ag.vel.x, ag.vel.z);
          liveActorStatesBuffer[cursorIdx].x = ag.pos.x;
          liveActorStatesBuffer[cursorIdx].z = ag.pos.z;
          liveActorStatesBuffer[cursorIdx].yaw = ag.facingYaw;
          liveActorStatesBuffer[cursorIdx].pose =
            ag.kickAnimTimer > 0 ? 'KICK' : sp > 0.22 ? 'RUN' : 'IDLE';
          liveActorStatesBuffer[cursorIdx].speed = sp;
          liveActorStatesBuffer[cursorIdx].animParam = 0;
          liveActorStatesBuffer[cursorIdx].useLeftFoot = ag.profile.preferredFoot === 'ESQUERDA';
          cursorIdx += 1;
        }

        replayRecorder.recordFrame(
          ball.pos,
          ball.vel,
          ball.quat,
          ball.ownerId,
          ball.netRipple,
          ball.netHitPoint,
          liveActorStatesBuffer,
        );
      }

      const targetCamPos = new THREE.Vector3();
      const targetLook = new THREE.Vector3();

      if (cameraPreset === 'BROADCAST_TV') {
        // Na comemoração de gol do seu time, a câmera TV acompanha a corrida do seu boneco!
        const camAnchorZ =
          celebrationTimer > 0 && ball.enteredGoalSide === 'NORTH' ? pState.pos.z : ball.pos.z;
        const camAnchorX =
          celebrationTimer > 0 && ball.enteredGoalSide === 'NORTH' ? pState.pos.x : ball.pos.x;
        const focusZ = Math.max(-PITCH.HALF_L + 11, Math.min(PITCH.HALF_L - 11, camAnchorZ * 0.82));
        const depthOffset = camAnchorX * 0.16;
        targetCamPos.set(41.5 + depthOffset, 22.8, focusZ);
        targetLook.set(camAnchorX * 0.32, 0.7, focusZ);
      } else if (cameraPreset === 'PRO_TACTICAL') {
        const camForwardX = -Math.sin(camYaw);
        const camForwardZ = -Math.cos(camYaw);
        const camDist = 8.4 + camPitch * 2.6;
        const camHeight = 3.55 + camPitch * 4.6;
        targetCamPos.set(
          Math.max(-PITCH.HALF_W - 4.1, Math.min(PITCH.HALF_W + 4.1, pState.pos.x - camForwardX * camDist)),
          pState.pos.y + camHeight,
          Math.max(-PITCH.HALF_L - 4.1, Math.min(PITCH.HALF_L + 4.1, pState.pos.z - camForwardZ * camDist)),
        );
        targetLook.set(
          pState.pos.x + camForwardX * 9.5,
          pState.pos.y + 1.1,
          pState.pos.z + camForwardZ * 9.5,
        );
      } else {
        const camForwardX = -Math.sin(camYaw);
        const camForwardZ = -Math.cos(camYaw);
        const camDist = 5.6 + camPitch * 2.2;
        const camHeight = 1.7 + camPitch * 4.1;
        targetCamPos.set(
          Math.max(-PITCH.HALF_W - 4.0, Math.min(PITCH.HALF_W + 4.0, pState.pos.x - camForwardX * camDist)),
          pState.pos.y + camHeight,
          Math.max(-PITCH.HALF_L - 4.0, Math.min(PITCH.HALF_L + 4.0, pState.pos.z - camForwardZ * camDist)),
        );
        targetLook.set(
          pState.pos.x + camForwardX * 6.5,
          pState.pos.y + 1.15,
          pState.pos.z + camForwardZ * 6.5,
        );
      }

      smoothCamPos.lerp(targetCamPos, Math.min(1, 9.5 * dt));
      smoothCamLook.lerp(targetLook, Math.min(1, 12.5 * dt));
      camera.position.copy(smoothCamPos);
      camera.lookAt(smoothCamLook);

      stadium.updateDynamicElements(
        timeSec,
        ball.netRipple,
        ball.netHitPoint,
        celebrationTimer > 0 && ball.enteredGoalSide === 'NORTH',
        false,
        camera.position,
      );

      renderer.render(scene, camera);

      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.04) {
        hudSyncAcc = 0;
        const radarDots: RadarDotSnapshot[] = [
          {
            id: 'USER',
            x: pState.pos.x,
            z: pState.pos.z,
            team: 'HOME',
            isUser: true,
            hasBall: ball.ownerId === 'USER',
          },
          {
            id: 'HOME_GK',
            x: homeGk.pos.x,
            z: homeGk.pos.z,
            team: 'HOME',
            isGk: true,
            hasBall: ball.ownerId === 'HOME_GK',
          },
          ...homeAgents.map((a) => ({
            id: a.id,
            x: a.pos.x,
            z: a.pos.z,
            team: 'HOME' as const,
            hasBall: ball.ownerId === a.id,
          })),
          {
            id: 'AWAY_GK',
            x: awayGk.pos.x,
            z: awayGk.pos.z,
            team: 'AWAY',
            isGk: true,
            hasBall: ball.ownerId === 'AWAY_GK',
          },
          ...awayAgents.map((a) => ({
            id: a.id,
            x: a.pos.x,
            z: a.pos.z,
            team: 'AWAY' as const,
            hasBall: ball.ownerId === a.id,
          })),
        ];

        const regCapMin = half === 1 || half === 'HT' ? 45 : 90;
        const rawMin = Math.floor(matchClockSeconds / 60);
        const inStoppage = (half === 1 && rawMin >= 45) || (half === 2 && rawMin >= 90);
        const totalPoss = Math.max(1, homePossTime + awayPossTime);
        const homePct = Math.round((homePossTime / totalPoss) * 100);

        setHud({
          homeGoals,
          awayGoals,
          userGoals,
          userAssists,
          matchMinute: inStoppage ? regCapMin : rawMin,
          matchSecond: Math.floor(matchClockSeconds % 60),
          stoppageMinutes,
          inStoppageTime: inStoppage,
          half,
          paused,
          pauseTab,
          pauseMenuIndex,
          isReplayActive: false,
          replayKind: 'GOAL',
          replayPass: 1,
          replayAngle,
          replayScorerText: '',
          wipeProgress01: currentWipeProgress01,
          introActive: false,
          stamina: pState.stamina,
          maxStamina: pState.maxStamina,
          powerPct: pState.hudPower01 * 100,
          cameraPreset,
          radarMode,
          homeFormationLabel: homeFormation.id,
          awayFormationLabel: awayFormation.id,
          scorebugTicker: tickerObj,
          ballX: ball.pos.x,
          ballZ: ball.pos.z,
          userX: pState.pos.x,
          radarDots,
          stats: {
            homePossessionPct: homePct,
            awayPossessionPct: 100 - homePct,
            homeShots,
            awayShots,
            homePasses,
            awayPasses,
            homeTackles,
            awayTackles,
            homeSaves,
            awaySaves,
            homeCorners,
            awayCorners,
            userPasses,
            userTackles,
          },
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

      return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      inputCollector.detach();
      crowdAmbience.dispose();
      stadium.dispose();
      userActor.dispose();
      homeAgents.forEach((a) => a.actor.dispose());
      awayAgents.forEach((a) => a.actor.dispose());
      homeGk.actor.dispose();
      awayGk.actor.dispose();
      ringGeo.dispose();
      userRingMat.dispose();
      carrierRingGeo.dispose();
      carrierRingMat.dispose();
      passTargetRingGeo.dispose();
      passTargetRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [compTheme, derby, awayFormation, homeFormation, isUserVenueHome, loadedSquads]);

  const resolvedStadiumLabel =
    venueStadiumName ??
    (isUserVenueHome === false
      ? derby.rivalClub.stadiumName ?? derby.rivalClub.name
      : derby.homeClub.stadiumName ?? derby.homeClub.name);

  return (
    <div
      data-modal-scope="true"
      data-pitch-3d-active="true"
      className="fixed inset-0 z-50 w-screen h-screen bg-[#071226] overflow-hidden"
    >
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {!loadedSquads && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#071226]">
          <div className="bg-[#0B0B0D] border border-white/15 px-8 py-5 text-center">
            <div className="text-xs uppercase tracking-[0.25em] text-[#C8A45D] font-bold">
              {isCareerMatch ? 'ENTRANDO EM CAMPO • PARTIDA OFICIAL' : 'PREPARANDO CLÁSSICO 11v11'}
            </div>
            <div className="font-condensed uppercase font-extrabold text-3xl text-[#F5F5F7] mt-1">
              {derby.homeClub.name} × {derby.rivalClub.name}
            </div>
          </div>
        </div>
      )}

      <Match11v11HudOverlay
        player={player}
        homeClub={derby.homeClub}
        rivalClub={derby.rivalClub}
        awayRenderClub={derby.awayRenderClub}
        derbyName={derby.derbyName}
        stadiumLabel={resolvedStadiumLabel}
        isCareerMatch={isCareerMatch}
        competitionTheme={compTheme}
        accentColor={compTheme.accentPrimary}
        hud={hud}
        onResume={() => controlsRef.current.resume()}
        onTogglePause={() => controlsRef.current.togglePause()}
        onOpenSettingsTab={(tab) => controlsRef.current.openSettingsTab(tab)}
        onLaunchInstantReplay={() => controlsRef.current.launchInstantReplay()}
        onCycleReplayAngle={() => controlsRef.current.cycleReplayAngle()}
        onCycleCamera={() => controlsRef.current.cycleCamera()}
        onCycleRadarMode={() => controlsRef.current.cycleRadarMode()}
        onSkipReplay={() => controlsRef.current.skipReplay()}
        onSkipIntro={() => controlsRef.current.skipIntro()}
        onRestartMatch={() => controlsRef.current.restartMatch()}
        onConfirmCareerFinish={() => controlsRef.current.confirmCareerFinish()}
        onSimulateRestOfMatch={() => controlsRef.current.simulateRestOfMatch()}
        onExit={onExit}
      />
    </div>
  );
};

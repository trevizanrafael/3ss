import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ClubData, FullSquadPlayer } from '../../data/clubs/types';
import { AnyCompetitionId, getCompetitionTheme } from '../../data/world/competitionThemes';
import { loadClubFullSquad } from '../../data/world/squadLoader';
import { CareerPlayer, HairStyleCode } from '../../domains/player/playerTypes';
import { resolvePrimaryRivalForClub } from '../../domains/rivalry/resolvePrimaryRival';
import { GamepadBadge } from '../../shared/gamepad/GamepadBadge';
import { ClubCrest } from '../../shared/ui/ClubCrest';
import { CompetitionBadge } from '../../shared/ui/CompetitionBadge';
import { createPitchFootballerActor, PitchActorInstance } from '../actors/pitchActorRig';
import {
  createLiveCrowdAmbience,
  playChampionshipFanfareSfx,
  playGoalRoarSfx,
  playPyroFireworkBoomSfx,
} from '../audio/matchAudio';
import { buildStadium3D } from '../stadium/buildStadium3D';
import { StadiumResourceBag } from '../stadium/shared/stadiumDisposer';
import { buildChampionshipCeremonyStage } from './trophy3DBuilder';

export interface TrophyLiftCeremonyModalProps {
  championClub: ClubData;
  runnerUpClub?: ClubData;
  heroPlayer?: CareerPlayer | null;
  isUserChampion?: boolean;
  competitionId: AnyCompetitionId;
  competitionTitle?: string;
  venueHostClub?: ClubData;
  venueStadiumName?: string;
  isNeutralVenue?: boolean;
  onClose: () => void;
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
];
const HAIR_COLORS = ['#111827', '#1F2937', '#451A03', '#92400E', '#090D16'];

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function squadMemberToCeremonyProfile(member: FullSquadPlayer, club: ClubData): CareerPlayer {
  const h = hashId(member.id + member.name);
  const parts = member.name.trim().split(/\s+/);
  const shirtName = (parts[parts.length - 1] || member.name).slice(0, 12).toUpperCase();
  const dummyAttrs: CareerPlayer['attributes'] = {
    acceleration: 75,
    sprintSpeed: 75,
    agility: 75,
    balance: 75,
    strength: 75,
    stamina: 75,
    finishing: 75,
    shotPower: 75,
    longShots: 75,
    shortPass: 75,
    longPass: 75,
    dribbling: 75,
    ballControl: 75,
    tackling: 75,
    interceptions: 75,
    positioning: 75,
  };
  const dummyXp = Object.fromEntries(Object.keys(dummyAttrs).map((k) => [k, 0])) as CareerPlayer['attributeXp'];

  return {
    fullName: member.name,
    shirtName,
    shirtNumber: member.jersey || 8,
    age: member.age || 25,
    birthDay: 12,
    birthMonth: 6,
    birthYear: 2001,
    nationality: club.country,
    startingLeagueCountry: 'BRA',
    position: member.pos === 'GK' ? 'ZAG' : member.pos,
    preferredFoot: h % 4 === 0 ? 'ESQUERDA' : 'DIREITA',
    heightCm: 175 + (h % 14),
    weightKg: 71 + (h % 12),
    appearance: {
      skinTone: SKIN_PALETTE[h % SKIN_PALETTE.length],
      hairStyle: HAIR_STYLES[(h >> 3) % HAIR_STYLES.length],
      hairColor: HAIR_COLORS[(h >> 5) % HAIR_COLORS.length],
      facialHair: h % 3 === 0 ? 'BARBA_BAIXA' : 'LIMPO',
      eyeColor: '#2B211B',
      shirtTuck: 'SOLTA',
      sleeveStyle: 'CURTA',
      sockHeight: 'PADRAO',
      accessory: 'NENHUM',
      bootColor: '#FACC15',
    },
    attributes: dummyAttrs,
    attributeXp: dummyXp,
    overall: member.ovr,
    stamina: 100,
    reputationStars: 2,
    careerTotals: { matches: 0, goals: 0, assists: 0, threeStarMatches: 0, trophies: 1 },
  };
}

export const TrophyLiftCeremonyModal: React.FC<TrophyLiftCeremonyModalProps> = ({
  championClub,
  runnerUpClub,
  heroPlayer,
  isUserChampion = true,
  competitionId,
  competitionTitle,
  venueHostClub,
  venueStadiumName,
  isNeutralVenue = false,
  onClose,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const replayTriggerRef = useRef<() => void>(() => {});
  const [squad, setSquad] = useState<FullSquadPlayer[] | null>(null);
  const [phaseLabel, setPhaseLabel] = useState('CAMINHADA DO CAPITÃO');

  const theme = useMemo(() => getCompetitionTheme(competitionId), [competitionId]);
  const resolvedTitle = competitionTitle ?? theme.shortLabel.toUpperCase();
  const hostClub = venueHostClub ?? championClub;
  const rival = useMemo(
    () => runnerUpClub ?? resolvePrimaryRivalForClub(championClub).rivalClub,
    [championClub, runnerUpClub],
  );

  useEffect(() => {
    let active = true;
    loadClubFullSquad(championClub.id).then((rows) => {
      if (active) setSquad(rows);
    });
    return () => {
      active = false;
    };
  }, [championClub.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'x' || e.key === 'X' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        replayTriggerRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container || !squad) return;

    const scene = new THREE.Scene();
    const stadium = buildStadium3D(
      hostClub,
      theme,
      rival,
      `CAMPEÃO • ${resolvedTitle}`,
      {
        competitionId,
        stageLabel: 'GRANDE FINAL',
        venueStadiumName,
        isNeutralVenue,
      },
    );
    stadium.ballMesh.visible = false;
    stadium.targetRingLeft.visible = false;
    stadium.targetRingRight.visible = false;
    stadium.setExteriorVisible?.(false);
    scene.add(stadium.root);

    const skyHex = stadium.skyColorHex ?? '#060A16';
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, stadium.fogDensity ?? 0.0024);

    // Iluminação noturna dramática de final
    const ambient = new THREE.AmbientLight('#E2E8F0', 0.72);
    const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.45);
    keyLight.position.set(28, 38, 16);
    const rimLight = new THREE.DirectionalLight(theme.accentPrimary, 0.75);
    rimLight.position.set(-24, 24, -18);
    scene.add(ambient, keyLight, rimLight);

    const ceremonyBag = new StadiumResourceBag();
    const stage = buildChampionshipCeremonyStage({
      root: scene,
      bag: ceremonyBag,
      competitionId,
      competitionTitle: resolvedTitle,
      championClub,
      theme,
    });

    // Monta o Capitão (seu Pro se seu time venceu!) + 10 companheiros reais no pódio!
    const sortedOutfield = [...squad]
      .filter((p) => p.pos !== 'GK')
      .sort((a, b) => b.ovr - a.ovr);

    const captainProfile =
      isUserChampion && heroPlayer
        ? heroPlayer
        : sortedOutfield[0]
          ? squadMemberToCeremonyProfile(sortedOutfield[0], championClub)
          : heroPlayer!;

    const teammatesProfiles = sortedOutfield
      .slice(isUserChampion && heroPlayer ? 0 : 1, isUserChampion && heroPlayer ? 10 : 11)
      .map((m) => squadMemberToCeremonyProfile(m, championClub));

    const captainActor = createPitchFootballerActor(captainProfile, championClub);
    // Faixa dourada de Capitão no braço esquerdo!
    const armband = new THREE.Mesh(
      ceremonyBag.trackGeo(new THREE.BoxGeometry(0.145, 0.055, 0.145)),
      ceremonyBag.trackMat(new THREE.MeshBasicMaterial({ color: '#FACC15' })),
    );
    armband.position.set(0, -0.11, 0);
    captainActor.rig.leftArmPivot.add(armband);
    captainActor.root.position.set(-0.25, stage.podiumSurfaceY, 0);
    captainActor.root.rotation.y = Math.PI / 2;
    scene.add(captainActor.root);

    const teammateSlots: { actor: PitchActorInstance; baseX: number; baseZ: number; phase: number }[] = [];
    const slotCoords: [number, number][] = [
      [0.05, -1.35],
      [0.05, 1.35],
      [-0.25, -2.55],
      [-0.25, 2.55],
      [-0.55, -3.7],
      [-0.55, 3.7],
      [-1.05, -0.75],
      [-1.05, 0.75],
      [-1.15, -2.05],
      [-1.15, 2.05],
    ];

    teammatesProfiles.forEach((prof, idx) => {
      const act = createPitchFootballerActor(prof, championClub);
      const [bx, bz] = slotCoords[idx] ?? [-1.2, (idx - 5) * 0.9];
      act.root.position.set(bx, stage.podiumSurfaceY, bz);
      // Todos virados para a frente (+X) levemente convergindo o olhar para o capitão e a taça!
      act.root.rotation.y = Math.PI / 2 - bz * 0.08;
      scene.add(act.root);
      teammateSlots.push({ actor: act, baseX: bx, baseZ: bz, phase: idx * 0.72 });
    });

    const w0 = container.clientWidth || window.innerWidth;
    const h0 = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.15, 420);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w0, h0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const crowdAmbience = createLiveCrowdAmbience(0.95);
    let elapsed = 0;
    let liftTriggered = false;
    let currentUiPhase = 'CAMINHADA DO CAPITÃO';
    let lastMs = performance.now();
    let rafId = 0;

    replayTriggerRef.current = () => {
      elapsed = 0;
      liftTriggered = false;
      currentUiPhase = 'CAMINHADA DO CAPITÃO';
      setPhaseLabel('CAMINHADA DO CAPITÃO');
    };

    const dummyHit = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      elapsed += dt;

      const capRig = captainActor.rig;
      const capCh = capRig.character;
      capCh.rotation.set(0, 0, 0);

      // ==================== ATO 1 (0.0s .. 2.1s): CAMINHADA SOLENE ATÉ O PEDESTAL ====================
      if (elapsed < 2.1) {
        const p = elapsed / 2.1;
        const capX = -0.25 + p * 1.25; // caminha até x = +1.00 (bem atrás do pedestal em x = 1.55)
        captainActor.root.position.set(capX, stage.podiumSurfaceY, 0);
        captainActor.root.rotation.y = Math.PI / 2;

        const walkCyc = elapsed * 6.4;
        capCh.position.y = Math.abs(Math.sin(walkCyc)) * 0.035;
        capRig.headPivot.rotation.set(0.06, 0, 0);
        capRig.leftArmPivot.rotation.set(Math.sin(walkCyc) * 0.28, 0, -0.22);
        capRig.rightArmPivot.rotation.set(-Math.sin(walkCyc) * 0.28, 0, 0.22);
        capRig.leftForearmPivot.rotation.x = -0.35;
        capRig.rightForearmPivot.rotation.x = -0.35;
        capRig.leftLegPivot.rotation.set(Math.sin(walkCyc) * 0.34, 0, 0);
        capRig.rightLegPivot.rotation.set(-Math.sin(walkCyc) * 0.34, 0, 0);

        stage.trophyGroup.position.copy(stage.pedestalTopPos);
        stage.trophyGroup.rotation.set(0, elapsed * 0.35, 0);

        // Elenco batendo palma e pulando ansioso atrás
        for (const tm of teammateSlots) {
          const b = Math.abs(Math.sin(elapsed * 5.2 + tm.phase));
          tm.actor.rig.character.position.y = b * 0.04;
          tm.actor.rig.leftArmPivot.rotation.set(-0.85, 0.25, -0.18);
          tm.actor.rig.rightArmPivot.rotation.set(-0.85, -0.25, 0.18);
          tm.actor.rig.leftForearmPivot.rotation.x = -0.55 - b * 0.25;
          tm.actor.rig.rightForearmPivot.rotation.x = -0.55 - b * 0.25;
        }

        camera.position.set(6.3 - p * 2.1, 1.85 - p * 0.42, 3.1 - p * 1.8);
        lookTarget.set(1.25, 1.32, 0);
        camera.lookAt(lookTarget);
      }
      // ==================== ATO 2 (2.1s .. 3.45s): PEGA A TAÇA & PROVOCA O ELENCO ====================
      else if (elapsed < 3.45) {
        if (currentUiPhase !== 'PREPARANDO PARA ERGUER A TAÇA...') {
          currentUiPhase = 'PREPARANDO PARA ERGUER A TAÇA...';
          setPhaseLabel(currentUiPhase);
        }

        const p = (elapsed - 2.1) / 1.35;
        captainActor.root.position.set(1.02, stage.podiumSurfaceY, 0);
        // Agacha provocando os companheiros estilo FIFA antes do impulso!
        const crouch = Math.sin(p * Math.PI * 0.85) * 0.18;
        capCh.position.y = -crouch;
        capCh.rotation.x = 0.22 * p;
        capRig.headPivot.rotation.set(-0.1, Math.sin(p * Math.PI * 2) * 0.42, 0);
        capRig.leftArmPivot.rotation.set(-1.28 - p * 0.22, 0.14, -0.15);
        capRig.rightArmPivot.rotation.set(-1.28 - p * 0.22, -0.14, 0.15);
        capRig.leftForearmPivot.rotation.x = -0.35;
        capRig.rightForearmPivot.rotation.x = -0.35;
        capRig.leftLegPivot.rotation.set(-0.35 * p, 0, -0.06);
        capRig.rightLegPivot.rotation.set(-0.35 * p, 0, 0.06);

        // Taça já nas mãos do capitão desencostando do pedestal e vibrando!
        const shake = Math.sin(elapsed * 26) * 0.015 * p;
        stage.trophyGroup.position.set(
          1.55 - p * 0.24,
          stage.pedestalTopPos.y + p * 0.08 - crouch * 0.5,
          shake,
        );
        stage.trophyGroup.rotation.set(0, Math.PI / 2, -0.08 * p);

        // Companheiros agacham inclinados pra frente prontos pra explodir!
        for (const tm of teammateSlots) {
          const trem = Math.sin(elapsed * 14 + tm.phase) * 0.02;
          tm.actor.rig.character.position.y = -0.14 * p + trem;
          tm.actor.rig.character.rotation.x = 0.24 * p;
          tm.actor.rig.leftArmPivot.rotation.set(-0.65, 0, -0.45);
          tm.actor.rig.rightArmPivot.rotation.set(-0.65, 0, 0.45);
          tm.actor.rig.leftLegPivot.rotation.set(-0.32 * p, 0, -0.08);
          tm.actor.rig.rightLegPivot.rotation.set(-0.32 * p, 0, 0.08);
        }

        camera.position.set(3.95 - p * 0.45, 1.38 - p * 0.36, 1.15 - p * 0.55);
        lookTarget.set(1.18, 1.35, 0);
        camera.lookAt(lookTarget);
      }
      // ==================== ATO 3 (3.45s+): A LEVANTADA DA TAÇA + FOGOS + ÓRBITA NO ESTÁDIO! ====================
      else {
        if (!liftTriggered) {
          liftTriggered = true;
          currentUiPhase = `★ CAMPEÃO • ${championClub.name.toUpperCase()} ★`;
          setPhaseLabel(currentUiPhase);
          playGoalRoarSfx();
          playPyroFireworkBoomSfx();
          playChampionshipFanfareSfx();
        }

        const tLift = elapsed - 3.45;
        const liftProgress = Math.min(1, tLift / 0.36);
        const easeLift = 1 - Math.pow(1 - liftProgress, 3);

        // Capitão salta e bombeia a taça no alto com os dois braços erguidos!
        const pump = Math.abs(Math.sin(tLift * 5.2));
        const jumpY = easeLift * (0.08 + pump * 0.16);
        captainActor.root.position.set(1.02, stage.podiumSurfaceY, 0);
        capCh.position.y = jumpY;
        capCh.rotation.x = -0.08 * easeLift;
        capRig.headPivot.rotation.set(-0.28, Math.sin(tLift * 2.2) * 0.18, 0);

        const armPitch = -1.5 - easeLift * 1.42 - pump * 0.1;
        capRig.leftArmPivot.rotation.set(armPitch, 0, -0.14);
        capRig.rightArmPivot.rotation.set(armPitch, 0, 0.14);
        capRig.leftForearmPivot.rotation.x = -0.08;
        capRig.rightForearmPivot.rotation.x = -0.08;
        capRig.leftLegPivot.rotation.set(Math.sin(tLift * 5.2) * 0.26, 0, -0.06);
        capRig.rightLegPivot.rotation.set(-Math.sin(tLift * 5.2) * 0.26, 0, 0.06);

        // Taça cravada acima da cabeça acompanhando o bombeio das mãos!
        const hScale = captainProfile.heightCm / 178;
        const targetTrophyY = stage.podiumSurfaceY + 1.76 * hScale + jumpY + pump * 0.08;
        stage.trophyGroup.position.set(
          1.31 - easeLift * 0.21,
          stage.pedestalTopPos.y + (targetTrophyY - stage.pedestalTopPos.y) * easeLift,
          0,
        );
        stage.trophyGroup.rotation.set(0, Math.PI / 2 + Math.sin(tLift * 2.4) * 0.22, 0);

        // Todos os 10 companheiros saltam em festa com os braços pro céu!
        for (const tm of teammateSlots) {
          const wave = Math.abs(Math.sin(tLift * 6.2 + tm.phase));
          tm.actor.rig.character.position.y = wave * 0.36;
          tm.actor.rig.character.rotation.x = -0.06;
          tm.actor.rig.headPivot.rotation.set(-0.2, Math.sin(tLift * 3 + tm.phase) * 0.25, 0);
          tm.actor.rig.leftArmPivot.rotation.set(-2.65 - wave * 0.22, 0, -0.24);
          tm.actor.rig.rightArmPivot.rotation.set(-2.65 - wave * 0.22, 0, 0.24);
          tm.actor.rig.leftForearmPivot.rotation.x = -0.1;
          tm.actor.rig.rightForearmPivot.rotation.x = -0.1;
          tm.actor.rig.leftLegPivot.rotation.set(-0.22 * wave, 0, -0.08);
          tm.actor.rig.rightLegPivot.rotation.set(0.18 * wave, 0, 0.08);
        }

        if (tLift < 4.2) {
          // Close heróico baixo contra-plongée estilo FIFA!
          const k = tLift / 4.2;
          camera.position.set(3.55 + k * 1.4, 0.92 + k * 0.45, -0.85 + k * 2.1);
          lookTarget.set(0.85, 1.85, 0);
          camera.lookAt(lookTarget);
        } else {
          // Grande grua/drone orbitando pela frente do palco revelando o estádio 3D lotado!
          const tOrb = tLift - 4.2;
          const pullOut = Math.min(1, tOrb / 4.5);
          const orbitAng = Math.sin(tOrb * 0.42) * 0.78;
          const dist = 6.2 + pullOut * 8.5;
          camera.position.set(
            Math.cos(orbitAng) * dist,
            2.1 + pullOut * 4.4,
            Math.sin(orbitAng) * dist,
          );
          lookTarget.set(-0.2, 1.75 + pullOut * 0.45, 0);
          camera.lookAt(lookTarget);
        }
      }

      stage.updateEffects(elapsed, dt, liftTriggered);
      stadium.updateDynamicElements(elapsed, 0, dummyHit, true, false, camera.position);
      crowdAmbience.update(liftTriggered ? 1.0 : 0.72, false);
      renderer.render(scene, camera);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      crowdAmbience.dispose();
      captainActor.dispose();
      for (const tm of teammateSlots) tm.actor.dispose();
      ceremonyBag.disposeAll();
      stadium.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    championClub,
    competitionId,
    heroPlayer,
    hostClub,
    isNeutralVenue,
    isUserChampion,
    resolvedTitle,
    rival,
    squad,
    theme,
    venueStadiumName,
  ]);

  const stadiumDisplay = venueStadiumName ?? hostClub.stadiumName;

  return (
    <div
      data-modal-scope="true"
      className="fixed inset-0 z-[70] w-screen h-screen bg-[#05060A] overflow-hidden select-none"
    >
      <div ref={hostRef} className="w-full h-full" />

      {/* Placa Superior Discreta de Transmissão */}
      <div className="pointer-events-none absolute top-6 left-6 md:left-10 flex items-center gap-3 bg-[#090B10]/88 border border-white/15 border-l-4 px-4 py-2.5"
        style={{ borderLeftColor: theme.accentPrimary }}
      >
        <CompetitionBadge competitionId={competitionId} size="sm" />
        <span className="text-[#565A65]">•</span>
        <span className="font-condensed uppercase font-extrabold text-sm tracking-widest text-[#FACC15]">
          {phaseLabel}
        </span>
      </div>

      {/* Lower-Third Oficial do Campeão (Canto Inferior Esquerdo — 0px Console Broadcast) */}
      <div className="pointer-events-none absolute bottom-6 left-6 md:left-10 bg-[#090B10]/92 border border-white/15 border-l-4 px-5 py-3.5 flex items-center gap-4 max-w-xl"
        style={{ borderLeftColor: '#FACC15' }}
      >
        <ClubCrest clubId={championClub.id} size="lg" />
        <div className="min-w-0">
          <div className="font-condensed uppercase font-extrabold text-xs tracking-[0.22em] text-[#FACC15]">
            ★ CAMPEÃO OFICIAL • {resolvedTitle}
          </div>
          <div className="font-condensed uppercase font-extrabold text-3xl text-[#F5F5F7] leading-none mt-0.5 truncate">
            {championClub.name}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-[#9498A3] mt-1 truncate">
            PALCO DA FESTA: <strong className="text-[#D4D7E0]">{stadiumDisplay}</strong> ({hostClub.city})
          </div>
        </div>
      </div>

      {/* Controles Inferiores Direitos (Repetir Levantada ou Continuar) */}
      <div className="absolute bottom-6 right-6 md:right-10 flex items-center gap-3">
        <button
          type="button"
          data-focusable="true"
          data-pad-x="true"
          onClick={() => replayTriggerRef.current()}
          className="px-4 py-3 bg-[#12151E]/92 hover:bg-[#1B202E] border border-[#C8A45D] inline-flex items-center gap-2 font-condensed uppercase font-extrabold text-sm tracking-wider text-[#C8A45D] cursor-pointer"
        >
          <GamepadBadge action="ALT_X" />
          <span>REPETIR TAÇA</span>
        </button>

        <button
          type="button"
          data-focusable="true"
          data-autofocus="true"
          data-pad-back="true"
          onClick={onClose}
          className="px-6 py-3 bg-[#F5F5F7] hover:bg-white text-[#0B0B0D] font-condensed uppercase font-extrabold text-base tracking-wider inline-flex items-center gap-2.5 cursor-pointer"
        >
          <GamepadBadge action="CONFIRM" darkText />
          <span>CONTINUAR ›</span>
        </button>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { getClubById } from '../../data/clubs';
import { getCompetitionTheme } from '../../data/world/competitionThemes';
import { createInitialPlayer } from '../../domains/player/createInitialPlayer';
import { resolvePrimaryRivalForClub } from '../../domains/rivalry/resolvePrimaryRival';
import { resolveClubContinentalCompetitionId } from '../../domains/season/championshipDetector';
import { findClubLeagueIdInWorld } from '../../domains/season/worldSeasonEngine';
import { TrophyLiftCeremonyModal } from '../../match-3d/ceremony/TrophyLiftCeremonyModal';
import { PitchArenaModal } from '../../match-3d/ui/PitchArenaModal';
import { useUiSoundStore } from '../../shared/audio/uiSoundEngine';
import { GamepadBadge } from '../../shared/gamepad/GamepadBadge';
import { useGamepadStore } from '../../shared/gamepad/gamepadStore';
import { ClubCrest } from '../../shared/ui/ClubCrest';
import { ClubPlayer3DViewport } from '../../shared/ui/ClubPlayer3DViewport';
import { CompetitionBackdrop } from '../../shared/ui/CompetitionBackdrop';
import { CompetitionBadge } from '../../shared/ui/CompetitionBadge';
import { FifaStatBadge } from '../../shared/ui/FifaStatBadge';
import { StarRatingBadge } from '../../shared/ui/StarRatingBadge';
import { formatSquadRole } from '../../shared/utils/formatters';
import { useCareerStore } from '../../state/useCareerStore';
import { useNavigationStore } from '../../state/useNavigationStore';

export const MainMenuScreen: React.FC = () => {
  const { hasActiveSave, player, contract, calendar, worldSeason, resetCareer } =
    useCareerStore();
  const { setScreen } = useNavigationStore();
  const { padConnected, brand } = useGamepadStore();
  const { muted, toggleMuted } = useUiSoundStore();
  const [arenaOpen, setArenaOpen] = useState(false);
  const [ceremonyShowcaseOpen, setCeremonyShowcaseOpen] = useState(false);

  const currentClub = contract ? getClubById(contract.clubId) : null;
  const canContinue = Boolean(hasActiveSave && player && contract && currentClub);
  const sandboxClub = useMemo(
    () => currentClub ?? getClubById('flamengo_819'),
    [currentClub],
  );
  const sandboxDerby = useMemo(
    () => resolvePrimaryRivalForClub(sandboxClub),
    [sandboxClub],
  );
  const continentalCompId = useMemo(
    () => resolveClubContinentalCompetitionId(sandboxClub),
    [sandboxClub],
  );
  const continentalTheme = useMemo(
    () => getCompetitionTheme(continentalCompId),
    [continentalCompId],
  );

  const fallbackPlayer = useMemo(
    () =>
      createInitialPlayer({
        fullName: 'Craque Demo',
        shirtName: 'CRAQUE',
        shirtNumber: 10,
        birthDay: 10,
        birthMonth: 5,
        birthYear: 2004,
        nationality: 'BRA',
        startingLeagueCountry: 'BRA',
        position: 'ATA',
        preferredFoot: 'DIREITA',
        heightCm: 179,
        weightKg: 74,
        appearance: {
          skinTone: '#C68642',
          hairStyle: 'DEGRADE',
          hairColor: '#111827',
          facialHair: 'LIMPO',
          eyeColor: '#3B2F2F',
          shirtTuck: 'SOLTA',
          sleeveStyle: 'CURTA',
          sockHeight: 'PADRAO',
          accessory: 'MUNHEQUEIRA',
          bootColor: '#C8A45D',
        },
      }),
    [],
  );

  const activeLeagueId =
    canContinue && contract ? findClubLeagueIdInWorld(worldSeason, contract.clubId) : 'LIBERTADORES';
  const theme = getCompetitionTheme(activeLeagueId);

  const handleNewCareer = () => {
    if (hasActiveSave) resetCareer();
    setScreen('CREATE_PLAYER');
  };

  return (
    <div
      style={
        {
          '--comp-primary': theme.accentPrimary,
          '--comp-secondary': theme.accentSecondary,
        } as React.CSSProperties
      }
      className="w-screen h-screen bg-[#0B0B0D] relative flex flex-col justify-between px-8 md:px-16 py-9 overflow-hidden"
    >
      <CompetitionBackdrop theme={theme} clubPrimaryColor={currentClub?.primaryColor} />

      <header className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
        <div className="flex items-center gap-4">
          <StarRatingBadge stars={3} size="md" />
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#9498A3] font-semibold">
            THREE STARS SOCCER • BROADCAST EDITION
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            data-nav-ignore="true"
            onClick={toggleMuted}
            className="px-3 py-1 bg-[#12141B]/90 border border-white/12 hover:border-[#C8A45D] font-condensed uppercase font-bold text-xs tracking-wider text-[#9498A3] hover:text-[#F5F5F7] cursor-pointer"
          >
            SOM DE MENU: {muted ? 'OFF' : 'ON'}
          </button>

          <span
            className="text-[11px] uppercase tracking-widest font-bold"
            style={{ color: theme.accentPrimary }}
          >
            {padConnected ? `CONTROLE ATIVO (${brand})` : 'CONTROLE & TECLADO NATIVOS'}
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] gap-8 items-center min-h-0 overflow-hidden py-3">
        {/* Coluna Esquerda: Marca Monumental + Vitrine da Liga Atual */}
        <div className={canContinue ? 'lg:col-span-4' : 'lg:col-span-7'}>
          <div
            className="text-xs uppercase tracking-[0.26em] font-bold mb-2.5"
            style={{ color: theme.accentPrimary }}
          >
            MODO CARREIRA DE ATLETA PROFISSIONAL
          </div>
          <h1 className="font-condensed font-extrabold uppercase text-6xl xl:text-8xl leading-[0.86] text-[#F5F5F7] tracking-tight">
            THREE STARS
            <br />
            <span style={{ color: theme.accentPrimary }}>SOCCER</span>
          </h1>
          <div
            className="w-24 h-[3px] mt-5 mb-4"
            style={{ backgroundColor: theme.accentPrimary }}
          />
          <p className="text-xs uppercase tracking-[0.18em] text-[#D4D7E0]">
            410 CLUBES REAIS • 64 SELEÇÕES FIFA • GALA DA BOLA DE OURO
          </p>

          {canContinue && currentClub && (
            <div className="mt-6 inline-flex items-center gap-3 bg-[#0E1016]/85 border border-white/10 px-4 py-2.5">
              <CompetitionBadge competitionId={activeLeagueId} size="sm" />
            </div>
          )}
        </div>

        {/* Coluna Central (Quando há Carreira Salva): Seu Craque 3D com a Camisa do Clube! */}
        {canContinue && player && currentClub && !arenaOpen && !ceremonyShowcaseOpen && (
          <div className="hidden lg:flex lg:col-span-4 h-full min-h-0 flex-col justify-between relative py-1 overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-3 text-center z-0">
              <span className="font-condensed font-extrabold text-[104px] leading-none text-white/[0.045] select-none">
                #{player.shirtNumber}
              </span>
            </div>
            <ClubPlayer3DViewport
              player={player}
              club={currentClub}
              accentColor={theme.accentPrimary}
              framing="HERO"
              allowDragSpin
              className="flex-1 w-full min-h-0 z-10"
            />
            <div className="shrink-0 pt-1 text-center text-[10px] uppercase tracking-[0.22em] text-[#9498A3] relative z-10">
              ARRASTE PARA GIRAR • UNIFORME OFICIAL {currentClub.shortName}
            </div>
          </div>
        )}

        {/* Coluna Direita: Cards de Ação do Console */}
        <div className={`${canContinue ? 'lg:col-span-4' : 'lg:col-span-5'} flex flex-col gap-3`}>
          {canContinue && player && contract && currentClub && (
            <button
              id="menu-continue"
              data-autofocus="true"
              data-nav-down="menu-new"
              data-focus-label="ENTRAR NA CARREIRA"
              onClick={() => setScreen('CAREER_HUB')}
              style={{ borderLeftColor: theme.accentPrimary }}
              className="console-tile console-tile-interactive text-left p-4 xl:p-5 border-l-4 cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className="font-condensed uppercase text-xs tracking-[0.22em] font-bold"
                  style={{ color: theme.accentPrimary }}
                >
                  01 // CONTINUAR CARREIRA
                </span>
                <GamepadBadge action="CONFIRM" label="JOGAR" />
              </div>

              <div className="flex items-center gap-4">
                <ClubCrest clubId={currentClub.id} size="lg" />
                <div className="flex-1 min-w-0">
                  <div className="font-condensed uppercase font-extrabold text-2xl xl:text-3xl text-[#F5F5F7] truncate leading-none">
                    {player.fullName}
                  </div>
                  <div className="text-xs text-[#9498A3] mt-1 uppercase tracking-wider truncate">
                    {currentClub.name} • {formatSquadRole(contract.role)} • TEMP {calendar.season}
                  </div>
                </div>
                <FifaStatBadge value={player.overall} size="lg" />
              </div>
            </button>
          )}

          <button
            id="menu-new"
            data-autofocus={!canContinue ? 'true' : undefined}
            data-nav-up={canContinue ? 'menu-continue' : undefined}
            data-nav-down="menu-arena"
            data-focus-label="CRIAR NOVO ATLETA"
            onClick={handleNewCareer}
            className="console-tile console-tile-interactive text-left p-4 border-l-4 border-l-[#565A65] cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-condensed uppercase text-xs tracking-[0.22em] text-[#9498A3] group-hover:text-[#F5F5F7] font-bold">
                {canContinue ? '02 // NOVO SAVE' : '01 // INICIAR CARREIRA'}
              </span>
              <GamepadBadge action="CONFIRM" label="CRIAR PRO" />
            </div>
            <div className="font-condensed uppercase font-extrabold text-2xl text-[#F5F5F7] leading-none">
              NOVA CARREIRA DE JOGADOR
            </div>
            <div className="text-xs text-[#9498A3] mt-1 uppercase tracking-wider">
              ESTREIA AOS 18 ANOS • SELETIVA PROFISSIONAL • 19 LIGAS & COPAS
            </div>
          </button>

          <button
            id="menu-arena"
            data-nav-up="menu-new"
            data-nav-down="menu-trophy-ceremony"
            data-pad-y="true"
            data-focus-label="JOGAR CLÁSSICO 11v11 AGORA"
            onClick={() => setArenaOpen(true)}
            className="console-tile console-tile-interactive text-left p-4 border-l-4 border-l-[#2DBE60] cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-condensed uppercase text-xs tracking-[0.22em] text-[#2DBE60] font-bold">
                {canContinue
                  ? `03 // CLÁSSICO 11v11 • ${sandboxDerby.derbyName}`
                  : '02 // PARTIDA RÁPIDA 11v11 3D'}
              </span>
              <GamepadBadge action="ALT_Y" label="CLÁSSICO 3D" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-condensed uppercase font-extrabold text-2xl text-[#F5F5F7] leading-none truncate">
                  {sandboxClub.shortName} × {sandboxDerby.rivalClub.shortName} (11v11)
                </div>
                <div className="text-xs text-[#9498A3] mt-1 uppercase tracking-wider truncate">
                  CAMPO REAL 105×68M • FORMAÇÕES TÁTICAS IA • SEU ATLETA
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <ClubCrest clubId={sandboxClub.id} size="sm" />
                <span className="font-condensed font-extrabold text-xs text-[#565A65]">×</span>
                <ClubCrest clubId={sandboxDerby.rivalClub.id} size="sm" />
              </div>
            </div>
          </button>

          <button
            id="menu-trophy-ceremony"
            data-nav-up="menu-arena"
            data-pad-x="true"
            data-focus-label="VER FESTA DO TÍTULO NO ESTÁDIO"
            onClick={() => setCeremonyShowcaseOpen(true)}
            className="console-tile console-tile-interactive text-left p-4 border-l-4 border-l-[#FACC15] cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-condensed uppercase text-xs tracking-[0.22em] text-[#FACC15] font-bold">
                {canContinue
                  ? `04 // GLÓRIA CONTINENTAL • ${continentalTheme.shortLabel}`
                  : `03 // GLÓRIA CONTINENTAL • ${continentalTheme.shortLabel}`}
              </span>
              <GamepadBadge action="ALT_X" label="VER TAÇA 3D" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-condensed uppercase font-extrabold text-xl xl:text-2xl text-[#F5F5F7] leading-none truncate">
                  FESTA DO TÍTULO ({sandboxClub.shortName})
                </div>
                <div className="text-xs text-[#9498A3] mt-1 uppercase tracking-wider truncate">
                  TAÇA NO {(sandboxClub.stadiumName ?? 'SEU ESTÁDIO').toUpperCase()} • CAPITÃO & FOGOS
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <CompetitionBadge competitionId={continentalCompId} size="sm" showName={false} />
                <ClubCrest clubId={sandboxClub.id} size="sm" />
              </div>
            </div>
          </button>
        </div>
      </main>

      <footer className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px] uppercase tracking-widest text-[#9498A3] shrink-0">
        <div className="flex items-center gap-6">
          <GamepadBadge action="CONFIRM" label="CONFIRMAR" />
          <span>D-PAD / ANALÓGICO ESQUERDO PARA NAVEGAR</span>
        </div>
        <span>THREE STARS SOCCER</span>
      </footer>

      {arenaOpen && (
        <PitchArenaModal
          mode="FREE_PLAY"
          player={player ?? fallbackPlayer}
          club={sandboxClub}
          competitionId={activeLeagueId}
          onFinishSession={() => setArenaOpen(false)}
          onCancel={() => setArenaOpen(false)}
        />
      )}

      {ceremonyShowcaseOpen && (
        <TrophyLiftCeremonyModal
          championClub={sandboxClub}
          runnerUpClub={sandboxDerby.rivalClub}
          heroPlayer={player ?? fallbackPlayer}
          isUserChampion
          competitionId={continentalCompId}
          venueHostClub={sandboxClub}
          isNeutralVenue={false}
          onClose={() => setCeremonyShowcaseOpen(false)}
        />
      )}
    </div>
  );
};

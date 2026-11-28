import React, { useEffect, useMemo, useState } from 'react';
import { getNationalTeamByCountry } from '../../../data/clubs';
import { LeagueId, LEAGUES } from '../../../data/leagues/leagues';
import { AnyCompetitionId, getCompetitionTheme } from '../../../data/world/competitionThemes';
import { buildCompetitionChampionsTimeline } from '../../../domains/season/championsTimelineResolver';
import { GamepadBadge } from '../../../shared/gamepad/GamepadBadge';
import { ClubCrest } from '../../../shared/ui/ClubCrest';
import { CompetitionBadge } from '../../../shared/ui/CompetitionBadge';
import { ConsoleStepper } from '../../../shared/ui/ConsoleStepper';
import { CountryFlag } from '../../../shared/ui/CountryFlag';
import { useCareerStore } from '../../../state/useCareerStore';

export type SeasonViewScope = 'COMPETITIONS' | 'CALENDAR' | 'CHAMPIONS';

type GalleryGroup =
  | 'CONMEBOL_CUPS'
  | 'UEFA_CUPS'
  | 'SELECOES'
  | 'SUL_LIGAS'
  | 'EURO_1'
  | 'EURO_2_MLS';

const GALLERY_GROUPS: { id: GalleryGroup; label: string; comps: AnyCompetitionId[] }[] = [
  {
    id: 'CONMEBOL_CUPS',
    label: 'AMÉRICA DO SUL • LIBERTADORES & SUL-AMERICANA',
    comps: ['LIBERTADORES', 'SUL_AMERICANA'],
  },
  {
    id: 'UEFA_CUPS',
    label: 'EUROPA • CHAMPIONS & EUROPA LEAGUE',
    comps: ['CHAMPIONS_LEAGUE', 'EUROPA_LEAGUE'],
  },
  {
    id: 'SELECOES',
    label: 'SELEÇÕES • COPA DO MUNDO, COPA AMÉRICA, EURO & NATIONS',
    comps: ['WORLD_CUP', 'COPA_AMERICA', 'EURO_CUP', 'NATIONS_LEAGUE'],
  },
  {
    id: 'SUL_LIGAS',
    label: 'BRASILEIRÃO & ARGENTINO (1ª E 2ª DIVISÃO)',
    comps: ['BRA_1', 'BRA_2', 'ARG_1', 'ARG_2'],
  },
  {
    id: 'EURO_1',
    label: 'LIGAS EUROPEIAS • 1ª DIVISÃO (TOP 6)',
    comps: ['ENG_1', 'ESP_1', 'ITA_1', 'GER_1', 'FRA_1', 'POR_1'],
  },
  {
    id: 'EURO_2_MLS',
    label: 'MLS & SEGUNDAS DIVISÕES EUROPEIAS',
    comps: ['USA_1', 'ENG_2', 'ESP_2', 'ITA_2', 'GER_2', 'FRA_2', 'POR_2'],
  },
];

function findGroupForComp(compId: AnyCompetitionId): GalleryGroup {
  const hit = GALLERY_GROUPS.find((g) => g.comps.includes(compId));
  return hit ? hit.id : 'CONMEBOL_CUPS';
}

function getCompOptionLabel(compId: AnyCompetitionId): string {
  if (compId in LEAGUES) {
    return LEAGUES[compId as LeagueId].name;
  }
  const map: Partial<Record<AnyCompetitionId, string>> = {
    LIBERTADORES: 'CONMEBOL LIBERTADORES',
    SUL_AMERICANA: 'CONMEBOL SUL-AMERICANA',
    CHAMPIONS_LEAGUE: 'UEFA CHAMPIONS LEAGUE',
    EUROPA_LEAGUE: 'UEFA EUROPA LEAGUE',
    WORLD_CUP: 'COPA DO MUNDO FIFA',
    COPA_AMERICA: 'CONMEBOL COPA AMÉRICA',
    EURO_CUP: 'UEFA EUROCOPA',
    NATIONS_LEAGUE: 'LIGA DAS NAÇÕES',
  };
  return map[compId] ?? compId;
}

interface ChampionsGalleryViewProps {
  initialCompetitionId: AnyCompetitionId;
  onChangeScope: (scope: SeasonViewScope) => void;
}

export const ChampionsGalleryView: React.FC<ChampionsGalleryViewProps> = ({
  initialCompetitionId,
  onChangeScope,
}) => {
  const { player, contract, worldSeason, careerSeasonLogs, trophyCabinet } = useCareerStore();

  const sanitizedInitial: AnyCompetitionId = initialCompetitionId.startsWith('WCQ_') ||
    initialCompetitionId === 'WC_QUALIFIERS' ||
    initialCompetitionId === 'INTL_FRIENDLY'
    ? 'LIBERTADORES'
    : initialCompetitionId;

  const [group, setGroup] = useState<GalleryGroup>(() => findGroupForComp(sanitizedInitial));
  const [compId, setCompId] = useState<AnyCompetitionId>(() =>
    GALLERY_GROUPS.some((g) => g.comps.includes(sanitizedInitial))
      ? sanitizedInitial
      : 'LIBERTADORES',
  );
  const [highlightedClubId, setHighlightedClubId] = useState<string | null>(null);

  useEffect(() => {
    setHighlightedClubId(null);
  }, [compId]);

  const activeGroupObj =
    GALLERY_GROUPS.find((g) => g.id === group) ?? GALLERY_GROUPS[0];

  const handleGroupChange = (nextGrp: GalleryGroup) => {
    setGroup(nextGrp);
    const found = GALLERY_GROUPS.find((g) => g.id === nextGrp);
    if (found && found.comps.length > 0) {
      setCompId(found.comps[0]);
    }
  };

  const cycleComp = (dir: -1 | 1) => {
    const list = activeGroupObj.comps;
    if (list.length <= 1) return;
    const next = list[(list.indexOf(compId) + dir + list.length) % list.length];
    setCompId(next);
  };

  const userNatId = getNationalTeamByCountry(player?.nationality ?? 'BRA').id;
  const theme = getCompetitionTheme(compId);

  const { editions, leaderboard, careerEditionsCount, userTitlesCount } = useMemo(
    () =>
      buildCompetitionChampionsTimeline({
        competitionId: compId,
        worldSeason,
        careerSeasonLogs,
        trophyCabinet,
        currentClubId: contract?.clubId,
        userNationalTeamId: userNatId,
      }),
    [compId, worldSeason, careerSeasonLogs, trophyCabinet, contract?.clubId, userNatId],
  );

  const highlightedRow = highlightedClubId
    ? leaderboard.find((r) => r.clubId === highlightedClubId)
    : null;

  const firstYear = editions[0]?.year;
  const lastYear = editions[editions.length - 1]?.year;

  return (
    <div className="h-full flex flex-col gap-4 min-h-0">
      {/* Atalhos LT / RT para trocar torneio dentro da categoria */}
      <button
        type="button"
        data-pad-lt="true"
        data-nav-ignore="true"
        className="hidden"
        onClick={() => cycleComp(-1)}
      />
      <button
        type="button"
        data-pad-rt="true"
        data-nav-ignore="true"
        className="hidden"
        onClick={() => cycleComp(1)}
      />

      {/* Barra Superior de Filtros + Seletor Triplo (Campeonato / Calendário / Campeões) */}
      <div className="grid lg:grid-cols-12 gap-3 shrink-0 items-center">
        <div className="lg:col-span-4">
          <ConsoleStepper
            autoFocus
            compact
            value={group}
            onChange={handleGroupChange}
            options={GALLERY_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
          />
        </div>

        <div className="lg:col-span-4">
          <ConsoleStepper
            compact
            value={compId}
            onChange={setCompId}
            options={activeGroupObj.comps.map((id) => {
              const lg = id in LEAGUES ? LEAGUES[id as LeagueId] : null;
              return {
                value: id,
                label: getCompOptionLabel(id),
                leadingVisual:
                  lg && lg.country !== 'INT' ? (
                    <CountryFlag code={lg.country} size="sm" />
                  ) : undefined,
              };
            })}
          />
        </div>

        <div className="lg:col-span-4 flex items-center justify-end gap-1.5">
          <GamepadBadge action="ALT_Y" />
          <button
            type="button"
            data-focusable="true"
            onClick={() => onChangeScope('COMPETITIONS')}
            className="h-9 px-3 bg-[#0E0F12] hover:text-[#F5F5F7] border border-[#242730] text-[#9498A3] font-condensed uppercase font-extrabold text-xs tracking-wider cursor-pointer"
          >
            CAMPEONATO
          </button>
          <button
            type="button"
            data-focusable="true"
            onClick={() => onChangeScope('CALENDAR')}
            className="h-9 px-3 bg-[#0E0F12] hover:text-[#F5F5F7] border border-[#242730] text-[#9498A3] font-condensed uppercase font-extrabold text-xs tracking-wider cursor-pointer"
          >
            CALENDÁRIO
          </button>
          <button
            type="button"
            data-focusable="true"
            onClick={() => onChangeScope('CHAMPIONS')}
            className="h-9 px-3 bg-[#FACC15] border border-[#FACC15] text-[#090A0D] font-condensed uppercase font-extrabold text-xs tracking-wider cursor-pointer"
          >
            CAMPEÕES
          </button>
        </div>
      </div>

      {/* Corpo Principal: Pôster Cronológico de Escudos (9 col) + Ranking de Maiores Campeões (3 col) */}
      <div className="flex-1 grid lg:grid-cols-12 gap-5 min-h-0">
        {/* PÔSTER CRONOLÓGICO ESTILO LANCE! */}
        <div
          style={{ borderTopColor: '#FACC15' }}
          className="lg:col-span-9 bg-[#111216] border border-[#242730] border-t-[3px] p-5 flex flex-col min-h-0 relative overflow-hidden"
        >
          {/* Faixa Diagonal Geométrica no Fundo (idêntica à arte de referência!) */}
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: 'rgba(255, 255, 255, 0.032)',
              clipPath: 'polygon(0 38%, 100% 15%, 100% 66%, 0 89%)',
            }}
          />

          {/* Cabeçalho Interno do Pôster */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-white/10 shrink-0">
            <CompetitionBadge
              competitionId={compId}
              size="md"
              stageSubtitle={
                firstYear && lastYear
                  ? `GALERIA DE CAMPEÕES • ${firstYear}–${lastYear} (${editions.length} EDIÇÕES)`
                  : 'GALERIA DE CAMPEÕES'
              }
            />

            <div className="flex flex-wrap items-center gap-3 text-[10px] font-condensed uppercase font-extrabold tracking-wider">
              {highlightedRow && (
                <button
                  type="button"
                  data-focusable="true"
                  onClick={() => setHighlightedClubId(null)}
                  className="px-2.5 py-1 bg-[#FACC15]/15 border border-[#FACC15] text-[#FACC15] cursor-pointer"
                >
                  DESTACANDO: {highlightedRow.clubName.toUpperCase()} ({highlightedRow.titles}×) • LIMPAR ✕
                </button>
              )}

              <span className="inline-flex items-center gap-1.5 text-[#D4D7E0]">
                <span className="inline-block w-3 h-2.5 bg-[#E6EA18] -skew-x-12" />
                HISTÓRICO REAL
              </span>

              <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
                <span className="inline-block w-3 h-2.5 bg-[#38BDF8] -skew-x-12" />
                CARREIRA ({careerEditionsCount})
              </span>

              {userTitlesCount > 0 && (
                <span className="inline-flex items-center gap-1.5 text-[#2DBE60]">
                  <span className="inline-block w-3 h-2.5 bg-[#2DBE60] -skew-x-12" />
                  ★ SEU TÍTULO ({userTitlesCount})
                </span>
              )}
            </div>
          </div>

          {/* Grade de Escudos + Faixas Inclinadas de Ano (centralizando a última linha como no pôster!) */}
          <div className="relative z-10 flex-1 overflow-y-auto pr-1 min-h-0">
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-5 py-2 px-1">
              {editions.map((ed) => {
                const isDimmed =
                  highlightedClubId !== null && highlightedClubId !== ed.clubId;
                const isHighlighted = highlightedClubId === ed.clubId;

                const ribbonBg = ed.wonByUser
                  ? '#2DBE60'
                  : ed.isCareerEdition
                    ? '#38BDF8'
                    : '#E6EA18';

                return (
                  <button
                    key={ed.year}
                    type="button"
                    data-focusable="true"
                    title={`${ed.year} — ${ed.clubName}${ed.wonByUser ? ' (Conquistado por você!)' : ed.isCareerEdition ? ' (Temporada da Carreira)' : ''}`}
                    onClick={() =>
                      setHighlightedClubId((prev) => (prev === ed.clubId ? null : ed.clubId))
                    }
                    className={`w-[62px] sm:w-[68px] flex flex-col items-center group cursor-pointer outline-none transition-all duration-150 ${
                      isDimmed ? 'opacity-20 scale-95' : 'opacity-100 hover:scale-110'
                    }`}
                  >
                    {/* Faixa Inclinada do Ano estilo Lance! */}
                    <div
                      style={{
                        backgroundColor: ribbonBg,
                        transform: 'skewX(-13deg)',
                      }}
                      className={`w-[56px] sm:w-[60px] py-[1.5px] text-center shadow-[0_2px_6px_rgba(0,0,0,0.65)] ${
                        isHighlighted ? 'ring-1 ring-white' : ''
                      }`}
                    >
                      <span
                        style={{ transform: 'skewX(13deg)' }}
                        className="block font-condensed font-black text-[12px] sm:text-[13px] leading-tight tracking-wider text-[#090A0D] tabular-nums"
                      >
                        {ed.wonByUser ? `★${ed.year}` : ed.year}
                      </span>
                    </div>

                    {/* Escudo Oficial abaixo da Faixa */}
                    <div
                      className={`mt-1.5 p-0.5 relative flex items-center justify-center ${
                        ed.wonByUser
                          ? 'drop-shadow-[0_0_10px_rgba(45,190,96,0.65)]'
                          : 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]'
                      }`}
                    >
                      <ClubCrest
                        clubId={ed.clubId}
                        shortName={ed.shortName}
                        primaryColor={ed.primaryColor}
                        secondaryColor={ed.secondaryColor}
                        crestUrlOverride={ed.crestUrl}
                        size="md"
                      />
                    </div>

                    <span className="mt-0.5 font-condensed uppercase font-bold text-[9px] tracking-wider text-[#6E7380] group-hover:text-[#F5F5F7] truncate max-w-full">
                      {ed.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUNA LATERAL (3 col): RANKING DE MAIORES CAMPEÕES ATUALIZADO COM A CARREIRA */}
        <aside
          style={{ borderTopColor: theme.accentPrimary }}
          className="lg:col-span-3 console-tile border-t-[3px] p-4 flex flex-col min-h-0"
        >
          <div className="pb-2.5 mb-2.5 border-b border-[#242730] shrink-0">
            <div className="font-condensed uppercase font-extrabold text-sm tracking-[0.16em] text-[#FACC15]">
              MAIORES CAMPEÕES
            </div>
            <div className="text-[10px] uppercase tracking-wider text-[#9498A3] mt-0.5">
              CLIQUE EM UM CLUBE PARA FILTRAR NO MURAL
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0">
            {leaderboard.map((row, idx) => {
              const active = highlightedClubId === row.clubId;
              const isMyClub = row.clubId === contract?.clubId || row.clubId === userNatId;

              return (
                <button
                  key={row.clubId}
                  type="button"
                  data-focusable="true"
                  onClick={() =>
                    setHighlightedClubId((prev) => (prev === row.clubId ? null : row.clubId))
                  }
                  className={`w-full text-left px-2.5 py-2 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#FACC15]/15 border-[#FACC15] text-[#F5F5F7]'
                      : isMyClub
                        ? 'bg-[#171812] border-[#C8A45D]/50 text-[#F5F5F7] hover:bg-[#1F2118]'
                        : 'bg-[#0E1015] border-[#1E212B] text-[#D4D7E0] hover:bg-[#161922]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-4 font-condensed font-extrabold text-xs text-[#6E7380] tabular-nums">
                      {idx + 1}º
                    </span>
                    <ClubCrest
                      clubId={row.clubId}
                      shortName={row.shortName}
                      primaryColor={row.primaryColor}
                      secondaryColor={row.secondaryColor}
                      crestUrlOverride={row.crestUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="font-condensed uppercase font-bold text-sm leading-tight truncate">
                        {row.clubName}
                      </div>
                      <div className="text-[9px] text-[#6E7380] truncate tabular-nums">
                        Último: {row.lastYear}
                        {row.careerTitles > 0 ? ` • +${row.careerTitles} na carreira` : ''}
                      </div>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 bg-[#161922] border border-white/10 font-condensed font-black text-base text-[#FACC15] tabular-nums shrink-0">
                    {row.titles}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};

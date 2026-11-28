import React from 'react';
import { ClubData } from '../../data/clubs/types';
import { CompetitionTheme } from '../../data/world/competitionThemes';
import { ClubCrest } from '../../shared/ui/ClubCrest';

interface BroadcastScorebugProps {
  theme: CompetitionTheme;
  homeClub: ClubData;
  rivalClub: ClubData;
  awayRenderClub: ClubData;
  homeGoals: number;
  awayGoals: number;
  matchMinute: number;
  matchSecond: number;
  stoppageMinutes: number;
  inStoppageTime: boolean;
  half: 1 | 2 | 'HT' | 'FT';
  ticker: { text: string; color: string } | null;
}

type BroadcastStyleFamily =
  | 'PREMIER'
  | 'BRASILEIRAO'
  | 'UCL'
  | 'LIBERTADORES'
  | 'LALIGA'
  | 'BUNDESLIGA'
  | 'SERIEA'
  | 'LIGUE1'
  | 'WORLD_CUP';

function resolveBroadcastFamily(compId: CompetitionTheme['id']): BroadcastStyleFamily {
  if (compId === 'ENG_1' || compId === 'ENG_2') return 'PREMIER';
  if (compId === 'CHAMPIONS_LEAGUE' || compId === 'EUROPA_LEAGUE' || compId === 'UEFA_POOL' || compId === 'EURO_CUP' || compId === 'NATIONS_LEAGUE') {
    return 'UCL';
  }
  if (compId === 'LIBERTADORES' || compId === 'SUL_AMERICANA' || compId === 'CONMEBOL_POOL' || compId === 'COPA_AMERICA') {
    return 'LIBERTADORES';
  }
  if (compId === 'ESP_1' || compId === 'ESP_2') return 'LALIGA';
  if (compId === 'GER_1' || compId === 'GER_2') return 'BUNDESLIGA';
  if (compId === 'ITA_1' || compId === 'ITA_2') return 'SERIEA';
  if (compId === 'FRA_1' || compId === 'FRA_2') return 'LIGUE1';
  if (
    compId === 'WORLD_CUP' ||
    compId === 'WC_QUALIFIERS' ||
    compId.startsWith('WCQ_') ||
    compId === 'INTL_FRIENDLY'
  ) {
    return 'WORLD_CUP';
  }
  return 'BRASILEIRAO';
}

export const BroadcastScorebug: React.FC<BroadcastScorebugProps> = ({
  theme,
  homeClub,
  rivalClub,
  awayRenderClub,
  homeGoals,
  awayGoals,
  matchMinute,
  matchSecond,
  stoppageMinutes,
  inStoppageTime,
  half,
  ticker,
}) => {
  const family = resolveBroadcastFamily(theme.id);
  const clockStr = `${String(matchMinute).padStart(2, '0')}:${String(matchSecond).padStart(2, '0')}`;
  const halfStr = half === 'HT' ? 'INT' : `${half}ºT`;
  const homeKitBar = homeClub.primaryColor || '#2DBE60';
  const awayKitBar = awayRenderClub.primaryColor || '#F8FAFC';

  return (
    <div className="flex flex-col items-start select-none">
      {/* PREMIER LEAGUE: Bloco roxo real + asas claras/contrastantes + placar verde-neon */}
      {family === 'PREMIER' && (
        <div className="flex items-stretch shadow-lg">
          <div className="bg-[#37003C] px-2.5 py-1 flex items-center gap-1.5 border-b-2 border-[#00FF85]">
            {theme.logoUrl && (
              <img src={theme.logoUrl} alt="" className="w-4 h-4 object-contain brightness-200" />
            )}
            <span className="font-condensed font-extrabold text-sm text-white tabular-nums tracking-wide">
              {clockStr}
            </span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span className="bg-[#FF2882] text-white px-1 font-condensed font-extrabold text-[10px]">
                +{stoppageMinutes}&apos;
              </span>
            )}
          </div>

          <div className="bg-[#F8FAFC] text-[#1E0924] px-2.5 py-1 flex items-center gap-1.5 border-b-2 border-[#37003C]">
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: homeKitBar }} />
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base tracking-wider">
              {homeClub.shortName}
            </span>
          </div>

          <div className="bg-[#00FF85] text-[#37003C] px-2.5 py-1 flex items-center font-condensed font-extrabold text-lg tabular-nums leading-none">
            {homeGoals} - {awayGoals}
          </div>

          <div className="bg-[#F8FAFC] text-[#1E0924] px-2.5 py-1 flex items-center gap-1.5 border-b-2 border-[#37003C]">
            <span className="font-condensed uppercase font-extrabold text-base tracking-wider">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: awayKitBar }} />
          </div>
        </div>
      )}

      {/* BRASILEIRÃO / AMÉRICA DO SUL: Blocos separados estilo TV Brasileira com filete verde-ouro */}
      {family === 'BRASILEIRAO' && (
        <div className="flex items-stretch gap-1">
          <div
            style={{ borderTopColor: theme.accentPrimary }}
            className="bg-[#081710]/92 border border-white/15 border-t-2 px-2.5 py-1 flex items-center gap-1.5 backdrop-blur-md"
          >
            {theme.logoUrl && <img src={theme.logoUrl} alt="" className="w-4 h-4 object-contain" />}
            <span className="font-condensed font-extrabold text-sm text-[#F8FAFC] tabular-nums">
              {clockStr}
            </span>
            <span className="text-[10px] font-condensed font-bold text-[#FFDF00]">{halfStr}</span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span className="bg-[#FFDF00] text-[#0B0B0D] px-1 font-condensed font-extrabold text-[10px]">
                +{stoppageMinutes}&apos;
              </span>
            )}
          </div>

          <div
            style={{ borderTopColor: theme.accentSecondary }}
            className="bg-[#0B0E14]/92 border border-white/15 border-t-2 px-2.5 py-1 flex items-center gap-2 backdrop-blur-md"
          >
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: homeKitBar }} />
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wide">
              {homeClub.shortName}
            </span>

            <div
              style={{ backgroundColor: theme.accentPrimary, color: theme.textOnAccent }}
              className="px-2 py-0.5 font-condensed font-extrabold text-lg tabular-nums leading-none mx-0.5"
            >
              {homeGoals} : {awayGoals}
            </div>

            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wide">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: awayKitBar }} />
          </div>
        </div>
      )}

      {/* UEFA CHAMPIONS / EUROPA LEAGUE: Azul-Noite Profundo "Kick of Light" com emblema central */}
      {family === 'UCL' && (
        <div
          style={{ borderColor: `${theme.accentPrimary}66` }}
          className="bg-gradient-to-r from-[#040B29]/95 via-[#09194D]/95 to-[#040B29]/95 border px-3 py-1.5 flex items-center gap-2.5 backdrop-blur-md"
        >
          <div className="pr-2 border-r border-white/20 flex items-center gap-1.5">
            <span
              style={{ color: theme.accentPrimary }}
              className="font-condensed font-extrabold text-sm tabular-nums"
            >
              {clockStr}
            </span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span
                style={{ backgroundColor: theme.accentPrimary, color: '#040B29' }}
                className="px-1 font-condensed font-extrabold text-[10px]"
              >
                +{stoppageMinutes}&apos;
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: homeKitBar }} />
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base text-[#F8FAFC] tracking-widest">
              {homeClub.shortName}
            </span>
          </div>

          <div
            style={{ borderColor: theme.accentPrimary }}
            className="bg-[#03081C] border px-2.5 py-0.5 flex items-center gap-1.5 font-condensed font-extrabold text-lg text-white tabular-nums leading-none"
          >
            <span>{homeGoals}</span>
            {theme.logoUrl ? (
              <img src={theme.logoUrl} alt="" className="w-4 h-4 object-contain opacity-95" />
            ) : (
              <span style={{ color: theme.accentPrimary }}>★</span>
            )}
            <span>{awayGoals}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-condensed uppercase font-extrabold text-base text-[#F8FAFC] tracking-widest">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: awayKitBar }} />
          </div>
        </div>
      )}

      {/* CONMEBOL LIBERTADORES / SUL-AMERICANA: Obsidiana + Ouro Metálico "Gloria Eterna" */}
      {family === 'LIBERTADORES' && (
        <div
          style={{ borderColor: theme.accentPrimary }}
          className="bg-gradient-to-r from-[#0B0905]/95 via-[#1C1507]/95 to-[#0B0905]/95 border border-l-4 px-3 py-1.5 flex items-center gap-2.5 backdrop-blur-md"
        >
          {theme.logoUrl && <img src={theme.logoUrl} alt="" className="w-4 h-4 object-contain" />}
          <div className="flex items-center gap-1.5">
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base text-[#FEF9C3] tracking-wider">
              {homeClub.shortName}
            </span>
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: homeKitBar }} />
          </div>

          <div
            style={{ backgroundColor: theme.accentPrimary, color: '#0B0905' }}
            className="px-2.5 py-0.5 font-condensed font-extrabold text-lg tabular-nums leading-none"
          >
            {homeGoals} - {awayGoals}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: awayKitBar }} />
            <span className="font-condensed uppercase font-extrabold text-base text-[#FEF9C3] tracking-wider">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
          </div>

          <div className="pl-2 border-l border-[#EAB308]/40 flex items-center gap-1">
            <span className="font-condensed font-extrabold text-sm text-[#FDE047] tabular-nums">
              {clockStr}
            </span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span className="bg-[#FDE047] text-[#0B0905] px-1 font-condensed font-extrabold text-[10px]">
                +{stoppageMinutes}&apos;
              </span>
            )}
          </div>
        </div>
      )}

      {/* LALIGA EA SPORTS: Coral vibrante + grafite escuro angular */}
      {family === 'LALIGA' && (
        <div className="flex items-stretch">
          <div className="bg-[#FF4B44] text-[#0B0B0D] px-2.5 py-1 flex items-center gap-1 font-condensed font-extrabold text-sm tabular-nums">
            <span>{clockStr}</span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span className="bg-[#0B0B0D] text-[#FF4B44] px-1 text-[10px]">
                +{stoppageMinutes}&apos;
              </span>
            )}
          </div>
          <div className="bg-[#111318]/94 border border-l-0 border-[#FF4B44]/50 px-3 py-1 flex items-center gap-2">
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: homeKitBar }} />
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wider">
              {homeClub.shortName}
            </span>
            <span className="px-2 py-0.5 bg-[#FF4B44] text-white font-condensed font-extrabold text-lg tabular-nums leading-none">
              {homeGoals} : {awayGoals}
            </span>
            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wider">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
            <span className="w-1 h-4 inline-block" style={{ backgroundColor: awayKitBar }} />
          </div>
        </div>
      )}

      {/* BUNDESLIGA / SERIE A / LIGUE 1 / COPA DO MUNDO */}
      {(family === 'BUNDESLIGA' ||
        family === 'SERIEA' ||
        family === 'LIGUE1' ||
        family === 'WORLD_CUP') && (
        <div
          style={{
            borderLeftColor: theme.accentPrimary,
            backgroundColor:
              family === 'WORLD_CUP'
                ? 'rgba(42, 12, 24, 0.93)'
                : family === 'SERIEA'
                  ? 'rgba(7, 22, 48, 0.93)'
                  : family === 'LIGUE1'
                    ? 'rgba(9, 20, 42, 0.93)'
                    : 'rgba(18, 20, 26, 0.94)',
          }}
          className="border border-white/20 border-l-4 px-3 py-1.5 flex items-center gap-2.5 backdrop-blur-md"
        >
          {theme.logoUrl && <img src={theme.logoUrl} alt="" className="w-4 h-4 object-contain" />}
          <div className="flex items-center gap-1.5">
            <ClubCrest clubId={homeClub.id} size="sm" />
            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wider">
              {homeClub.shortName}
            </span>
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: homeKitBar }} />
          </div>

          <div
            style={{ backgroundColor: theme.accentPrimary, color: theme.textOnAccent }}
            className="px-2.5 py-0.5 font-condensed font-extrabold text-lg tabular-nums leading-none"
          >
            {homeGoals} : {awayGoals}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3.5 inline-block" style={{ backgroundColor: awayKitBar }} />
            <span className="font-condensed uppercase font-extrabold text-base text-white tracking-wider">
              {rivalClub.shortName}
            </span>
            <ClubCrest clubId={rivalClub.id} size="sm" />
          </div>

          <div className="pl-2 border-l border-white/20 flex items-center gap-1.5">
            <span className="font-condensed font-extrabold text-sm text-white tabular-nums">
              {clockStr}
            </span>
            {inStoppageTime && stoppageMinutes > 0 && (
              <span
                style={{ backgroundColor: theme.accentSecondary, color: '#0B0B0D' }}
                className="px-1 font-condensed font-extrabold text-[10px]"
              >
                +{stoppageMinutes}&apos;
              </span>
            )}
            <span className="text-[10px] font-condensed font-bold text-white/70">{halfStr}</span>
          </div>
        </div>
      )}

      {/* Ticker discreto logo abaixo do Scorebug */}
      {ticker && (
        <div
          style={{ borderLeftColor: ticker.color, color: ticker.color }}
          className="bg-[#0B0B0D]/88 border border-t-0 border-white/12 border-l-4 px-3 py-0.5 font-condensed uppercase font-extrabold text-xs tracking-wider mt-0.5"
        >
          {ticker.text}
        </div>
      )}
    </div>
  );
};

/**
 * Cortina Oficial de Transmissão (Broadcast Stinger Wipe):
 * Varre a tela em ~0.44s com as cores e logo do campeonato ao entrar/sair de Replays!
 */
export const BroadcastTransitionWipe: React.FC<{
  theme: CompetitionTheme;
  progress01: number; // 0 = inativo, 0..1 = varrendo a tela (pico em 0.5)
}> = ({ theme, progress01 }) => {
  if (progress01 <= 0.005 || progress01 >= 0.995) return null;

  // 0 -> 0.5 cobre a tela da esquerda pro centro; 0.5 -> 1.0 abre para a direita!
  const translatePct = (progress01 - 0.5) * 220;
  const badgeOpacity = Math.max(0, 1 - Math.abs(progress01 - 0.5) * 3.2);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none">
      <div
        style={{
          transform: `translateX(${translatePct}%) skewX(-14deg) scaleX(1.35)`,
          background: `linear-gradient(110deg, ${theme.bannerBg} 15%, ${theme.accentPrimary} 50%, ${theme.bannerBg} 85%)`,
          borderLeft: `6px solid ${theme.accentSecondary}`,
          borderRight: `6px solid ${theme.accentSecondary}`,
        }}
        className="absolute inset-0 flex items-center justify-center shadow-2xl"
      />
      {badgeOpacity > 0.05 && (
        <div
          style={{ opacity: badgeOpacity }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2"
        >
          {theme.logoUrl && (
            <img src={theme.logoUrl} alt="" className="w-16 h-16 object-contain drop-shadow-lg" />
          )}
          <div className="bg-[#0B0B0D]/90 border border-white/25 px-5 py-1.5 font-condensed uppercase font-extrabold text-xl tracking-[0.26em] text-white">
            {theme.shortLabel}
          </div>
        </div>
      )}
    </div>
  );
};

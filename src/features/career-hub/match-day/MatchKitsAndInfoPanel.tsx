import React from 'react';
import { resolveClubKitSpec } from '../../../data/clubs/kitCatalog';
import { ClubData, KitVisualSpec } from '../../../data/clubs/types';
import { TacticalMindset } from '../../../domains/match-sim/matchSimulator';
import { ClubCrest } from '../../../shared/ui/ClubCrest';
import { ConsoleStepper } from '../../../shared/ui/ConsoleStepper';
import { GamepadBadge } from '../../../shared/gamepad/GamepadBadge';
import { SquadRole } from '../../../shared/types/common';
import { formatSquadRole } from '../../../shared/utils/formatters';

export type KitChoice = 'HOME' | 'AWAY' | 'THIRD';

interface KitColors {
  shirt: string;
  trim: string;
  shorts: string;
  label: string;
  spec: KitVisualSpec;
}

export function resolveClubKitColors(
  club: ClubData,
  choice: KitChoice,
  neutral = false,
): KitColors {
  const spec = resolveClubKitSpec(club, choice);
  const label =
    choice === 'HOME'
      ? neutral
        ? 'UNIF. 1 (TITULAR)'
        : 'UNIF. 1 (CASA)'
      : choice === 'AWAY'
        ? neutral
          ? 'UNIF. 2 (RESERVA)'
          : 'UNIF. 2 (FORA)'
        : 'UNIF. 3 (ALT)';

  return {
    shirt: spec.shirtPrimary,
    trim: spec.trimColor || spec.shirtSecondary,
    shorts: spec.shortsColor,
    label,
    spec,
  };
}

interface MatchKitsAndInfoPanelProps {
  homeClub: ClubData;
  awayClub: ClubData;
  isPlayerHome: boolean;
  homeRank: number | null;
  awayRank: number | null;
  homeKit: KitChoice;
  awayKit: KitChoice;
  onChangeHomeKit: (k: KitChoice) => void;
  onChangeAwayKit: (k: KitChoice) => void;
  userRole: SquadRole;
  mindset: TacticalMindset;
  onChangeMindset: (m: TacticalMindset) => void;
  isContinentalNight: boolean;
  accentColor: string;
  isNeutralVenue?: boolean;
  neutralVenue?: {
    stadiumName: string;
    city: string;
    countryName: string;
  };
  leg1Info?: {
    myShort: string;
    oppShort: string;
    myGoals: number;
    oppGoals: number;
  };
}

const KIT_ORDER: KitChoice[] = ['HOME', 'AWAY', 'THIRD'];

const MiniKitSvg: React.FC<{ kit: KitColors; club: ClubData }> = ({ kit, club }) => {
  const { spec } = kit;
  const clipId = `kit-clip-${club.id}-${kit.label.replace(/\W+/g, '')}`;
  const sleeveFill = spec.sleeveColor ?? spec.shirtPrimary;

  return (
    <svg viewBox="0 0 120 132" className="w-24 h-28 mx-auto drop-shadow-md">
      <defs>
        <clipPath id={clipId}>
          <path d="M36 12 L48 8 L72 8 L84 12 L84 86 L36 86 Z" />
        </clipPath>
      </defs>

      {/* Mangas */}
      <path
        d="M36 12 L14 30 L24 48 L36 40 Z"
        fill={sleeveFill}
        stroke={kit.trim}
        strokeWidth="2"
      />
      <path
        d="M84 12 L106 30 L96 48 L84 40 Z"
        fill={spec.pattern === 'HALVES' && !spec.sleeveColor ? spec.shirtSecondary : sleeveFill}
        stroke={kit.trim}
        strokeWidth="2"
      />

      {/* Tronco base */}
      <path
        d="M36 12 L48 8 L72 8 L84 12 L84 86 L36 86 Z"
        fill={spec.shirtPrimary}
      />

      {/* Estampa recortada dentro do tronco */}
      <g clipPath={`url(#${clipId})`}>
        {spec.pattern === 'SPFC_TRICOLOR_BAND' && (
          <>
            <rect x="34" y="34" width="52" height="7" fill={spec.shirtSecondary} />
            <rect x="34" y="41" width="52" height="4" fill="#F8FAFC" />
            <rect x="34" y="45" width="52" height="7" fill={spec.shirtTertiary || '#111827'} />
          </>
        )}
        {spec.pattern === 'CHEST_BAND' && (
          <rect x="34" y="34" width="52" height="16" fill={spec.shirtSecondary} />
        )}
        {spec.pattern === 'HORIZONTAL_HOOPS' &&
          [20, 42, 64].map((y) => (
            <rect key={y} x="34" y={y} width="52" height="11" fill={spec.shirtSecondary} />
          ))}
        {spec.pattern === 'VERTICAL_STRIPES' &&
          [41, 56, 71].map((x) => (
            <rect key={x} x={x} y="6" width="8" height="82" fill={spec.shirtSecondary} />
          ))}
        {spec.pattern === 'TRICOLOR_VERTICAL' && (
          <>
            <rect x="44" y="6" width="9" height="82" fill={spec.shirtSecondary} />
            <rect x="53" y="6" width="3" height="82" fill={spec.shirtTertiary || '#F8FAFC'} />
            <rect x="66" y="6" width="9" height="82" fill={spec.shirtSecondary} />
            <rect x="63" y="6" width="3" height="82" fill={spec.shirtTertiary || '#F8FAFC'} />
          </>
        )}
        {spec.pattern === 'DIAGONAL_SASH' && (
          <line x1="84" y1="10" x2="36" y2="84" stroke={spec.shirtSecondary} strokeWidth="13" />
        )}
        {spec.pattern === 'HALVES' && (
          <rect x="60" y="6" width="26" height="82" fill={spec.shirtSecondary} />
        )}
        {spec.pattern === 'CENTER_STRIPE' && (
          <rect x="53" y="6" width="14" height="82" fill={spec.shirtSecondary} />
        )}
      </g>

      {/* Contorno do tronco e gola */}
      <path
        d="M36 12 L48 8 L72 8 L84 12 L84 86 L36 86 Z"
        fill="none"
        stroke={kit.trim}
        strokeWidth="2.2"
      />
      <path d="M48 8 Q60 18 72 8" fill="none" stroke={kit.trim} strokeWidth="2.5" />

      {/* Calção */}
      <path
        d="M38 89 L82 89 L86 124 L63 124 L60 106 L57 124 L34 124 Z"
        fill={kit.shorts}
        stroke="#242730"
        strokeWidth="1.8"
      />
    </svg>
  );
};

export const MatchKitsAndInfoPanel: React.FC<MatchKitsAndInfoPanelProps> = ({
  homeClub,
  awayClub,
  isPlayerHome,
  homeRank,
  awayRank,
  homeKit,
  awayKit,
  onChangeHomeKit,
  onChangeAwayKit,
  userRole,
  mindset,
  onChangeMindset,
  isContinentalNight,
  accentColor,
  isNeutralVenue = false,
  neutralVenue,
  leg1Info,
}) => {
  const hk = resolveClubKitColors(homeClub, homeKit, isNeutralVenue);
  const ak = resolveClubKitColors(awayClub, awayKit, isNeutralVenue);

  const cycleKit = (curr: KitChoice, dir: -1 | 1) =>
    KIT_ORDER[(KIT_ORDER.indexOf(curr) + dir + KIT_ORDER.length) % KIT_ORDER.length];

  const leg1Diff = leg1Info ? leg1Info.myGoals - leg1Info.oppGoals : 0;
  const leg1Situation = !leg1Info
    ? ''
    : leg1Diff > 0
      ? `VANTAGEM (+${leg1Diff}) • EMPATE CLASSIFICA VOCÊ`
      : leg1Diff === 0
        ? 'TUDO IGUAL NA IDA • QUEM VENCER AVANÇA'
        : `PRECISA VENCER POR +${Math.abs(leg1Diff) + 1} (OU +${Math.abs(leg1Diff)} P/ PÊNALTIS)`;

  const leftSideTag = isNeutralVenue
    ? homeClub.id.startsWith('nt_')
      ? 'SELEÇÃO'
      : 'CAMPO NEUTRO'
    : 'CASA';
  const rightSideTag = isNeutralVenue
    ? awayClub.id.startsWith('nt_')
      ? 'SELEÇÃO'
      : 'CAMPO NEUTRO'
    : 'FORA';

  return (
    <div className="console-tile p-5 flex flex-col justify-between h-full min-h-0">
      {/* Confronto: Escudos e Classificação */}
      <div className="border-b border-[#242730] pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <ClubCrest clubId={homeClub.id} size="md" />
          <div className="min-w-0">
            <div className="text-[9px] uppercase tracking-widest text-[#9498A3]">
              {leftSideTag} {homeRank ? `• ${homeRank}º` : ''} {isPlayerHome ? '• VOCÊ' : ''}
            </div>
            <div className="font-condensed uppercase font-extrabold text-lg text-[#F5F5F7] truncate">
              {homeClub.name}
            </div>
          </div>
        </div>

        <span
          className="px-2 py-0.5 font-condensed font-extrabold text-sm shrink-0"
          style={{ backgroundColor: accentColor, color: '#0B0B0D' }}
        >
          VS
        </span>

        <div className="flex items-center gap-2.5 flex-row-reverse text-right min-w-0">
          <ClubCrest clubId={awayClub.id} size="md" />
          <div className="min-w-0">
            <div className="text-[9px] uppercase tracking-widest text-[#9498A3]">
              {rightSideTag} {awayRank ? `• ${awayRank}º` : ''} {!isPlayerHome ? '• VOCÊ' : ''}
            </div>
            <div className="font-condensed uppercase font-extrabold text-lg text-[#F5F5F7] truncate">
              {awayClub.name}
            </div>
          </div>
        </div>
      </div>

      {/* Se for JOGO DE VOLTA, destaca o Placar da Ida e o que precisa para passar! */}
      {leg1Info && (
        <div className="mt-2.5 bg-[#12151E] border border-[#C8A45D]/70 px-3 py-2 flex flex-col gap-0.5 text-center">
          <div className="font-condensed uppercase font-extrabold text-sm tracking-wider text-[#F5F5F7]">
            PLACAR DA IDA: <span className="text-[#C8A45D]">{leg1Info.myShort} {leg1Info.myGoals} : {leg1Info.oppGoals} {leg1Info.oppShort}</span>
          </div>
          <div className="text-[10px] uppercase tracking-wider text-[#9498A3] font-bold">
            {leg1Situation}
          </div>
        </div>
      )}

      {/* Seletor de Uniformes dos 2 Times Estilo FIFA (LT troca Esq / RT troca Dir!) */}
      <div className="my-auto py-2">
        <button
          type="button"
          data-pad-lt="true"
          data-nav-ignore="true"
          onClick={() => onChangeHomeKit(cycleKit(homeKit, 1))}
          className="hidden"
        />
        <button
          type="button"
          data-pad-rt="true"
          data-nav-ignore="true"
          onClick={() => onChangeAwayKit(cycleKit(awayKit, 1))}
          className="hidden"
        />
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#9498A3] mb-1 px-1">
          <GamepadBadge
            action="LT"
            label={isNeutralVenue ? `UNIF. ${homeClub.shortName}` : 'UNIF. CASA'}
          />
          <GamepadBadge
            action="RT"
            label={isNeutralVenue ? `UNIF. ${awayClub.shortName}` : 'UNIF. FORA'}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { club: homeClub, kit: hk, raw: homeKit, set: onChangeHomeKit },
            { club: awayClub, kit: ak, raw: awayKit, set: onChangeAwayKit },
          ].map(({ club, kit, raw, set }, idx) => (
            <div key={idx} className="bg-[#0E0F12] border border-[#242730] p-2.5 text-center">
              <MiniKitSvg kit={kit} club={club} />
              <div className="flex items-center justify-between mt-1 border-t border-[#1C1F26] pt-1.5">
                <button
                  type="button"
                  onClick={() => set(cycleKit(raw, -1))}
                  className="px-2 font-condensed font-bold text-base text-[#9498A3] hover:text-[#F5F5F7] cursor-pointer"
                >
                  ‹
                </button>
                <span className="font-condensed uppercase font-bold text-xs tracking-wider text-[#F5F5F7]">
                  {kit.label}
                </span>
                <button
                  type="button"
                  onClick={() => set(cycleKit(raw, 1))}
                  className="px-2 font-condensed font-bold text-base text-[#9498A3] hover:text-[#F5F5F7] cursor-pointer"
                >
                  ›
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ficha de Informações da Partida + Postura */}
      <div className="border-t border-[#242730] pt-3 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-[11px] uppercase">
          <div className="bg-[#0E0F12] border border-[#242730] px-2.5 py-1.5">
            <span className="text-[9px] text-[#565A65] block">PALCO DO JOGO</span>
            <span className="font-condensed font-bold text-sm text-[#F5F5F7] truncate block">
              {neutralVenue
                ? `${neutralVenue.stadiumName} — ${neutralVenue.city}`
                : (homeClub.stadiumName ?? homeClub.name)}
            </span>
          </div>
          <div className="bg-[#0E0F12] border border-[#242730] px-2.5 py-1.5">
            <span className="text-[9px] text-[#565A65] block">
              {neutralVenue
                ? 'PAÍS-SEDE • CAMPO NEUTRO'
                : isNeutralVenue
                  ? 'MANDO DE CAMPO'
                  : 'CLIMA & HORÁRIO'}
            </span>
            <span className="font-condensed font-bold text-sm text-[#F5F5F7] truncate block">
              {neutralVenue
                ? `${neutralVenue.countryName.toUpperCase()} • SEM MANDO`
                : isNeutralVenue
                  ? 'SEDE NEUTRA • SEM VANTAGEM'
                  : isContinentalNight
                    ? '21:30 • NOITE LIMPA'
                    : '16:00 • GRAMADO BOM'}
            </span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9498A3] mb-1">
            <span>SUA POSTURA ({formatSquadRole(userRole)})</span>
            <span className="text-[#C8A45D] font-condensed font-bold">D-PAD ◄ ►</span>
          </div>
          <ConsoleStepper
            compact
            value={mindset}
            onChange={onChangeMindset}
            options={[
              { value: 'EQUILIBRADO', label: 'POSTURA EQUILIBRADA' },
              { value: 'AGRESSIVO_GOL', label: 'BUSCAR O GOL / DECIDIR' },
              { value: 'COLETIVO_SEGURO', label: 'APOIO COLETIVO SEGURO' },
            ]}
          />
        </div>
      </div>
    </div>
  );
};

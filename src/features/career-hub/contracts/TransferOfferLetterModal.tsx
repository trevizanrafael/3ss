import React, { useEffect } from 'react';
import { AGENTS_CATALOG } from '../../../data/agents/catalog';
import { getClubById } from '../../../data/clubs';
import { COUNTRIES } from '../../../data/countries/countries';
import { LEAGUES } from '../../../data/leagues/leagues';
import { getOfferDaysRemaining } from '../../../domains/contracts/fifa18TransferSystem';
import { isTransferWindowOpen } from '../../../domains/contracts/transferWindowAndValue';
import { playBackSfx, playConfirmSfx, playStepTickSfx } from '../../../shared/audio/uiSoundEngine';
import { GamepadBadge } from '../../../shared/gamepad/GamepadBadge';
import { ClubCrest } from '../../../shared/ui/ClubCrest';
import { CountryFlag } from '../../../shared/ui/CountryFlag';
import {
  formatCompactMoney,
  formatMoney,
  formatSquadRole,
} from '../../../shared/utils/formatters';
import { useCareerStore } from '../../../state/useCareerStore';
import { useNavigationStore } from '../../../state/useNavigationStore';

export const TransferOfferLetterModal: React.FC = () => {
  const { activeOfferLetterId, setActiveOfferLetterId } = useNavigationStore();
  const {
    player,
    contract,
    calendar,
    agentId,
    marketOffers,
    acceptMarketProposal,
    rejectMarketProposal,
    stallMarketProposal,
  } = useCareerStore();

  const offer = activeOfferLetterId
    ? marketOffers.find((o) => o.id === activeOfferLetterId)
    : undefined;

  useEffect(() => {
    if (!offer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        playBackSfx();
        setActiveOfferLetterId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [offer, setActiveOfferLetterId]);

  if (!offer || !player || !contract) return null;

  const buyingClub = getClubById(offer.clubId);
  const currentClub = getClubById(contract.clubId);
  const leagueCfg = LEAGUES[buyingClub.leagueId];
  const countryMeta = COUNTRIES[buyingClub.country] ?? COUNTRIES.BRA;
  const agent = AGENTS_CATALOG.find((a) => a.id === agentId) ?? AGENTS_CATALOG[0];

  const daysLeft = getOfferDaysRemaining(offer, calendar);
  const isStalled = offer.responseStatus === 'STALLED';
  const isExternal = offer.offerType === 'TRANSFER' || offer.offerType === 'LOAN';
  const canApprove = !isExternal || isTransferWindowOpen(calendar.week);

  const salaryDeltaPct =
    contract.monthlySalary > 0
      ? Math.round(((offer.monthlySalary - contract.monthlySalary) / contract.monthlySalary) * 100)
      : 0;

  const docTypeLabel =
    offer.offerType === 'RENEWAL'
      ? 'PROPOSTA OFICIAL DE RENOVAÇÃO CONTRATUAL'
      : offer.offerType === 'LOAN'
        ? 'PROPOSTA OFICIAL DE EMPRÉSTIMO (1 TEMPORADA)'
        : 'PROPOSTA OFICIAL DE TRANSFERÊNCIA DEFINITIVA';

  const handleApprove = () => {
    if (!canApprove) return;
    playConfirmSfx();
    acceptMarketProposal(offer);
    setActiveOfferLetterId(null);
  };

  const handleStall = () => {
    playStepTickSfx();
    stallMarketProposal(offer.id);
    setActiveOfferLetterId(null);
  };

  const handleReject = () => {
    playBackSfx();
    rejectMarketProposal(offer.id);
    setActiveOfferLetterId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050608]/88 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
      onClick={() => {
        playBackSfx();
        setActiveOfferLetterId(null);
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ borderTopColor: buyingClub.primaryColor }}
        className="w-full max-w-3xl bg-[#0F1117] border border-[#282C37] border-t-[4px] shadow-[0_24px_90px_rgba(0,0,0,0.95)] relative overflow-hidden flex flex-col"
      >
        {/* Marca d'água sutil do escudo no canto da carta */}
        <div className="pointer-events-none absolute -right-10 -bottom-10 opacity-[0.05] scale-[2.6]">
          <ClubCrest clubId={buyingClub.id} size="lg" />
        </div>

        {/* Cabeçalho Timbrado Oficial do Clube */}
        <div className="px-6 md:px-8 pt-6 pb-5 bg-[#13161F] border-b border-[#242730] flex items-start justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4 min-w-0">
            <div className="p-2 bg-[#0A0C10] border border-[#242730] shrink-0">
              <ClubCrest clubId={buyingClub.id} size="lg" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-condensed uppercase font-extrabold tracking-[0.22em] text-[#C8A45D]">
                  {docTypeLabel}
                </span>
                <span
                  className={`px-2 py-0.5 font-condensed uppercase font-extrabold text-[10px] tracking-widest ${
                    isStalled
                      ? 'bg-[#C8A45D]/20 border border-[#C8A45D] text-[#C8A45D]'
                      : 'bg-[#38BDF8]/20 border border-[#38BDF8] text-[#38BDF8]'
                  }`}
                >
                  {isStalled ? `EM ANÁLISE • ${daysLeft}D RESTANTES` : 'NOVA CARTA OFICIAL'}
                </span>
              </div>

              <h2 className="font-condensed uppercase font-extrabold text-3xl md:text-4xl text-[#F5F5F7] leading-none mt-1.5 truncate">
                {buyingClub.name}
              </h2>

              <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-wider text-[#9498A3] mt-1.5">
                <span className="inline-flex items-center gap-1.5 text-[#D4D7E0] font-semibold">
                  <CountryFlag code={countryMeta.code} size="xs" />
                  {leagueCfg?.name ?? buyingClub.leagueId}
                </span>
                <span>•</span>
                <span>
                  ELENCO <strong className="text-[#F5F5F7]">{buyingClub.squadAvgOvr} OVR</strong> (SEU OVR:{' '}
                  <strong className="text-[#C8A45D]">{player.overall}</strong>)
                </span>
                <span>•</span>
                <span className="truncate">{buyingClub.stadiumName}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            data-pad-back="true"
            data-nav-ignore="true"
            onClick={() => {
              playBackSfx();
              setActiveOfferLetterId(null);
            }}
            className="px-3 py-1.5 bg-[#181B24] hover:bg-[#232836] border border-[#2C3140] inline-flex items-center gap-1.5 font-condensed uppercase font-bold text-xs tracking-wider text-[#9498A3] hover:text-[#F5F5F7] cursor-pointer shrink-0"
          >
            <GamepadBadge action="BACK" />
            <span>FECHAR</span>
          </button>
        </div>

        {/* Corpo Formal da Carta (Estilo FIFA 18) */}
        <div className="px-6 md:px-8 py-6 space-y-5 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-widest text-[#9498A3] border-b border-[#1E212B] pb-3">
            <div>
              PARA: <strong className="text-[#F5F5F7]">{player.fullName}</strong> & REPRESENTANTE (
              <strong className="text-[#D4D7E0]">{agent.name}</strong>)
            </div>
            <div>
              TEMPORADA {calendar.season} • SEMANA {calendar.week}
            </div>
          </div>

          <p className="text-sm text-[#D4D7E0] leading-relaxed">
            {offer.offerType === 'TRANSFER' ? (
              <>
                Prezado <strong className="text-[#F5F5F7]">{player.fullName}</strong>, comunicamos que a
                diretoria do <strong className="text-[#F5F5F7]">{buyingClub.name}</strong> chegou a um
                acordo oficial de transferência junto ao{' '}
                <strong className="text-[#F5F5F7]">{currentClub.name}</strong> pelo valor fixado de{' '}
                <strong className="text-[#38BDF8]">
                  {formatCompactMoney(offer.transferFee ?? 0)}
                </strong>
                . Acompanhamos de perto o seu futebol e queremos contar com você como{' '}
                <strong className="text-[#C8A45D]">{formatSquadRole(offer.role)}</strong> sob os
                termos contratuais abaixo:
              </>
            ) : offer.offerType === 'LOAN' ? (
              <>
                Prezado <strong className="text-[#F5F5F7]">{player.fullName}</strong>, o{' '}
                <strong className="text-[#F5F5F7]">{buyingClub.name}</strong> formalizou acordo junto
                ao <strong className="text-[#F5F5F7]">{currentClub.name}</strong> para sua cessão por{' '}
                <strong className="text-[#D9822B]">Empréstimo de 1 Temporada</strong>. Garantimos
                espaço imediato em nossa equipe principal com estatuto de{' '}
                <strong className="text-[#C8A45D]">{formatSquadRole(offer.role)}</strong>:
              </>
            ) : (
              <>
                Prezado <strong className="text-[#F5F5F7]">{player.fullName}</strong>, a diretoria do{' '}
                <strong className="text-[#F5F5F7]">{currentClub.name}</strong> deseja valorizar seu
                desempenho e estender oficialmente seu vínculo por mais{' '}
                <strong className="text-[#C8A45D]">{offer.years} temporadas</strong> nos termos
                abaixo:
              </>
            )}
          </p>

          {/* Quadro Oficial de Valores & Termos */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0A0C10] border border-[#242730] p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-[#9498A3] block">
                VALOR DA TRANSFERÊNCIA
              </span>
              <span className="font-condensed font-extrabold text-2xl text-[#38BDF8] mt-1 block tabular-nums">
                {offer.offerType === 'TRANSFER'
                  ? formatCompactMoney(offer.transferFee ?? 0)
                  : offer.offerType === 'LOAN'
                    ? 'SEM CUSTOS'
                    : 'RENOVAÇÃO'}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#6E7380] mt-0.5 block truncate">
                {offer.offerType === 'TRANSFER'
                  ? `Acordado c/ ${currentClub.shortName}`
                  : offer.offerType === 'LOAN'
                    ? 'Cessão 1 Temporada'
                    : 'Vínculo direto'}
              </span>
            </div>

            <div className="bg-[#0A0C10] border border-[#242730] p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-[#9498A3] block">
                SALÁRIO MENSAL
              </span>
              <span className="font-condensed font-extrabold text-2xl text-[#2DBE60] mt-1 block tabular-nums">
                {formatMoney(offer.monthlySalary)}
              </span>
              <span
                className={`text-[10px] uppercase tracking-wider font-bold mt-0.5 block ${
                  salaryDeltaPct > 0
                    ? 'text-[#2DBE60]'
                    : salaryDeltaPct < 0
                      ? 'text-[#D9822B]'
                      : 'text-[#9498A3]'
                }`}
              >
                {salaryDeltaPct > 0
                  ? `+${salaryDeltaPct}% vs salário atual`
                  : salaryDeltaPct < 0
                    ? `${salaryDeltaPct}% vs salário atual`
                    : 'Mesmo patamar atual'}
              </span>
            </div>

            <div className="bg-[#0A0C10] border border-[#242730] p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-[#9498A3] block">
                PAPEL & TEMPO DE CONTRATO
              </span>
              <span className="font-condensed uppercase font-extrabold text-xl text-[#F5F5F7] mt-1 block truncate">
                {formatSquadRole(offer.role)}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#C8A45D] mt-0.5 block font-bold">
                DURAÇÃO: {offer.years} {offer.years === 1 ? 'TEMPORADA' : 'TEMPORADAS'}
              </span>
            </div>

            <div className="bg-[#0A0C10] border border-[#242730] p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-[#9498A3] block">
                LUVAS & BÔNUS POR GOL
              </span>
              <span className="font-condensed font-extrabold text-2xl text-[#C8A45D] mt-1 block tabular-nums">
                +{formatCompactMoney(offer.signingBonus ?? 0)}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#9498A3] mt-0.5 block">
                Bônus Gol/Assist: {formatMoney(offer.goalBonus)}
              </span>
            </div>
          </div>

          {/* Barra de Prazo de Resposta Estilo FIFA 18 (Explicando o "Pensar / Adiar") */}
          <div className="px-4 py-2.5 bg-[#131722] border-l-[3px] border-l-[#C8A45D] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#D4D7E0]">
              {isStalled
                ? 'Proposta adiada para análise: decida antes do prazo expirar ou o clube retirará a oferta.'
                : 'Escolha "Pensar" para ganhar alguns dias e aguardar possíveis propostas de outros clubes do seu nível.'}
            </span>
            <span
              className={`font-condensed uppercase font-extrabold tracking-wider ${
                daysLeft <= 3 ? 'text-[#EF4444]' : 'text-[#C8A45D]'
              }`}
            >
              ⏳ EXPIRA EM {daysLeft} {daysLeft === 1 ? 'DIA' : 'DIAS'}
            </span>
          </div>
        </div>

        {/* Rodapé com as 3 Ações Clássicas do FIFA 18: Aprovar, Pensar (Adiar) ou Rejeitar */}
        <div className="px-6 md:px-8 py-4 bg-[#0B0D12] border-t border-[#242730] grid sm:grid-cols-3 gap-3 relative z-10">
          <button
            type="button"
            data-focusable="true"
            data-autofocus="true"
            data-focus-label="APROVAR E ASSINAR CONTRATO"
            disabled={!canApprove}
            onClick={handleApprove}
            className="py-3 px-4 bg-[#2DBE60] hover:bg-[#34D16B] disabled:opacity-40 text-[#07120A] font-condensed uppercase font-extrabold text-base tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <GamepadBadge action="CONFIRM" darkText />
            <span>APROVAR PROPOSTA</span>
          </button>

          <button
            type="button"
            data-focusable="true"
            data-pad-x="true"
            data-focus-label="ADIAR DECISÃO E PENSAR"
            onClick={handleStall}
            className="py-3 px-4 bg-[#181C26] hover:bg-[#222836] border border-[#C8A45D] text-[#C8A45D] font-condensed uppercase font-extrabold text-base tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <GamepadBadge action="ALT_X" />
            <span>PENSAR (ADIAR)</span>
          </button>

          <button
            type="button"
            data-focusable="true"
            data-pad-y="true"
            data-focus-label="REJEITAR PROPOSTA"
            onClick={handleReject}
            className="py-3 px-4 bg-[#191115] hover:bg-[#28161D] border border-[#C94040] text-[#F87171] font-condensed uppercase font-extrabold text-base tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <GamepadBadge action="ALT_Y" />
            <span>REJEITAR PROPOSTA</span>
          </button>
        </div>
      </div>
    </div>
  );
};

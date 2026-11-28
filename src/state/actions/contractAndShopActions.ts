import { getClubById } from '../../data/clubs';
import { INITIAL_PERIOD_STATS } from '../../domains/awards/awardTypes';
import {
  createSeasonContractGoal,
  TransferMarketOffer,
} from '../../domains/contracts/contractEngine';
import {
  fromAbsoluteSeasonDay,
  getOfferDaysRemaining,
  getWindowEndAbsDay,
  toAbsoluteSeasonDay,
} from '../../domains/contracts/fifa18TransferSystem';
import { isTransferWindowOpen } from '../../domains/contracts/transferWindowAndValue';
import {
  createInitialWorldSeason,
  findClubLeagueIdInWorld,
} from '../../domains/season/worldSeasonEngine';
import { YouthAcademyOffer } from '../../domains/tryout/generateYouthOffers';
import { YouthTransitionProposal } from '../../domains/youth-academy/youthModel';
import { formatCompactMoney, formatMoney } from '../../shared/utils/formatters';
import { CareerState } from '../careerTypes';
import { makeEvent } from '../helpers/feedHelper';

export function buildSignYouthPatch(state: CareerState, offer: YouthAcademyOffer): Partial<CareerState> {
  if (!state.player) return {};
  const club = getClubById(offer.clubId);
  const goalBonus = Math.round(offer.monthlyAllowance * 0.22);
  return {
    hasActiveSave: true,
    calendar: { season: 2026, week: 1, day: 1 },
    bankBalance: 5000,
    agentId: 'agent_family',
    ownedEquipmentIds: [],
    trainedToday: false,
    contract: {
      clubId: offer.clubId,
      stage: 'PRO',
      role: offer.role,
      monthlySalary: offer.monthlyAllowance,
      seasonsRemaining: 3,
      goalBonusPerContribution: goalBonus,
      seasonGoal: createSeasonContractGoal(state.player, 'PRO', offer.monthlyAllowance, offer.role),
      transferStatus: 'UNLISTED',
      lastManagerNoticeWeek: 0,
      windowKey: '2026_SUMMER_START',
      windowOffersCount: 0,
      windowOfferedClubIds: [],
      nextOfferReadyAbsDay: 18, // Só após estrear nas primeiras semanas
      renewalOfferedInWindow: false,
    },
    youthState: null,
    transitionProposals: [],
    marketOffers: [],
    worldSeason: createInitialWorldSeason(2026),
    periodStats: { ...INITIAL_PERIOD_STATS },
    currentSeasonStints: [
      {
        clubId: offer.clubId,
        leagueId: club.leagueId,
        stage: 'PRO',
        matches: 0,
        goals: 0,
        assists: 0,
        threeStarMatches: 0,
      },
    ],
    careerSeasonLogs: [],
    userCompStats: {},
    trophyCabinet: [],
    awardPrestigeBoost: 0,
    latestGalaReport: null,
    galaModalOpen: false,
    lastMatchResult: null,
    feed: [
      {
        ...makeEvent(
          1,
          `Contrato Profissional Assinado com ${club.name}!`,
          `Apresentado ao elenco principal como ${offer.role} com salário de ${formatMoney(offer.monthlyAllowance)}/mês.`,
          'CONTRACT',
        ),
        day: 1,
        clubId: club.id,
      },
    ],
  };
}

export function buildYouthTransitionPatch(
  state: CareerState,
  proposal: YouthTransitionProposal,
): Partial<CareerState> {
  if (!state.player) return {};
  const targetClub = getClubById(proposal.targetClubId);
  const stage: 'LOAN' | 'PRO' = proposal.type === 'LOAN_STARTER' ? 'LOAN' : 'PRO';
  const targetLg = findClubLeagueIdInWorld(state.worldSeason, proposal.targetClubId);
  const hasStint = state.currentSeasonStints.some(
    (s) => s.clubId === proposal.targetClubId && s.stage === stage,
  );
  const nextStints = hasStint
    ? state.currentSeasonStints
    : [
        ...state.currentSeasonStints.filter((s) => s.matches > 0),
        {
          clubId: proposal.targetClubId,
          leagueId: targetLg,
          stage,
          matches: 0,
          goals: 0,
          assists: 0,
          threeStarMatches: 0,
        },
      ];

  return {
    contract: {
      clubId: proposal.targetClubId,
      parentClubId: proposal.parentClubId,
      stage,
      role: proposal.offeredRole,
      monthlySalary: proposal.monthlySalary,
      seasonsRemaining: proposal.contractYears,
      goalBonusPerContribution: proposal.goalBonus,
      seasonGoal: createSeasonContractGoal(
        state.player,
        stage,
        proposal.monthlySalary,
        proposal.offeredRole,
      ),
      transferStatus: 'UNLISTED',
    },
    currentSeasonStints: nextStints,
    youthState: null,
    transitionProposals: [],
    feed: [
      {
        ...makeEvent(
          state.calendar.week,
          stage === 'LOAN'
            ? `Emprestado ao ${targetClub.name} como Titular!`
            : `Promovido ao Profissional do ${targetClub.name}!`,
          `Novo salário: ${formatMoney(proposal.monthlySalary)}/mês.`,
          'CONTRACT',
        ),
        day: state.calendar.day,
        clubId: targetClub.id,
      },
      ...state.feed,
    ],
  };
}

/**
 * APROVAR PROPOSTA (Accept Offer — Estilo FIFA 18)
 */
export function buildMarketSignPatch(
  state: CareerState,
  offer: TransferMarketOffer,
): Partial<CareerState> {
  if (!state.player || !state.contract) return {};

  if (
    (offer.offerType === 'TRANSFER' || offer.offerType === 'LOAN') &&
    !isTransferWindowOpen(state.calendar.week)
  ) {
    return {
      feed: [
        {
          ...makeEvent(
            state.calendar.week,
            'Janela de Transferências Fechada',
            'Transferências e empréstimos só podem ser concluídos durante períodos de janela aberta.',
            'CONTRACT',
          ),
          day: state.calendar.day,
        },
        ...state.feed,
      ],
    };
  }

  const club = getClubById(offer.clubId);
  const signingBonus = offer.signingBonus ?? 0;

  // 1. RENOVAÇÃO DE VÍNCULO COM O CLUBE ATUAL
  if (offer.offerType === 'RENEWAL') {
    const prevGoal = state.contract.seasonGoal;
    const updatedFeed = state.feed.map((ev) =>
      ev.offerId === offer.id ? { ...ev, offerOutcome: 'ACCEPTED' as const } : ev,
    );

    return {
      bankBalance: state.bankBalance + signingBonus,
      contract: {
        ...state.contract,
        role: offer.role,
        monthlySalary: offer.monthlySalary,
        seasonsRemaining: offer.years,
        goalBonusPerContribution: offer.goalBonus,
        transferStatus: 'UNLISTED',
        renewalOfferedInWindow: true,
        seasonGoal: {
          ...prevGoal,
          rewardAmount: Math.max(prevGoal.rewardAmount, offer.monthlySalary * 3),
        },
      },
      marketOffers: state.marketOffers.filter((o) => o.id !== offer.id),
      feed: [
        {
          ...makeEvent(
            state.calendar.week,
            `✓ Contrato Renovado com o ${club.name}!`,
            `Novo salário: ${formatMoney(offer.monthlySalary)}/mês por ${offer.years} anos${
              signingBonus > 0 ? ` • Luvas de ${formatMoney(signingBonus)} creditadas!` : '.'
            }`,
            'CONTRACT',
          ),
          day: state.calendar.day,
          clubId: club.id,
        },
        ...updatedFeed,
      ],
    };
  }

  // 2. TRANSFERÊNCIA DEFINITIVA OU EMPRÉSTIMO DE 1 TEMPORADA NA JANELA ABERTA
  const nextStage: 'PRO' | 'LOAN' = offer.offerType === 'LOAN' ? 'LOAN' : 'PRO';
  const targetLg = findClubLeagueIdInWorld(state.worldSeason, offer.clubId);
  const hasStint = state.currentSeasonStints.some(
    (s) => s.clubId === offer.clubId && s.stage === nextStage,
  );
  const nextStints = hasStint
    ? state.currentSeasonStints
    : [
        ...state.currentSeasonStints.filter((s) => s.matches > 0),
        {
          clubId: offer.clubId,
          leagueId: targetLg,
          stage: nextStage,
          matches: 0,
          goals: 0,
          assists: 0,
          threeStarMatches: 0,
        },
      ];

  const parentOriginId =
    offer.offerType === 'LOAN'
      ? state.contract.parentClubId ?? state.contract.clubId
      : undefined;

  const otherOpenIds = new Set(
    state.marketOffers.filter((o) => o.id !== offer.id).map((o) => o.id),
  );
  const updatedFeed = state.feed.map((ev) => {
    if (ev.offerId === offer.id) return { ...ev, offerOutcome: 'ACCEPTED' as const };
    if (ev.offerId && otherOpenIds.has(ev.offerId)) return { ...ev, offerOutcome: 'EXPIRED' as const };
    return ev;
  });

  const feeText =
    offer.offerType === 'TRANSFER' && offer.transferFee
      ? `Transferência fechada por ${formatCompactMoney(offer.transferFee)} • `
      : '';

  return {
    bankBalance: state.bankBalance + signingBonus,
    contract: {
      clubId: offer.clubId,
      parentClubId: parentOriginId,
      stage: nextStage,
      role: offer.role,
      monthlySalary: offer.monthlySalary,
      seasonsRemaining: offer.years,
      goalBonusPerContribution: offer.goalBonus,
      seasonGoal: createSeasonContractGoal(state.player, nextStage, offer.monthlySalary, offer.role),
      transferStatus: 'UNLISTED',
      lastManagerNoticeWeek: state.calendar.week,
      windowKey: state.contract.windowKey,
      // Após se transferir na janela, não recebe novas propostas no mesmo período
      windowOffersCount: 99,
      windowOfferedClubIds: [offer.clubId],
      renewalOfferedInWindow: true,
    },
    currentSeasonStints: nextStints,
    marketOffers: [],
    feed: [
      {
        ...makeEvent(
          state.calendar.week,
          offer.offerType === 'LOAN'
            ? `✓ Empréstimo Assinado: Novo Titular do ${club.name}!`
            : `✓ Transferência Concluída: Novo Reforço do ${club.name}!`,
          `${feeText}Salário: ${formatMoney(offer.monthlySalary)}/mês${
            signingBonus > 0 ? ` • Luvas: ${formatMoney(signingBonus)}` : ''
          }.`,
          'CONTRACT',
        ),
        day: state.calendar.day,
        clubId: club.id,
      },
      ...updatedFeed,
    ],
  };
}

/**
 * REJEITAR PROPOSTA (Reject Offer — Estilo FIFA 18)
 */
export function buildRejectMarketProposalPatch(
  state: CareerState,
  offerId: string,
): { patch: Partial<CareerState>; ok: boolean; message: string } {
  const target = state.marketOffers.find((o) => o.id === offerId);
  if (!target) {
    return { patch: {}, ok: false, message: 'Proposta já encerrada.' };
  }
  const club = getClubById(target.clubId);
  const updatedFeed = state.feed.map((ev) =>
    ev.offerId === offerId ? { ...ev, offerOutcome: 'REJECTED' as const } : ev,
  );

  return {
    ok: true,
    message: `Proposta do ${club.name} recusada oficialmente.`,
    patch: {
      marketOffers: state.marketOffers.filter((o) => o.id !== offerId),
      feed: [
        {
          ...makeEvent(
            state.calendar.week,
            `✕ Proposta Recusada: ${club.name}`,
            `Você agradeceu o interesse da diretoria do ${club.shortName} e encerrou as conversas.`,
            'CONTRACT',
          ),
          day: state.calendar.day,
          clubId: club.id,
        },
        ...updatedFeed,
      ],
    },
  };
}

/**
 * PENSAR / ADIAR RESPOSTA (Stall Offer — Estilo FIFA 18)
 * Mantém a carta ativa na Caixa de Entrada e dá ~9–10 dias de fôlego (limitado ao fim da janela)
 * para você avançar o calendário e ver se chega outra proposta do seu nível!
 */
export function buildStallMarketProposalPatch(
  state: CareerState,
  offerId: string,
): { patch: Partial<CareerState>; ok: boolean; message: string } {
  const target = state.marketOffers.find((o) => o.id === offerId);
  if (!target) {
    return { patch: {}, ok: false, message: 'Proposta não encontrada.' };
  }

  const club = getClubById(target.clubId);
  const nowAbs = toAbsoluteSeasonDay(state.calendar.week, state.calendar.day);
  const winEndAbs = getWindowEndAbsDay(state.calendar.week);
  const prevStalls = target.stalledCount ?? 0;

  let nextExpWeek = target.expiresWeek ?? state.calendar.week + 1;
  let nextExpDay = target.expiresDay ?? 7;

  // Na 1ª vez que pede tempo para pensar, garante fôlego de até 10 dias (ou até o fechamento da janela)
  if (prevStalls === 0) {
    const currExpAbs = toAbsoluteSeasonDay(nextExpWeek, nextExpDay);
    const boostedAbs = Math.min(winEndAbs, Math.max(currExpAbs, nowAbs + 10));
    const reb = fromAbsoluteSeasonDay(boostedAbs);
    nextExpWeek = reb.week;
    nextExpDay = reb.day;
  }

  const updatedOffer: TransferMarketOffer = {
    ...target,
    responseStatus: 'STALLED',
    stalledCount: prevStalls + 1,
    expiresWeek: nextExpWeek,
    expiresDay: nextExpDay,
  };

  const daysLeft = getOfferDaysRemaining(updatedOffer, state.calendar);
  const updatedFeed = state.feed.map((ev) =>
    ev.offerId === offerId ? { ...ev, offerOutcome: 'STALLED' as const } : ev,
  );

  return {
    ok: true,
    message: `Você pediu tempo para pensar ao ${club.shortName} (${daysLeft} dia(s) restantes antes de retirarem a oferta).`,
    patch: {
      marketOffers: state.marketOffers.map((o) => (o.id === offerId ? updatedOffer : o)),
      feed: updatedFeed,
    },
  };
}

/**
 * Ações estilo FIFA 18: Pedir Transferência ou Pedir Empréstimo ao Treinador do Clube!
 */
export function buildManagerTransferRequestPatch(
  state: CareerState,
  kind: 'TRANSFER' | 'LOAN',
): { patch: Partial<CareerState>; ok: boolean; message: string } {
  const { player, contract, calendar, feed } = state;
  if (!player || !contract) {
    return { patch: {}, ok: false, message: 'Sem contrato ativo.' };
  }

  const club = getClubById(contract.clubId);

  if (contract.stage === 'LOAN') {
    return {
      patch: {},
      ok: false,
      message: 'Você já está atuando por empréstimo nesta temporada.',
    };
  }

  if (kind === 'LOAN' && (contract.role === 'ESTRELA' || player.overall >= club.squadAvgOvr + 4)) {
    const msg = `Treinador do ${club.shortName} negou: você é peça importante demais para sair por empréstimo.`;
    return {
      ok: false,
      message: msg,
      patch: {
        feed: [
          {
            ...makeEvent(
              calendar.week,
              `📩 Treinador do ${club.shortName}: Pedido de Empréstimo Negado`,
              'Você é peça fundamental do elenco principal; não vamos liberá-lo por empréstimo.',
              'CONTRACT',
            ),
            day: calendar.day,
            clubId: club.id,
          },
          ...feed,
        ],
      },
    };
  }

  const nextStatus = kind === 'LOAN' ? 'LOAN_LISTED' : 'TRANSFER_LISTED';
  const windowOpen = isTransferWindowOpen(calendar.week);
  const nowAbs = toAbsoluteSeasonDay(calendar.week, calendar.day);

  // Em vez de despejar várias ofertas instantâneas, agenda o 1º e-mail oficial para os próximos 1–2 dias!
  const nextContract = {
    ...contract,
    transferStatus: nextStatus as 'LOAN_LISTED' | 'TRANSFER_LISTED',
    nextOfferReadyAbsDay: windowOpen ? nowAbs + 1 : contract.nextOfferReadyAbsDay,
  };

  const statusText = kind === 'LOAN' ? 'Lista de Empréstimos' : 'Lista de Transferências';
  const replyDetail = windowOpen
    ? `Você foi colocado na ${statusText}. Avance os dias para receber e-mails de clubes do seu nível na Caixa de Entrada!`
    : `Você foi incluído na ${statusText}. Os e-mails com propostas chegarão quando a Janela de Transferências abrir!`;

  return {
    ok: true,
    message: windowOpen
      ? `Na ${statusText}! Avance o calendário para receber e-mails de clubes interessados.`
      : `Na ${statusText}! Aguarde a abertura da próxima janela (barra azul no calendário).`,
    patch: {
      contract: nextContract,
      feed: [
        {
          ...makeEvent(
            calendar.week,
            `📩 Treinador do ${club.shortName}: ${statusText} Aprovada`,
            replyDetail,
            'CONTRACT',
          ),
          day: calendar.day,
          clubId: club.id,
        },
        ...feed,
      ],
    },
  };
}

export function buildWithdrawTransferRequestPatch(state: CareerState): {
  patch: Partial<CareerState>;
  ok: boolean;
  message: string;
} {
  if (!state.contract) return { patch: {}, ok: false, message: 'Sem contrato ativo.' };
  const club = getClubById(state.contract.clubId);
  const externalIds = new Set(
    state.marketOffers.filter((o) => o.offerType !== 'RENEWAL').map((o) => o.id),
  );
  const updatedFeed = state.feed.map((ev) =>
    ev.offerId && externalIds.has(ev.offerId) ? { ...ev, offerOutcome: 'REJECTED' as const } : ev,
  );

  return {
    ok: true,
    message: 'Seu nome foi retirado da lista de transferências/empréstimos.',
    patch: {
      contract: {
        ...state.contract,
        transferStatus: 'UNLISTED',
      },
      marketOffers: state.marketOffers.filter((o) => o.offerType === 'RENEWAL'),
      feed: [
        {
          ...makeEvent(
            state.calendar.week,
            `📩 Treinador do ${club.shortName}: Permanência Confirmada`,
            'Ficamos felizes que você decidiu focar no clube e retirar seu pedido de saída.',
            'CONTRACT',
          ),
          day: state.calendar.day,
          clubId: club.id,
        },
        ...updatedFeed,
      ],
    },
  };
}

import { AGENTS_CATALOG } from '../../data/agents/catalog';
import { ALL_CLUBS, getClubById } from '../../data/clubs';
import { ClubData } from '../../data/clubs/types';
import { LeagueId, LEAGUES } from '../../data/leagues/leagues';
import { CalendarDate, SquadRole } from '../../shared/types/common';
import { formatCompactMoney, formatMoney, formatSquadRole } from '../../shared/utils/formatters';
import { clamp, shuffleArray } from '../../shared/utils/math';
import type { FeedEvent } from '../../state/careerTypes';
import { CareerPlayer } from '../player/playerTypes';
import { TOTAL_SEASON_WEEKS } from '../season/worldSeasonEngine';
import {
  ActiveContract,
  computeFairMonthlySalary,
  TransferMarketOffer,
} from './contractEngine';
import {
  computePlayerMarketValue,
  evaluateManagerMetaStanding,
  getTransferWindowStatus,
  isTransferWindowOpen,
  TransferListStatus,
} from './transferWindowAndValue';

export function toAbsoluteSeasonDay(week: number, day: number): number {
  return (week - 1) * 7 + day;
}

export function fromAbsoluteSeasonDay(absDay: number): { week: number; day: number } {
  const clamped = clamp(absDay, 1, TOTAL_SEASON_WEEKS * 7);
  const week = Math.floor((clamped - 1) / 7) + 1;
  const day = ((clamped - 1) % 7) + 1;
  return { week, day };
}

export function getWindowEndAbsDay(week: number): number {
  if (week >= 1 && week <= 8) return toAbsoluteSeasonDay(8, 7);
  if (week >= 20 && week <= 23) return toAbsoluteSeasonDay(23, 7);
  if (week >= 39 && week <= TOTAL_SEASON_WEEKS) return toAbsoluteSeasonDay(TOTAL_SEASON_WEEKS, 7);
  return toAbsoluteSeasonDay(week, 7);
}

export function getOfferDaysRemaining(offer: TransferMarketOffer, calendar: CalendarDate): number {
  const nowAbs = toAbsoluteSeasonDay(calendar.week, calendar.day);
  const expWeek = offer.expiresWeek ?? Math.min(TOTAL_SEASON_WEEKS, calendar.week + 1);
  const expDay = offer.expiresDay ?? 7;
  const expAbs = toAbsoluteSeasonDay(expWeek, expDay);
  return Math.max(0, expAbs - nowAbs);
}

/**
 * Define o teto enxuto de propostas na janela inteira (estilo FIFA 18: 3 a 4 clubes no máximo!).
 */
function computeWindowMaxOffers(
  player: CareerPlayer,
  contract: ActiveContract,
  week: number,
  seasonMatchesPlayed: number,
): number {
  const status: TransferListStatus = contract.transferStatus ?? 'UNLISTED';
  const standing = evaluateManagerMetaStanding(contract, week);

  if (status === 'TRANSFER_LISTED' || status === 'LOAN_LISTED') {
    return 4;
  }
  if (standing.tier === 'EXCEEDING') {
    return 4;
  }
  if (standing.tier === 'BELOW_META') {
    // Quando o técnico coloca para empréstimo ou você está mal, vêm 2–3 propostas de empréstimo
    return contract.stage === 'PRO' ? 3 : 0;
  }
  if (standing.tier === 'ON_TRACK') {
    // Na 1ª janela da carreira sem jogos disputados ainda, não chegam propostas antes de estrear
    if (week <= 8 && player.careerTotals.matches < 2 && seasonMatchesPlayed < 2) {
      return 0;
    }
    return contract.seasonsRemaining <= 1 ? 3 : 2;
  }
  return contract.seasonsRemaining <= 1 ? 2 : 1;
}

/**
 * Escolhe UM clube realista "da sua altura / do seu nível" para enviar e-mail individual hoje!
 */
function buildSingleFifa18Offer(params: {
  player: CareerPlayer;
  contract: ActiveContract;
  agentId: string;
  awardPrestigeBoost: number;
  seasonYear: number;
  week: number;
  day: number;
  activeLeagueId: LeagueId;
  excludedClubIds: Set<string>;
}): { offer: TransferMarketOffer; email: FeedEvent } | null {
  const {
    player,
    contract,
    agentId,
    awardPrestigeBoost,
    week,
    day,
    activeLeagueId,
    excludedClubIds,
  } = params;

  const agent = AGENTS_CATALOG.find((a) => a.id === agentId) ?? AGENTS_CATALOG[0];
  const currentClub = getClubById(contract.clubId);
  const standing = evaluateManagerMetaStanding(contract, week);
  const status: TransferListStatus = contract.transferStatus ?? 'UNLISTED';
  const exceeding = standing.tier === 'EXCEEDING';
  const belowMeta = standing.tier === 'BELOW_META';

  const nowAbs = toAbsoluteSeasonDay(week, day);
  const winEndAbs = getWindowEndAbsDay(week);
  // No FIFA 18, o clube espera cerca de 9 a 11 dias por uma resposta antes de desistir
  const expiryAbs = Math.min(winEndAbs, Math.max(nowAbs + 3, nowAbs + 10));
  const expiry = fromAbsoluteSeasonDay(expiryAbs);

  // 1. RENOVAÇÃO DO CLUBE ATUAL (uma vez na janela, caso esteja no último ano ou voando na meta)
  if (
    !contract.renewalOfferedInWindow &&
    contract.stage === 'PRO' &&
    status === 'UNLISTED' &&
    !belowMeta &&
    !excludedClubIds.has(currentClub.id) &&
    (contract.seasonsRemaining <= 1 || (exceeding && week >= 20))
  ) {
    const fairSal = computeFairMonthlySalary(
      player,
      activeLeagueId,
      agent.salaryBonusPct,
      awardPrestigeBoost,
      exceeding,
    );
    const newSal = Math.max(Math.round(contract.monthlySalary * 1.18), fairSal);
    const signBonus = Math.round(newSal * (exceeding ? 2.2 : 1.4));
    const role: SquadRole =
      exceeding && player.overall >= currentClub.squadAvgOvr + 1
        ? 'ESTRELA'
        : player.overall >= currentClub.squadAvgOvr - 1
          ? 'TITULAR'
          : contract.role;

    const offer: TransferMarketOffer = {
      id: `renew_${currentClub.id}_${week}_${day}`,
      clubId: currentClub.id,
      offerType: 'RENEWAL',
      role,
      monthlySalary: newSal,
      years: 3,
      goalBonus: Math.round(newSal * 0.25),
      signingBonus: signBonus,
      reasonTag: exceeding ? 'VALORIZAÇÃO POR DESEMPENHO' : 'RENOVAÇÃO DE CONTRATO',
      headline: `Proposta de Renovação: ${currentClub.name}`,
      createdWeek: week,
      createdDay: day,
      expiresWeek: expiry.week,
      expiresDay: expiry.day,
      responseStatus: 'NEW',
      stalledCount: 0,
    };

    const email: FeedEvent = {
      id: `mail_${offer.id}`,
      week,
      day,
      title: `📩 Proposta de Renovação: ${currentClub.name}`,
      detail: `Salário de ${formatMoney(newSal)}/mês por 3 anos (${formatSquadRole(role)}). Clique para abrir a carta.`,
      category: 'CONTRACT',
      clubId: currentClub.id,
      offerId: offer.id,
      offerOutcome: 'PENDING',
    };
    return { offer, email };
  }

  // Se o atleta já está emprestado nesta temporada, aguarda o fim do empréstimo
  if (contract.stage === 'LOAN') {
    return null;
  }

  const wantsLoan = status === 'LOAN_LISTED' || (belowMeta && status === 'UNLISTED');
  const marketValue = computePlayerMarketValue(
    player,
    activeLeagueId,
    contract.seasonGoal,
    week,
    awardPrestigeBoost,
  );

  // Abertura geográfica realista conforme seu nível e empresário
  const canMoveSouthAmerica = player.overall >= 67 || agent.stars >= 2;
  const canMoveAbroadGlobal =
    agent.unlocksForeignOffers ||
    player.overall >= 74 ||
    (exceeding && player.overall >= 72) ||
    awardPrestigeBoost >= 3;

  const isSouthAmericanClub = (c: ClubData) =>
    c.country === 'BRA' || c.country === 'ARG' || c.leagueId === 'CONMEBOL_POOL';

  // Filtro rigoroso "CLUBES DA SUA ALTURA / DO SEU NÍVEL" (Estilo FIFA 18!)
  let minOvr: number;
  let maxOvr: number;
  if (wantsLoan) {
    minOvr = Math.max(56, player.overall - 6);
    maxOvr = player.overall + 1;
  } else if (exceeding) {
    // Em grande fase: clubes do seu patamar até um degrau realista acima (+1 a +4 OVR)
    minOvr = Math.max(58, Math.max(currentClub.squadAvgOvr - 1, player.overall - 1));
    maxOvr = player.overall + 4 + Math.min(2, Math.floor(awardPrestigeBoost / 2));
  } else {
    // Ritmo normal ou pedido de transferência: exatamente clubes do seu nível (-3 a +2 OVR)
    minOvr = Math.max(56, player.overall - 3);
    maxOvr = player.overall + 2;
  }

  const filterPool = (bandSlack: number) =>
    ALL_CLUBS.filter((c) => {
      if (c.id === contract.clubId || c.id === contract.parentClubId) return false;
      if (excludedClubIds.has(c.id)) return false;
      if (c.leagueId === 'CONMEBOL_POOL' || c.leagueId === 'UEFA_POOL') return false;

      if (!canMoveAbroadGlobal) {
        if (c.country !== currentClub.country) {
          if (!(canMoveSouthAmerica && isSouthAmericanClub(currentClub) && isSouthAmericanClub(c))) {
            return false;
          }
        }
      }

      return c.squadAvgOvr >= minOvr - bandSlack && c.squadAvgOvr <= maxOvr + bandSlack;
    });

  let candidates = filterPool(0);
  if (candidates.length === 0) {
    candidates = filterPool(2);
  }
  if (candidates.length === 0) return null;

  // Ordena priorizando clubes mais próximos do nível ideal com leve aleatoriedade FIFA 18
  const idealTargetOvr = wantsLoan
    ? player.overall - 2
    : exceeding
      ? player.overall + 2
      : player.overall;

  const weighted = shuffleArray(candidates).sort(
    (a, b) =>
      Math.abs(a.squadAvgOvr - idealTargetOvr) +
      Math.random() * 2.2 -
      (Math.abs(b.squadAvgOvr - idealTargetOvr) + Math.random() * 2.2),
  );
  const chosen = weighted[0];

  if (wantsLoan) {
    const offer: TransferMarketOffer = {
      id: `loan_${chosen.id}_${week}_${day}_${Math.random().toString(36).slice(2, 5)}`,
      clubId: chosen.id,
      offerType: 'LOAN',
      role: 'TITULAR',
      monthlySalary: contract.monthlySalary,
      years: 1,
      goalBonus: contract.goalBonusPerContribution,
      transferFee: 0,
      signingBonus: Math.round(contract.monthlySalary * 0.5),
      reasonTag:
        status === 'LOAN_LISTED'
          ? 'ACORDO DE EMPRÉSTIMO • MINUTAGEM DE TITULAR'
          : 'PROPOSTA DE EMPRÉSTIMO POR RODAGEM',
      headline: `Proposta Oficial de Empréstimo: ${chosen.name}`,
      createdWeek: week,
      createdDay: day,
      expiresWeek: expiry.week,
      expiresDay: expiry.day,
      responseStatus: 'NEW',
      stalledCount: 0,
    };

    const email: FeedEvent = {
      id: `mail_${offer.id}`,
      week,
      day,
      title: `📩 Proposta de Empréstimo: ${chosen.name}`,
      detail: `Acordo de 1 temporada com o ${currentClub.shortName} • Salário mantido (${formatMoney(offer.monthlySalary)}/mês) como Titular. Toque para abrir a carta.`,
      category: 'CONTRACT',
      clubId: chosen.id,
      offerId: offer.id,
      offerOutcome: 'PENDING',
    };
    return { offer, email };
  }

  const gap = chosen.squadAvgOvr - player.overall;
  const role: SquadRole =
    gap <= -2 ? 'ESTRELA' : gap <= 2 ? 'TITULAR' : gap <= 5 ? 'RESERVA' : 'PROMESSA';
  const feeFactor = exceeding
    ? 1.05 + Math.random() * 0.22
    : status === 'TRANSFER_LISTED'
      ? 0.9 + Math.random() * 0.15
      : 0.96 + Math.random() * 0.16;
  const transferFee = Math.max(
    150_000,
    Math.round((marketValue * feeFactor) / 50_000) * 50_000,
  );
  const monthlySalary = computeFairMonthlySalary(
    player,
    chosen.leagueId,
    agent.salaryBonusPct,
    awardPrestigeBoost,
    exceeding,
  );
  const signingBonus = Math.round(monthlySalary * (exceeding ? 2.6 : 1.6));
  const years = player.age >= 30 ? 2 : 3;

  const offer: TransferMarketOffer = {
    id: `mkt_${chosen.id}_${week}_${day}_${Math.random().toString(36).slice(2, 5)}`,
    clubId: chosen.id,
    offerType: 'TRANSFER',
    role,
    monthlySalary,
    years,
    goalBonus: Math.round(monthlySalary * 0.25),
    transferFee,
    signingBonus,
    reasonTag: exceeding
      ? 'PROPOSTA OFICIAL • DESTAQUE NA TEMPORADA'
      : status === 'TRANSFER_LISTED'
        ? 'PROPOSTA PELA LISTA DE TRANSFERÊNCIAS'
        : 'PROPOSTA OFICIAL DE TRANSFERÊNCIA',
    headline: `Proposta de Transferência: ${chosen.name}`,
    createdWeek: week,
    createdDay: day,
    expiresWeek: expiry.week,
    expiresDay: expiry.day,
    responseStatus: 'NEW',
    stalledCount: 0,
  };

  const lgName = LEAGUES[chosen.leagueId]?.name ?? chosen.leagueId;
  const email: FeedEvent = {
    id: `mail_${offer.id}`,
    week,
    day,
    title: `📩 Proposta de Transferência: ${chosen.name}`,
    detail: `${lgName} • Compra de ${formatCompactMoney(transferFee)} acordada com o ${currentClub.shortName} • Salário: ${formatMoney(monthlySalary)}/mês. Abra a carta!`,
    category: 'CONTRACT',
    clubId: chosen.id,
    offerId: offer.id,
    offerOutcome: 'PENDING',
  };

  return { offer, email };
}

/**
 * Roda DIARIAMENTE ao avançar o calendário:
 * 1) Expira propostas cujo prazo venceu (inclusive propostas em "Pensar/Adiar" não respondidas a tempo)
 * 2) Fecha propostas externas quando a janela encerra
 * 3) Entrega no máximo 1 novo e-mail de proposta por vez, espaçado ao longo da janela (teto de 3–4 na janela!)
 */
export function stepDailyTransferWindowInbox(params: {
  player: CareerPlayer;
  contract: ActiveContract;
  marketOffers: TransferMarketOffer[];
  feed: FeedEvent[];
  agentId: string;
  awardPrestigeBoost: number;
  seasonYear: number;
  week: number;
  day: number;
  activeLeagueId: LeagueId;
  seasonMatchesPlayed: number;
}): {
  contract: ActiveContract;
  marketOffers: TransferMarketOffer[];
  feed: FeedEvent[];
} {
  const {
    player,
    agentId,
    awardPrestigeBoost,
    seasonYear,
    week,
    day,
    activeLeagueId,
    seasonMatchesPlayed,
  } = params;

  let nextContract = { ...params.contract };
  let nextOffers = [...params.marketOffers];
  let nextFeed = [...params.feed];

  const winStatus = getTransferWindowStatus(week);
  const nowOpen = isTransferWindowOpen(week);
  const nowAbs = toAbsoluteSeasonDay(week, day);

  // Caso a janela esteja FECHADA: encerra eventuais propostas externas remanescentes
  if (!nowOpen) {
    const externalLeft = nextOffers.filter((o) => o.offerType !== 'RENEWAL');
    if (externalLeft.length > 0) {
      const closedIds = new Set(externalLeft.map((o) => o.id));
      nextOffers = nextOffers.filter((o) => o.offerType === 'RENEWAL');
      nextFeed = nextFeed.map((ev) =>
        ev.offerId && closedIds.has(ev.offerId) && (ev.offerOutcome === 'PENDING' || ev.offerOutcome === 'STALLED')
          ? { ...ev, offerOutcome: 'EXPIRED' }
          : ev,
      );
      nextFeed = [
        {
          id: `win_close_${seasonYear}_${week}_${day}`,
          week,
          day,
          title: '🔒 Janela de Transferências Encerrada',
          detail: 'O prazo oficial de inscrições fechou e as negociações em aberto foram encerradas.',
          category: 'CONTRACT',
        },
        ...nextFeed,
      ];
    }
    return { contract: nextContract, marketOffers: nextOffers, feed: nextFeed };
  }

  // Inicializa o rastreador único desta janela (ex.: "2026_WINTER_MID")
  const currentWindowKey = `${seasonYear}_${winStatus.windowCode}`;
  if (nextContract.windowKey !== currentWindowKey) {
    const initialDelayDays = winStatus.windowCode === 'SUMMER_START' ? 4 : 2;
    nextContract = {
      ...nextContract,
      windowKey: currentWindowKey,
      windowOffersCount: 0,
      windowOfferedClubIds: [],
      renewalOfferedInWindow: false,
      nextOfferReadyAbsDay: nowAbs + initialDelayDays,
    };

    if ((week === 20 || week === 39) && day === 1) {
      nextFeed = [
        {
          id: `win_open_${currentWindowKey}`,
          week,
          day,
          title:
            week === 20
              ? '🟦 Janela de Transferências de Janeiro Aberta'
              : '🟦 Janela de Fim de Temporada Aberta',
          detail:
            'Clubes do seu nível monitoram seu desempenho e enviarão propostas individuais por e-mail ao longo da janela.',
          category: 'INFO',
        },
        ...nextFeed,
      ];
    }
  }

  // 1. Verifica propostas cujo prazo de resposta expirou hoje!
  const expiredToday: TransferMarketOffer[] = [];
  nextOffers = nextOffers.filter((o) => {
    const expW = o.expiresWeek ?? week + 1;
    const expD = o.expiresDay ?? 7;
    if (nowAbs > toAbsoluteSeasonDay(expW, expD)) {
      expiredToday.push(o);
      return false;
    }
    return true;
  });

  if (expiredToday.length > 0) {
    const expIds = new Set(expiredToday.map((o) => o.id));
    nextFeed = nextFeed.map((ev) =>
      ev.offerId && expIds.has(ev.offerId) ? { ...ev, offerOutcome: 'EXPIRED' } : ev,
    );
    for (const exp of expiredToday) {
      const c = getClubById(exp.clubId);
      nextFeed = [
        {
          id: `exp_${exp.id}_${nowAbs}`,
          week,
          day,
          title: `⌛ Proposta Retirada: ${c.shortName}`,
          detail: `O prazo de resposta expirou e a diretoria do ${c.name} retirou a oferta da mesa.`,
          category: 'CONTRACT',
          clubId: c.id,
        },
        ...nextFeed,
      ];
    }
  }

  // 2. Verifica se está na hora de chegar 1 novo e-mail de proposta nesta janela (máx. 3–4 na janela!)
  const maxForWindow = computeWindowMaxOffers(player, nextContract, week, seasonMatchesPlayed);
  const deliveredSoFar = nextContract.windowOffersCount ?? 0;
  const activeExternalCount = nextOffers.filter((o) => o.offerType !== 'RENEWAL').length;
  const readyAbs = nextContract.nextOfferReadyAbsDay ?? nowAbs;
  const winEndAbs = getWindowEndAbsDay(week);

  // Nunca acumula mais de 3 propostas simultâneas abertas na mesa, nem ultrapassa o teto de 3–4 da janela
  if (
    deliveredSoFar < maxForWindow &&
    activeExternalCount < 3 &&
    nowAbs >= readyAbs &&
    nowAbs <= winEndAbs - 2
  ) {
    const excluded = new Set<string>([
      ...(nextContract.windowOfferedClubIds ?? []),
      ...nextOffers.map((o) => o.clubId),
    ]);

    const built = buildSingleFifa18Offer({
      player,
      contract: nextContract,
      agentId,
      awardPrestigeBoost,
      seasonYear,
      week,
      day,
      activeLeagueId,
      excludedClubIds: excluded,
    });

    if (built) {
      nextOffers = [built.offer, ...nextOffers];
      nextFeed = [built.email, ...nextFeed];

      const isRenewal = built.offer.offerType === 'RENEWAL';
      const remainingWindowDays = Math.max(4, winEndAbs - nowAbs);
      const offersLeftToDeliver = Math.max(1, maxForWindow - (deliveredSoFar + (isRenewal ? 0 : 1)));
      const spacingDays = clamp(
        Math.floor(remainingWindowDays / (offersLeftToDeliver + 1)) + (Math.random() < 0.5 ? 0 : 1),
        4,
        8,
      );

      nextContract = {
        ...nextContract,
        windowOffersCount: isRenewal ? deliveredSoFar : deliveredSoFar + 1,
        windowOfferedClubIds: isRenewal
          ? nextContract.windowOfferedClubIds
          : [...(nextContract.windowOfferedClubIds ?? []), built.offer.clubId],
        renewalOfferedInWindow: isRenewal ? true : nextContract.renewalOfferedInWindow,
        nextOfferReadyAbsDay: nowAbs + spacingDays,
      };
    } else {
      nextContract = {
        ...nextContract,
        nextOfferReadyAbsDay: nowAbs + 5,
      };
    }
  }

  return {
    contract: nextContract,
    marketOffers: nextOffers,
    feed: nextFeed,
  };
}

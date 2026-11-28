import { AGENTS_CATALOG } from '../../data/agents/catalog';
import { ALL_CLUBS, getClubById } from '../../data/clubs';
import { LeagueId, LEAGUES } from '../../data/leagues/leagues';
import { CareerStage, SquadRole } from '../../shared/types/common';
import { shuffleArray } from '../../shared/utils/math';
import { getPositionSector } from '../attributes/overallCalculator';
import { CareerPlayer } from '../player/playerTypes';
import {
  computePlayerMarketValue,
  evaluateManagerMetaStanding,
  TransferListStatus,
} from './transferWindowAndValue';

export interface ContractGoal {
  label: string;
  target: number;
  current: number;
  rewardAmount: number;
  completed: boolean;
}

export interface ActiveContract {
  clubId: string;
  parentClubId?: string; // Preenchido quando o atleta está emprestado por 1 temporada
  stage: CareerStage;
  role: SquadRole;
  monthlySalary: number;
  seasonsRemaining: number;
  goalBonusPerContribution: number;
  seasonGoal: ContractGoal;
  transferStatus?: TransferListStatus;
  lastManagerNoticeWeek?: number;
  // Controle de cadência estilo FIFA 18 (máx. 3–4 propostas escalonadas por janela):
  windowKey?: string;
  windowOffersCount?: number;
  windowOfferedClubIds?: string[];
  nextOfferReadyAbsDay?: number;
  renewalOfferedInWindow?: boolean;
}

export type OfferResponseStatus = 'NEW' | 'STALLED';

export interface TransferMarketOffer {
  id: string;
  clubId: string;
  offerType: 'TRANSFER' | 'LOAN' | 'RENEWAL';
  role: SquadRole;
  monthlySalary: number;
  years: number;
  goalBonus: number;
  transferFee?: number; // Valor de compra acordado com o clube atual
  signingBonus?: number; // Luvas pagas direto na conta do jogador ao assinar
  reasonTag?: string;
  headline: string;
  createdWeek?: number;
  createdDay?: number;
  expiresWeek?: number;
  expiresDay?: number;
  responseStatus?: OfferResponseStatus;
  stalledCount?: number;
}

export function createSeasonContractGoal(
  player: CareerPlayer,
  stage: CareerStage,
  salary: number,
  role: SquadRole = 'TITULAR',
): ContractGoal {
  const sector = getPositionSector(player.position);
  const roleScale =
    role === 'ESTRELA'
      ? 1.25
      : role === 'TITULAR'
        ? 1.0
        : role === 'RESERVA'
          ? 0.72
          : 0.6;

  if (sector === 'ATK') {
    const rawTarget =
      stage === 'YOUTH'
        ? 6
        : Math.round((10 + Math.max(0, player.overall - 68) * 0.45) * roleScale);
    const target = Math.max(5, rawTarget);
    return {
      label: `Marcar ${target} gols na temporada`,
      target,
      current: 0,
      rewardAmount: salary * 3,
      completed: false,
    };
  }
  if (sector === 'MID') {
    const rawTarget =
      stage === 'YOUTH'
        ? 6
        : Math.round((9 + Math.max(0, player.overall - 68) * 0.4) * roleScale);
    const target = Math.max(5, rawTarget);
    return {
      label: `Somar ${target} participações em gol (G+A)`,
      target,
      current: 0,
      rewardAmount: salary * 3,
      completed: false,
    };
  }
  const target = Math.max(4, Math.round((stage === 'YOUTH' ? 5 : 9) * roleScale));
  return {
    label: `Alcançar ${target} jogos com 2+ Estrelas`,
    target,
    current: 0,
    rewardAmount: salary * 3,
    completed: false,
  };
}

export function computeFairMonthlySalary(
  player: CareerPlayer,
  targetLeagueId: LeagueId,
  agentBonusPct: number,
  awardPrestigeBoost: number,
  exceedingMeta = false,
): number {
  const isEuroTop = LEAGUES[targetLeagueId]?.continentalPrimary === 'CHAMPIONS_LEAGUE';
  const div2Factor = LEAGUES[targetLeagueId]?.division === 2 ? 0.68 : 1.0;
  const ovrBase = Math.max(
    6500,
    Math.pow(Math.max(1, player.overall - 48), 1.68) * (isEuroTop ? 460 : 250),
  );
  const agentMult = 1 + agentBonusPct / 100 + Math.min(0.32, awardPrestigeBoost * 0.03);
  const formMult = exceedingMeta ? 1.18 : 1.0;
  return Math.round((ovrBase * div2Factor * agentMult * formMult) / 500) * 500;
}

/**
 * Fallback utilitário compatível (usado apenas se algum fluxo legado pedir lote).
 * O fluxo principal diário usa `stepDailyTransferWindowInbox` em `fifa18TransferSystem.ts`.
 */
export function generateWindowTransferOffers(
  player: CareerPlayer,
  currentContract: ActiveContract,
  agentId: string,
  awardPrestigeBoost = 0,
  currentWeek = 20,
  clubLeagueId?: LeagueId,
): TransferMarketOffer[] {
  const agent = AGENTS_CATALOG.find((a) => a.id === agentId) ?? AGENTS_CATALOG[0];
  const currentClub = getClubById(currentContract.clubId);
  const activeLg = clubLeagueId ?? currentClub.leagueId;
  const standing = evaluateManagerMetaStanding(currentContract, currentWeek);
  const marketValue = computePlayerMarketValue(
    player,
    activeLg,
    currentContract.seasonGoal,
    currentWeek,
    awardPrestigeBoost,
  );

  const status: TransferListStatus = currentContract.transferStatus ?? 'UNLISTED';
  const exceeding = standing.tier === 'EXCEEDING';
  const unlockedAbroad =
    agent.unlocksForeignOffers || awardPrestigeBoost >= 3 || player.overall >= 74;

  const minOvr = Math.max(58, player.overall - 3);
  const maxOvr = player.overall + (exceeding ? 4 : 2);

  const candidates = shuffleArray(
    ALL_CLUBS.filter((c) => {
      if (c.id === currentContract.clubId || c.id === currentContract.parentClubId) return false;
      if (c.leagueId === 'CONMEBOL_POOL' || c.leagueId === 'UEFA_POOL') return false;
      if (!unlockedAbroad && c.country !== currentClub.country) return false;
      return c.squadAvgOvr >= minOvr && c.squadAvgOvr <= maxOvr;
    }),
  ).slice(0, status === 'UNLISTED' && !exceeding ? 1 : 2);

  return candidates.map((club) => {
    const gap = club.squadAvgOvr - player.overall;
    const role: SquadRole =
      gap <= -2 ? 'ESTRELA' : gap <= 2 ? 'TITULAR' : 'RESERVA';
    const transferFee = Math.round((marketValue * (0.95 + Math.random() * 0.2)) / 50_000) * 50_000;
    const monthlySalary = computeFairMonthlySalary(
      player,
      club.leagueId,
      agent.salaryBonusPct,
      awardPrestigeBoost,
      exceeding,
    );
    return {
      id: `mkt_${club.id}_${Math.random().toString(36).slice(2, 6)}`,
      clubId: club.id,
      offerType: status === 'LOAN_LISTED' ? 'LOAN' : 'TRANSFER',
      role: status === 'LOAN_LISTED' ? 'TITULAR' : role,
      monthlySalary: status === 'LOAN_LISTED' ? currentContract.monthlySalary : monthlySalary,
      years: status === 'LOAN_LISTED' ? 1 : player.age >= 30 ? 2 : 3,
      goalBonus: Math.round(monthlySalary * 0.25),
      transferFee: status === 'LOAN_LISTED' ? 0 : transferFee,
      signingBonus: Math.round(monthlySalary * 1.8),
      reasonTag: 'SONDAGEM DE CLUBE DO SEU NÍVEL',
      headline: `${club.name} enviou proposta oficial!`,
      createdWeek: currentWeek,
      createdDay: 1,
      expiresWeek: Math.min(43, currentWeek + 1),
      expiresDay: 5,
      responseStatus: 'NEW',
    };
  });
}

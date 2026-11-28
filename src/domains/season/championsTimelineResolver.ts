import { getClubById, hasClubId } from '../../data/clubs';
import { ContinentalCupId, LeagueId, PLAYABLE_LEAGUE_IDS } from '../../data/leagues/leagues';
import {
  HISTORICAL_CONTINENTAL_CHAMPIONS,
  HISTORICAL_EXTRA_CLUBS,
  HISTORICAL_INTERNATIONAL_CHAMPIONS,
} from '../../data/world/champions/historicalContinentalAndIntl';
import { HISTORICAL_LEAGUE_CHAMPIONS } from '../../data/world/champions/historicalLeagues';
import { AnyCompetitionId, InternationalCompId } from '../../data/world/competitionThemes';
import { PlayerTrophyEntry } from '../awards/awardTypes';
import { PlayerSeasonCareerLog } from '../career-stats/careerHistoryTypes';
import { getMathematicallyClinchedLeagueChampion } from './championshipDetector';
import { WorldSeasonState } from './seasonTypes';

export interface ChampionEditionEntry {
  year: number;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  crestUrl?: string;
  isCareerEdition: boolean;
  wonByUser: boolean;
  inDatabase: boolean;
}

export interface ChampionTallyRow {
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  crestUrl?: string;
  titles: number;
  careerTitles: number;
  lastYear: number;
  years: number[];
  inDatabase: boolean;
}

function resolveClubDisplayMeta(clubId: string) {
  if (hasClubId(clubId)) {
    const c = getClubById(clubId);
    return {
      clubId: c.id,
      clubName: c.name,
      shortName: c.shortName,
      primaryColor: c.primaryColor,
      secondaryColor: c.secondaryColor,
      crestUrl: c.crestUrl,
      inDatabase: true,
    };
  }
  const extra = HISTORICAL_EXTRA_CLUBS[clubId];
  if (extra) {
    return {
      clubId: extra.id,
      clubName: extra.name,
      shortName: extra.shortName,
      primaryColor: extra.primaryColor,
      secondaryColor: extra.secondaryColor,
      crestUrl: extra.crestUrl,
      inDatabase: false,
    };
  }
  // Fallback elegante caso algum ID secundário não esteja no pool ativo
  const cleanName = clubId
    .replace(/^hist_/, '')
    .replace(/_\d+$/, '')
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return {
    clubId,
    clubName: cleanName || 'Clube Histórico',
    shortName: cleanName.slice(0, 3).toUpperCase() || 'CLB',
    primaryColor: '#1E293B',
    secondaryColor: '#C8A45D',
    crestUrl: undefined,
    inDatabase: false,
  };
}

/**
 * Monta a linha do tempo cronológica completa (História Real <= 2025 + Temporadas da Carreira >= 2026)
 * e calcula automaticamente o ranking de Maiores Campeões atualizado!
 */
export function buildCompetitionChampionsTimeline(params: {
  competitionId: AnyCompetitionId;
  worldSeason: WorldSeasonState;
  careerSeasonLogs: PlayerSeasonCareerLog[];
  trophyCabinet: PlayerTrophyEntry[];
  currentClubId?: string;
  userNationalTeamId?: string;
}): {
  editions: ChampionEditionEntry[];
  leaderboard: ChampionTallyRow[];
  careerEditionsCount: number;
  userTitlesCount: number;
} {
  const {
    competitionId,
    worldSeason,
    careerSeasonLogs,
    trophyCabinet,
    currentClubId,
    userNationalTeamId,
  } = params;

  const isLeague = (PLAYABLE_LEAGUE_IDS as readonly string[]).includes(competitionId);
  const isContinental =
    competitionId === 'LIBERTADORES' ||
    competitionId === 'SUL_AMERICANA' ||
    competitionId === 'CHAMPIONS_LEAGUE' ||
    competitionId === 'EUROPA_LEAGUE';

  const baseTuples = isLeague
    ? HISTORICAL_LEAGUE_CHAMPIONS[competitionId as LeagueId] ?? []
    : isContinental
      ? HISTORICAL_CONTINENTAL_CHAMPIONS[competitionId as ContinentalCupId] ?? []
      : HISTORICAL_INTERNATIONAL_CHAMPIONS[competitionId as InternationalCompId] ?? [];

  const editionsMap = new Map<number, ChampionEditionEntry>();

  for (const [year, cId] of baseTuples) {
    const meta = resolveClubDisplayMeta(cId);
    editionsMap.set(year, {
      year,
      ...meta,
      isCareerEdition: false,
      wonByUser: false,
    });
  }

  // Mapa de clubes onde o usuário jogou em cada ano da carreira
  const userClubsBySeason = new Map<number, Set<string>>();
  for (const log of careerSeasonLogs) {
    const sSet = new Set<string>(log.stints.map((s) => s.clubId));
    if (log.nationalTeamId && (log.nationalMatches ?? 0) > 0) {
      sSet.add(log.nationalTeamId);
    }
    userClubsBySeason.set(log.seasonYear, sSet);
  }

  // 1. Temporadas já encerradas no Modo Carreira (`worldSeason.history` em ordem cronológica)
  const chronologicalHistory = [...(worldSeason.history ?? [])].sort(
    (a, b) => a.season - b.season,
  );

  for (const rec of chronologicalHistory) {
    let winnerId: string | null | undefined = null;

    if (isLeague) {
      const lgId = competitionId as LeagueId;
      winnerId =
        rec.allLeagueChampions?.[lgId] ??
        (rec.leagueId === lgId ? rec.leagueChampionId : null);
    } else if (isContinental) {
      const cupId = competitionId as ContinentalCupId;
      winnerId =
        rec.allContinentalChampions?.[cupId] ??
        (cupId === 'CHAMPIONS_LEAGUE'
          ? rec.championsLeagueWinnerId
          : cupId === 'LIBERTADORES'
            ? rec.libertadoresWinnerId
            : null);
    } else if (
      competitionId === 'WORLD_CUP' ||
      competitionId === 'COPA_AMERICA' ||
      competitionId === 'EURO_CUP' ||
      competitionId === 'NATIONS_LEAGUE'
    ) {
      winnerId = rec.allInternationalChampions?.[competitionId] ?? null;
    }

    if (winnerId) {
      // A Temporada 2026/27 (iniciada no 2º semestre de 2026) coroa os campeões de 2027 (rec.season + 1)!
      const crownedYear = rec.season + 1;
      const meta = resolveClubDisplayMeta(winnerId);
      const userSet = userClubsBySeason.get(rec.season);
      const wonByUser =
        Boolean(userSet?.has(winnerId)) ||
        rec.playerClubId === winnerId ||
        trophyCabinet.some(
          (t) => t.season === rec.season && t.clubId === winnerId,
        );

      editionsMap.set(crownedYear, {
        year: crownedYear,
        ...meta,
        isCareerEdition: true,
        wonByUser,
      });
    }
  }

  // Também lê o histórico dedicado de Copas de Seleções (`worldSeason.international.pastChampions`)
  if (!isLeague && !isContinental && worldSeason.international?.pastChampions) {
    for (const ic of worldSeason.international.pastChampions) {
      if (ic.compId === competitionId && ic.championTeamId) {
        const yr = ic.editionYear ?? ic.season + 1;
        const meta = resolveClubDisplayMeta(ic.championTeamId);
        const wonByUser =
          ic.championTeamId === userNationalTeamId &&
          trophyCabinet.some((t) => t.season === ic.season && t.clubId === ic.championTeamId);
        editionsMap.set(yr, {
          year: yr,
          ...meta,
          isCareerEdition: true,
          wonByUser,
        });
      }
    }
  }

  // 2. Temporada ATUAL em andamento: se o campeão já foi coroado em campo antes da virada do ano!
  const currYear = worldSeason.seasonYear;
  let liveWinnerId: string | null = null;
  let liveEditionYear = currYear + 1;

  if (isLeague) {
    liveWinnerId = getMathematicallyClinchedLeagueChampion(
      worldSeason.leagues[competitionId as LeagueId],
    );
  } else if (isContinental) {
    liveWinnerId =
      worldSeason.continentals[competitionId as ContinentalCupId]?.championClubId ?? null;
  } else if (worldSeason.international) {
    const intl = worldSeason.international;
    const activeCup =
      competitionId === 'WORLD_CUP'
        ? intl.worldCup
        : competitionId === 'COPA_AMERICA'
          ? intl.copaAmerica
          : competitionId === 'EURO_CUP'
            ? intl.euroCup
            : competitionId === 'NATIONS_LEAGUE'
              ? intl.nationsLeague
              : null;
    if (activeCup?.championTeamId) {
      liveWinnerId = activeCup.championTeamId;
      liveEditionYear = activeCup.editionYear ?? currYear + 1;
    }
  }

  if (liveWinnerId) {
    const meta = resolveClubDisplayMeta(liveWinnerId);
    const wonByUser =
      liveWinnerId === currentClubId || liveWinnerId === userNationalTeamId;
    editionsMap.set(liveEditionYear, {
      year: liveEditionYear,
      ...meta,
      isCareerEdition: true,
      wonByUser,
    });
  }

  const editions = [...editionsMap.values()].sort((a, b) => a.year - b.year);

  // Calcula o Ranking de Maiores Campeões (História + Carreira!)
  const tallyMap = new Map<string, ChampionTallyRow>();
  for (const ed of editions) {
    const prev = tallyMap.get(ed.clubId);
    if (prev) {
      prev.titles += 1;
      if (ed.isCareerEdition) prev.careerTitles += 1;
      prev.lastYear = Math.max(prev.lastYear, ed.year);
      prev.years.push(ed.year);
    } else {
      tallyMap.set(ed.clubId, {
        clubId: ed.clubId,
        clubName: ed.clubName,
        shortName: ed.shortName,
        primaryColor: ed.primaryColor,
        secondaryColor: ed.secondaryColor,
        crestUrl: ed.crestUrl,
        titles: 1,
        careerTitles: ed.isCareerEdition ? 1 : 0,
        lastYear: ed.year,
        years: [ed.year],
        inDatabase: ed.inDatabase,
      });
    }
  }

  const leaderboard = [...tallyMap.values()].sort(
    (a, b) => b.titles - a.titles || b.lastYear - a.lastYear,
  );

  return {
    editions,
    leaderboard,
    careerEditionsCount: editions.filter((e) => e.isCareerEdition).length,
    userTitlesCount: editions.filter((e) => e.wonByUser).length,
  };
}

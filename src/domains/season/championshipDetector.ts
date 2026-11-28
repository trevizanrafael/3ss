import { ClubData } from '../../data/clubs/types';
import { LeagueId, LEAGUES, PLAYABLE_LEAGUE_IDS } from '../../data/leagues/leagues';
import { AnyCompetitionId, getCompetitionTheme } from '../../data/world/competitionThemes';
import { MatchPerformanceResult } from '../match-sim/matchSimulator';
import { LeagueSeasonData, WorldSeasonState } from './seasonTypes';

export interface TriggeredChampionshipCeremony {
  competitionId: AnyCompetitionId;
  competitionTitle: string;
  championClubId: string;
  runnerUpClubId: string;
  venueHostClubId: string;
  venueStadiumName?: string;
  isNeutralVenue: boolean;
  isUserChampion: boolean;
}

/**
 * Retorna a competição continental principal do clube (Libertadores na América, Champions na Europa).
 */
export function resolveClubContinentalCompetitionId(club: ClubData): AnyCompetitionId {
  const lgCfg = LEAGUES[club.leagueId];
  if (lgCfg?.continentalPrimary === 'CHAMPIONS_LEAGUE') {
    return 'CHAMPIONS_LEAGUE';
  }
  if (
    club.country === 'ENG' ||
    club.country === 'ESP' ||
    club.country === 'ITA' ||
    club.country === 'GER' ||
    club.country === 'FRA' ||
    club.country === 'POR' ||
    club.leagueId === 'UEFA_POOL'
  ) {
    return 'CHAMPIONS_LEAGUE';
  }
  return 'LIBERTADORES';
}

function isFinalStageLabel(stageLabel: string): boolean {
  const up = stageLabel.toUpperCase();
  if (!up.includes('FINAL')) return false;
  if (
    up.includes('SEMIFINAL') ||
    up.includes('SEMI-FINAL') ||
    up.includes('QUARTAS') ||
    up.includes('OITAVAS') ||
    up.includes('TERCEIRO')
  ) {
    return false;
  }
  // Se for final de ida e volta, só a partida decisiva (sem "(IDA)") coroa o campeão
  if (up.includes('(IDA)')) return false;
  return true;
}

/**
 * Verifica se algum clube já garantiu matematicamente o título de pontos corridos da Liga
 * (seja com rodadas de antecedência ou ao término da última rodada).
 */
export function getMathematicallyClinchedLeagueChampion(lg?: LeagueSeasonData): string | null {
  if (!lg || lg.standings.length < 2) return null;
  const totalRounds = lg.rounds.length;
  if (totalRounds === 0) return null;

  const leader = lg.standings[0];
  if (!leader || leader.played === 0) return null;

  for (let i = 1; i < lg.standings.length; i++) {
    const challenger = lg.standings[i];
    const remainingGames = Math.max(0, totalRounds - challenger.played);
    const maxReachablePoints = challenger.points + remainingGames * 3;

    const allFinished =
      leader.played >= totalRounds && challenger.played >= totalRounds;

    if (!allFinished && maxReachablePoints >= leader.points) {
      // Ainda pode empatar ou ultrapassar em pontos
      return null;
    }
  }

  return leader.clubId;
}

/**
 * Detecta se a partida recém-encerrada coroou o CAMPEÃO (em Final de Copa/Continental/Seleção
 * OU em jogo de Liga que decidiu matematicamente o título)!
 */
export function detectMatchChampionshipCeremony(params: {
  worldBefore: WorldSeasonState;
  worldAfter: WorldSeasonState;
  result: MatchPerformanceResult;
  venueHostClubId: string;
  venueStadiumName?: string;
  isNeutralVenue: boolean;
}): TriggeredChampionshipCeremony | null {
  const {
    worldBefore,
    worldAfter,
    result,
    venueHostClubId,
    venueStadiumName,
    isNeutralVenue,
  } = params;

  const compId = result.competitionId;
  const theme = getCompetitionTheme(compId);

  // 1. Jogo de LIGA NACIONAL (Série A, Série B, Premier League, etc.) que define o campeão!
  if ((PLAYABLE_LEAGUE_IDS as readonly string[]).includes(compId)) {
    const lgId = compId as LeagueId;
    const beforeChamp = getMathematicallyClinchedLeagueChampion(worldBefore.leagues[lgId]);
    const afterChamp = getMathematicallyClinchedLeagueChampion(worldAfter.leagues[lgId]);

    // O título acabou de ser decidido matematicamente NESTA rodada envolvendo um dos times em campo!
    if (
      !beforeChamp &&
      afterChamp &&
      (afterChamp === result.clubId || afterChamp === result.opponentId)
    ) {
      const runnerUp =
        afterChamp === result.clubId ? result.opponentId : result.clubId;
      return {
        competitionId: compId,
        competitionTitle: theme.shortLabel.toUpperCase(),
        championClubId: afterChamp,
        runnerUpClubId: runnerUp,
        venueHostClubId,
        venueStadiumName,
        isNeutralVenue,
        isUserChampion: afterChamp === result.clubId,
      };
    }
    return null;
  }

  // 2. GRANDE FINAL de Copa Continental ou Torneio de Seleções!
  if (isFinalStageLabel(result.stageLabel)) {
    const userWon = result.penaltyShootout
      ? result.penaltyShootout.won
      : result.twoLegSummary
        ? result.twoLegSummary.qualified
        : result.clubGoals > result.opponentGoals;

    const championClubId = userWon ? result.clubId : result.opponentId;
    const runnerUpClubId = userWon ? result.opponentId : result.clubId;

    return {
      competitionId: compId,
      competitionTitle: theme.shortLabel.toUpperCase(),
      championClubId,
      runnerUpClubId,
      venueHostClubId,
      venueStadiumName,
      isNeutralVenue,
      isUserChampion: userWon,
    };
  }

  return null;
}

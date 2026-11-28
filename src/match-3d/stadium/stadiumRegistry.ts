import { buildGenericStadium } from './generic/buildGenericStadium';
import { Stadium3DHandles, VenueBuildParams } from './types';
import { buildAlfredoJaconiStadium } from './venues/bra/alfredoJaconi';
import { buildAllianzParqueStadium } from './venues/bra/allianzParque';
import { buildArenaCondaStadium } from './venues/bra/arenaConda';
import { buildArenaDaBaixadaStadium } from './venues/bra/arenaDaBaixada';
import { buildArenaDoGremioStadium } from './venues/bra/arenaDoGremio';
import { buildArenaFonteNovaStadium } from './venues/bra/arenaFonteNova';
import { buildArenaMrvStadium } from './venues/bra/arenaMrv';
import { buildBaenaoStadium } from './venues/bra/baenao';
import { buildBarradaoStadium } from './venues/bra/barradao';
import { buildBeiraRioStadium } from './venues/bra/beiraRio';
import { buildCamposMaiaStadium } from './venues/bra/camposMaia';
import { buildCastelaoStadium } from './venues/bra/castelao';
import { buildCoutoPereiraStadium } from './venues/bra/coutoPereira';
import { buildIlhaDoRetiroStadium } from './venues/bra/ilhaDoRetiro';
import { buildIndependenciaStadium } from './venues/bra/independencia';
import { buildMaracanaStadium } from './venues/bra/maracana';
import { buildMineiraoStadium } from './venues/bra/mineirao';
import { buildMorumbiStadium } from './venues/bra/morumbis';
import { buildNabiAbiChedidStadium } from './venues/bra/nabiAbiChedid';
import { buildNeoQuimicaArenaStadium } from './venues/bra/neoQuimicaArena';
import { buildNiltonSantosStadium } from './venues/bra/niltonSantos';
import { buildSaoJanuarioStadium } from './venues/bra/saoJanuario';
import { buildVilaBelmiroStadium } from './venues/vilaBelmiro';

export type VenueBuilderFn = (params: VenueBuildParams) => Stadium3DHandles;

interface VenueRegistryEntry {
  clubIds: string[];
  venueKeywords: string[];
  build: VenueBuilderFn;
}

const VENUE_CATALOG: VenueRegistryEntry[] = [
  // Onda 0 — Santos FC
  {
    clubIds: ['santos_2674'],
    venueKeywords: ['vila belmiro', 'urbano caldeira'],
    build: buildVilaBelmiroStadium,
  },
  // Onda 1 — Rio de Janeiro (Série A)
  {
    clubIds: ['flamengo_819', 'fluminense_3445'],
    venueKeywords: ['maracana', 'mario filho'],
    build: buildMaracanaStadium,
  },
  {
    clubIds: ['vasco_da_gama_3454'],
    venueKeywords: ['sao januario'],
    build: buildSaoJanuarioStadium,
  },
  {
    clubIds: ['botafogo_6086'],
    venueKeywords: ['nilton santos', 'engenhao'],
    build: buildNiltonSantosStadium,
  },
  // Onda 2 — São Paulo Capital (Série A)
  {
    clubIds: ['sao_paulo_2026'],
    venueKeywords: ['morumbi', 'cicero pompeu'],
    build: buildMorumbiStadium,
  },
  {
    clubIds: ['palmeiras_2029'],
    venueKeywords: ['allianz parque', 'palestra italia'],
    build: buildAllianzParqueStadium,
  },
  {
    clubIds: ['corinthians_874'],
    venueKeywords: ['neo quimica', 'arena corinthians', 'itaquerao'],
    build: buildNeoQuimicaArenaStadium,
  },
  // Onda 3 — Belo Horizonte (Série A)
  {
    clubIds: ['cruzeiro_2022'],
    venueKeywords: ['mineirao', 'magalhaes pinto'],
    build: buildMineiraoStadium,
  },
  {
    clubIds: ['atletico_mg_7632'],
    venueKeywords: ['arena mrv'],
    build: buildArenaMrvStadium,
  },
  // Onda 4 — Porto Alegre (Série A)
  {
    clubIds: ['internacional_1936'],
    venueKeywords: ['beira-rio', 'beira rio', 'jose pinheiro borda'],
    build: buildBeiraRioStadium,
  },
  {
    clubIds: ['gremio_6273'],
    venueKeywords: ['arena do gremio'],
    build: buildArenaDoGremioStadium,
  },
  // Onda 5 — Região Sul (Série A)
  {
    clubIds: ['athletico_pr_3458'],
    venueKeywords: ['arena da baixada', 'ligga arena', 'joaquim americo'],
    build: buildArenaDaBaixadaStadium,
  },
  {
    clubIds: ['coritiba_3456'],
    venueKeywords: ['couto pereira'],
    build: buildCoutoPereiraStadium,
  },
  {
    clubIds: ['chapecoense_9318'],
    venueKeywords: ['arena conda'],
    build: buildArenaCondaStadium,
  },
  // Onda 6 — Salvador Ba-Vi (Série A)
  {
    clubIds: ['bahia_9967'],
    venueKeywords: ['fonte nova', 'octavio mangabeira'],
    build: buildArenaFonteNovaStadium,
  },
  {
    clubIds: ['vitoria_3457'],
    venueKeywords: ['barradao', 'manoel barradas'],
    build: buildBarradaoStadium,
  },
  // Onda 7 — Norte & Interior Paulista (Série A)
  {
    clubIds: ['remo_4936'],
    venueKeywords: ['baenao', 'evandro almeida'],
    build: buildBaenaoStadium,
  },
  {
    clubIds: ['red_bull_bragantino_6079'],
    venueKeywords: ['nabi abi chedid', 'nabizao', 'cicero de souza marques'],
    build: buildNabiAbiChedidStadium,
  },
  {
    clubIds: ['mirassol_9169'],
    venueKeywords: ['campos maia', 'maiao'],
    build: buildCamposMaiaStadium,
  },
  // Onda 8 — Clássicos Tradicionais Brasileiros (Série B / Copas)
  {
    clubIds: ['fortaleza_6272', 'ceara_9969'],
    venueKeywords: ['castelao', 'placido castelo'],
    build: buildCastelaoStadium,
  },
  {
    clubIds: ['sport_7635'],
    venueKeywords: ['ilha do retiro', 'adelmar da costa'],
    build: buildIlhaDoRetiroStadium,
  },
  {
    clubIds: ['juventude_6270'],
    venueKeywords: ['alfredo jaconi'],
    build: buildAlfredoJaconiStadium,
  },
  {
    clubIds: ['america_mineiro_6154'],
    venueKeywords: ['independencia', 'raimundo sampaio'],
    build: buildIndependenciaStadium,
  },
];

function normalizeText(raw?: string): string {
  return (raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Registro Central de Estádios Tradicionais Únicos:
 * - Suporta sedes explícitas (ex.: Final Única da Libertadores no Maracanã!)
 * - Cobre 20/20 clubes da Série A + 5 estádios tradicionais da Série B em módulos isolados (zero God files)
 */
export function resolveAndBuildStadium(params: VenueBuildParams): Stadium3DHandles {
  const explicitVenue = normalizeText(params.atmosphereCtx?.venueStadiumName);
  const hostClubStadium = normalizeText(params.club.stadiumName);
  const isNeutral = Boolean(params.atmosphereCtx?.isNeutralVenue);

  // 1. Sede explícita (ex.: finais neutras em estádio lendário)
  if (explicitVenue) {
    for (const entry of VENUE_CATALOG) {
      if (entry.venueKeywords.some((kw) => explicitVenue.includes(kw))) {
        return entry.build(params);
      }
    }
  }

  // 2. Estádio próprio do clube mandante
  if (!isNeutral) {
    for (const entry of VENUE_CATALOG) {
      if (
        entry.clubIds.includes(params.club.id) ||
        entry.venueKeywords.some((kw) => hostClubStadium.includes(kw))
      ) {
        return entry.build(params);
      }
    }
  }

  // 3. Fallback para os 4 templates arquitetônicos genéricos
  return buildGenericStadium(params);
}

import { buildGenericStadium } from './generic/buildGenericStadium';
import { Stadium3DHandles, VenueBuildParams } from './types';
import { buildVilaBelmiroStadium } from './venues/vilaBelmiro';

export type VenueBuilderFn = (params: VenueBuildParams) => Stadium3DHandles;

function normalizeText(raw?: string): string {
  return (raw ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Registro Central de Estádios Tradicionais Únicos:
 * Cada estádio lendário vive em seu próprio arquivo dentro de `venues/` (zero God files!).
 */
export function resolveAndBuildStadium(params: VenueBuildParams): Stadium3DHandles {
  const explicitVenue = normalizeText(params.atmosphereCtx?.venueStadiumName);
  const hostClubStadium = normalizeText(params.club.stadiumName);
  const isNeutral = Boolean(params.atmosphereCtx?.isNeutralVenue);

  // 1. VILA BELMIRO — ESTÁDIO URBANO CALDEIRA (Santos FC)
  const isVilaBelmiroByVenue =
    explicitVenue.includes('vila belmiro') || explicitVenue.includes('urbano caldeira');
  const isVilaBelmiroByHost =
    !isNeutral &&
    (params.club.id === 'santos_2674' ||
      hostClubStadium.includes('vila belmiro') ||
      hostClubStadium.includes('urbano caldeira'));

  if (isVilaBelmiroByVenue || isVilaBelmiroByHost) {
    return buildVilaBelmiroStadium(params);
  }

  // Fallback para os 4 templates arquitetônicos genéricos
  return buildGenericStadium(params);
}

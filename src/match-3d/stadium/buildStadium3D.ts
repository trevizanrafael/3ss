import { ClubData } from '../../data/clubs/types';
import { CompetitionTheme } from '../../data/world/competitionThemes';
import { resolveAndBuildStadium } from './stadiumRegistry';
import {
  Stadium3DHandles,
  StadiumArchPreset,
  StadiumAtmosphereContext,
} from './types';

export type { Stadium3DHandles, StadiumArchPreset, StadiumAtmosphereContext };

/**
 * Orquestrador enxuto de Estádios 3D:
 * Delega para `stadiumRegistry` (que carrega estádios únicos em `venues/*` ou genéricos em `generic/*`).
 */
export function buildStadium3D(
  club: ClubData,
  theme: CompetitionTheme,
  rivalClub?: ClubData,
  derbyTitle?: string,
  atmosphereCtx?: StadiumAtmosphereContext,
): Stadium3DHandles {
  const handles = resolveAndBuildStadium({
    club,
    theme,
    rivalClub,
    derbyTitle,
    atmosphereCtx,
  });
  // Por padrão inicia com exterior invisível para modos sem intro de drone (ex: Treino/Seletiva)
  handles.setExteriorVisible?.(false);
  return handles;
}

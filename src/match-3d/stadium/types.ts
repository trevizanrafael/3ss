import * as THREE from 'three';
import { ClubData } from '../../data/clubs/types';
import { AnyCompetitionId, CompetitionTheme } from '../../data/world/competitionThemes';

export type StadiumArchPreset =
  | 'COMPACT_LOWER'
  | 'CALDEIRAO_SULAMERICANO'
  | 'EUROPEAN_ARENA_ROOF'
  | 'MONUMENTAL_FINAL'
  | 'ICONIC_CUSTOM';

export interface StadiumAtmosphereContext {
  competitionId?: AnyCompetitionId;
  stageLabel?: string;
  venueStadiumName?: string;
  isNeutralVenue?: boolean;
  isRivalry?: boolean;
}

export interface CrowdSeatPoint {
  x: number;
  baseY: number;
  z: number;
  phase: number;
  color: THREE.Color;
}

export interface CustomIntroCameraFrame {
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
  showExteriorCity: boolean;
  usePitchLineupShot?: boolean;
}

export interface Stadium3DHandles {
  root: THREE.Group;
  ballMesh: THREE.Mesh;
  targetRingLeft: THREE.Mesh;
  targetRingRight: THREE.Mesh;
  archPreset: StadiumArchPreset;
  atmosphereIntensity01: number;
  introDurationSec: number;
  skyColorHex?: string;
  fogDensity?: number;
  sampleIntroCamera?: (
    elapsedSec: number,
    totalDurationSec: number,
    lineX: number,
  ) => CustomIntroCameraFrame;
  setExteriorVisible?: (visible: boolean) => void;
  updateDynamicElements: (
    timeSec: number,
    netRipple: number,
    netHitPoint: THREE.Vector3,
    celebrating: boolean,
    showCornerTargets: boolean,
    cameraPos?: THREE.Vector3,
  ) => void;
  dispose: () => void;
}

export interface VenueBuildParams {
  club: ClubData;
  theme: CompetitionTheme;
  rivalClub?: ClubData;
  derbyTitle?: string;
  atmosphereCtx?: StadiumAtmosphereContext;
}

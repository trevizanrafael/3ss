import {
  ConfederationCode,
  CountryCode,
  PositionCode,
  StarRating,
} from '../../shared/types/common';
import { LeagueId } from '../leagues/leagues';

export type SquadPosition = 'GK' | PositionCode;

export interface RealSquadStar {
  name: string;
  pos: SquadPosition;
  ovr: number;
}

export interface FullSquadPlayer {
  id: string;
  name: string;
  pos: SquadPosition;
  age: number;
  ovr: number;
  jersey: number;
  nationality: string;
  faceUrl?: string;
}

export type KitPatternType =
  | 'SOLID'
  | 'SPFC_TRICOLOR_BAND'
  | 'CHEST_BAND'
  | 'VERTICAL_STRIPES'
  | 'TRICOLOR_VERTICAL'
  | 'HORIZONTAL_HOOPS'
  | 'DIAGONAL_SASH'
  | 'HALVES'
  | 'CENTER_STRIPE'
  | 'ARSENAL_SLEEVES'
  | 'PINSTRIPES';

export interface KitVisualSpec {
  pattern: KitPatternType;
  shirtPrimary: string;
  shirtSecondary: string;
  shirtTertiary?: string;
  sleeveColor?: string;
  shortsColor: string;
  socksColor: string;
  trimColor: string;
  label?: string;
}

export interface ClubData {
  id: string;
  name: string;
  shortName: string;
  wikiTitle?: string;
  country: CountryCode;
  leagueId: LeagueId;
  isNationalTeam?: boolean;
  nationalCode?: CountryCode;
  confederation?: ConfederationCode;
  flag?: string;
  reputationStars: StarRating;
  squadAvgOvr: number;
  youthAcademyName: string;
  youthQuality: number;
  primaryColor: string;
  secondaryColor: string;
  pattern: 'stripes' | 'hoops' | 'halves' | 'diagonal' | 'solid';
  kitOverrideSpec?: KitVisualSpec;
  crestUrl?: string;
  squadSize?: number;
  city?: string;
  stadiumName?: string;
  lat?: number;
  lng?: number;
  keyPlayers: RealSquadStar[];
}

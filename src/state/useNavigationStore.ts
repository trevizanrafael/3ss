import { create } from 'zustand';
import { AnyCompetitionId } from '../data/world/competitionThemes';

export type AppScreen = 'MAIN_MENU' | 'CREATE_PLAYER' | 'TRYOUT' | 'CAREER_HUB';

export type HubTab =
  | 'CENTRAL'
  | 'MEU_PRO'
  | 'TREINO'
  | 'ESCRITORIO'
  | 'TEMPORADA';

export const HUB_TAB_ORDER: HubTab[] = [
  'CENTRAL',
  'MEU_PRO',
  'TREINO',
  'ESCRITORIO',
  'TEMPORADA',
];

interface NavigationState {
  screen: AppScreen;
  activeTab: HubTab;
  matchModalOpen: boolean;
  activeOfferLetterId: string | null;
  requestedCompId: AnyCompetitionId | null;
  previewedSeasonCompId: AnyCompetitionId | null;
  setScreen: (screen: AppScreen) => void;
  setActiveTab: (tab: HubTab) => void;
  openSeasonCompetition: (compId: AnyCompetitionId) => void;
  clearRequestedComp: () => void;
  setPreviewedSeasonCompId: (compId: AnyCompetitionId | null) => void;
  cycleTab: (direction: -1 | 1) => void;
  setMatchModalOpen: (open: boolean) => void;
  setActiveOfferLetterId: (offerId: string | null) => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  screen: 'MAIN_MENU',
  activeTab: 'CENTRAL',
  matchModalOpen: false,
  activeOfferLetterId: null,
  requestedCompId: null,
  previewedSeasonCompId: null,
  setScreen: (screen) => set({ screen, activeOfferLetterId: null }),
  setActiveTab: (activeTab) => set({ activeTab }),
  openSeasonCompetition: (compId) =>
    set({ activeTab: 'TEMPORADA', requestedCompId: compId }),
  clearRequestedComp: () => set({ requestedCompId: null }),
  setPreviewedSeasonCompId: (previewedSeasonCompId) => set({ previewedSeasonCompId }),
  cycleTab: (direction) => {
    const idx = HUB_TAB_ORDER.indexOf(get().activeTab);
    const next = (idx + direction + HUB_TAB_ORDER.length) % HUB_TAB_ORDER.length;
    set({ activeTab: HUB_TAB_ORDER[next] });
  },
  setMatchModalOpen: (matchModalOpen) => set({ matchModalOpen }),
  setActiveOfferLetterId: (activeOfferLetterId) => set({ activeOfferLetterId }),
}));

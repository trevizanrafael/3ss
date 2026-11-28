import { ClubData, KitPatternType, KitVisualSpec } from './types';

interface ClubKitSet {
  home: KitVisualSpec;
  away: KitVisualSpec;
  third?: KitVisualSpec;
}

function solidKit(
  shirtPrimary: string,
  trimColor: string,
  shortsColor: string,
  socksColor: string,
  label?: string,
): KitVisualSpec {
  return {
    pattern: 'SOLID',
    shirtPrimary,
    shirtSecondary: trimColor,
    shortsColor,
    socksColor,
    trimColor,
    label,
  };
}

/**
 * Catálogo Oficial de Uniformes Reais (Padrão Autêntico de Camisa, Mangas, Calção e Meião — Casa & Fora):
 * Sem depender de patrocinadores, reproduz fielmente as faixas tricolores, listras, diagonais e combinações reais!
 */
const AUTHENTIC_CLUB_KITS: Record<string, ClubKitSet> = {
  // ==================== BRASILEIRÃO SÉRIE A (20 CLUBES) ====================
  sao_paulo_2026: {
    // Camisa I: Branca com as faixas horizontais Vermelha-Branca-Preta no peito, calção e meião brancos!
    home: {
      pattern: 'SPFC_TRICOLOR_BAND',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DC2626',
      shirtTertiary: '#111827',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
    // Camisa II: Listrada vertical Tricolor (Vermelho, Preto e filetes Brancos) com calção e meião pretos!
    away: {
      pattern: 'TRICOLOR_VERTICAL',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
  },

  flamengo_819: {
    home: {
      pattern: 'HORIZONTAL_HOOPS',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      sleeveColor: '#111827',
      shortsColor: '#F8FAFC',
      socksColor: '#DC2626',
      trimColor: '#F8FAFC',
    },
    away: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DC2626',
      shirtTertiary: '#111827',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
  },

  palmeiras_2029: {
    home: solidKit('#0B6623', '#F8FAFC', '#F8FAFC', '#0B6623'),
    away: solidKit('#F8FAFC', '#0B6623', '#0B6623', '#F8FAFC'),
  },

  corinthians_874: {
    home: {
      pattern: 'SOLID',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#111827',
      sleeveColor: '#111827',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#111827',
    },
    away: {
      pattern: 'PINSTRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
  },

  santos_2674: {
    // Alvinegro Praiano: Todo Branco em casa, Listrado Preto e Branco fora!
    home: solidKit('#F8FAFC', '#111827', '#F8FAFC', '#F8FAFC'),
    away: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
  },

  fluminense_3445: {
    home: {
      pattern: 'TRICOLOR_VERTICAL',
      shirtPrimary: '#7F1D1D',
      shirtSecondary: '#15803D',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#7F1D1D', '#7F1D1D', '#15803D'),
  },

  vasco_da_gama_3454: {
    home: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shirtTertiary: '#DC2626',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
    away: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#111827',
      shirtTertiary: '#DC2626',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#111827',
    },
  },

  botafogo_6086: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#64748B',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#111827', '#F8FAFC', '#111827'),
  },

  cruzeiro_2022: {
    home: solidKit('#1D4ED8', '#F8FAFC', '#F8FAFC', '#F8FAFC'),
    away: solidKit('#F8FAFC', '#1D4ED8', '#1D4ED8', '#1D4ED8'),
  },

  atletico_mg_7632: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#FACC15',
    },
    away: solidKit('#F8FAFC', '#111827', '#111827', '#F8FAFC'),
  },

  internacional_1936: {
    home: solidKit('#DC2626', '#F8FAFC', '#F8FAFC', '#DC2626'),
    away: solidKit('#F8FAFC', '#DC2626', '#DC2626', '#F8FAFC'),
  },

  gremio_6273: {
    home: {
      pattern: 'TRICOLOR_VERTICAL',
      shirtPrimary: '#38BDF8',
      shirtSecondary: '#111827',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#38BDF8', '#F8FAFC', '#38BDF8'),
  },

  bahia_9967: {
    // Camisa Branca, Calção Azul, Meião Vermelho (I) e Listrada Tricolor (II)!
    home: solidKit('#F8FAFC', '#1D4ED8', '#1D4ED8', '#DC2626'),
    away: {
      pattern: 'TRICOLOR_VERTICAL',
      shirtPrimary: '#1D4ED8',
      shirtSecondary: '#DC2626',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#1D4ED8',
      trimColor: '#F8FAFC',
    },
  },

  vitoria_3457: {
    home: {
      pattern: 'HORIZONTAL_HOOPS',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#DC2626', '#F8FAFC', '#DC2626'),
  },

  athletico_pr_3458: {
    home: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#111827',
    },
    away: solidKit('#F8FAFC', '#DC2626', '#111827', '#F8FAFC'),
  },

  coritiba_3456: {
    // Tradicional "Jogadeira": camisa branca com duas faixas verdes no peito e calção preto!
    home: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#15803D',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#15803D',
    },
    away: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#15803D',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#15803D',
      trimColor: '#F8FAFC',
    },
  },

  chapecoense_9318: {
    home: solidKit('#15803D', '#F8FAFC', '#15803D', '#15803D'),
    away: solidKit('#F8FAFC', '#15803D', '#F8FAFC', '#15803D'),
  },

  red_bull_bragantino_6079: {
    home: solidKit('#F8FAFC', '#DC2626', '#DC2626', '#F8FAFC'),
    away: solidKit('#0F172A', '#DC2626', '#0F172A', '#DC2626'),
  },

  mirassol_9169: {
    home: solidKit('#FACC15', '#15803D', '#FACC15', '#FACC15'),
    away: solidKit('#15803D', '#FACC15', '#F8FAFC', '#15803D'),
  },

  remo_4936: {
    home: solidKit('#0F172A', '#F8FAFC', '#F8FAFC', '#0F172A'),
    away: solidKit('#F8FAFC', '#0F172A', '#0F172A', '#F8FAFC'),
  },

  // ==================== BRASILEIRÃO SÉRIE B ====================
  fortaleza_6272: {
    home: {
      pattern: 'HORIZONTAL_HOOPS',
      shirtPrimary: '#1D4ED8',
      shirtSecondary: '#DC2626',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#1D4ED8',
      socksColor: '#F8FAFC',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#1D4ED8', '#1D4ED8', '#DC2626'),
  },

  ceara_9969: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#111827', '#F8FAFC', '#111827'),
  },

  sport_7635: {
    home: {
      pattern: 'HORIZONTAL_HOOPS',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#FACC15',
    },
    away: solidKit('#F8FAFC', '#DC2626', '#111827', '#F8FAFC'),
  },

  juventude_6270: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#15803D',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#15803D',
      trimColor: '#15803D',
    },
    away: solidKit('#F8FAFC', '#15803D', '#15803D', '#F8FAFC'),
  },

  america_mineiro_6154: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#15803D',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#15803D', '#111827', '#F8FAFC'),
  },

  criciuma_9971: {
    home: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#FACC15',
      shirtSecondary: '#111827',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#FACC15',
      trimColor: '#111827',
    },
    away: solidKit('#F8FAFC', '#111827', '#F8FAFC', '#111827'),
  },

  ponte_preta_3459: {
    home: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#111827',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#111827',
    },
    away: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#111827',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
  },

  avai_9966: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#0284C7',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#0284C7',
      socksColor: '#F8FAFC',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#0284C7', '#0284C7', '#F8FAFC'),
  },

  goias_3395: {
    home: solidKit('#15803D', '#F8FAFC', '#F8FAFC', '#15803D'),
    away: solidKit('#F8FAFC', '#15803D', '#15803D', '#F8FAFC'),
  },

  cuiaba_17313: {
    home: {
      pattern: 'HORIZONTAL_HOOPS',
      shirtPrimary: '#FACC15',
      shirtSecondary: '#14532D',
      shortsColor: '#14532D',
      socksColor: '#FACC15',
      trimColor: '#14532D',
    },
    away: solidKit('#F8FAFC', '#14532D', '#F8FAFC', '#14532D'),
  },

  novorizontino_18127: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#FACC15',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#FACC15',
    },
    away: solidKit('#F8FAFC', '#111827', '#111827', '#F8FAFC'),
  },

  crb_9970: {
    home: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DC2626',
      shortsColor: '#DC2626',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
    away: solidKit('#DC2626', '#F8FAFC', '#F8FAFC', '#DC2626'),
  },

  nautico_7633: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
    away: solidKit('#F8FAFC', '#DC2626', '#DC2626', '#F8FAFC'),
  },

  botafogo_sp_10281: {
    home: {
      pattern: 'SPFC_TRICOLOR_BAND',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DC2626',
      shirtTertiary: '#111827',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
    away: {
      pattern: 'TRICOLOR_VERTICAL',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
  },

  // ==================== GIGANTES SUL-AMERICANOS & EUROPEUS ====================
  boca_juniors_5: {
    home: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#0F2557',
      shirtSecondary: '#FACC15',
      shortsColor: '#0F2557',
      socksColor: '#0F2557',
      trimColor: '#FACC15',
    },
    away: {
      pattern: 'CHEST_BAND',
      shirtPrimary: '#FACC15',
      shirtSecondary: '#0F2557',
      shortsColor: '#FACC15',
      socksColor: '#FACC15',
      trimColor: '#0F2557',
    },
  },

  river_plate_16: {
    home: {
      pattern: 'DIAGONAL_SASH',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DC2626',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#DC2626',
    },
    away: solidKit('#7F1D1D', '#F8FAFC', '#F8FAFC', '#7F1D1D'),
  },

  real_madrid_86: {
    home: solidKit('#F8FAFC', '#C8A45D', '#F8FAFC', '#F8FAFC'),
    away: solidKit('#0F172A', '#FACC15', '#0F172A', '#0F172A'),
  },

  barcelona_83: {
    home: {
      pattern: 'HALVES',
      shirtPrimary: '#004D98',
      shirtSecondary: '#A50044',
      shortsColor: '#002F6C',
      socksColor: '#004D98',
      trimColor: '#EDBB00',
    },
    away: solidKit('#111827', '#A50044', '#111827', '#111827'),
  },

  atletico_madrid_1068: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#1E3A8A',
      socksColor: '#DC2626',
      trimColor: '#1E3A8A',
    },
    away: solidKit('#1E293B', '#38BDF8', '#1E293B', '#1E293B'),
  },

  arsenal_359: {
    home: {
      pattern: 'ARSENAL_SLEEVES',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#F8FAFC',
      sleeveColor: '#F8FAFC',
      shortsColor: '#F8FAFC',
      socksColor: '#DC2626',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#111827', '#DC2626', '#111827', '#111827'),
  },

  aston_villa_362: {
    home: {
      pattern: 'ARSENAL_SLEEVES',
      shirtPrimary: '#670E36',
      shirtSecondary: '#95BFE5',
      sleeveColor: '#95BFE5',
      shortsColor: '#F8FAFC',
      socksColor: '#95BFE5',
      trimColor: '#95BFE5',
    },
    away: solidKit('#F8FAFC', '#670E36', '#670E36', '#F8FAFC'),
  },

  west_ham_united_371: {
    home: {
      pattern: 'ARSENAL_SLEEVES',
      shirtPrimary: '#7A263A',
      shirtSecondary: '#1BB1E7',
      sleeveColor: '#1BB1E7',
      shortsColor: '#F8FAFC',
      socksColor: '#7A263A',
      trimColor: '#1BB1E7',
    },
    away: solidKit('#F8FAFC', '#7A263A', '#1BB1E7', '#F8FAFC'),
  },

  manchester_united_360: {
    home: solidKit('#DA291C', '#F8FAFC', '#F8FAFC', '#111827'),
    away: solidKit('#0F172A', '#38BDF8', '#0F172A', '#0F172A'),
  },

  manchester_city_382: {
    home: solidKit('#6CABDD', '#F8FAFC', '#F8FAFC', '#6CABDD'),
    away: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#111827',
      shirtSecondary: '#FACC15',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#FACC15',
    },
  },

  liverpool_364: {
    home: solidKit('#C8102E', '#F8FAFC', '#C8102E', '#C8102E'),
    away: solidKit('#F8FAFC', '#0F172A', '#0F172A', '#F8FAFC'),
  },

  chelsea_363: {
    home: solidKit('#034694', '#F8FAFC', '#034694', '#F8FAFC'),
    away: solidKit('#F8FAFC', '#034694', '#F8FAFC', '#034694'),
  },

  ac_milan_103: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#DC2626',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#F8FAFC',
    },
    away: solidKit('#F8FAFC', '#DC2626', '#F8FAFC', '#F8FAFC'),
  },

  internazionale_110: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#010E80',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#111827',
      trimColor: '#FACC15',
    },
    away: solidKit('#F8FAFC', '#010E80', '#F8FAFC', '#F8FAFC'),
  },

  juventus_111: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#111827',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#111827',
    },
    away: solidKit('#FACC15', '#1E3A8A', '#1E3A8A', '#FACC15'),
  },

  paris_saint_germain_160: {
    home: {
      pattern: 'CENTER_STRIPE',
      shirtPrimary: '#002B5C',
      shirtSecondary: '#DA291C',
      shirtTertiary: '#F8FAFC',
      shortsColor: '#002B5C',
      socksColor: '#002B5C',
      trimColor: '#F8FAFC',
    },
    away: {
      pattern: 'CENTER_STRIPE',
      shirtPrimary: '#F8FAFC',
      shirtSecondary: '#DA291C',
      shirtTertiary: '#002B5C',
      shortsColor: '#F8FAFC',
      socksColor: '#F8FAFC',
      trimColor: '#002B5C',
    },
  },

  bayern_munich_132: {
    home: solidKit('#DC052D', '#F8FAFC', '#DC052D', '#DC052D'),
    away: solidKit('#111827', '#DC052D', '#111827', '#111827'),
  },

  borussia_dortmund_124: {
    home: solidKit('#FDE100', '#111827', '#111827', '#FDE100'),
    away: solidKit('#111827', '#FDE100', '#111827', '#111827'),
  },

  // ==================== SELEÇÕES NACIONAIS PRINCIPAIS ====================
  nt_bra: {
    // Amarelinha Canarinho: Camisa Amarela c/ gola Verde, Calção Azul Royal e Meião Branco!
    home: solidKit('#FACC15', '#15803D', '#1D4ED8', '#F8FAFC'),
    away: solidKit('#1D4ED8', '#FACC15', '#F8FAFC', '#1D4ED8'),
  },
  nt_arg: {
    home: {
      pattern: 'VERTICAL_STRIPES',
      shirtPrimary: '#74ACDF',
      shirtSecondary: '#F8FAFC',
      shortsColor: '#111827',
      socksColor: '#F8FAFC',
      trimColor: '#111827',
    },
    away: solidKit('#1E1B4B', '#74ACDF', '#1E1B4B', '#1E1B4B'),
  },
  nt_uru: {
    home: solidKit('#5BC2E7', '#111827', '#111827', '#111827'),
    away: solidKit('#F8FAFC', '#5BC2E7', '#F8FAFC', '#F8FAFC'),
  },
  nt_fra: {
    home: solidKit('#1E3A8A', '#F8FAFC', '#F8FAFC', '#DC2626'),
    away: solidKit('#F8FAFC', '#1E3A8A', '#1E3A8A', '#F8FAFC'),
  },
  nt_esp: {
    home: solidKit('#DC2626', '#FACC15', '#1E3A8A', '#DC2626'),
    away: solidKit('#F8FAFC', '#DC2626', '#F8FAFC', '#F8FAFC'),
  },
  nt_eng: {
    home: solidKit('#F8FAFC', '#1E3A8A', '#1E3A8A', '#F8FAFC'),
    away: solidKit('#DC2626', '#F8FAFC', '#F8FAFC', '#DC2626'),
  },
  nt_ger: {
    home: solidKit('#F8FAFC', '#111827', '#111827', '#F8FAFC'),
    away: solidKit('#111827', '#DC2626', '#111827', '#111827'),
  },
  nt_ita: {
    home: solidKit('#1D4ED8', '#F8FAFC', '#F8FAFC', '#1D4ED8'),
    away: solidKit('#F8FAFC', '#1D4ED8', '#1D4ED8', '#F8FAFC'),
  },
  nt_por: {
    home: solidKit('#991B1B', '#15803D', '#15803D', '#991B1B'),
    away: solidKit('#F8FAFC', '#991B1B', '#F8FAFC', '#F8FAFC'),
  },
  nt_ned: {
    home: solidKit('#F97316', '#111827', '#F97316', '#F97316'),
    away: solidKit('#1E3A8A', '#F97316', '#1E3A8A', '#1E3A8A'),
  },
};

function mapClubJsonPattern(pat: ClubData['pattern']): KitPatternType {
  if (pat === 'stripes') return 'VERTICAL_STRIPES';
  if (pat === 'hoops') return 'HORIZONTAL_HOOPS';
  if (pat === 'halves') return 'HALVES';
  if (pat === 'diagonal') return 'DIAGONAL_SASH';
  return 'SOLID';
}

function isVeryLight(hex: string): boolean {
  const c = hex.replace('#', '');
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 205;
}

/**
 * Resolve o uniforme completo (`HOME`, `AWAY` ou `THIRD`) de qualquer um dos 410 clubes ou 64 seleções!
 */
export function resolveClubKitSpec(
  club: ClubData,
  choice: 'HOME' | 'AWAY' | 'THIRD' = 'HOME',
): KitVisualSpec {
  if (club.kitOverrideSpec && choice === 'HOME') {
    return club.kitOverrideSpec;
  }

  const catalogEntry = AUTHENTIC_CLUB_KITS[club.id];
  if (catalogEntry) {
    if (choice === 'HOME') return catalogEntry.home;
    if (choice === 'AWAY') return catalogEntry.away;
    if (catalogEntry.third) return catalogEntry.third;
    return {
      pattern: 'SOLID',
      shirtPrimary: '#111216',
      shirtSecondary: '#C8A45D',
      shortsColor: '#111216',
      socksColor: '#111216',
      trimColor: '#C8A45D',
    };
  }

  const p = club.primaryColor || '#1E293B';
  const s = club.secondaryColor || '#F8FAFC';
  const lightPrimary = isVeryLight(p);

  if (choice === 'HOME') {
    const mappedPat = mapClubJsonPattern(club.pattern);
    const defaultShorts =
      mappedPat === 'SOLID'
        ? lightPrimary
          ? s === p
            ? '#111827'
            : s
          : isVeryLight(s)
            ? '#F8FAFC'
            : p
        : isVeryLight(s)
          ? p
          : s;
    return {
      pattern: mappedPat,
      shirtPrimary: p,
      shirtSecondary: s,
      shortsColor: defaultShorts,
      socksColor: p,
      trimColor: s === p ? '#F8FAFC' : s,
    };
  }

  if (choice === 'AWAY') {
    return lightPrimary
      ? solidKit('#131722', p, '#131722', '#131722')
      : solidKit('#F8FAFC', p, p, '#F8FAFC');
  }

  return solidKit('#111216', '#C8A45D', '#111216', '#111216');
}

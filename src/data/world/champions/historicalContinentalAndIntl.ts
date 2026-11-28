import { ContinentalCupId } from '../../leagues/leagues';
import { InternationalCompId } from '../competitionThemes';

export interface HistoricalExtraClubMeta {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  crestUrl?: string;
}

/**
 * Metadados e escudos oficiais de clubes históricos campeões que não disputam as 19 ligas ativas de 2026
 */
export const HISTORICAL_EXTRA_CLUBS: Record<string, HistoricalExtraClubMeta> = {
  hist_olimpia: {
    id: 'hist_olimpia',
    name: 'Olimpia',
    shortName: 'OLI',
    primaryColor: '#111827',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2672.png',
  },
  hist_atletico_nacional: {
    id: 'hist_atletico_nacional',
    name: 'Atlético Nacional',
    shortName: 'ATN',
    primaryColor: '#16A34A',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/4817.png',
  },
  hist_colo_colo: {
    id: 'hist_colo_colo',
    name: 'Colo-Colo',
    shortName: 'COL',
    primaryColor: '#F8FAFC',
    secondaryColor: '#111827',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2679.png',
  },
  hist_once_caldas: {
    id: 'hist_once_caldas',
    name: 'Once Caldas',
    shortName: 'ONC',
    primaryColor: '#F8FAFC',
    secondaryColor: '#16A34A',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/5490.png',
  },
  hist_u_de_chile: {
    id: 'hist_u_de_chile',
    name: 'Universidad de Chile',
    shortName: 'UCH',
    primaryColor: '#1D4ED8',
    secondaryColor: '#DC2626',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2678.png',
  },
  hist_cienciano: {
    id: 'hist_cienciano',
    name: 'Cienciano',
    shortName: 'CIE',
    primaryColor: '#DC2626',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/5497.png',
  },
  hist_pachuca: {
    id: 'hist_pachuca',
    name: 'Pachuca',
    shortName: 'PAC',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/230.png',
  },
  hist_arsenal_sarandi: {
    id: 'hist_arsenal_sarandi',
    name: 'Arsenal de Sarandí',
    shortName: 'ARS',
    primaryColor: '#38BDF8',
    secondaryColor: '#DC2626',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2973.png',
  },
  hist_ajax: {
    id: 'hist_ajax',
    name: 'Ajax',
    shortName: 'AJA',
    primaryColor: '#DC2626',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/139.png',
  },
  hist_steaua: {
    id: 'hist_steaua',
    name: 'Steaua Bucareste',
    shortName: 'STE',
    primaryColor: '#DC2626',
    secondaryColor: '#1D4ED8',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/576.png',
  },
  hist_red_star: {
    id: 'hist_red_star',
    name: 'Estrela Vermelha',
    shortName: 'RSB',
    primaryColor: '#DC2626',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/600.png',
  },
  hist_cska: {
    id: 'hist_cska',
    name: 'CSKA Moscou',
    shortName: 'CSK',
    primaryColor: '#DC2626',
    secondaryColor: '#1D4ED8',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/498.png',
  },
  hist_zenit: {
    id: 'hist_zenit',
    name: 'Zenit',
    shortName: 'ZEN',
    primaryColor: '#0284C7',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2720.png',
  },
  hist_ifk_goteborg: {
    id: 'hist_ifk_goteborg',
    name: 'IFK Göteborg',
    shortName: 'IFK',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
  },
  hist_leicester: {
    id: 'hist_leicester',
    name: 'Leicester City',
    shortName: 'LEI',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/375.png',
  },
  hist_bordeaux: {
    id: 'hist_bordeaux',
    name: 'Bordeaux',
    shortName: 'BOR',
    primaryColor: '#1E3A8A',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/159.png',
  },
  hist_boavista: {
    id: 'hist_boavista',
    name: 'Boavista',
    shortName: 'BOA',
    primaryColor: '#111827',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/2254.png',
  },
  hist_guarani_sp: {
    id: 'hist_guarani_sp',
    name: 'Guarani',
    shortName: 'GUA',
    primaryColor: '#15803D',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/6271.png',
  },
  hist_paysandu: {
    id: 'hist_paysandu',
    name: 'Paysandu',
    shortName: 'PAY',
    primaryColor: '#38BDF8',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/10359.png',
  },
  hist_godoy_cruz: {
    id: 'hist_godoy_cruz',
    name: 'Godoy Cruz',
    shortName: 'GOD',
    primaryColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
    crestUrl: 'https://a.espncdn.com/i/teamlogos/soccer/500/7766.png',
  },
  hist_urss: {
    id: 'hist_urss',
    name: 'União Soviética',
    shortName: 'URS',
    primaryColor: '#DC2626',
    secondaryColor: '#FACC15',
  },
};

export type HistoricalWinnerTuple = [year: number, clubId: string];

export const HISTORICAL_CONTINENTAL_CHAMPIONS: Record<ContinentalCupId, HistoricalWinnerTuple[]> = {
  // ==================== CONMEBOL LIBERTADORES (1960–2025) ====================
  LIBERTADORES: [
    [1960, 'penarol_2683'], [1961, 'penarol_2683'], [1962, 'santos_2674'], [1963, 'santos_2674'],
    [1964, 'independiente_11'], [1965, 'independiente_11'], [1966, 'penarol_2683'], [1967, 'racing_club_15'],
    [1968, 'estudiantes_de_la_plata_8'], [1969, 'estudiantes_de_la_plata_8'], [1970, 'estudiantes_de_la_plata_8'],
    [1971, 'nacional_2684'], [1972, 'independiente_11'], [1973, 'independiente_11'], [1974, 'independiente_11'],
    [1975, 'independiente_11'], [1976, 'cruzeiro_2022'], [1977, 'boca_juniors_5'], [1978, 'boca_juniors_5'],
    [1979, 'hist_olimpia'], [1980, 'nacional_2684'], [1981, 'flamengo_819'], [1982, 'penarol_2683'],
    [1983, 'gremio_6273'], [1984, 'independiente_11'], [1985, 'argentinos_juniors_3'], [1986, 'river_plate_16'],
    [1987, 'penarol_2683'], [1988, 'nacional_2684'], [1989, 'hist_atletico_nacional'], [1990, 'hist_olimpia'],
    [1991, 'hist_colo_colo'], [1992, 'sao_paulo_2026'], [1993, 'sao_paulo_2026'], [1994, 'velez_sarsfield_21'],
    [1995, 'gremio_6273'], [1996, 'river_plate_16'], [1997, 'cruzeiro_2022'], [1998, 'vasco_da_gama_3454'],
    [1999, 'palmeiras_2029'], [2000, 'boca_juniors_5'], [2001, 'boca_juniors_5'], [2002, 'hist_olimpia'],
    [2003, 'boca_juniors_5'], [2004, 'hist_once_caldas'], [2005, 'sao_paulo_2026'], [2006, 'internacional_1936'],
    [2007, 'boca_juniors_5'], [2008, 'liga_de_quito_4816'], [2009, 'estudiantes_de_la_plata_8'],
    [2010, 'internacional_1936'], [2011, 'santos_2674'], [2012, 'corinthians_874'], [2013, 'atletico_mg_7632'],
    [2014, 'san_lorenzo_18'], [2015, 'river_plate_16'], [2016, 'hist_atletico_nacional'], [2017, 'gremio_6273'],
    [2018, 'river_plate_16'], [2019, 'flamengo_819'], [2020, 'palmeiras_2029'], [2021, 'palmeiras_2029'],
    [2022, 'flamengo_819'], [2023, 'fluminense_3445'], [2024, 'botafogo_6086'], [2025, 'flamengo_819'],
    [2026, 'palmeiras_2029'],
  ],

  // ==================== CONMEBOL SUL-AMERICANA (2002–2026) ====================
  SUL_AMERICANA: [
    [2002, 'san_lorenzo_18'], [2003, 'hist_cienciano'], [2004, 'boca_juniors_5'], [2005, 'boca_juniors_5'],
    [2006, 'hist_pachuca'], [2007, 'hist_arsenal_sarandi'], [2008, 'internacional_1936'], [2009, 'liga_de_quito_4816'],
    [2010, 'independiente_11'], [2011, 'hist_u_de_chile'], [2012, 'sao_paulo_2026'], [2013, 'lanus_12'],
    [2014, 'river_plate_16'], [2015, 'independiente_santa_fe_5488'], [2016, 'chapecoense_9318'],
    [2017, 'independiente_11'], [2018, 'athletico_pr_3458'], [2019, 'independiente_del_valle_17086'],
    [2020, 'defensa_y_justicia_8950'], [2021, 'athletico_pr_3458'], [2022, 'independiente_del_valle_17086'],
    [2023, 'liga_de_quito_4816'], [2024, 'racing_club_15'], [2025, 'lanus_12'], [2026, 'boca_juniors_5'],
  ],

  // ==================== UEFA CHAMPIONS LEAGUE (1956–2026) ====================
  CHAMPIONS_LEAGUE: [
    [1956, 'real_madrid_86'], [1957, 'real_madrid_86'], [1958, 'real_madrid_86'], [1959, 'real_madrid_86'],
    [1960, 'real_madrid_86'], [1961, 'benfica_1929'], [1962, 'benfica_1929'], [1963, 'ac_milan_103'],
    [1964, 'internazionale_110'], [1965, 'internazionale_110'], [1966, 'real_madrid_86'], [1967, 'celtic_256'],
    [1968, 'manchester_united_360'], [1969, 'ac_milan_103'], [1970, 'feyenoord_rotterdam_142'],
    [1971, 'hist_ajax'], [1972, 'hist_ajax'], [1973, 'hist_ajax'], [1974, 'bayern_munich_132'],
    [1975, 'bayern_munich_132'], [1976, 'bayern_munich_132'], [1977, 'liverpool_364'], [1978, 'liverpool_364'],
    [1979, 'nottingham_forest_393'], [1980, 'nottingham_forest_393'], [1981, 'liverpool_364'],
    [1982, 'aston_villa_362'], [1983, 'hamburg_sv_127'], [1984, 'liverpool_364'], [1985, 'juventus_111'],
    [1986, 'hist_steaua'], [1987, 'fc_porto_437'], [1988, 'psv_eindhoven_148'], [1989, 'ac_milan_103'],
    [1990, 'ac_milan_103'], [1991, 'hist_red_star'], [1992, 'barcelona_83'], [1993, 'marseille_176'],
    [1994, 'ac_milan_103'], [1995, 'hist_ajax'], [1996, 'juventus_111'], [1997, 'borussia_dortmund_124'],
    [1998, 'real_madrid_86'], [1999, 'manchester_united_360'], [2000, 'real_madrid_86'], [2001, 'bayern_munich_132'],
    [2002, 'real_madrid_86'], [2003, 'ac_milan_103'], [2004, 'fc_porto_437'], [2005, 'liverpool_364'],
    [2006, 'barcelona_83'], [2007, 'ac_milan_103'], [2008, 'manchester_united_360'], [2009, 'barcelona_83'],
    [2010, 'internazionale_110'], [2011, 'barcelona_83'], [2012, 'chelsea_363'], [2013, 'bayern_munich_132'],
    [2014, 'real_madrid_86'], [2015, 'barcelona_83'], [2016, 'real_madrid_86'], [2017, 'real_madrid_86'],
    [2018, 'real_madrid_86'], [2019, 'liverpool_364'], [2020, 'bayern_munich_132'], [2021, 'chelsea_363'],
    [2022, 'real_madrid_86'], [2023, 'manchester_city_382'], [2024, 'real_madrid_86'], [2025, 'paris_saint_germain_160'],
    [2026, 'paris_saint_germain_160'],
  ],

  // ==================== UEFA EUROPA LEAGUE / COPA DA UEFA (1972–2026) ====================
  EUROPA_LEAGUE: [
    [1972, 'tottenham_hotspur_367'], [1973, 'liverpool_364'], [1974, 'feyenoord_rotterdam_142'],
    [1975, 'borussia_monchengladbach_268'], [1976, 'liverpool_364'], [1977, 'juventus_111'],
    [1978, 'psv_eindhoven_148'], [1979, 'borussia_monchengladbach_268'], [1980, 'eintracht_frankfurt_125'],
    [1981, 'tottenham_hotspur_367'], [1982, 'hist_ifk_goteborg'], [1983, 'anderlecht_441'],
    [1984, 'tottenham_hotspur_367'], [1985, 'real_madrid_86'], [1986, 'real_madrid_86'],
    [1987, 'hist_ifk_goteborg'], [1988, 'bayer_leverkusen_131'], [1989, 'napoli_114'],
    [1990, 'juventus_111'], [1991, 'internazionale_110'], [1992, 'hist_ajax'], [1993, 'juventus_111'],
    [1994, 'internazionale_110'], [1995, 'parma_115'], [1996, 'bayern_munich_132'], [1997, 'internazionale_110'],
    [1998, 'internazionale_110'], [1999, 'parma_115'], [2000, 'galatasaray_432'], [2001, 'liverpool_364'],
    [2002, 'feyenoord_rotterdam_142'], [2003, 'fc_porto_437'], [2004, 'valencia_94'], [2005, 'hist_cska'],
    [2006, 'sevilla_243'], [2007, 'sevilla_243'], [2008, 'hist_zenit'], [2009, 'shakhtar_donetsk_493'],
    [2010, 'atletico_madrid_1068'], [2011, 'fc_porto_437'], [2012, 'atletico_madrid_1068'],
    [2013, 'chelsea_363'], [2014, 'sevilla_243'], [2015, 'sevilla_243'], [2016, 'sevilla_243'],
    [2017, 'manchester_united_360'], [2018, 'atletico_madrid_1068'], [2019, 'chelsea_363'],
    [2020, 'sevilla_243'], [2021, 'villarreal_102'], [2022, 'eintracht_frankfurt_125'],
    [2023, 'sevilla_243'], [2024, 'atalanta_105'], [2025, 'tottenham_hotspur_367'], [2026, 'aston_villa_362'],
  ],
};

export const HISTORICAL_INTERNATIONAL_CHAMPIONS: Partial<
  Record<InternationalCompId, HistoricalWinnerTuple[]>
> = {
  // ==================== COPA DO MUNDO FIFA (1930–2026) ====================
  WORLD_CUP: [
    [1930, 'nt_uru'], [1934, 'nt_ita'], [1938, 'nt_ita'], [1950, 'nt_uru'],
    [1954, 'nt_ger'], [1958, 'nt_bra'], [1962, 'nt_bra'], [1966, 'nt_eng'],
    [1970, 'nt_bra'], [1974, 'nt_ger'], [1978, 'nt_arg'], [1982, 'nt_ita'],
    [1986, 'nt_arg'], [1990, 'nt_ger'], [1994, 'nt_bra'], [1998, 'nt_fra'],
    [2002, 'nt_bra'], [2006, 'nt_ita'], [2010, 'nt_esp'], [2014, 'nt_ger'],
    [2018, 'nt_fra'], [2022, 'nt_arg'], [2026, 'nt_esp'],
  ],

  // ==================== CONMEBOL COPA AMÉRICA (1959–2024) ====================
  COPA_AMERICA: [
    [1959, 'nt_arg'], [1963, 'nt_bol'], [1967, 'nt_uru'], [1975, 'nt_per'],
    [1979, 'nt_par'], [1983, 'nt_uru'], [1987, 'nt_uru'], [1989, 'nt_bra'],
    [1991, 'nt_arg'], [1993, 'nt_arg'], [1995, 'nt_uru'], [1997, 'nt_bra'],
    [1999, 'nt_bra'], [2001, 'nt_col'], [2004, 'nt_bra'], [2007, 'nt_bra'],
    [2011, 'nt_uru'], [2015, 'nt_chi'], [2016, 'nt_chi'], [2019, 'nt_bra'],
    [2021, 'nt_arg'], [2024, 'nt_arg'],
  ],

  // ==================== UEFA EUROCOPA (1960–2024) ====================
  EURO_CUP: [
    [1960, 'hist_urss'], [1964, 'nt_esp'], [1968, 'nt_ita'], [1972, 'nt_ger'],
    [1976, 'nt_cze'], [1980, 'nt_ger'], [1984, 'nt_fra'], [1988, 'nt_ned'],
    [1992, 'nt_den'], [1996, 'nt_ger'], [2000, 'nt_fra'], [2004, 'nt_gre'],
    [2008, 'nt_esp'], [2012, 'nt_esp'], [2016, 'nt_por'], [2020, 'nt_ita'],
    [2024, 'nt_esp'],
  ],

  // ==================== LIGA DAS NAÇÕES (2019–2025) ====================
  NATIONS_LEAGUE: [
    [2019, 'nt_por'], [2021, 'nt_fra'], [2023, 'nt_esp'], [2025, 'nt_por'],
  ],
};

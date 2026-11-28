import { LeagueId } from '../../leagues/leagues';
import { HistoricalWinnerTuple } from './historicalContinentalAndIntl';

export const HISTORICAL_LEAGUE_CHAMPIONS: Partial<Record<LeagueId, HistoricalWinnerTuple[]>> = {
  // ==================== BRASILEIRÃO SÉRIE A (1959–2026 • Todos os Campeões Unificados CBF) ====================
  BRA_1: [
    [1959, 'bahia_9967'], [1960, 'palmeiras_2029'], [1961, 'santos_2674'], [1962, 'santos_2674'],
    [1963, 'santos_2674'], [1964, 'santos_2674'], [1965, 'santos_2674'], [1966, 'cruzeiro_2022'],
    [1967, 'palmeiras_2029'], [1968, 'santos_2674'], [1969, 'palmeiras_2029'], [1970, 'fluminense_3445'],
    [1971, 'atletico_mg_7632'], [1972, 'palmeiras_2029'], [1973, 'palmeiras_2029'], [1974, 'vasco_da_gama_3454'],
    [1975, 'internacional_1936'], [1976, 'internacional_1936'], [1977, 'sao_paulo_2026'], [1978, 'hist_guarani_sp'],
    [1979, 'internacional_1936'], [1980, 'flamengo_819'], [1981, 'gremio_6273'], [1982, 'flamengo_819'],
    [1983, 'flamengo_819'], [1984, 'fluminense_3445'], [1985, 'coritiba_3456'], [1986, 'sao_paulo_2026'],
    [1987, 'sport_7635'], [1988, 'bahia_9967'], [1989, 'vasco_da_gama_3454'], [1990, 'corinthians_874'],
    [1991, 'sao_paulo_2026'], [1992, 'flamengo_819'], [1993, 'palmeiras_2029'], [1994, 'palmeiras_2029'],
    [1995, 'botafogo_6086'], [1996, 'gremio_6273'], [1997, 'vasco_da_gama_3454'], [1998, 'corinthians_874'],
    [1999, 'corinthians_874'], [2000, 'vasco_da_gama_3454'], [2001, 'athletico_pr_3458'], [2002, 'santos_2674'],
    [2003, 'cruzeiro_2022'], [2004, 'santos_2674'], [2005, 'corinthians_874'], [2006, 'sao_paulo_2026'],
    [2007, 'sao_paulo_2026'], [2008, 'sao_paulo_2026'], [2009, 'flamengo_819'], [2010, 'fluminense_3445'],
    [2011, 'corinthians_874'], [2012, 'fluminense_3445'], [2013, 'cruzeiro_2022'], [2014, 'cruzeiro_2022'],
    [2015, 'corinthians_874'], [2016, 'palmeiras_2029'], [2017, 'corinthians_874'], [2018, 'palmeiras_2029'],
    [2019, 'flamengo_819'], [2020, 'flamengo_819'], [2021, 'atletico_mg_7632'], [2022, 'palmeiras_2029'],
    [2023, 'palmeiras_2029'], [2024, 'botafogo_6086'], [2025, 'flamengo_819'], [2026, 'flamengo_819'],
  ],

  // ==================== BRASILEIRÃO SÉRIE B (2001–2026) ====================
  BRA_2: [
    [2001, 'hist_paysandu'], [2002, 'criciuma_9971'], [2003, 'palmeiras_2029'], [2004, 'botafogo_sp_10281'],
    [2005, 'gremio_6273'], [2006, 'atletico_mg_7632'], [2007, 'coritiba_3456'], [2008, 'corinthians_874'],
    [2009, 'vasco_da_gama_3454'], [2010, 'coritiba_3456'], [2011, 'sport_7635'], [2012, 'goias_3395'],
    [2013, 'palmeiras_2029'], [2014, 'avai_9966'], [2015, 'botafogo_6086'], [2016, 'atletico_goianiense_10357'],
    [2017, 'america_mineiro_6154'], [2018, 'fortaleza_6272'], [2019, 'red_bull_bragantino_6079'],
    [2020, 'chapecoense_9318'], [2021, 'botafogo_6086'], [2022, 'cruzeiro_2022'], [2023, 'vitoria_3457'],
    [2024, 'santos_2674'], [2025, 'coritiba_3456'], [2026, 'novorizontino_18127'],
  ],

  // ==================== LIGA PROFESIONAL ARGENTINA (1980–2026) ====================
  ARG_1: [
    [1980, 'river_plate_16'], [1981, 'boca_juniors_5'], [1982, 'estudiantes_de_la_plata_8'], [1983, 'independiente_11'],
    [1984, 'argentinos_juniors_3'], [1985, 'argentinos_juniors_3'], [1986, 'river_plate_16'], [1987, 'rosario_central_17'],
    [1988, 'newell_s_old_boys_14'], [1989, 'independiente_11'], [1990, 'river_plate_16'], [1991, 'newell_s_old_boys_14'],
    [1992, 'boca_juniors_5'], [1993, 'velez_sarsfield_21'], [1994, 'river_plate_16'], [1995, 'san_lorenzo_18'],
    [1996, 'velez_sarsfield_21'], [1997, 'river_plate_16'], [1998, 'boca_juniors_5'], [1999, 'boca_juniors_5'],
    [2000, 'river_plate_16'], [2001, 'racing_club_15'], [2002, 'independiente_11'], [2003, 'boca_juniors_5'],
    [2004, 'river_plate_16'], [2005, 'velez_sarsfield_21'], [2006, 'estudiantes_de_la_plata_8'], [2007, 'lanus_12'],
    [2008, 'boca_juniors_5'], [2009, 'banfield_235'], [2010, 'argentinos_juniors_3'], [2011, 'boca_juniors_5'],
    [2012, 'velez_sarsfield_21'], [2013, 'newell_s_old_boys_14'], [2014, 'racing_club_15'], [2015, 'boca_juniors_5'],
    [2016, 'lanus_12'], [2017, 'boca_juniors_5'], [2018, 'boca_juniors_5'], [2019, 'racing_club_15'],
    [2020, 'boca_juniors_5'], [2021, 'river_plate_16'], [2022, 'boca_juniors_5'], [2023, 'river_plate_16'],
    [2024, 'velez_sarsfield_21'], [2025, 'platense_7764'], [2026, 'boca_juniors_5'],
  ],

  ARG_2: [
    [2018, 'aldosivi_9739'], [2019, 'sarmiento_junin_10158'], [2021, 'tigre_7767'],
    [2022, 'belgrano_cordoba_4'], [2023, 'independiente_rivadavia_9744'], [2024, 'aldosivi_9739'],
    [2025, 'gimnasia_mendoza_11972'], [2026, 'hist_godoy_cruz'],
  ],

  // ==================== PREMIER LEAGUE / INGLÊS (1970–2026) ====================
  ENG_1: [
    [1970, 'everton_368'], [1971, 'arsenal_359'], [1972, 'derby_county_374'], [1973, 'liverpool_364'],
    [1974, 'leeds_united_357'], [1975, 'derby_county_374'], [1976, 'liverpool_364'], [1977, 'liverpool_364'],
    [1978, 'nottingham_forest_393'], [1979, 'liverpool_364'], [1980, 'liverpool_364'], [1981, 'aston_villa_362'],
    [1982, 'liverpool_364'], [1983, 'liverpool_364'], [1984, 'liverpool_364'], [1985, 'everton_368'],
    [1986, 'liverpool_364'], [1987, 'everton_368'], [1988, 'liverpool_364'], [1989, 'arsenal_359'],
    [1990, 'liverpool_364'], [1991, 'arsenal_359'], [1992, 'leeds_united_357'], [1993, 'manchester_united_360'],
    [1994, 'manchester_united_360'], [1995, 'blackburn_rovers_365'], [1996, 'manchester_united_360'],
    [1997, 'manchester_united_360'], [1998, 'arsenal_359'], [1999, 'manchester_united_360'],
    [2000, 'manchester_united_360'], [2001, 'manchester_united_360'], [2002, 'arsenal_359'],
    [2003, 'manchester_united_360'], [2004, 'arsenal_359'], [2005, 'chelsea_363'], [2006, 'chelsea_363'],
    [2007, 'manchester_united_360'], [2008, 'manchester_united_360'], [2009, 'manchester_united_360'],
    [2010, 'chelsea_363'], [2011, 'manchester_united_360'], [2012, 'manchester_city_382'],
    [2013, 'manchester_united_360'], [2014, 'manchester_city_382'], [2015, 'chelsea_363'],
    [2016, 'hist_leicester'], [2017, 'chelsea_363'], [2018, 'manchester_city_382'], [2019, 'manchester_city_382'],
    [2020, 'liverpool_364'], [2021, 'manchester_city_382'], [2022, 'manchester_city_382'],
    [2023, 'manchester_city_382'], [2024, 'manchester_city_382'], [2025, 'liverpool_364'], [2026, 'arsenal_359'],
  ],

  ENG_2: [
    [2018, 'wolverhampton_wanderers_380'], [2019, 'norwich_city_381'], [2020, 'leeds_united_357'],
    [2021, 'norwich_city_381'], [2023, 'burnley_379'], [2024, 'hist_leicester'],
    [2025, 'leeds_united_357'], [2026, 'coventry_city_388'],
  ],

  // ==================== LALIGA ESPANHOLA (1970–2026) ====================
  ESP_1: [
    [1970, 'atletico_madrid_1068'], [1971, 'valencia_94'], [1972, 'real_madrid_86'], [1973, 'atletico_madrid_1068'],
    [1974, 'barcelona_83'], [1975, 'real_madrid_86'], [1976, 'real_madrid_86'], [1977, 'atletico_madrid_1068'],
    [1978, 'real_madrid_86'], [1979, 'real_madrid_86'], [1980, 'real_madrid_86'], [1981, 'real_sociedad_89'],
    [1982, 'real_sociedad_89'], [1983, 'athletic_club_93'], [1984, 'athletic_club_93'], [1985, 'barcelona_83'],
    [1986, 'real_madrid_86'], [1987, 'real_madrid_86'], [1988, 'real_madrid_86'], [1989, 'real_madrid_86'],
    [1990, 'real_madrid_86'], [1991, 'barcelona_83'], [1992, 'barcelona_83'], [1993, 'barcelona_83'],
    [1994, 'barcelona_83'], [1995, 'real_madrid_86'], [1996, 'atletico_madrid_1068'], [1997, 'real_madrid_86'],
    [1998, 'barcelona_83'], [1999, 'barcelona_83'], [2000, 'deportivo_90'], [2001, 'real_madrid_86'],
    [2002, 'valencia_94'], [2003, 'real_madrid_86'], [2004, 'valencia_94'], [2005, 'barcelona_83'],
    [2006, 'barcelona_83'], [2007, 'real_madrid_86'], [2008, 'real_madrid_86'], [2009, 'barcelona_83'],
    [2010, 'barcelona_83'], [2011, 'barcelona_83'], [2012, 'real_madrid_86'], [2013, 'barcelona_83'],
    [2014, 'atletico_madrid_1068'], [2015, 'barcelona_83'], [2016, 'barcelona_83'], [2017, 'real_madrid_86'],
    [2018, 'barcelona_83'], [2019, 'barcelona_83'], [2020, 'real_madrid_86'], [2021, 'atletico_madrid_1068'],
    [2022, 'real_madrid_86'], [2023, 'barcelona_83'], [2024, 'real_madrid_86'], [2025, 'barcelona_83'],
    [2026, 'barcelona_83'],
  ],

  ESP_2: [
    [2021, 'espanyol_88'], [2022, 'almeria_6832'], [2023, 'granada_3747'],
    [2024, 'leganes_17534'], [2025, 'levante_1538'], [2026, 'racing_santander_87'],
  ],

  // ==================== SERIE A ITALIANA (1970–2026) ====================
  ITA_1: [
    [1970, 'cagliari_2925'], [1971, 'internazionale_110'], [1972, 'juventus_111'], [1973, 'juventus_111'],
    [1974, 'lazio_112'], [1975, 'juventus_111'], [1976, 'torino_239'], [1977, 'juventus_111'],
    [1978, 'juventus_111'], [1979, 'ac_milan_103'], [1980, 'internazionale_110'], [1981, 'juventus_111'],
    [1982, 'juventus_111'], [1983, 'as_roma_104'], [1984, 'juventus_111'], [1985, 'hellas_verona_119'],
    [1986, 'juventus_111'], [1987, 'napoli_114'], [1988, 'ac_milan_103'], [1989, 'internazionale_110'],
    [1990, 'napoli_114'], [1991, 'sampdoria_2734'], [1992, 'ac_milan_103'], [1993, 'ac_milan_103'],
    [1994, 'ac_milan_103'], [1995, 'juventus_111'], [1996, 'ac_milan_103'], [1997, 'juventus_111'],
    [1998, 'juventus_111'], [1999, 'ac_milan_103'], [2000, 'lazio_112'], [2001, 'as_roma_104'],
    [2002, 'juventus_111'], [2003, 'juventus_111'], [2004, 'ac_milan_103'], [2006, 'internazionale_110'],
    [2007, 'internazionale_110'], [2008, 'internazionale_110'], [2009, 'internazionale_110'],
    [2010, 'internazionale_110'], [2011, 'ac_milan_103'], [2012, 'juventus_111'], [2013, 'juventus_111'],
    [2014, 'juventus_111'], [2015, 'juventus_111'], [2016, 'juventus_111'], [2017, 'juventus_111'],
    [2018, 'juventus_111'], [2019, 'juventus_111'], [2020, 'juventus_111'], [2021, 'internazionale_110'],
    [2022, 'ac_milan_103'], [2023, 'napoli_114'], [2024, 'internazionale_110'], [2025, 'napoli_114'],
    [2026, 'internazionale_110'],
  ],

  ITA_2: [
    [2020, 'benevento_4059'], [2021, 'empoli_2574'], [2022, 'lecce_113'],
    [2023, 'frosinone_4057'], [2024, 'parma_115'], [2025, 'sassuolo_3997'], [2026, 'venezia_17530'],
  ],

  // ==================== BUNDESLIGA ALEMÃ (1964–2026) ====================
  GER_1: [
    [1964, 'fc_cologne_122'], [1965, 'werder_bremen_137'], [1969, 'bayern_munich_132'],
    [1970, 'borussia_monchengladbach_268'], [1971, 'borussia_monchengladbach_268'], [1972, 'bayern_munich_132'],
    [1973, 'bayern_munich_132'], [1974, 'bayern_munich_132'], [1975, 'borussia_monchengladbach_268'],
    [1976, 'borussia_monchengladbach_268'], [1977, 'borussia_monchengladbach_268'], [1978, 'fc_cologne_122'],
    [1979, 'hamburg_sv_127'], [1980, 'bayern_munich_132'], [1981, 'bayern_munich_132'], [1982, 'hamburg_sv_127'],
    [1983, 'hamburg_sv_127'], [1984, 'vfb_stuttgart_134'], [1985, 'bayern_munich_132'], [1986, 'bayern_munich_132'],
    [1987, 'bayern_munich_132'], [1988, 'werder_bremen_137'], [1989, 'bayern_munich_132'], [1990, 'bayern_munich_132'],
    [1991, 'kaiserslautern_130'], [1992, 'vfb_stuttgart_134'], [1993, 'werder_bremen_137'], [1994, 'bayern_munich_132'],
    [1995, 'borussia_dortmund_124'], [1996, 'borussia_dortmund_124'], [1997, 'bayern_munich_132'],
    [1998, 'kaiserslautern_130'], [1999, 'bayern_munich_132'], [2000, 'bayern_munich_132'], [2001, 'bayern_munich_132'],
    [2002, 'borussia_dortmund_124'], [2003, 'bayern_munich_132'], [2004, 'werder_bremen_137'],
    [2005, 'bayern_munich_132'], [2006, 'bayern_munich_132'], [2007, 'vfb_stuttgart_134'],
    [2008, 'bayern_munich_132'], [2009, 'vfl_wolfsburg_138'], [2010, 'bayern_munich_132'],
    [2011, 'borussia_dortmund_124'], [2012, 'borussia_dortmund_124'], [2013, 'bayern_munich_132'],
    [2014, 'bayern_munich_132'], [2015, 'bayern_munich_132'], [2016, 'bayern_munich_132'],
    [2017, 'bayern_munich_132'], [2018, 'bayern_munich_132'], [2019, 'bayern_munich_132'],
    [2020, 'bayern_munich_132'], [2021, 'bayern_munich_132'], [2022, 'bayern_munich_132'],
    [2023, 'bayern_munich_132'], [2024, 'bayer_leverkusen_131'], [2025, 'bayern_munich_132'],
    [2026, 'bayern_munich_132'],
  ],

  GER_2: [
    [2019, 'fc_cologne_122'], [2020, 'arminia_bielefeld_2506'], [2021, 'vfl_bochum_121'],
    [2022, 'schalke_04_133'], [2023, '1_fc_heidenheim_1846_6418'], [2024, 'st_pauli_270'],
    [2025, 'fc_cologne_122'], [2026, 'schalke_04_133'],
  ],

  // ==================== LIGUE 1 FRANCESA (1970–2026) ====================
  FRA_1: [
    [1970, 'saint_etienne_178'], [1971, 'marseille_176'], [1972, 'marseille_176'], [1973, 'nantes_165'],
    [1974, 'saint_etienne_178'], [1975, 'saint_etienne_178'], [1976, 'saint_etienne_178'], [1977, 'nantes_165'],
    [1978, 'as_monaco_174'], [1979, 'strasbourg_180'], [1980, 'nantes_165'], [1981, 'saint_etienne_178'],
    [1982, 'as_monaco_174'], [1983, 'nantes_165'], [1984, 'hist_bordeaux'], [1985, 'hist_bordeaux'],
    [1986, 'paris_saint_germain_160'], [1987, 'hist_bordeaux'], [1988, 'as_monaco_174'], [1989, 'marseille_176'],
    [1990, 'marseille_176'], [1991, 'marseille_176'], [1992, 'marseille_176'], [1994, 'paris_saint_germain_160'],
    [1995, 'nantes_165'], [1996, 'aj_auxerre_172'], [1997, 'as_monaco_174'], [1998, 'lens_175'],
    [1999, 'hist_bordeaux'], [2000, 'as_monaco_174'], [2001, 'nantes_165'], [2002, 'lyon_167'],
    [2003, 'lyon_167'], [2004, 'lyon_167'], [2005, 'lyon_167'], [2006, 'lyon_167'],
    [2007, 'lyon_167'], [2008, 'lyon_167'], [2009, 'hist_bordeaux'], [2010, 'marseille_176'],
    [2011, 'lille_166'], [2012, 'montpellier_274'], [2013, 'paris_saint_germain_160'], [2014, 'paris_saint_germain_160'],
    [2015, 'paris_saint_germain_160'], [2016, 'paris_saint_germain_160'], [2017, 'as_monaco_174'],
    [2018, 'paris_saint_germain_160'], [2019, 'paris_saint_germain_160'], [2020, 'paris_saint_germain_160'],
    [2021, 'lille_166'], [2022, 'paris_saint_germain_160'], [2023, 'paris_saint_germain_160'],
    [2024, 'paris_saint_germain_160'], [2025, 'paris_saint_germain_160'], [2026, 'paris_saint_germain_160'],
  ],

  FRA_2: [
    [2020, 'lorient_273'], [2021, 'troyes_170'], [2022, 'toulouse_179'],
    [2023, 'le_havre_ac_3236'], [2024, 'aj_auxerre_172'], [2025, 'lorient_273'], [2026, 'troyes_170'],
  ],

  // ==================== PRIMEIRA LIGA PORTUGUESA (1970–2026) ====================
  POR_1: [
    [1970, 'sporting_cp_2250'], [1971, 'benfica_1929'], [1972, 'benfica_1929'], [1973, 'benfica_1929'],
    [1974, 'sporting_cp_2250'], [1975, 'benfica_1929'], [1976, 'benfica_1929'], [1977, 'benfica_1929'],
    [1978, 'fc_porto_437'], [1979, 'fc_porto_437'], [1980, 'sporting_cp_2250'], [1981, 'benfica_1929'],
    [1982, 'sporting_cp_2250'], [1983, 'benfica_1929'], [1984, 'benfica_1929'], [1985, 'fc_porto_437'],
    [1986, 'fc_porto_437'], [1987, 'benfica_1929'], [1988, 'fc_porto_437'], [1989, 'benfica_1929'],
    [1990, 'fc_porto_437'], [1991, 'benfica_1929'], [1992, 'fc_porto_437'], [1993, 'fc_porto_437'],
    [1994, 'benfica_1929'], [1995, 'fc_porto_437'], [1996, 'fc_porto_437'], [1997, 'fc_porto_437'],
    [1998, 'fc_porto_437'], [1999, 'fc_porto_437'], [2000, 'sporting_cp_2250'], [2001, 'hist_boavista'],
    [2002, 'sporting_cp_2250'], [2003, 'fc_porto_437'], [2004, 'fc_porto_437'], [2005, 'benfica_1929'],
    [2006, 'fc_porto_437'], [2007, 'fc_porto_437'], [2008, 'fc_porto_437'], [2009, 'fc_porto_437'],
    [2010, 'benfica_1929'], [2011, 'fc_porto_437'], [2012, 'fc_porto_437'], [2013, 'fc_porto_437'],
    [2014, 'benfica_1929'], [2015, 'benfica_1929'], [2016, 'benfica_1929'], [2017, 'benfica_1929'],
    [2018, 'fc_porto_437'], [2019, 'benfica_1929'], [2020, 'fc_porto_437'], [2021, 'sporting_cp_2250'],
    [2022, 'fc_porto_437'], [2023, 'benfica_1929'], [2024, 'sporting_cp_2250'], [2025, 'sporting_cp_2250'],
    [2026, 'fc_porto_437'],
  ],

  POR_2: [
    [2020, 'c_d_nacional_3472'], [2021, 'estoril_12216'], [2022, 'rio_ave_3822'],
    [2023, 'moreirense_3696'], [2024, 'santa_clara_12215'], [2025, 'tondela_12706'],
    [2026, 'maritimo_552'],
  ],

  // ==================== MLS (1996–2026) ====================
  USA_1: [
    [1996, 'd_c_united_193'], [1997, 'd_c_united_193'], [1998, 'chicago_fire_fc_182'],
    [1999, 'd_c_united_193'], [2000, 'sporting_kansas_city_186'], [2001, 'san_jose_earthquakes_191'],
    [2002, 'la_galaxy_187'], [2003, 'san_jose_earthquakes_191'], [2004, 'd_c_united_193'],
    [2005, 'la_galaxy_187'], [2006, 'houston_dynamo_fc_6077'], [2007, 'houston_dynamo_fc_6077'],
    [2008, 'columbus_crew_183'], [2009, 'real_salt_lake_4771'], [2010, 'colorado_rapids_184'],
    [2011, 'la_galaxy_187'], [2012, 'la_galaxy_187'], [2013, 'sporting_kansas_city_186'],
    [2014, 'la_galaxy_187'], [2015, 'portland_timbers_9723'], [2016, 'seattle_sounders_fc_9726'],
    [2017, 'toronto_fc_7318'], [2018, 'atlanta_united_fc_18418'], [2019, 'seattle_sounders_fc_9726'],
    [2020, 'columbus_crew_183'], [2021, 'new_york_city_fc_17606'], [2022, 'lafc_18966'],
    [2023, 'columbus_crew_183'], [2024, 'la_galaxy_187'], [2025, 'inter_miami_cf_20232'],
    [2026, 'nashville_sc_18986'],
  ],
};

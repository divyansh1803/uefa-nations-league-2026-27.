import { FixtureMatch, InternationalStadium } from '../types/competition';

export interface MatchVenueInfo {
  venueName: string;
  venueCity: string;
  isNeutralVenue?: boolean;
}

// Official 2026-27 UEFA Nations League match-by-match stadium & city assignments
export const MATCH_VENUE_OVERRIDES: Record<string, MatchVenueInfo> = {
  // Group A1 (France, Belgium, Italy, Türkiye)
  'A1-MD1-ITA-BEL': { venueName: 'Stadio Olimpico', venueCity: 'Rome, Italy' },
  'A1-MD1-TUR-FRA': { venueName: 'Kocaeli Stadium', venueCity: 'İzmit, Türkiye' },
  'A1-MD2-BEL-FRA': { venueName: 'King Baudouin Stadium', venueCity: 'Brussels, Belgium' },
  'A1-MD2-TUR-ITA': { venueName: 'Centennial Atatürk Stadium', venueCity: 'Bursa, Türkiye' },
  'A1-MD3-BEL-TUR': { venueName: 'Stade Maurice Dufrasne', venueCity: 'Liège, Belgium' },
  'A1-MD3-FRA-ITA': { venueName: 'Stade de France', venueCity: 'Saint-Denis, France' },
  'A1-MD4-FRA-BEL': { venueName: 'Stade de France', venueCity: 'Saint-Denis, France' },
  'A1-MD4-ITA-TUR': { venueName: "Stadio Renato Dall'Ara", venueCity: 'Bologna, Italy' },
  'A1-MD5-TUR-BEL': { venueName: 'Gürsel Aksel Stadium', venueCity: 'İzmir, Türkiye' },
  'A1-MD5-ITA-FRA': { venueName: 'San Siro', venueCity: 'Milan, Italy' },
  'A1-MD6-BEL-ITA': { venueName: 'King Baudouin Stadium', venueCity: 'Brussels, Belgium' },
  'A1-MD6-FRA-TUR': { venueName: 'Stade Atlantique', venueCity: 'Bordeaux, France' },

  // Group A2 (Germany, Netherlands, Greece, Serbia)
  'A2-MD1-NED-GER': { venueName: 'Johan Cruyff Arena', venueCity: 'Amsterdam, Netherlands' },
  'A2-MD1-SRB-GRE': { venueName: 'Rajko Mitić Stadium', venueCity: 'Belgrade, Serbia' },
  'A2-MD2-SRB-NED': { venueName: 'Rajko Mitić Stadium', venueCity: 'Belgrade, Serbia' },
  'A2-MD2-GER-GRE': { venueName: 'WWK Arena', venueCity: 'Augsburg, Germany' },
  'A2-MD3-GER-SRB': { venueName: 'Allianz Arena', venueCity: 'Munich, Germany' },
  'A2-MD3-GRE-NED': { venueName: 'Toumba Stadium', venueCity: 'Thessaloniki, Greece' },
  'A2-MD4-GRE-GER': { venueName: 'Toumba Stadium', venueCity: 'Thessaloniki, Greece' },
  'A2-MD4-NED-SRB': { venueName: 'Philips Stadium', venueCity: 'Eindhoven, Netherlands' },
  'A2-MD5-SRB-GER': { venueName: 'Rajko Mitić Stadium', venueCity: 'Belgrade, Serbia' },
  'A2-MD5-NED-GRE': { venueName: 'Johan Cruyff Arena', venueCity: 'Amsterdam, Netherlands' },
  'A2-MD6-GER-NED': { venueName: 'Olympiastadion', venueCity: 'Berlin, Germany' },
  'A2-MD6-GRE-SRB': { venueName: 'Panthessaliko Stadium', venueCity: 'Volos (Nea Ionia), Greece' },

  // Group A3 (Spain, England, Croatia, Czechia)
  'A3-MD1-CZE-CRO': { venueName: 'Fortuna Arena', venueCity: 'Prague, Czechia' },
  'A3-MD1-ENG-ESP': { venueName: 'Wembley Stadium', venueCity: 'London, England' },
  'A3-MD2-CZE-ENG': { venueName: 'Fortuna Arena', venueCity: 'Prague, Czechia' },
  'A3-MD2-ESP-CRO': { venueName: 'Estadio Ramón Sánchez-Pizjuán', venueCity: 'Seville, Spain' },
  'A3-MD3-ESP-CZE': { venueName: 'Estadio Carlos Tartiere', venueCity: 'Oviedo, Spain' },
  'A3-MD4-CRO-ESP': { venueName: 'Stadion Poljud', venueCity: 'Split, Croatia' },
  'A3-MD5-CZE-ESP': { venueName: 'Stadion Letná (epet ARENA)', venueCity: 'Prague, Czechia' },
  'A3-MD6-ESP-ENG': { venueName: 'Riyadh Air Metropolitano', venueCity: 'Madrid, Spain' },

  // Group A4 (Portugal, Norway, Denmark, Wales)
  'A4-MD1-POR-WAL': { venueName: 'Estádio José Alvalade', venueCity: 'Lisbon, Portugal' },
  'A4-MD1-NOR-DEN': { venueName: 'Ullevaal Stadion', venueCity: 'Oslo, Norway' },
  'A4-MD2-NOR-POR': { venueName: 'Ullevaal Stadion', venueCity: 'Oslo, Norway' },
  'A4-MD2-DEN-WAL': { venueName: 'Parken Stadium', venueCity: 'Copenhagen, Denmark' },
  'A4-MD3-DEN-POR': { venueName: 'Parken Stadium', venueCity: 'Copenhagen, Denmark' },
  'A4-MD3-WAL-NOR': { venueName: 'Cardiff City Stadium', venueCity: 'Cardiff, Wales' },
  'A4-MD4-POR-NOR': { venueName: 'Estádio José Alvalade', venueCity: 'Lisbon, Portugal' },
  'A4-MD4-WAL-DEN': { venueName: 'Cardiff City Stadium', venueCity: 'Cardiff, Wales' },
  'A4-MD5-POR-DEN': { venueName: 'Estádio Municipal de Braga', venueCity: 'Braga, Portugal' },
  'A4-MD5-NOR-WAL': { venueName: 'Ullevaal Stadion', venueCity: 'Oslo, Norway' },
  'A4-MD6-WAL-POR': { venueName: 'Cardiff City Stadium', venueCity: 'Cardiff, Wales' },
  'A4-MD6-DEN-NOR': { venueName: 'Parken Stadium', venueCity: 'Copenhagen, Denmark' },

  // Group B1 (Switzerland, Slovenia, Scotland, North Macedonia)
  'B1-MD1-SVN-SCO': { venueName: 'Stožice Stadium', venueCity: 'Ljubljana' },
  'B1-MD1-MKD-SUI': { venueName: 'Toše Proeski Arena', venueCity: 'Skopje' },
  'B1-MD2-SCO-SUI': { venueName: 'Hampden Park', venueCity: 'Glasgow' },
  'B1-MD2-SVN-MKD': { venueName: 'Stožice Stadium', venueCity: 'Ljubljana' },
  'B1-MD3-MKD-SCO': { venueName: 'Toše Proeski Arena', venueCity: 'Skopje' },
  'B1-MD3-SUI-SVN': { venueName: 'Thermoplan Arena (Swissporarena)', venueCity: 'Lucerne' },
  'B1-MD4-SCO-SVN': { venueName: 'Hampden Park', venueCity: 'Glasgow' },
  'B1-MD4-SUI-MKD': { venueName: 'Thermoplan Arena (Swissporarena)', venueCity: 'Lucerne' },
  'B1-MD5-SCO-MKD': { venueName: 'Hampden Park', venueCity: 'Glasgow' },
  'B1-MD5-SVN-SUI': { venueName: 'Ljudski vrt', venueCity: 'Maribor' },
  'B1-MD6-MKD-SVN': { venueName: 'Toše Proeski Arena', venueCity: 'Skopje' },
  'B1-MD6-SUI-SCO': { venueName: 'Sitterstadion (kybunpark)', venueCity: 'St. Gallen' },

  // Group B2 (Northern Ireland, Hungary, Ukraine, Georgia)
  'B2-MD1-GEO-NIR': { venueName: 'Boris Paichadze Dinamo Arena', venueCity: 'Tbilisi' },
  'B2-MD1-HUN-UKR': { venueName: 'Puskás Aréna', venueCity: 'Budapest' },
  'B2-MD2-GEO-UKR': { venueName: 'Boris Paichadze Dinamo Arena', venueCity: 'Tbilisi' },
  'B2-MD2-NIR-HUN': { venueName: 'Windsor Park', venueCity: 'Belfast' },
  'B2-MD3-HUN-GEO': { venueName: 'Puskás Aréna', venueCity: 'Budapest' },
  'B2-MD3-UKR-NIR': { venueName: 'Anton Malatinský Stadium', venueCity: 'Trnava', isNeutralVenue: true },
  'B2-MD4-NIR-GEO': { venueName: 'Windsor Park', venueCity: 'Belfast' },
  'B2-MD4-UKR-HUN': { venueName: 'Anton Malatinský Stadium', venueCity: 'Trnava', isNeutralVenue: true },
  'B2-MD5-GEO-HUN': { venueName: 'Boris Paichadze Dinamo Arena', venueCity: 'Tbilisi' },
  'B2-MD5-NIR-UKR': { venueName: 'Windsor Park', venueCity: 'Belfast' },
  'B2-MD6-HUN-NIR': { venueName: 'Puskás Aréna', venueCity: 'Budapest' },
  'B2-MD6-UKR-GEO': { venueName: 'Košická futbalová aréna', venueCity: 'Košice', isNeutralVenue: true },

  // Group B3 (Austria, Kosovo, Republic of Ireland, Israel)
  'B3-MD1-AUT-ISR': { venueName: 'Austria Home Venue', venueCity: 'Vienna / Linz' },
  'B3-MD1-KOS-IRL': { venueName: 'Fadil Vokrri Stadium', venueCity: 'Pristina' },
  'B3-MD2-AUT-KOS': { venueName: 'Ernst-Happel-Stadion', venueCity: 'Vienna' },
  'B3-MD2-ISR-IRL': { venueName: 'Nagyerdei Stadion', venueCity: 'Debrecen', isNeutralVenue: true },
  'B3-MD3-ISR-KOS': { venueName: 'Nagyerdei Stadion', venueCity: 'Debrecen', isNeutralVenue: true },
  'B3-MD3-IRL-AUT': { venueName: 'Aviva Stadium', venueCity: 'Dublin' },
  'B3-MD4-KOS-AUT': { venueName: 'Fadil Vokrri Stadium', venueCity: 'Pristina' },
  'B3-MD4-IRL-ISR': { venueName: 'TSC Arena', venueCity: 'Bačka Topola', isNeutralVenue: true },
  'B3-MD5-AUT-IRL': { venueName: 'Raiffeisen Arena', venueCity: 'Linz' },
  'B3-MD5-KOS-ISR': { venueName: 'Fadil Vokrri Stadium', venueCity: 'Pristina' },
  'B3-MD6-ISR-AUT': { venueName: 'Nagyerdei Stadion', venueCity: 'Debrecen', isNeutralVenue: true },
  'B3-MD6-IRL-KOS': { venueName: 'Aviva Stadium', venueCity: 'Dublin' },

  // Group B4 (Sweden, Bosnia and Herzegovina, Poland, Romania)
  'B4-MD1-POL-BIH': { venueName: 'PGE Narodowy', venueCity: 'Warsaw' },
  'B4-MD1-SWE-ROU': { venueName: 'Strawberry Arena', venueCity: 'Solna' },
  'B4-MD2-ROU-BIH': { venueName: 'Arena Națională', venueCity: 'Bucharest' },
  'B4-MD2-SWE-POL': { venueName: 'Strawberry Arena', venueCity: 'Solna' },
  'B4-MD3-BIH-SWE': { venueName: 'Stadion Bilino Polje', venueCity: 'Zenica' },
  'B4-MD3-POL-ROU': { venueName: 'PGE Narodowy', venueCity: 'Warsaw' },
  'B4-MD4-BIH-POL': { venueName: 'Stadion Bilino Polje', venueCity: 'Zenica' },
  'B4-MD4-ROU-SWE': { venueName: 'Arena Națională', venueCity: 'Bucharest' },
  'B4-MD5-ROU-POL': { venueName: 'Arena Națională', venueCity: 'Bucharest' },
  'B4-MD5-SWE-BIH': { venueName: 'Strawberry Arena', venueCity: 'Solna' },
  'B4-MD6-BIH-ROU': { venueName: 'Stadion Bilino Polje', venueCity: 'Zenica' },
  'B4-MD6-POL-SWE': { venueName: 'Stadion Miejski (Tarczyński Arena)', venueCity: 'Wrocław' },

  // Group C1 (Albania, Belarus, Finland, San Marino)
  'C1-MD1-SMR-FIN': { venueName: 'San Marino Stadium', venueCity: 'Serravalle' },
  'C1-MD1-ALB-BLR': { venueName: 'Arena Kombëtare', venueCity: 'Tirana' },
  'C1-MD2-FIN-BLR': { venueName: 'Helsinki Olympic Stadium', venueCity: 'Helsinki' },
  'C1-MD2-SMR-ALB': { venueName: 'San Marino Stadium', venueCity: 'Serravalle' },
  'C1-MD3-FIN-ALB': { venueName: 'Helsinki Olympic Stadium', venueCity: 'Helsinki' },
  'C1-MD3-BLR-SMR': { venueName: 'Illovszky Rudolf Stadion', venueCity: 'Budapest', isNeutralVenue: true },
  'C1-MD4-BLR-FIN': { venueName: 'Illovszky Rudolf Stadion', venueCity: 'Budapest', isNeutralVenue: true },
  'C1-MD4-ALB-SMR': { venueName: 'Arena Kombëtare', venueCity: 'Tirana' },
  'C1-MD5-ALB-FIN': { venueName: 'Arena Kombëtare', venueCity: 'Tirana' },
  'C1-MD5-SMR-BLR': { venueName: 'San Marino Stadium', venueCity: 'Serravalle' },
  'C1-MD6-BLR-ALB': { venueName: 'Illovszky Rudolf Stadion', venueCity: 'Budapest', isNeutralVenue: true },
  'C1-MD6-FIN-SMR': { venueName: 'Töölö Football Stadium', venueCity: 'Helsinki' },

  // Group C2 (Montenegro, Cyprus, Armenia, Latvia)
  'C2-MD1-ARM-LVA': { venueName: 'Vazgen Sargsyan Republican Stadium', venueCity: 'Yerevan' },
  'C2-MD1-MNE-CYP': { venueName: 'Podgorica City Stadium', venueCity: 'Podgorica' },
  'C2-MD2-ARM-MNE': { venueName: 'Vazgen Sargsyan Republican Stadium', venueCity: 'Yerevan' },
  'C2-MD2-LVA-CYP': { venueName: 'Skonto Stadium', venueCity: 'Riga' },
  'C2-MD3-CYP-ARM': { venueName: 'GSP Stadium', venueCity: 'Nicosia' },
  'C2-MD3-LVA-MNE': { venueName: 'Skonto Stadium', venueCity: 'Riga' },
  'C2-MD4-CYP-LVA': { venueName: 'GSP Stadium', venueCity: 'Nicosia' },
  'C2-MD4-MNE-ARM': { venueName: 'Podgorica City Stadium', venueCity: 'Podgorica' },
  'C2-MD5-ARM-CYP': { venueName: 'Vazgen Sargsyan Republican Stadium', venueCity: 'Yerevan' },
  'C2-MD5-MNE-LVA': { venueName: 'Podgorica City Stadium', venueCity: 'Podgorica' },
  'C2-MD6-CYP-MNE': { venueName: 'Alphamega Stadium', venueCity: 'Limassol' },
  'C2-MD6-LVA-ARM': { venueName: 'Skonto Stadium', venueCity: 'Riga' },

  // Group C3 (Slovakia, Faroe Islands, Moldova, Kazakhstan)
  'C3-MD1-FRO-KAZ': { venueName: 'Tórsvøllur', venueCity: 'Tórshavn' },
  'C3-MD1-SVK-MDA': { venueName: 'Futbal Tatran Arena', venueCity: 'Prešov' },
  'C3-MD2-MDA-FRO': { venueName: 'Zimbru Stadium', venueCity: 'Chișinău' },
  'C3-MD2-SVK-KAZ': { venueName: 'Košická futbalová aréna', venueCity: 'Košice' },
  'C3-MD3-FRO-SVK': { venueName: 'Tórsvøllur', venueCity: 'Tórshavn' },
  'C3-MD3-KAZ-MDA': { venueName: 'Astana Arena', venueCity: 'Astana' },
  'C3-MD4-KAZ-FRO': { venueName: 'Astana Arena', venueCity: 'Astana' },
  'C3-MD4-MDA-SVK': { venueName: 'Zimbru Stadium', venueCity: 'Chișinău' },
  'C3-MD5-MDA-KAZ': { venueName: 'Zimbru Stadium', venueCity: 'Chișinău' },
  'C3-MD5-SVK-FRO': { venueName: 'Košická futbalová aréna', venueCity: 'Košice' },
  'C3-MD6-FRO-MDA': { venueName: 'Tórsvøllur', venueCity: 'Tórshavn' },
  'C3-MD6-KAZ-SVK': { venueName: 'Astana Arena', venueCity: 'Astana' },

  // Group C4 (Iceland, Estonia, Bulgaria, Luxembourg)
  'C4-MD1-ISL-EST': { venueName: 'Laugardalsvöllur', venueCity: 'Reykjavík' },
  'C4-MD1-BUL-LUX': { venueName: 'Hristo Botev Stadium', venueCity: 'Plovdiv' },
  'C4-MD2-LUX-ISL': { venueName: 'Stade de Luxembourg', venueCity: 'Luxembourg City' },
  'C4-MD2-BUL-EST': { venueName: 'Hristo Botev Stadium', venueCity: 'Plovdiv' },
  'C4-MD3-EST-LUX': { venueName: 'A. Le Coq Arena (Lilleküla Stadium)', venueCity: 'Tallinn' },
  'C4-MD3-ISL-BUL': { venueName: 'Laugardalsvöllur', venueCity: 'Reykjavík' },
  'C4-MD4-EST-ISL': { venueName: 'A. Le Coq Arena (Lilleküla Stadium)', venueCity: 'Tallinn' },
  'C4-MD4-LUX-BUL': { venueName: 'Stade de Luxembourg', venueCity: 'Luxembourg City' },
  'C4-MD5-BUL-ISL': { venueName: 'Hristo Botev Stadium', venueCity: 'Plovdiv' },
  'C4-MD5-LUX-EST': { venueName: 'Stade de Luxembourg', venueCity: 'Luxembourg City' },
  'C4-MD6-ISL-LUX': { venueName: 'Laugardalsvöllur', venueCity: 'Reykjavík' },
  'C4-MD6-EST-BUL': { venueName: 'A. Le Coq Arena (Lilleküla Stadium)', venueCity: 'Tallinn' },

  // Group D1 (Malta, Andorra, Gibraltar)
  'D1-MD1-AND-MLT': { venueName: 'Estadi de la FAF', venueCity: 'Encamp' },
  'D1-MD2-GIB-AND': { venueName: 'Europa Sports Park', venueCity: 'Gibraltar' },
  'D1-MD3-MLT-GIB': { venueName: 'National Stadium', venueCity: "Ta' Qali" },
  'D1-MD4-MLT-AND': { venueName: 'National Stadium', venueCity: "Ta' Qali" },
  'D1-MD5-AND-GIB': { venueName: 'Estadi de la FAF', venueCity: 'Encamp' },
  'D1-MD6-GIB-MLT': { venueName: 'Europa Sports Park', venueCity: 'Gibraltar' },

  // Group D2 (Azerbaijan, Lithuania, Liechtenstein)
  'D2-MD1-LIE-LTU': { venueName: 'Rheinpark Stadion', venueCity: 'Vaduz' },
  'D2-MD2-LTU-AZE': { venueName: 'Darius and Girėnas Stadium', venueCity: 'Kaunas' },
  'D2-MD3-AZE-LIE': { venueName: 'Tofiq Bahramov Republican Stadium', venueCity: 'Baku' },
  'D2-MD4-AZE-LTU': { venueName: 'Neftçi Arena', venueCity: 'Baku' },
  'D2-MD5-LIE-AZE': { venueName: 'Rheinpark Stadion', venueCity: 'Vaduz' },
  'D2-MD6-LTU-LIE': { venueName: 'Darius and Girėnas Stadium', venueCity: 'Kaunas' },

  // March 2027 Quarter-Finals & League A/B Play-Offs (Confirmed Venues)
  'mar27-esp-fra-1': { venueName: 'Estadio Mestalla', venueCity: 'Valencia, Spain' },
  'mar27-fra-esp-2': { venueName: 'Stade de France', venueCity: 'Saint-Denis, France' },
  'mar27-nor-eng-1': { venueName: 'Ullevaal Stadion', venueCity: 'Oslo, Norway' },
  'mar27-irl-cro-1': { venueName: 'Aviva Stadium', venueCity: 'Dublin, Republic of Ireland' },
  'mar27-eng-nor-2': { venueName: 'Wembley Stadium', venueCity: 'London, England' },
  'mar27-cro-irl-2': { venueName: 'Stadion Poljud', venueCity: 'Split, Croatia' },
};

export function getFixtureVenueInfo(
  fixture: Pick<FixtureMatch, 'id' | 'venueName' | 'venueCity' | 'isNeutralVenue'>,
  stadium?: InternationalStadium
): {
  venueName: string;
  venueCity: string;
  isNeutralVenue: boolean;
  label: string;
  shortLabel: string;
} {
  const override = MATCH_VENUE_OVERRIDES[fixture.id];
  const venueName = fixture.venueName ?? override?.venueName ?? stadium?.name ?? 'National Venue';
  const venueCity = fixture.venueCity ?? override?.venueCity ?? stadium?.city ?? '';
  const isNeutralVenue = Boolean(fixture.isNeutralVenue ?? override?.isNeutralVenue);
  const neutralTag = isNeutralVenue ? ' (Neutral)' : '';
  const label = venueCity ? `${venueName}, ${venueCity}${neutralTag}` : `${venueName}${neutralTag}`;
  const shortLabel = venueCity ? `${venueName} · ${venueCity}${neutralTag}` : `${venueName}${neutralTag}`;
  return {
    venueName,
    venueCity,
    isNeutralVenue,
    label,
    shortLabel,
  };
}

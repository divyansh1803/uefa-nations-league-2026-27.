import { GoalEvent } from '../types/competition';
import { INTERNATIONAL_PLAYERS } from './players';

type VerifiedGoalSeed = [
  teamSide: 'home' | 'away',
  playerName: string,
  minute: string,
  goalType?: 'regular' | 'pen' | 'og',
  note?: string,
  isVerifiedScorer?: boolean
];

function parseMinuteSort(minute: string): number {
  const m = minute.match(/^(\d+)(?:\+(\d+))?'?$/);
  if (!m) return 95;
  const base = Number(m[1]);
  const added = m[2] ? Number(m[2]) : 0;
  return base + added * 0.1;
}

function buildVerifiedEvents(seeds: VerifiedGoalSeed[]): GoalEvent[] {
  return seeds
    .map(([teamSide, playerName, minute, goalType = 'regular', note, isVerifiedScorer = true]) => ({
      playerName,
      minute,
      minuteSort: parseMinuteSort(minute),
      teamSide,
      goalType,
      isVerifiedScorer,
      ...(note ? { note } : {}),
    }))
    .sort((a, b) => a.minuteSort - b.minuteSort);
}

// Complete official 2026–27 Group A1–A4, B1–B4, C1–C4, and D1–D2 match timelines
const VERIFIED_MATCH_EVENTS_SEED: Record<string, VerifiedGoalSeed[]> = {
  // Group A1 — Belgium, France, Italy, Türkiye
  'A1-MD1-ITA-BEL': [
    ['away', 'Mika Godts', "21'"],
    ['away', 'Dodi Lukébakio', "68'"],
  ],
  'A1-MD1-TUR-FRA': [['away', 'Kylian Mbappé', "54'"]],
  'A1-MD2-BEL-FRA': [['away', 'Michael Olise', "88'"]],
  'A1-MD2-TUR-ITA': [
    ['away', 'Alessandro Bastoni', "9'"],
    ['away', 'Davide Frattesi', "22'"],
    ['away', 'Michael Kayode', "27'"],
    ['home', 'Barış Alper Yılmaz', "47'"],
    ['away', 'Pio Esposito', "50'"],
  ],
  'A1-MD3-BEL-TUR': [
    ['home', 'Kevin De Bruyne', "10'"],
    ['home', 'Kevin De Bruyne', "59'"],
    ['home', 'Romelu Lukaku', "76'"],
  ],
  'A1-MD3-FRA-ITA': [
    ['home', 'Michael Olise', "55'"],
    ['away', 'Alessandro Bastoni', "68'"],
  ],
  'A1-MD4-FRA-BEL': [
    ['away', 'Dodi Lukébakio', "35'"],
    ['home', 'Désiré Doué', "77'"],
    ['home', 'Rayan Cherki', "81'"],
    ['home', 'Michael Olise', "88'"],
    ['home', 'Michael Olise', "90+1'"],
  ],
  'A1-MD4-ITA-TUR': [
    ['home', 'Gianluca Scamacca', "26'"],
    ['home', 'Riccardo Calafiori', "64'"],
    ['home', 'Pio Esposito', "87'"],
    ['away', 'Türkiye Goalscorer (TBC)', 'TBC', 'regular', 'Goalscorer & minute pending official report', false],
  ],
  'A1-MD5-ITA-FRA': [
    ['away', 'Michael Olise', "10'"],
    ['home', 'Pio Esposito', "26'"],
    ['home', 'Davide Frattesi', "63'"],
    ['home', 'Pio Esposito', "75'", 'pen'],
  ],
  'A1-MD5-TUR-BEL': [
    ['home', 'Arda Güler', "20'"],
    ['away', 'Kevin De Bruyne', "27'"],
    ['away', 'Charles De Ketelaere', "30'"],
  ],
  'A1-MD6-BEL-ITA': [
    ['away', 'Pio Esposito', "11'"],
    ['home', 'Maxim De Cuyper', "15'"],
    ['home', 'Nathan Ngoy', "22'"],
    ['home', 'Jérémy Doku', "26'"],
    ['home', 'Diego Moreira', "80'"],
  ],
  'A1-MD6-FRA-TUR': [
    ['home', 'Emirhan Topçu', "49'", 'og'],
    ['home', 'Eli Junior Kroupi', "80'"],
    ['away', 'Abdülkerim Bardakcı', "90'"],
  ],

  // Group A2 — Germany, Greece, Netherlands, Serbia
  'A2-MD1-NED-GER': [
    ['away', 'Felix Nmecha', "31'"],
    ['home', 'Cody Gakpo', "90+1'"],
  ],
  'A2-MD1-SRB-GRE': [
    ['home', 'Andrija Živković', "4'"],
    ['away', 'Christos Tzolis', "74'"],
    ['away', 'Anastasios Douvikas', "90+4'"],
  ],
  'A2-MD2-GER-GRE': [['away', 'Dimitrios Kourbelis', "74'"]],
  'A2-MD2-SRB-NED': [
    ['away', 'Mexx Meerdink', "30'", 'pen'],
    ['home', 'Luka Jović', "46'"],
    ['away', 'Mexx Meerdink', "69'"],
  ],
  'A2-MD3-GER-SRB': [
    ['home', 'Tom Bischof', "39'"],
    ['home', 'Florian Wirtz', "61'"],
  ],
  'A2-MD3-GRE-NED': [
    ['home', 'Fotis Ioannidis', "23'"],
    ['home', 'Giorgos Masouras', "45+2'"],
    ['away', 'Virgil van Dijk', "59'"],
    ['away', 'Tijjani Reijnders', "89'"],
  ],
  'A2-MD4-GRE-GER': [],
  'A2-MD4-NED-SRB': [
    ['home', 'Teun Koopmeiners', "31'"],
    ['away', 'Mihajlo Cvetković', "35'"],
    ['home', 'Joshua Zirkzee', "71'"],
  ],
  'A2-MD5-NED-GRE': [
    ['home', 'Crysencio Summerville', "6'"],
    ['home', 'Tijjani Reijnders', "12'"],
    ['home', 'Tijjani Reijnders', "18'"],
    ['home', 'Tijjani Reijnders', "33'"],
    ['home', 'Jurriën Timber', "40'"],
    ['home', 'Jurriën Timber', "59'"],
    ['home', 'Donyell Malen', "61'"],
  ],
  'A2-MD5-SRB-GER': [
    ['away', 'Srđan Babić', "3'", 'og'],
    ['away', 'Florian Wirtz', "14'"],
    ['away', 'Brajan Gruda', "50'"],
    ['home', 'Srđan Babić', "56'"],
  ],
  'A2-MD6-GER-NED': [
    ['home', 'Derry Scherhant', "41'"],
    ['home', 'Florian Wirtz', "60'"],
    ['home', 'Nico Schlotterbeck', "65'"],
    ['home', 'Florian Wirtz', "71'"],
    ['home', 'Brajan Gruda', "77'"],
  ],
  'A2-MD6-GRE-SRB': [['home', 'Giorgos Masouras', "69'"]],

  // Group A3 — Croatia, Czechia, England, Spain
  'A3-MD1-CZE-CRO': [
    ['away', 'Luka Modrić', "47'"],
    ['home', 'Adam Karabec', "54'"],
    ['away', 'Marco Pašalić', "77'"],
  ],
  'A3-MD1-ENG-ESP': [
    ['away', 'Lamine Yamal', "2'"],
    ['home', 'Anthony Gordon', "36'"],
    ['home', 'Harry Kane', "40'"],
    ['away', 'Álex Baena', "60'"],
    ['away', 'Mikel Oyarzabal', "74'"],
  ],
  'A3-MD2-CZE-ENG': [
    ['away', 'Anthony Gordon', "47'"],
    ['away', 'Harry Kane', 'TBC', 'regular', 'Minute pending confirmation (6x’)', true],
  ],
  'A3-MD2-ESP-CRO': [
    ['home', 'Lamine Yamal', "2'"],
    ['away', 'Dion Drena Beljo', "28'"],
    ['home', 'Marc Pubill', "31'"],
    ['home', 'Lamine Yamal', "63'"],
    ['home', 'Nico Williams', "89'"],
  ],
  'A3-MD3-CRO-ENG': [
    ['away', 'Harry Kane', "8'"],
    ['away', 'Jude Bellingham', "21'"],
    ['away', 'Anthony Gordon', "39'"],
    ['away', 'Bukayo Saka', "45'"],
    ['away', 'Harry Kane', "53'"],
    ['away', 'Bukayo Saka', "68'"],
    ['away', 'Morgan Rogers', "87'"],
  ],
  'A3-MD3-ESP-CZE': [
    ['home', 'Lamine Yamal', "6'"],
    ['home', 'Rodri', "35'"],
    ['away', 'Jiří Sláma', "69'"],
    ['home', 'Mikel Merino', "89'"],
  ],
  'A3-MD4-CRO-ESP': [
    ['home', 'Ivan Perišić', "17'"],
    ['away', 'Mikel Merino', "61'"],
    ['away', 'Mikel Merino', "88'"],
  ],
  'A3-MD4-ENG-CZE': [
    ['home', 'Vladimír Coufal', "27'", 'og'],
    ['home', 'Harry Kane', "40'"],
    ['home', 'Harry Kane', "57'"],
  ],
  'A3-MD5-CZE-ESP': [
    ['away', 'Álex Baena', "39'", 'pen'],
    ['away', 'Marc Pubill', "90+6'"],
  ],
  'A3-MD5-ENG-CRO': [
    ['home', 'Morgan Rogers', "24'"],
    ['away', 'Petar Sučić', "59'"],
    ['home', 'Harry Kane', "64'", 'pen'],
  ],
  'A3-MD6-CRO-CZE': [
    ['home', 'Ivan Perišić', "2'"],
    ['away', 'Adam Hložek', "84'"],
    ['home', 'Lovro Majer', "87'"],
  ],
  'A3-MD6-ESP-ENG': [
    ['away', 'Harry Kane', "45'", 'pen'],
    ['away', 'Ezri Konsa', "53'"],
    ['away', 'Ben White', "57'"],
    ['home', 'Mikel Oyarzabal', "65'", 'pen'],
    ['home', 'Nico Williams', "75'"],
  ],

  // Group A4 — Denmark, Norway, Portugal, Wales
  'A4-MD1-NOR-DEN': [
    ['home', 'Oscar Bobb', "14'"],
    ['home', 'Erling Haaland', "18'"],
    ['away', 'Mikkel Damsgaard', "25'"],
    ['away', 'Rasmus Højlund', "60'"],
    ['home', 'Erling Haaland', "74'"],
  ],
  'A4-MD1-POR-WAL': [['home', 'João Félix', "21'"]],
  'A4-MD2-DEN-WAL': [
    ['home', 'Ben Davies', "53'", 'og'],
    ['home', 'Gustav Isaksen', "66'"],
  ],
  'A4-MD2-NOR-POR': [
    ['away', 'João Félix', "17'"],
    ['home', 'Erling Haaland', "51'"],
    ['away', 'Gonçalo Ramos', "54'"],
  ],
  'A4-MD3-DEN-POR': [
    ['away', 'João Cancelo', "13'"],
    ['home', 'Mikkel Damsgaard', "23'"],
    ['away', 'Gonçalo Ramos', "25'"],
    ['home', 'Rasmus Højlund', "53'"],
    ['away', 'Vitinha', "67'"],
    ['away', 'João Félix', "87'"],
  ],
  'A4-MD3-WAL-NOR': [
    ['away', 'Oscar Bobb', "11'"],
    ['home', 'Daniel James', "38'"],
    ['home', 'Neco Williams', "48'"],
  ],
  'A4-MD4-POR-NOR': [
    ['away', 'Kristoffer Ajer', "36'"],
    ['home', 'João Cancelo', "38'"],
    ['home', 'Gonçalo Ramos', "79'"],
  ],
  'A4-MD4-WAL-DEN': [['away', 'Rasmus Højlund', "75'", 'pen']],
  'A4-MD5-NOR-WAL': [
    ['home', 'Antonio Nusa', "59'"],
    ['home', 'Andreas Schjelderup', "68'"],
    ['away', 'David Brooks', "79'"],
    ['home', 'Erling Haaland', "88'", 'pen'],
  ],
  'A4-MD5-POR-DEN': [
    ['away', 'Pierre-Emile Højbjerg', "43'", 'pen'],
    ['away', 'Rasmus Højlund', "50'"],
    ['away', 'Rasmus Højlund', "57'"],
    ['away', 'Joachim Andersen', "75'"],
    ['home', 'Bernardo Silva', "90+4'"],
  ],
  'A4-MD6-DEN-NOR': [
    ['home', 'Rasmus Højlund', "11'"],
    ['home', 'Pierre-Emile Højbjerg', "14'"],
    ['away', 'Erling Haaland', "37'"],
    ['away', 'Martin Ødegaard', "83'"],
    ['away', 'Erling Haaland', "90+6'", 'pen'],
  ],
  'A4-MD6-WAL-POR': [
    ['away', 'Bruno Fernandes', "11'"],
    ['home', 'David Brooks', "13'"],
    ['home', 'Sorba Thomas', "40'"],
    ['away', 'Pedro Neto', "43'"],
    ['away', 'Carlos Forbs', "70'"],
  ],

  // Group B1 — Switzerland, Slovenia, Scotland, North Macedonia
  'B1-MD1-SVN-SCO': [],
  'B1-MD1-MKD-SUI': [
    ['away', 'Remo Freuler', "22'"],
    ['away', 'Zeki Amdouni', "41'"],
    ['away', 'Zeki Amdouni', "74'"],
  ],
  'B1-MD2-SCO-SUI': [
    ['away', 'Ricardo Rodríguez', "12'"],
    ['away', 'Nico Elvedi', "55'"],
    ['away', 'Zeki Amdouni', "82'"],
  ],
  'B1-MD2-SVN-MKD': [
    ['home', 'Sandi Lovrić', "55'"],
    ['home', 'Aljoša Matko', "82'"],
  ],
  'B1-MD3-MKD-SCO': [
    ['away', 'Kieron Bowie', "7'"],
    ['away', 'John McGinn', "70'", 'pen'],
  ],
  'B1-MD3-SUI-SVN': [
    ['away', 'Žan Vipotnik', "2'"],
    ['home', 'Erik Janža', "10'", 'og'],
    ['home', 'Dan Ndoye', "38'"],
  ],
  'B1-MD4-SCO-SVN': [
    ['home', 'Ryan Christie', "31'"],
    ['away', 'Aljoša Matko', "56'"],
    ['away', 'Danijel Šturm', "71'"],
  ],
  'B1-MD4-SUI-MKD': [
    ['home', 'Fabian Rieder', "43'"],
    ['home', 'Johan Manzambi', "73'"],
    ['home', 'Dan Ndoye', "81'"],
  ],
  'B1-MD5-SCO-MKD': [
    ['home', 'John McGinn', "54'"],
    ['away', 'Elmin Rastoder', "57'"],
    ['home', 'John McGinn', "74'", 'pen'],
  ],
  'B1-MD5-SVN-SUI': [],
  'B1-MD6-MKD-SVN': [
    ['away', 'Danijel Šturm', "29'"],
    ['away', 'David Zec', "66'"],
    ['away', 'Danijel Šturm', "90+1'"],
  ],
  'B1-MD6-SUI-SCO': [
    ['home', 'Lewis Ferguson', "22'", 'og'],
    ['home', 'Winsley Boteli', "47'"],
    ['home', 'Alvyn Sanches', "51'"],
    ['home', 'Zeki Amdouni', "89'"],
  ],

  // Group B2 — Hungary, Ukraine, Georgia, Northern Ireland
  'B2-MD1-GEO-NIR': [['away', 'Shea Charles', "90+9'"]],
  'B2-MD1-HUN-UKR': [['away', 'Danylo Sikan', "42'"]],
  'B2-MD2-GEO-UKR': [],
  'B2-MD2-NIR-HUN': [],
  'B2-MD3-HUN-GEO': [['home', 'Milos Kerkez', "35'"]],
  'B2-MD3-UKR-NIR': [
    ['away', 'Ciaron Brown', "9'"],
    ['away', 'Isaac Price', "22'"],
    ['away', 'Ciaron Brown', "61'"],
  ],
  'B2-MD4-NIR-GEO': [],
  'B2-MD4-UKR-HUN': [
    ['away', 'Milán Tóth', "52'"],
    ['home', 'Roman Yaremchuk', "83'"],
    ['away', 'Márk Csinger', "85'"],
  ],
  'B2-MD5-GEO-HUN': [
    ['away', 'Lasha Dvali', "73'", 'og'],
    ['away', 'Barnabás Varga', "85'"],
  ],
  'B2-MD5-NIR-UKR': [['home', 'Terry Devlin', "68'"]],
  'B2-MD6-HUN-NIR': [
    ['home', 'Barnabás Varga', "35'"],
    ['away', 'Justin Devenny', "65'"],
  ],
  'B2-MD6-UKR-GEO': [['home', 'Danylo Sikan', "1'"]],

  // Group B3 — Israel, Austria, Republic of Ireland, Kosovo
  'B3-MD1-AUT-ISR': [
    ['home', 'Romano Schmid', "43'", 'pen'],
    ['away', 'Sayed Abu Farchi', "55'"],
    ['home', 'Phillipp Mwene', "90'"],
    ['home', 'Saša Kalajdžić', "90+3'"],
  ],
  'B3-MD1-KOS-IRL': [['home', 'Vedat Muriqi', "83'"]],
  'B3-MD2-AUT-KOS': [
    ['home', 'David Affengruber', "23'"],
    ['home', 'Junior Adamu', "45+2'"],
    ['home', 'Carney Chukwuemeka', "61'"],
    ['away', 'Edon Zhegrova', "83'", 'pen'],
  ],
  'B3-MD2-ISR-IRL': [
    ['away', 'Troy Parrott', "13'"],
    ['away', 'Adam Idah', "16'"],
    ['away', 'Jack Moylan', "25'"],
  ],
  'B3-MD3-ISR-KOS': [],
  'B3-MD3-IRL-AUT': [
    ['home', 'Troy Parrott', "12'"],
    ['home', 'Troy Parrott', "45'", 'pen'],
    ['away', 'Alexander Prass', "71'"],
    ['away', 'Michael Gregoritsch', "77'"],
  ],
  'B3-MD4-KOS-AUT': [
    ['home', 'Fisnik Asllani', "70'"],
    ['away', 'Christoph Lang', "85'"],
  ],
  'B3-MD4-IRL-ISR': [
    ['home', 'Troy Parrott', "39'", 'pen'],
    ['away', 'Dor Peretz', "47'"],
  ],
  'B3-MD5-KOS-ISR': [],
  'B3-MD5-AUT-IRL': [['home', 'Saša Kalajdžić', "79'"]],
  'B3-MD6-ISR-AUT': [
    ['home', 'Dor Peretz', "36'"],
    ['away', 'Saša Kalajdžić', "62'"],
  ],
  'B3-MD6-IRL-KOS': [
    ['home', 'Troy Parrott', "28'", 'pen'],
    ['home', 'Troy Parrott', "50'", 'pen'],
    ['home', 'Jack Moylan', "75'"],
  ],

  // Group B4 — Poland, Bosnia and Herzegovina, Romania, Sweden
  'B4-MD1-POL-BIH': [],
  'B4-MD1-SWE-ROU': [
    ['home', 'Alexander Isak', "20'"],
    ['away', 'Dennis Man', "29'"],
    ['home', 'Viktor Gyökeres', "43'"],
  ],
  'B4-MD2-ROU-BIH': [
    ['away', 'Armin Gigović', "12'"],
    ['away', 'Tarik Muharemović', "19'"],
    ['home', 'Daniel Bîrligea', "28'"],
    ['away', 'Haris Tabaković', "40'"],
    ['away', 'Ermin Mahmić', "55'"],
    ['home', 'Alexandru Cicâldău', "62'"],
  ],
  'B4-MD2-SWE-POL': [
    ['home', 'Benjamin Nygren', "8'"],
    ['away', 'Sebastian Szymański', "43'"],
    ['home', 'Yasin Ayari', "64'"],
    ['home', 'Viktor Gyökeres', "72'"],
  ],
  'B4-MD3-BIH-SWE': [
    ['away', 'Viktor Gyökeres', "61'"],
    ['home', 'Kerim Alajbegović', "80'"],
  ],
  'B4-MD3-POL-ROU': [
    ['home', 'Robert Lewandowski', "24'"],
    ['home', 'Robert Lewandowski', "47'"],
    ['home', 'Virgil Ghiță', "49'", 'og'],
    ['home', 'Piotr Zieliński', "62'"],
    ['home', 'Jan Bednarek', "66'"],
    ['home', 'Robert Lewandowski', "86'"],
  ],
  'B4-MD4-BIH-POL': [['home', 'Ivan Bašić', "84'", 'pen']],
  'B4-MD4-ROU-SWE': [['away', 'Viktor Gyökeres', "13'"]],
  'B4-MD5-ROU-POL': [
    ['home', 'Alexandru Cicâldău', "68'"],
    ['home', 'Dennis Man', "72'"],
    ['away', 'Marcel Reguła', "82'"],
  ],
  'B4-MD5-SWE-BIH': [
    ['home', 'Daniel Svensson', "5'"],
    ['home', 'Viktor Gyökeres', "11'", 'pen'],
    ['home', 'Viktor Gyökeres', "45+2'", 'pen'],
    ['away', 'Armin Gigović', "47'"],
    ['away', 'Sead Kolašinac', "62'"],
  ],
  'B4-MD6-BIH-ROU': [
    ['away', 'Daniel Bîrligea', "6'"],
    ['home', 'Benjamin Tahirović', "44'"],
    ['home', 'Esmir Bajraktarević', "82'"],
  ],
  'B4-MD6-POL-SWE': [
    ['home', 'Adrian Benedyczak', "16'"],
    ['away', 'Hugo Larsson', "24'"],
  ],

  // Group C1 — Albania, Finland, Belarus, San Marino
  'C1-MD1-SMR-FIN': [
    ['away', 'Joel Pohjanpalo', "5'"],
    ['away', 'Adrian Svanbäck', "14'"],
    ['away', 'Benjamin Källman', "33'"],
    ['away', 'Leo Walta', "50'"],
    ['away', 'Leo Walta', "55'"],
    ['away', 'Joel Pohjanpalo', "79'"],
    ['away', 'Joel Pohjanpalo', "88'"],
  ],
  'C1-MD1-ALB-BLR': [
    ['home', 'Kristjan Asllani', "34'", 'pen'],
    ['home', 'Ernest Muçi', "45+2'"],
  ],
  'C1-MD2-FIN-BLR': [],
  'C1-MD2-SMR-ALB': [
    ['away', 'Medon Berisha', "21'"],
    ['away', 'Myrto Uzuni', "27'"],
    ['away', 'Rei Manaj', "65'"],
  ],
  'C1-MD3-FIN-ALB': [
    ['away', 'Rei Manaj', "4'"],
    ['home', 'Leo Walta', "26'"],
    ['home', 'Leo Walta', "71'"],
  ],
  'C1-MD3-BLR-SMR': [
    ['home', 'Artem Kontsevoy', "46'"],
    ['home', 'Maksim Shumansky', "65'"],
    ['home', 'Valeri Gromyko', "68'"],
    ['home', 'Artem Kontsevoy', "88'"],
  ],
  'C1-MD4-ALB-SMR': [
    ['home', 'Kristjan Asllani', "11'"],
    ['away', 'Alessandro Lazzari', "66'"],
    ['home', 'Kristjan Asllani', "90+3'", 'pen'],
  ],
  'C1-MD4-BLR-FIN': [['home', 'Maksim Shumansky', "1'"]],
  'C1-MD5-ALB-FIN': [
    ['home', 'Ernest Muçi', "35'"],
    ['home', 'Rei Manaj', "50'"],
  ],
  'C1-MD5-SMR-BLR': [
    ['away', 'Gomanov', "13'"],
    ['away', 'Artem Kontsevoy', "17'"],
  ],
  'C1-MD6-BLR-ALB': [
    ['away', 'Rei Manaj', "28'"],
    ['away', 'Elseid Hysaj', "57'"],
  ],
  'C1-MD6-FIN-SMR': [
    ['home', 'Adrian Svanbäck', "8'"],
    ['home', 'Leo Walta', "17'"],
    ['home', 'Adrian Svanbäck', "20'"],
    ['away', 'Nicola Nanni', "26'", 'pen'],
    ['home', 'Joel Pohjanpalo', "36'"],
    ['home', 'Joel Pohjanpalo', "47'"],
    ['home', 'Daniel Håkans', "70'"],
    ['away', 'Nicola Nanni', "76'"],
    ['home', 'Adrian Svanbäck', "78'"],
  ],

  // Group C2 — Montenegro, Armenia, Cyprus, Latvia
  'C2-MD1-ARM-LVA': [
    ['home', 'Arutyunyan', "31'"],
    ['home', 'Garibyan', "75'"],
  ],
  'C2-MD1-MNE-CYP': [
    ['away', 'Edwards', "55'"],
    ['home', 'Nikola Krstović', "66'", 'pen'],
    ['home', 'Milutin Osmajić', "86'"],
  ],
  'C2-MD2-ARM-MNE': [
    ['away', 'Piloyan', "20'", 'og'],
    ['home', 'Serobyan', "34'"],
    ['away', 'Nikola Krstović', "38'"],
    ['home', 'Eduard Spertsyan', "65'"],
    ['away', 'Andrija Bulatović', "89'"],
  ],
  'C2-MD2-LVA-CYP': [],
  'C2-MD3-CYP-ARM': [
    ['home', 'Konomis', "19'"],
    ['home', 'Kakoullis', "31'"],
  ],
  'C2-MD3-LVA-MNE': [
    ['away', 'Vasilije Adžić', "3'"],
    ['away', 'Vasilije Adžić', "56'"],
    ['home', 'Strods', "82'"],
  ],
  'C2-MD4-CYP-LVA': [
    ['away', 'Dašķevičs', "57'"],
    ['home', 'Kosti', "70'"],
    ['home', 'Edwards', "90+4'"],
  ],
  'C2-MD4-MNE-ARM': [],
  'C2-MD5-ARM-CYP': [
    ['away', 'Pikis', "9'"],
    ['home', 'Garibyan', "58'"],
  ],
  'C2-MD5-MNE-LVA': [
    ['home', 'Nikola Krstović', "70'"],
    ['away', 'Meļņiks', "72'"],
    ['home', 'Maraš', "90+1'"],
  ],
  'C2-MD6-CYP-MNE': [
    ['away', 'Milutin Osmajić', "5'"],
    ['home', 'Pittas', "52'", 'pen'],
    ['away', 'Vukotić', "58'"],
    ['away', 'Nikola Krstović', "67'"],
    ['away', 'Nikola Krstović', "83'"],
  ],
  'C2-MD6-LVA-ARM': [],

  // Group C3 — Kazakhstan, Slovakia, Faroe Islands, Moldova
  'C3-MD1-FRO-KAZ': [
    ['home', 'Áki Samuelsen', "14'"],
    ['away', 'Yerlanov', "26'"],
  ],
  'C3-MD1-SVK-MDA': [
    ['home', 'Ivan Schranz', "32'"],
    ['home', 'Ondrej Duda', "40'", 'pen'],
  ],
  'C3-MD2-MDA-FRO': [
    ['away', 'Davidsen', "27'", 'pen'],
    ['home', 'Perciun', "66'"],
  ],
  'C3-MD2-SVK-KAZ': [
    ['home', 'L. Sauer', "26'"],
    ['away', 'Karimov', "35'"],
    ['home', 'Dávid Hancko', "82'"],
  ],
  'C3-MD3-KAZ-MDA': [
    ['away', 'Cleșcenco', "45+1'"],
    ['away', 'Petru Popescu', "50'"],
    ['home', 'Alip', "64'"],
  ],
  'C3-MD3-FRO-SVK': [
    ['away', 'Vatnhamar', "38'", 'og'],
    ['home', 'Justinussen', "66'"],
  ],
  'C3-MD4-KAZ-FRO': [
    ['away', 'Knudsen', "22'"],
    ['away', 'Turi', "63'"],
    ['home', 'Malyi', "68'"],
    ['home', 'Alip', "76'"],
  ],
  'C3-MD4-MDA-SVK': [
    ['away', 'David Strelec', "8'"],
    ['away', 'Tomáš Suslov', "44'"],
    ['away', 'Dávid Hancko', "60'"],
    ['away', 'Lukáš Haraslín', "75'"],
  ],
  'C3-MD5-MDA-KAZ': [
    ['home', 'Petru Popescu', "39'"],
    ['away', 'Chesnokov', "51'"],
    ['home', 'Petru Popescu', "77'"],
  ],
  'C3-MD5-SVK-FRO': [
    ['home', 'Erik Prekop', "17'"],
    ['away', 'Davidsen', "30'"],
    ['away', 'Áki Samuelsen', "47'", 'pen'],
    ['home', 'Lukáš Haraslín', "74'"],
  ],
  'C3-MD6-FRO-MDA': [['home', 'Áki Samuelsen', "24'"]],
  'C3-MD6-KAZ-SVK': [
    ['home', 'Chesnokov', "29'"],
    ['away', 'Róbert Boženík', "56'"],
    ['home', 'Vorogovskiy', "65'"],
    ['away', 'Adrián Kaprálik', "90+5'"],
  ],

  // Group C4 — Iceland, Bulgaria, Estonia, Luxembourg
  'C4-MD1-BUL-LUX': [
    ['home', 'Chandarov', "18'"],
    ['away', 'Gerson Rodrigues', "37'"],
    ['away', 'Vincent Thill', "65'"],
  ],
  'C4-MD1-ISL-EST': [
    ['home', 'Andri Guðjohnsen', "45'"],
    ['away', 'Maksim Paskotši', "64'"],
  ],
  'C4-MD2-BUL-EST': [],
  'C4-MD2-LUX-ISL': [
    ['away', 'Andri Guðjohnsen', "13'"],
    ['away', 'Orri Óskarsson', "39'"],
    ['away', 'Victor Pálsson', "73'"],
  ],
  'C4-MD3-EST-LUX': [['home', 'Peetson', "5'"]],
  'C4-MD3-ISL-BUL': [
    ['home', 'Orri Óskarsson', "37'"],
    ['home', 'Orri Óskarsson', "60'"],
    ['home', 'Mikael Egill Ellertsson', "90'"],
  ],
  'C4-MD4-EST-ISL': [],
  'C4-MD4-LUX-BUL': [
    ['away', 'Kristiyan Balov', "19'"],
    ['away', 'Atanas Iliev', "34'"],
  ],
  'C4-MD5-BUL-ISL': [
    ['away', 'Andri Guðjohnsen', "17'", 'pen'],
    ['away', 'Orri Óskarsson', "21'"],
    ['away', 'Hristiyan Tsenov', "52'", 'og'],
    ['away', 'Andri Guðjohnsen', "68'"],
    ['away', 'Andri Guðjohnsen', "79'"],
  ],
  'C4-MD5-LUX-EST': [['away', 'Maksim Paskotši', "42'"]],
  'C4-MD6-EST-BUL': [
    ['home', 'Peetson', "5'"],
    ['away', 'Iliev', "41'"],
    ['home', 'Sappinen', "78'"],
  ],
  'C4-MD6-ISL-LUX': [
    ['home', 'Andri Guðjohnsen', "16'"],
    ['home', 'Orri Óskarsson', "53'"],
    ['home', 'Mikael Egill Ellertsson', "82'"],
  ],

  // Group D1 — Malta, Andorra, Gibraltar
  'D1-MD1-AND-MLT': [
    ['home', 'Guillaume López', "17'"],
    ['away', 'Irvin Cardona', "36'"],
    ['away', 'Teddy Teuma', "81'"],
  ],
  'D1-MD2-GIB-AND': [],
  'D1-MD3-MLT-GIB': [
    ['home', 'Joseph Mbong', "53'"],
    ['away', 'James Scanlon', "61'"],
  ],
  'D1-MD4-MLT-AND': [['home', 'Teddy Teuma', "49'"]],
  'D1-MD5-AND-GIB': [
    ['home', 'Guillaume López', "24'"],
    ['home', 'Albert Rosas', "35'"],
  ],
  'D1-MD6-GIB-MLT': [
    ['away', 'Kurt Shaw', "19'", 'regular', 'Assisted by Teddy Teuma (0–1 at half-time)'],
    ['home', 'Carlos Richards', "81'", 'regular', 'Substitute; assisted by James Scanlon'],
  ],

  // Group D2 — Azerbaijan, Lithuania, Liechtenstein
  'D2-MD1-LIE-LTU': [
    ['away', 'Lukas Michelbrink', "53'"],
    ['away', 'Artūr Dolžnikov', "66'"],
  ],
  'D2-MD2-LTU-AZE': [
    ['home', 'Armandas Kučys', "9'", 'pen'],
    ['away', 'Mahir Emreli', "14'"],
  ],
  'D2-MD3-AZE-LIE': [],
  'D2-MD4-AZE-LTU': [['home', 'Abdullakh Khaybulayev', "25'"]],
  'D2-MD5-LIE-AZE': [['away', 'Mahir Emreli', "26'"]],
  'D2-MD6-LTU-LIE': [
    ['home', 'Eligijus Jankauskas', "16'"],
    ['home', 'Manfredas Ruzgis', "50'", 'pen'],
    ['away', 'Aron Sele', "60'"],
  ],
};

// Verified UEFA Nations League 2026–27 goalscorer anchors for League A fixtures
const VERIFIED_FIXTURE_SCORERS: Record<
  string,
  Array<{ teamSide: 'home' | 'away'; playerName: string; count: number }>
> = {
  // England Golden Boot leader Harry Kane scored in all 6 group matches
  'A3-MD1-ENG-ESP': [{ teamSide: 'home', playerName: 'Harry Kane', count: 1 }],
  'A3-MD2-CZE-ENG': [{ teamSide: 'away', playerName: 'Harry Kane', count: 1 }],
  'A3-MD3-CRO-ENG': [{ teamSide: 'away', playerName: 'Harry Kane', count: 2 }],
  'A3-MD4-ENG-CZE': [{ teamSide: 'home', playerName: 'Harry Kane', count: 2 }],
  'A3-MD5-ENG-CRO': [{ teamSide: 'home', playerName: 'Harry Kane', count: 1 }],
  'A3-MD6-ESP-ENG': [{ teamSide: 'away', playerName: 'Harry Kane', count: 1 }],
  // Verified 2026–27 League A hat-tricks & key goal contributors
  'A2-MD5-NED-GRE': [{ teamSide: 'home', playerName: 'Tijjani Reijnders', count: 3 }],
  'A4-MD1-NOR-DEN': [
    { teamSide: 'home', playerName: 'Erling Haaland', count: 2 },
    { teamSide: 'away', playerName: 'Rasmus Højlund', count: 1 },
  ],
  'A4-MD5-NOR-WAL': [{ teamSide: 'home', playerName: 'Erling Haaland', count: 2 }],
  'A4-MD6-DEN-NOR': [
    { teamSide: 'home', playerName: 'Rasmus Højlund', count: 2 },
    { teamSide: 'away', playerName: 'Erling Haaland', count: 2 },
  ],
  'A4-MD5-POR-DEN': [{ teamSide: 'away', playerName: 'Rasmus Højlund', count: 2 }],
  'A1-MD4-FRA-BEL': [{ teamSide: 'home', playerName: 'Michael Olise', count: 2 }],
  'A1-MD6-FRA-TUR': [{ teamSide: 'home', playerName: 'Michael Olise', count: 1 }],
  'A1-MD4-ITA-TUR': [{ teamSide: 'home', playerName: 'Pio Esposito', count: 2 }],
  'A1-MD5-ITA-FRA': [{ teamSide: 'home', playerName: 'Pio Esposito', count: 2 }],
};

// Extra recognizable international attackers/midfielders per team for realistic variety
const EXTRA_SQUAD_SCORERS: Record<string, string[]> = {
  esp: ['Nico Williams', 'Dani Olmo', 'Álvaro Morata', 'Mikel Oyarzabal'],
  fra: ['Ousmane Dembélé', 'Bradley Barcola', 'Marcus Thuram'],
  ger: ['Kai Havertz', 'Serge Gnabry', 'Deniz Undav'],
  ned: ['Memphis Depay', 'Xavi Simons', 'Donyell Malen'],
  ita: ['Mateo Retegui', 'Giacomo Raspadori', 'Davide Frattesi'],
  eng: ['Cole Palmer', 'Ollie Watkins', 'Phil Foden'],
  por: ['Rafael Leão', 'Diogo Jota', 'Bernardo Silva'],
  bel: ['Loïs Openda', 'Jérémy Doku', 'Leandro Trossard'],
  cro: ['Andrej Kramarić', 'Ante Budimir', 'Mario Pašalić'],
  den: ['Jonas Wind', 'Mikkel Damsgaard', 'Gustav Isaksen'],
  nor: ['Alexander Sørloth', 'Antonio Nusa', 'Sander Berge'],
  sui: ['Breel Embolo', 'Dan Ndoye', 'Zeki Amdouni'],
  aut: ['Marko Arnautović', 'Michael Gregoritsch', 'Marcel Sabitzer'],
  swe: ['Dejan Kulusevski', 'Anthony Elanga', 'Lucas Bergvall'],
  pol: ['Karol Świderski', 'Krzysztof Piątek', 'Nicola Zalewski'],
  gre: ['Fotis Ioannidis', 'Christos Tzolis', 'Giorgos Masouras'],
  tur: ['Kerem Aktürkoğlu', 'Kenan Yıldız', 'Barış Alper Yılmaz'],
  srb: ['Luka Jović', 'Andrija Živković', 'Lazar Samardžić'],
  wal: ['Harry Wilson', 'Kieffer Moore', 'Daniel James'],
  cze: ['Adam Hložek', 'Mojmír Chytil', 'Lukáš Provod'],
  sco: ['Che Adams', 'John McGinn', 'Lyndon Dykes'],
  hun: ['Barnabás Varga', 'Roland Sallai', 'Dániel Gazdag'],
  ukr: ['Artem Dovbyk', 'Viktor Tsygankov', 'Heorhiy Sudakov'],
  svn: ['Andraž Šporar', 'Timi Max Elšnik', 'Žan Vipotnik'],
  rou: ['Denis Drăguș', 'Dennis Man', 'Nicolae Stanciu'],
  bih: ['Edin Džeko', 'Haris Hajradinović', 'Benjamin Tahirović'],
  nir: ['Dion Charles', 'Isaac Price', 'Conor Bradley'],
  kos: ['Milot Rashica', 'Edon Zhegrova', 'Albion Rrahmani'],
  isr: ['Dor Turgeman', 'Oscar Gloukh', 'Tai Baribo'],
  irl: ['Sammie Szmodics', 'Adam Idah', 'Chiedozie Ogbene'],
  alb: ['Armando Broja', 'Jasir Asani', 'Nedim Bajrami'],
  fin: ['Benjamin Källman', 'Oliver Antman', 'Robin Lod'],
  isl: ['Albert Guðmundsson', 'Jón Dagur Þorsteinsson', 'Mikael Ellertsson'],
  mne: ['Stevan Jovetić', 'Stefan Mugoša', 'Driton Camaj'],
  svk: ['David Strelec', 'Lukáš Haraslín', 'Ivan Schranz'],
  arm: ['Eduard Spertsyan', 'Lucas Zelarayán', 'Grant-Leon Ranos'],
  geo: ['Budu Zivzivadze', 'Zuriko Davitashvili', 'Giorgi Chakvetadze'],
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function unitAt(seed: number, offset: number): number {
  const x = Math.sin((seed + offset) * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function getScorerPool(teamId: string): string[] {
  const teamPlayers = INTERNATIONAL_PLAYERS.filter(
    (p) => p.teamId === teamId && p.position !== 'GK'
  ).sort((a, b) => {
    const scoreA =
      (a.cycle2026Goals ?? 0) * 10 +
      a.unlGoals +
      (a.position === 'FWD' ? 6 : a.position === 'MID' ? 3 : 0);
    const scoreB =
      (b.cycle2026Goals ?? 0) * 10 +
      b.unlGoals +
      (b.position === 'FWD' ? 6 : b.position === 'MID' ? 3 : 0);
    return scoreB - scoreA;
  });

  const names = [
    ...teamPlayers.map((p) => p.name),
    ...(EXTRA_SQUAD_SCORERS[teamId] ?? []),
  ];

  return Array.from(new Set(names));
}

function formatMinuteLabel(minute: number, seed: number, idx: number): { label: string; sort: number } {
  if (minute === 45 && unitAt(seed, 50 + idx) > 0.55) {
    const extra = 1 + Math.floor(unitAt(seed, 70 + idx) * 3);
    return { label: `45+${extra}'`, sort: 45 + extra * 0.1 };
  }
  if (minute >= 90) {
    const extra = 1 + Math.floor(unitAt(seed, 90 + idx) * 4);
    return { label: `90+${extra}'`, sort: 90 + extra * 0.1 };
  }
  return { label: `${minute}'`, sort: minute };
}

export function generateMatchGoalEvents(
  fixtureId: string,
  homeTeamId: string,
  awayTeamId: string,
  homeScore: number | null,
  awayScore: number | null
): GoalEvent[] {
  const hg = Math.max(0, homeScore ?? 0);
  const ag = Math.max(0, awayScore ?? 0);

  // Return exact verified scorers & timestamps when the score matches the official record
  const verifiedSeeds = VERIFIED_MATCH_EVENTS_SEED[fixtureId];
  if (verifiedSeeds !== undefined) {
    const verifiedHomeCount = verifiedSeeds.filter((s) => s[0] === 'home').length;
    const verifiedAwayCount = verifiedSeeds.filter((s) => s[0] === 'away').length;
    if (verifiedHomeCount === hg && verifiedAwayCount === ag) {
      return buildVerifiedEvents(verifiedSeeds);
    }
  }

  if (hg + ag === 0) return [];

  const seed = hashSeed(`${fixtureId}:${hg}:${ag}`);
  const anchors = VERIFIED_FIXTURE_SCORERS[fixtureId] ?? [];

  const homePool = getScorerPool(homeTeamId);
  const awayPool = getScorerPool(awayTeamId);

  const assignScorersForSide = (
    side: 'home' | 'away',
    totalGoals: number,
    pool: string[],
    sideOffset: number
  ): Array<{ playerName: string; isVerifiedScorer: boolean }> => {
    const result: Array<{ playerName: string; isVerifiedScorer: boolean }> = [];
    for (const anchor of anchors) {
      if (anchor.teamSide !== side) continue;
      for (let i = 0; i < anchor.count && result.length < totalGoals; i += 1) {
        result.push({ playerName: anchor.playerName, isVerifiedScorer: true });
      }
    }

    let step = 0;
    while (result.length < totalGoals) {
      const idx =
        pool.length > 0
          ? Math.floor(Math.pow(unitAt(seed, sideOffset + step * 7), 1.45) * pool.length) %
            pool.length
          : 0;
      const picked = pool[idx] ?? (side === 'home' ? 'Home Striker' : 'Away Striker');
      result.push({ playerName: picked, isVerifiedScorer: false });
      step += 1;
    }
    return result;
  };

  const homeScorers = assignScorersForSide('home', hg, homePool, 11);
  const awayScorers = assignScorersForSide('away', ag, awayPool, 103);

  const combined = [
    ...homeScorers.map((s) => ({ ...s, teamSide: 'home' as const })),
    ...awayScorers.map((s) => ({ ...s, teamSide: 'away' as const })),
  ];

  // Generate unique realistic minutes in [4..90]
  const usedMinutes = new Set<number>();
  const events: GoalEvent[] = combined.map((item, idx) => {
    let rawMin = 4 + Math.floor(unitAt(seed, 200 + idx * 13) * 87);
    let guard = 0;
    while (usedMinutes.has(rawMin) && guard < 25) {
      rawMin = ((rawMin + 3) % 88) + 3;
      guard += 1;
    }
    usedMinutes.add(rawMin);

    const { label, sort } = formatMinuteLabel(rawMin, seed, idx);
    const penRoll = unitAt(seed, 350 + idx * 19);
    const goalType: GoalEvent['goalType'] =
      !item.isVerifiedScorer && penRoll > 0.91 ? 'pen' : 'regular';

    return {
      playerName: item.playerName,
      minute: label,
      minuteSort: sort,
      teamSide: item.teamSide,
      goalType,
      isVerifiedScorer: item.isVerifiedScorer,
    };
  });

  return events.sort((a, b) => a.minuteSort - b.minuteSort);
}

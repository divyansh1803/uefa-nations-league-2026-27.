import { GroupId, LeagueId, NationalTeam } from '../types/competition';
import { NATIONAL_TEAMS } from './nationalTeams';

export interface NationalKitColors {
  homePrimary: string;
  homeSecondary: string;
  homeShorts: string;
  awayPrimary: string;
  awaySecondary: string;
  trim: string;
  description: string;
}

export interface NationalThemePalette {
  mode: 'dark' | 'light';
  surface: string;
  card: string;
  border: string;
  text: string;
  mutedText: string;
  accent: string;
  buttonBg: string;
  buttonText: string;
}

export interface NationalTeamColorProfile {
  teamId: string;
  code: string;
  name: string;
  league: LeagueId;
  group: GroupId;
  primary: string;
  secondary: string;
  tertiary: string;
  flagColors: string[];
  kitColors: NationalKitColors;
  accent: string;
  background: string;
  gradient: string;
  text: string;
  border: string;
  hover: string;
  chart: string;
  chartSecondary: string;
  lightPalette: NationalThemePalette;
  darkPalette: NationalThemePalette;
}

interface ColorSeed {
  id: string;
  primary: string;
  secondary: string;
  tertiary: string;
  flagColors: string[];
  accent: string;
  awayPrimary: string;
  awaySecondary: string;
  homeShorts: string;
  kitDesc: string;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const wA = Math.max(0, Math.min(1, weightA));
  const wB = 1 - wA;
  const r = Math.round(a.r * wA + b.r * wB);
  const g = Math.round(a.g * wA + b.g * wB);
  const bl = Math.round(a.b * wA + b.b * wB);
  return (
    '#' +
    [r, g, bl]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function getAccessibleTextOn(bgHex: string): string {
  return relativeLuminance(bgHex) > 0.42 ? '#091026' : '#F8FAFC';
}

export function getReadableAccentOnLight(hex: string): string {
  let candidate = hex;
  if (relativeLuminance(candidate) > 0.72) {
    candidate = '#1D4ED8';
  }
  if (relativeLuminance(candidate) > 0.24) {
    candidate = mixHex(candidate, '#0F172A', 0.48);
  }
  if (relativeLuminance(candidate) > 0.24) {
    candidate = mixHex(candidate, '#0F172A', 0.55);
  }
  return candidate;
}

const COLOR_SEEDS: ColorSeed[] = [
  // LEAGUE A
  {
    id: 'fra',
    primary: '#002395',
    secondary: '#FFFFFF',
    tertiary: '#ED2939',
    flagColors: ['#002395', '#FFFFFF', '#ED2939'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#002395',
    homeShorts: '#FFFFFF',
    kitDesc: 'Cobalt blue Les Bleus shirt, white shorts & tricolore collar trim',
  },
  {
    id: 'ita',
    primary: '#0066B2',
    secondary: '#FFFFFF',
    tertiary: '#008C45',
    flagColors: ['#008C45', '#F4F5F0', '#CD212A'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0066B2',
    homeShorts: '#FFFFFF',
    kitDesc: 'Savoy Azzurro blue home jersey with Il Tricolore shoulder accents',
  },
  {
    id: 'bel',
    primary: '#C8102E',
    secondary: '#FAE042',
    tertiary: '#111827',
    flagColors: ['#000000', '#FAE042', '#ED2939'],
    accent: '#FACC15',
    awayPrimary: '#38BDF8',
    awaySecondary: '#0F172A',
    homeShorts: '#111827',
    kitDesc: 'Crimson Red Devils home jersey with gold crest & charcoal shorts',
  },
  {
    id: 'tur',
    primary: '#E30A17',
    secondary: '#FFFFFF',
    tertiary: '#991B1B',
    flagColors: ['#E30A17', '#FFFFFF'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#E30A17',
    homeShorts: '#FFFFFF',
    kitDesc: 'Crescent-star Turkish red with crisp white chest band',
  },
  {
    id: 'ger',
    primary: '#111827',
    secondary: '#FFFFFF',
    tertiary: '#FFCE00',
    flagColors: ['#000000', '#DD0000', '#FFCE00'],
    accent: '#FFCE00',
    awayPrimary: '#D946EF',
    awaySecondary: '#1E1B4B',
    homeShorts: '#111827',
    kitDesc: 'DFB crisp black-and-white classic with Schwarz-Rot-Gold trim',
  },
  {
    id: 'ned',
    primary: '#F36C21',
    secondary: '#FFFFFF',
    tertiary: '#21468B',
    flagColors: ['#AE1C28', '#FFFFFF', '#21468B'],
    accent: '#FB923C',
    awayPrimary: '#1E3A8A',
    awaySecondary: '#F36C21',
    homeShorts: '#FFFFFF',
    kitDesc: 'Oranje vivid tangerine jersey paired with cobalt away strip',
  },
  {
    id: 'srb',
    primary: '#C6363C',
    secondary: '#0C4076',
    tertiary: '#D4AF37',
    flagColors: ['#C6363C', '#0C4076', '#FFFFFF'],
    accent: '#F87171',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0C4076',
    homeShorts: '#0C4076',
    kitDesc: 'Serbian Eagle crimson with deep royal blue & antique gold trim',
  },
  {
    id: 'gre',
    primary: '#0D5EAF',
    secondary: '#FFFFFF',
    tertiary: '#38BDF8',
    flagColors: ['#0D5EAF', '#FFFFFF'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0D5EAF',
    homeShorts: '#FFFFFF',
    kitDesc: 'Aegean blue & alabaster white stripes honoring the Greek cross',
  },
  {
    id: 'esp',
    primary: '#AA151B',
    secondary: '#F1BF00',
    tertiary: '#002B7F',
    flagColors: ['#AA151B', '#F1BF00'],
    accent: '#FACC15',
    awayPrimary: '#FEF08A',
    awaySecondary: '#38BDF8',
    homeShorts: '#002B7F',
    kitDesc: 'La Roja scarlet shirt, marigold RFEF trim & navy shorts',
  },
  {
    id: 'cro',
    primary: '#E52B2B',
    secondary: '#FFFFFF',
    tertiary: '#171796',
    flagColors: ['#FF0000', '#FFFFFF', '#171796'],
    accent: '#F87171',
    awayPrimary: '#171796',
    awaySecondary: '#E52B2B',
    homeShorts: '#FFFFFF',
    kitDesc: 'Iconic Vatreni red-and-white Šahovnica checks & Adriatic navy',
  },
  {
    id: 'eng',
    primary: '#FFFFFF',
    secondary: '#CE1124',
    tertiary: '#001E62',
    flagColors: ['#FFFFFF', '#CE1124'],
    accent: '#60A5FA',
    awayPrimary: '#312E81',
    awaySecondary: '#F43F5E',
    homeShorts: '#001E62',
    kitDesc: 'Three Lions crisp chalk white shirt, navy shorts & St George red',
  },
  {
    id: 'cze',
    primary: '#D7141A',
    secondary: '#11457E',
    tertiary: '#FFFFFF',
    flagColors: ['#FFFFFF', '#D7141A', '#11457E'],
    accent: '#F87171',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#11457E',
    homeShorts: '#11457E',
    kitDesc: 'Bohemian garnet red home kit with Moravian blue & white chevrons',
  },
  {
    id: 'por',
    primary: '#E42518',
    secondary: '#006600',
    tertiary: '#FFCC00',
    flagColors: ['#006600', '#FF0000', '#FFCC00'],
    accent: '#34D399',
    awayPrimary: '#F8FAFC',
    awaySecondary: '#006600',
    homeShorts: '#006600',
    kitDesc: 'FPF crimson & emerald green Seleção palette with armillary gold',
  },
  {
    id: 'den',
    primary: '#C60C30',
    secondary: '#FFFFFF',
    tertiary: '#991B1B',
    flagColors: ['#C60C30', '#FFFFFF'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#C60C30',
    homeShorts: '#FFFFFF',
    kitDesc: 'Dannebrog cardinal red with crisp Nordic white piping',
  },
  {
    id: 'nor',
    primary: '#BA0C2F',
    secondary: '#00205B',
    tertiary: '#FFFFFF',
    flagColors: ['#BA0C2F', '#FFFFFF', '#00205B'],
    accent: '#60A5FA',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#00205B',
    homeShorts: '#FFFFFF',
    kitDesc: 'Nordic crimson home strip with midnight fjord navy chest band',
  },
  {
    id: 'wal',
    primary: '#D30731',
    secondary: '#00AD36',
    tertiary: '#FACC15',
    flagColors: ['#FFFFFF', '#00AD36', '#D30731'],
    accent: '#4ADE80',
    awayPrimary: '#FEF08A',
    awaySecondary: '#00AD36',
    homeShorts: '#FFFFFF',
    kitDesc: 'Red Dragon crimson jersey trimmed with FAW emerald green & daffodil gold',
  },

  // LEAGUE B
  {
    id: 'sco',
    primary: '#003B73',
    secondary: '#FFFFFF',
    tertiary: '#D97706',
    flagColors: ['#005EB8', '#FFFFFF'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#003B73',
    homeShorts: '#FFFFFF',
    kitDesc: 'Saltire dark navy home shirt with crisp white & tartan gold trim',
  },
  {
    id: 'sui',
    primary: '#DA291C',
    secondary: '#FFFFFF',
    tertiary: '#991B1B',
    flagColors: ['#DA291C', '#FFFFFF'],
    accent: '#F87171',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#DA291C',
    homeShorts: '#FFFFFF',
    kitDesc: 'Alpine vermilion red with centered Swiss cross precision trim',
  },
  {
    id: 'svn',
    primary: '#005DA4',
    secondary: '#FFFFFF',
    tertiary: '#22C55E',
    flagColors: ['#FFFFFF', '#005DA4', '#ED1C24'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#005DA4',
    homeShorts: '#005DA4',
    kitDesc: 'Triglav peak sky-blue & alpine green with snow white',
  },
  {
    id: 'mkd',
    primary: '#D20000',
    secondary: '#FFE600',
    tertiary: '#991B1B',
    flagColors: ['#D20000', '#FFE600'],
    accent: '#FACC15',
    awayPrimary: '#FFE600',
    awaySecondary: '#D20000',
    homeShorts: '#D20000',
    kitDesc: 'Sunburst yellow rays etched across vivid Macedonian crimson',
  },
  {
    id: 'hun',
    primary: '#CE2939',
    secondary: '#FFFFFF',
    tertiary: '#477050',
    flagColors: ['#CE2939', '#FFFFFF', '#477050'],
    accent: '#4ADE80',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#477050',
    homeShorts: '#FFFFFF',
    kitDesc: 'Magyar cherry red paired with classic white & pine green cuffs',
  },
  {
    id: 'ukr',
    primary: '#005BBB',
    secondary: '#FFD500',
    tertiary: '#1D4ED8',
    flagColors: ['#005BBB', '#FFD500'],
    accent: '#FFD500',
    awayPrimary: '#FFD500',
    awaySecondary: '#005BBB',
    homeShorts: '#005BBB',
    kitDesc: 'Cobalt Ukrainian blue & sunflower gold harvest crest',
  },
  {
    id: 'geo',
    primary: '#FFFFFF',
    secondary: '#FF0000',
    tertiary: '#991B1B',
    flagColors: ['#FFFFFF', '#FF0000'],
    accent: '#F87171',
    awayPrimary: '#DC2626',
    awaySecondary: '#FFFFFF',
    homeShorts: '#FFFFFF',
    kitDesc: 'Bolnisi Five-Cross pure white jersey with bold scarlet trim',
  },
  {
    id: 'nir',
    primary: '#007A33',
    secondary: '#FFFFFF',
    tertiary: '#0F172A',
    flagColors: ['#012169', '#FFFFFF', '#C8102E'],
    accent: '#4ADE80',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#007A33',
    homeShorts: '#FFFFFF',
    kitDesc: 'Windsor Park emerald green & crisp white collar detail',
  },
  {
    id: 'isr',
    primary: '#0038B8',
    secondary: '#FFFFFF',
    tertiary: '#38BDF8',
    flagColors: ['#FFFFFF', '#0038B8'],
    accent: '#60A5FA',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0038B8',
    homeShorts: '#0038B8',
    kitDesc: 'Royal Star of David blue paired with brilliant alabaster white',
  },
  {
    id: 'aut',
    primary: '#ED2939',
    secondary: '#FFFFFF',
    tertiary: '#111827',
    flagColors: ['#ED2939', '#FFFFFF'],
    accent: '#FB7185',
    awayPrimary: '#111827',
    awaySecondary: '#2DD4BF',
    homeShorts: '#FFFFFF',
    kitDesc: 'ÖFB Viennese crimson & crisp white with obsidian away trim',
  },
  {
    id: 'irl',
    primary: '#169B62',
    secondary: '#FFFFFF',
    tertiary: '#FF883E',
    flagColors: ['#169B62', '#FFFFFF', '#FF883E'],
    accent: '#34D399',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#169B62',
    homeShorts: '#FFFFFF',
    kitDesc: 'FAI emerald green shirt with white & Celtic tangerine accents',
  },
  {
    id: 'kos',
    primary: '#244AA5',
    secondary: '#D0A650',
    tertiary: '#FFFFFF',
    flagColors: ['#244AA5', '#D0A650', '#FFFFFF'],
    accent: '#FACC15',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#244AA5',
    homeShorts: '#244AA5',
    kitDesc: 'Dardanian royal blue & metallic gold emblem palette',
  },
  {
    id: 'pol',
    primary: '#DC143C',
    secondary: '#FFFFFF',
    tertiary: '#991B1B',
    flagColors: ['#FFFFFF', '#DC143C'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#DC143C',
    homeShorts: '#DC143C',
    kitDesc: 'Biało-Czerwoni crisp white shirt & crimson eagle crest',
  },
  {
    id: 'bih',
    primary: '#002395',
    secondary: '#FECB00',
    tertiary: '#FFFFFF',
    flagColors: ['#002395', '#FECB00', '#FFFFFF'],
    accent: '#FACC15',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#002395',
    homeShorts: '#002395',
    kitDesc: 'Dragons deep ultramarine with diagonal gold triangle accents',
  },
  {
    id: 'rou',
    primary: '#FCD116',
    secondary: '#002B7F',
    tertiary: '#CE1126',
    flagColors: ['#002B7F', '#FCD116', '#CE1126'],
    accent: '#FACC15',
    awayPrimary: '#CE1126',
    awaySecondary: '#FCD116',
    homeShorts: '#FCD116',
    kitDesc: 'Tricolorii vibrant Canary yellow framed by cobalt blue & carmine',
  },
  {
    id: 'swe',
    primary: '#006AA7',
    secondary: '#FECC00',
    tertiary: '#1D4ED8',
    flagColors: ['#006AA7', '#FECC00'],
    accent: '#FECC00',
    awayPrimary: '#FECC00',
    awaySecondary: '#006AA7',
    homeShorts: '#006AA7',
    kitDesc: 'Blågult Tre Kronor saffron yellow & Baltic azure blue',
  },

  // LEAGUE C
  {
    id: 'alb',
    primary: '#E41E20',
    secondary: '#111111',
    tertiary: '#FFFFFF',
    flagColors: ['#E41E20', '#111111'],
    accent: '#F87171',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#E41E20',
    homeShorts: '#111111',
    kitDesc: 'Kuq e Zi double-headed eagle crimson & obsidian charcoal',
  },
  {
    id: 'fin',
    primary: '#002F6C',
    secondary: '#FFFFFF',
    tertiary: '#38BDF8',
    flagColors: ['#FFFFFF', '#002F6C'],
    accent: '#38BDF8',
    awayPrimary: '#002F6C',
    awaySecondary: '#FFFFFF',
    homeShorts: '#FFFFFF',
    kitDesc: 'Huuhkajat Nordic snow white with deep Finnish blue cross',
  },
  {
    id: 'blr',
    primary: '#C8313E',
    secondary: '#4AA657',
    tertiary: '#FFFFFF',
    flagColors: ['#C8313E', '#4AA657', '#FFFFFF'],
    accent: '#4ADE80',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#C8313E',
    homeShorts: '#C8313E',
    kitDesc: 'Carmine red & forest green ornamental border strip',
  },
  {
    id: 'smr',
    primary: '#5EB6E4',
    secondary: '#FFFFFF',
    tertiary: '#1E3A8A',
    flagColors: ['#FFFFFF', '#5EB6E4'],
    accent: '#38BDF8',
    awayPrimary: '#1E3A8A',
    awaySecondary: '#5EB6E4',
    homeShorts: '#FFFFFF',
    kitDesc: 'La Serenissima celeste sky-blue & Monte Titano white',
  },
  {
    id: 'mne',
    primary: '#C40308',
    secondary: '#D4AF37',
    tertiary: '#7F1D1D',
    flagColors: ['#C40308', '#D4AF37'],
    accent: '#FACC15',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#C40308',
    homeShorts: '#C40308',
    kitDesc: 'Brave Falcons scarlet bordered with sovereign gold heraldry',
  },
  {
    id: 'arm',
    primary: '#D90012',
    secondary: '#0033A0',
    tertiary: '#F2A800',
    flagColors: ['#D90012', '#0033A0', '#F2A800'],
    accent: '#FBBF24',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0033A0',
    homeShorts: '#0033A0',
    kitDesc: 'Ararat scarlet home shirt with Yerevan blue & apricot orange',
  },
  {
    id: 'cyp',
    primary: '#005EB8',
    secondary: '#D57800',
    tertiary: '#FFFFFF',
    flagColors: ['#FFFFFF', '#D57800', '#4E5B31'],
    accent: '#FB923C',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#005EB8',
    homeShorts: '#005EB8',
    kitDesc: 'Mediterranean blue kit with Cypriot copper-orange crest accents',
  },
  {
    id: 'lva',
    primary: '#9E3039',
    secondary: '#FFFFFF',
    tertiary: '#7F1D1D',
    flagColors: ['#9E3039', '#FFFFFF'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#9E3039',
    homeShorts: '#9E3039',
    kitDesc: 'Daugava carmine maroon home strip with pure white central sash',
  },
  {
    id: 'kaz',
    primary: '#00AFCA',
    secondary: '#FEC50C',
    tertiary: '#0369A1',
    flagColors: ['#00AFCA', '#FEC50C'],
    accent: '#22D3EE',
    awayPrimary: '#FEC50C',
    awaySecondary: '#00AFCA',
    homeShorts: '#00AFCA',
    kitDesc: 'Steppe turquoise cyan jersey paired with golden sun emblem',
  },
  {
    id: 'svk',
    primary: '#0B4EA2',
    secondary: '#FFFFFF',
    tertiary: '#EE1C25',
    flagColors: ['#FFFFFF', '#0B4EA2', '#EE1C25'],
    accent: '#60A5FA',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0B4EA2',
    homeShorts: '#0B4EA2',
    kitDesc: 'Slovak Falcons royal blue & Tatra red-white heritage stripes',
  },
  {
    id: 'fro',
    primary: '#005EB8',
    secondary: '#EF3340',
    tertiary: '#FFFFFF',
    flagColors: ['#FFFFFF', '#005EB8', '#EF3340'],
    accent: '#38BDF8',
    awayPrimary: '#005EB8',
    awaySecondary: '#FFFFFF',
    homeShorts: '#005EB8',
    kitDesc: 'Merkið white & Atlantic cobalt trimmed with Nordic scarlet cross',
  },
  {
    id: 'mda',
    primary: '#003DA5',
    secondary: '#FFD200',
    tertiary: '#CC092F',
    flagColors: ['#003DA5', '#FFD200', '#CC092F'],
    accent: '#FACC15',
    awayPrimary: '#FFD200',
    awaySecondary: '#003DA5',
    homeShorts: '#003DA5',
    kitDesc: 'Cobalt, canary yellow & scarlet tricolour pattern',
  },
  {
    id: 'isl',
    primary: '#02529C',
    secondary: '#DC1E35',
    tertiary: '#FFFFFF',
    flagColors: ['#02529C', '#FFFFFF', '#DC1E35'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#02529C',
    homeShorts: '#02529C',
    kitDesc: 'Strákarnir okkar glacial blue with volcanic red-and-white cross',
  },
  {
    id: 'bul',
    primary: '#FFFFFF',
    secondary: '#00966E',
    tertiary: '#D62612',
    flagColors: ['#FFFFFF', '#00966E', '#D62612'],
    accent: '#34D399',
    awayPrimary: '#00966E',
    awaySecondary: '#FFFFFF',
    homeShorts: '#00966E',
    kitDesc: 'Lions chalk white shirt framed by Balkan emerald green & crimson',
  },
  {
    id: 'est',
    primary: '#0072CE',
    secondary: '#111827',
    tertiary: '#FFFFFF',
    flagColors: ['#0072CE', '#000000', '#FFFFFF'],
    accent: '#38BDF8',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#0072CE',
    homeShorts: '#111827',
    kitDesc: 'Sinisärgid Estonian cornflower blue with obsidian black shorts',
  },
  {
    id: 'lux',
    primary: '#EA141D',
    secondary: '#51ADDA',
    tertiary: '#FFFFFF',
    flagColors: ['#EA141D', '#FFFFFF', '#51ADDA'],
    accent: '#38BDF8',
    awayPrimary: '#51ADDA',
    awaySecondary: '#FFFFFF',
    homeShorts: '#51ADDA',
    kitDesc: 'Red Lions carmine paired with Moselle sky blue',
  },

  // LEAGUE D
  {
    id: 'gib',
    primary: '#DA000C',
    secondary: '#FFFFFF',
    tertiary: '#B91C1C',
    flagColors: ['#FFFFFF', '#DA000C'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#DA000C',
    homeShorts: '#FFFFFF',
    kitDesc: 'Rock of Gibraltar crimson & white castle heraldry',
  },
  {
    id: 'mlt',
    primary: '#CF142B',
    secondary: '#FFFFFF',
    tertiary: '#94A3B8',
    flagColors: ['#FFFFFF', '#CF142B'],
    accent: '#FB7185',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#CF142B',
    homeShorts: '#CF142B',
    kitDesc: 'Maltese Falcons deep red with crisp cross white collar',
  },
  {
    id: 'and',
    primary: '#10069F',
    secondary: '#FEDD00',
    tertiary: '#D50032',
    flagColors: ['#10069F', '#FEDD00', '#D50032'],
    accent: '#FACC15',
    awayPrimary: '#FEDD00',
    awaySecondary: '#D50032',
    homeShorts: '#10069F',
    kitDesc: 'Pyrenean royal blue, saffron yellow & vermilion tricolour',
  },
  {
    id: 'ltu',
    primary: '#FDB913',
    secondary: '#006A44',
    tertiary: '#C1272D',
    flagColors: ['#FDB913', '#006A44', '#C1272D'],
    accent: '#FACC15',
    awayPrimary: '#006A44',
    awaySecondary: '#FDB913',
    homeShorts: '#006A44',
    kitDesc: 'Rinktinė golden amber jersey accented by Baltic forest green',
  },
  {
    id: 'aze',
    primary: '#00B5E2',
    secondary: '#EF3340',
    tertiary: '#509E2F',
    flagColors: ['#00B5E2', '#EF3340', '#509E2F'],
    accent: '#22D3EE',
    awayPrimary: '#EF3340',
    awaySecondary: '#FFFFFF',
    homeShorts: '#00B5E2',
    kitDesc: 'Caspian sky cyan kit with crimson & emerald tricolour sash',
  },
  {
    id: 'lie',
    primary: '#002B7F',
    secondary: '#CE1126',
    tertiary: '#FACC15',
    flagColors: ['#002B7F', '#CE1126', '#FACC15'],
    accent: '#60A5FA',
    awayPrimary: '#CE1126',
    awaySecondary: '#002B7F',
    homeShorts: '#002B7F',
    kitDesc: 'Rhine royal blue & alpine red with sovereign crown gold',
  },
];

const SEED_BY_ID = new Map(COLOR_SEEDS.map((s) => [s.id, s]));

function buildColorProfile(team: NationalTeam): NationalTeamColorProfile {
  const seed = SEED_BY_ID.get(team.id);
  const primary = seed?.primary ?? team.primaryColor;
  const secondary = seed?.secondary ?? team.secondaryColor;
  const tertiary = seed?.tertiary ?? '#2B8CE5';
  const accent = seed?.accent ?? (relativeLuminance(primary) < 0.14 ? '#38BDF8' : primary);

  // Build deep dark background safely readable on UNL glass
  const darkBase = relativeLuminance(primary) > 0.65 ? tertiary : primary;
  const background = mixHex(darkBase, '#091026', 0.24);
  const darkCard = mixHex(darkBase, '#0B132E', 0.2);

  // Build rich multi-stop gradient guaranteeing crisp white button/header contrast
  const gradStart = relativeLuminance(primary) > 0.7 ? mixHex(tertiary, '#0F172A', 0.72) : mixHex(primary, '#0F172A', 0.8);
  const gradEnd = relativeLuminance(secondary) > 0.72 ? mixHex(accent, '#1D4ED8', 0.5) : mixHex(secondary, '#0B132E', 0.78);
  const gradient = `linear-gradient(135deg, ${gradStart} 0%, ${accent} 55%, ${gradEnd} 100%)`;

  const rawLightAccent = relativeLuminance(primary) > 0.72 ? tertiary : primary;
  const lightAccent = getReadableAccentOnLight(rawLightAccent);
  const lightSurface = mixHex(lightAccent, '#F8FAFC', 0.06);
  const lightCard = '#FFFFFF';
  const lightBorder = mixHex(lightAccent, '#CBD5E1', 0.3);

  return {
    teamId: team.id,
    code: team.code,
    name: team.name,
    league: team.league,
    group: team.group,
    primary,
    secondary,
    tertiary,
    flagColors: seed?.flagColors ?? [primary, secondary],
    kitColors: {
      homePrimary: primary,
      homeSecondary: secondary,
      homeShorts: seed?.homeShorts ?? secondary,
      awayPrimary: seed?.awayPrimary ?? secondary,
      awaySecondary: seed?.awaySecondary ?? primary,
      trim: tertiary,
      description: seed?.kitDesc ?? `${team.name} official national association colours`,
    },
    accent,
    background,
    gradient,
    text: '#F8FAFC',
    border: `${accent}66`,
    hover: `${accent}29`,
    chart: accent,
    chartSecondary:
      relativeLuminance(secondary) > 0.82 && relativeLuminance(tertiary) > 0.18
        ? tertiary
        : relativeLuminance(secondary) < 0.08
        ? '#94A3B8'
        : secondary,
    lightPalette: {
      mode: 'light',
      surface: lightSurface,
      card: lightCard,
      border: lightBorder,
      text: '#0F172A',
      mutedText: '#475569',
      accent: lightAccent,
      buttonBg: lightAccent,
      buttonText: getAccessibleTextOn(lightAccent),
    },
    darkPalette: {
      mode: 'dark',
      surface: background,
      card: darkCard,
      border: `${accent}59`,
      text: '#F8FAFC',
      mutedText: '#94A3B8',
      accent,
      buttonBg: accent,
      buttonText: getAccessibleTextOn(accent),
    },
  };
}

export const NATIONAL_TEAM_COLORS: NationalTeamColorProfile[] =
  NATIONAL_TEAMS.map(buildColorProfile);

const PROFILE_BY_ID = new Map(NATIONAL_TEAM_COLORS.map((c) => [c.teamId, c]));
const PROFILE_BY_CODE = new Map(
  NATIONAL_TEAM_COLORS.map((c) => [c.code.toUpperCase(), c])
);

const DEFAULT_UNL_PROFILE: NationalTeamColorProfile = {
  teamId: 'unl',
  code: 'UNL',
  name: 'UEFA Nations League',
  league: 'A',
  group: 'A1',
  primary: '#1D63EB',
  secondary: '#2B8CE5',
  tertiary: '#F5B800',
  flagColors: ['#1D63EB', '#22B14C', '#F5B800', '#E52B2B'],
  kitColors: {
    homePrimary: '#1D63EB',
    homeSecondary: '#FFFFFF',
    homeShorts: '#0B1126',
    awayPrimary: '#FFFFFF',
    awaySecondary: '#1D63EB',
    trim: '#F5B800',
    description: 'Official UEFA Nations League broadcast indigo & diamond mosaic palette',
  },
  accent: '#38BDF8',
  background: '#0B1126',
  gradient: 'linear-gradient(90deg, #1d63eb 0%, #2b8ce5 55%, #1d4ed8 100%)',
  text: '#F1F5F9',
  border: 'rgba(56, 189, 248, 0.32)',
  hover: 'rgba(56, 189, 248, 0.14)',
  chart: '#2B8CE5',
  chartSecondary: '#F5B800',
  lightPalette: {
    mode: 'light',
    surface: '#F1F5F9',
    card: '#FFFFFF',
    border: '#CBD5E1',
    text: '#0F172A',
    mutedText: '#475569',
    accent: '#1D63EB',
    buttonBg: '#1D63EB',
    buttonText: '#FFFFFF',
  },
  darkPalette: {
    mode: 'dark',
    surface: '#0B1126',
    card: '#121B3A',
    border: 'rgba(56, 189, 248, 0.32)',
    text: '#F8FAFC',
    mutedText: '#94A3B8',
    accent: '#38BDF8',
    buttonBg: '#2B8CE5',
    buttonText: '#FFFFFF',
  },
};

export function getNationalTeamColors(teamIdOrCode: string): NationalTeamColorProfile {
  if (!teamIdOrCode) return DEFAULT_UNL_PROFILE;
  const lower = teamIdOrCode.toLowerCase();
  return (
    PROFILE_BY_ID.get(lower) ??
    PROFILE_BY_CODE.get(teamIdOrCode.toUpperCase()) ??
    DEFAULT_UNL_PROFILE
  );
}

export function getNationalGradient(teamIdOrCode: string): string {
  return getNationalTeamColors(teamIdOrCode).gradient;
}

export function getNationalTheme(
  teamIdOrCode: string,
  mode: 'dark' | 'light' = 'dark'
): NationalThemePalette {
  const profile = getNationalTeamColors(teamIdOrCode);
  return mode === 'light' ? profile.lightPalette : profile.darkPalette;
}

export function getNationalFlagColors(teamIdOrCode: string): string[] {
  return getNationalTeamColors(teamIdOrCode).flagColors;
}

export function getNationalKitColors(teamIdOrCode: string): NationalKitColors {
  return getNationalTeamColors(teamIdOrCode).kitColors;
}

export function getNationalThemeCssVars(
  teamIdOrCode: string | null,
  mode: 'dark' | 'light' = 'dark'
): Record<string, string> {
  const profile = teamIdOrCode
    ? getNationalTeamColors(teamIdOrCode)
    : DEFAULT_UNL_PROFILE;
  const palette = mode === 'light' ? profile.lightPalette : profile.darkPalette;
  return {
    '--unl-primary': profile.primary,
    '--unl-secondary': profile.secondary,
    '--unl-tertiary': profile.tertiary,
    '--unl-accent': profile.accent,
    '--unl-gradient': profile.gradient,
    '--unl-bg': palette.surface,
    '--unl-card': palette.card,
    '--unl-text': palette.text,
    '--unl-border': palette.border,
    '--unl-hover': profile.hover,
    '--unl-chart': profile.chart,
    '--unl-chart-2': profile.chartSecondary,
  };
}

export function getTeamAccentCssVars(teamIdOrCode: string): Record<string, string> {
  const profile = getNationalTeamColors(teamIdOrCode);
  return {
    '--team-accent-light': profile.lightPalette.accent,
    '--team-accent-dark': profile.accent,
  };
}

export function validateAll54TeamColors(teams: NationalTeam[]): {
  valid: boolean;
  count: number;
  missingIds: string[];
  invalidHexIds: string[];
} {
  const hexRegex = /^#[0-9A-Fa-f]{6}$/;
  const missingIds: string[] = [];
  const invalidHexIds: string[] = [];

  for (const t of teams) {
    const p = PROFILE_BY_ID.get(t.id);
    if (!p) {
      missingIds.push(t.id);
      continue;
    }
    const checkHexes = [p.primary, p.secondary, p.tertiary, p.accent, p.background, p.chart];
    if (
      p.flagColors.length === 0 ||
      checkHexes.some((h) => !hexRegex.test(h)) ||
      p.flagColors.some((h) => !hexRegex.test(h))
    ) {
      invalidHexIds.push(t.id);
    }
  }

  return {
    valid: teams.length === 54 && missingIds.length === 0 && invalidHexIds.length === 0,
    count: NATIONAL_TEAM_COLORS.length,
    missingIds,
    invalidHexIds,
  };
}

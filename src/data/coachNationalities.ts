export interface CoachNationality {
  code: string;
  country: string;
  demonym: string;
}

export const COACH_NATIONALITIES: Record<string, CoachNationality> = {
  fra: { code: 'FRA', country: 'France', demonym: 'French' },
  ita: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  bel: { code: 'NED', country: 'Netherlands', demonym: 'Dutch' },
  tur: { code: 'TUR', country: 'Türkiye', demonym: 'Turkish' },
  ger: { code: 'GER', country: 'Germany', demonym: 'German' },
  ned: { code: 'ESP', country: 'Spain', demonym: 'Spanish' },
  srb: { code: 'SRB', country: 'Serbia', demonym: 'Serbian' },
  gre: { code: 'SRB', country: 'Serbia', demonym: 'Serbian' },
  esp: { code: 'ESP', country: 'Spain', demonym: 'Spanish' },
  cro: { code: 'CRO', country: 'Croatia', demonym: 'Croatian' },
  eng: { code: 'GER', country: 'Germany', demonym: 'German' },
  cze: { code: 'ESP', country: 'Spain', demonym: 'Spanish' },
  por: { code: 'POR', country: 'Portugal', demonym: 'Portuguese' },
  den: { code: 'DEN', country: 'Denmark', demonym: 'Danish' },
  nor: { code: 'NOR', country: 'Norway', demonym: 'Norwegian' },
  wal: { code: 'WAL', country: 'Wales', demonym: 'Welsh' },
  sco: { code: 'BEL', country: 'Belgium', demonym: 'Belgian' },
  sui: { code: 'SUI', country: 'Switzerland', demonym: 'Swiss' },
  svn: { code: 'SVN', country: 'Slovenia', demonym: 'Slovenian' },
  mkd: { code: 'MKD', country: 'North Macedonia', demonym: 'North Macedonian' },
  hun: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  ukr: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  geo: { code: 'GEO', country: 'Georgia', demonym: 'Georgian' },
  nir: { code: 'NIR', country: 'Northern Ireland', demonym: 'Northern Irish' },
  isr: { code: 'ISR', country: 'Israel', demonym: 'Israeli' },
  aut: { code: 'GER', country: 'Germany', demonym: 'German' },
  irl: { code: 'ISL', country: 'Iceland', demonym: 'Icelandic' },
  kos: { code: 'GER', country: 'Germany', demonym: 'German' },
  pol: { code: 'POL', country: 'Poland', demonym: 'Polish' },
  bih: { code: 'BIH', country: 'Bosnia and Herzegovina', demonym: 'Bosnian' },
  rou: { code: 'ROU', country: 'Romania', demonym: 'Romanian' },
  swe: { code: 'ENG', country: 'England', demonym: 'English' },
  alb: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  fin: { code: 'DEN', country: 'Denmark', demonym: 'Danish' },
  blr: { code: 'BLR', country: 'Belarus', demonym: 'Belarusian' },
  smr: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  mne: { code: 'MNE', country: 'Montenegro', demonym: 'Montenegrin' },
  arm: { code: 'ARM', country: 'Armenia', demonym: 'Armenian' },
  cyp: { code: 'GRE', country: 'Greece', demonym: 'Greek' },
  lva: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  kaz: { code: 'NED', country: 'Netherlands', demonym: 'Dutch' },
  svk: { code: 'SVK', country: 'Slovakia', demonym: 'Slovak' },
  fro: { code: 'FRO', country: 'Faroe Islands', demonym: 'Faroese' },
  mda: { code: 'MDA', country: 'Moldova', demonym: 'Moldovan' },
  isl: { code: 'ISL', country: 'Iceland', demonym: 'Icelandic' },
  bul: { code: 'BUL', country: 'Bulgaria', demonym: 'Bulgarian' },
  est: { code: 'EST', country: 'Estonia', demonym: 'Estonian' },
  lux: { code: 'LUX', country: 'Luxembourg', demonym: 'Luxembourger' },
  gib: { code: 'GIB', country: 'Gibraltar', demonym: 'Gibraltarian' },
  mlt: { code: 'ITA', country: 'Italy', demonym: 'Italian' },
  and: { code: 'AND', country: 'Andorra', demonym: 'Andorran' },
  ltu: { code: 'LTU', country: 'Lithuania', demonym: 'Lithuanian' },
  aze: { code: 'AZE', country: 'Azerbaijan', demonym: 'Azerbaijani' },
  lie: { code: 'GER', country: 'Germany', demonym: 'German' },
};

export function getCoachNationality(teamId: string, fallbackCode?: string, fallbackName?: string): CoachNationality {
  return (
    COACH_NATIONALITIES[teamId.toLowerCase()] ?? {
      code: fallbackCode ?? teamId.toUpperCase(),
      country: fallbackName ?? teamId.toUpperCase(),
      demonym: fallbackName ?? teamId.toUpperCase(),
    }
  );
}

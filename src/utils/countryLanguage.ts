const COUNTRY_MAP: Record<string, string> = {
  IN: 'India',
  US: 'United States',
  GB: 'United Kingdom',
  UK: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  ES: 'Spain',
  IT: 'Italy',
  JP: 'Japan',
  KR: 'South Korea',
  CN: 'China',
  BR: 'Brazil',
  MX: 'Mexico',
  RU: 'Russia',
  BD: 'Bangladesh',
  PK: 'Pakistan',
  NP: 'Nepal',
  LK: 'Sri Lanka',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  SG: 'Singapore',
  MY: 'Malaysia',
  ID: 'Indonesia',
  TH: 'Thailand',
  VN: 'Vietnam',
  PH: 'Philippines',
  NL: 'Netherlands',
  BE: 'Belgium',
  CH: 'Switzerland',
  SE: 'Sweden',
  NO: 'Norway',
  DK: 'Denmark',
  FI: 'Finland',
  PL: 'Poland',
  TR: 'Turkey',
  EG: 'Egypt',
  ZA: 'South Africa',
  NG: 'Nigeria',
  KE: 'Kenya',
  AR: 'Argentina',
  CO: 'Colombia',
  CL: 'Chile',
  PE: 'Peru',
  PT: 'Portugal',
  GR: 'Greece',
  IE: 'Ireland',
  NZ: 'New Zealand',
  IL: 'Israel',
  QA: 'Qatar',
  KW: 'Kuwait',
  OM: 'Oman',
  HK: 'Hong Kong',
  TW: 'Taiwan',
  UA: 'Ukraine',
  RO: 'Romania',
  CZ: 'Czechia',
  AT: 'Austria',
  HU: 'Hungary',
  INTL: 'International',
  UNKNOWN: 'Unknown',
};

const LANGUAGE_MAP: Record<string, string> = {
  en: 'English',
  eng: 'English',
  hi: 'Hindi',
  hin: 'Hindi',
  bn: 'Bengali',
  ben: 'Bengali',
  as: 'Assamese',
  asm: 'Assamese',
  ta: 'Tamil',
  tam: 'Tamil',
  te: 'Telugu',
  tel: 'Telugu',
  ml: 'Malayalam',
  mal: 'Malayalam',
  kn: 'Kannada',
  kan: 'Kannada',
  mr: 'Marathi',
  mar: 'Marathi',
  gu: 'Gujarati',
  guj: 'Gujarati',
  pa: 'Punjabi',
  pan: 'Punjabi',
  or: 'Odia',
  ori: 'Odia',
  ur: 'Urdu',
  urd: 'Urdu',
  ne: 'Nepali',
  nep: 'Nepali',
  es: 'Spanish',
  spa: 'Spanish',
  fr: 'French',
  fra: 'French',
  fre: 'French',
  de: 'German',
  deu: 'German',
  ger: 'German',
  it: 'Italian',
  ita: 'Italian',
  pt: 'Portuguese',
  por: 'Portuguese',
  ru: 'Russian',
  rus: 'Russian',
  ar: 'Arabic',
  ara: 'Arabic',
  ja: 'Japanese',
  jpn: 'Japanese',
  ko: 'Korean',
  kor: 'Korean',
  zh: 'Chinese',
  zho: 'Chinese',
  chi: 'Chinese',
  tr: 'Turkish',
  tur: 'Turkish',
  nl: 'Dutch',
  nld: 'Dutch',
  dut: 'Dutch',
  pl: 'Polish',
  pol: 'Polish',
  id: 'Indonesian',
  ind: 'Indonesian',
  ms: 'Malay',
  msa: 'Malay',
  th: 'Thai',
  tha: 'Thai',
  vi: 'Vietnamese',
  vie: 'Vietnamese',
  fa: 'Persian',
  fas: 'Persian',
  per: 'Persian',
  he: 'Hebrew',
  heb: 'Hebrew',
  sv: 'Swedish',
  swe: 'Swedish',
  no: 'Norwegian',
  nor: 'Norwegian',
  da: 'Danish',
  dan: 'Danish',
  fi: 'Finnish',
  fin: 'Finnish',
  el: 'Greek',
  ell: 'Greek',
  uk: 'Ukrainian',
  ukr: 'Ukrainian',
};

const regionDisplay =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

const langDisplay =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'language' })
    : null;

export function normalizeCountryCode(raw?: string): string {
  if (!raw) return 'UNKNOWN';
  const cleaned = raw.trim().toUpperCase().split(/[;,/\s]+/)[0];
  if (!cleaned) return 'UNKNOWN';
  if (cleaned === 'UK') return 'GB';
  if (/^[A-Z]{2}$/.test(cleaned)) return cleaned;
  if (cleaned === 'INT' || cleaned === 'INTL' || cleaned === 'INTERNATIONAL') return 'INTL';
  return 'UNKNOWN';
}

export function getCountryName(code: string): string {
  const norm = normalizeCountryCode(code);
  if (COUNTRY_MAP[norm]) return COUNTRY_MAP[norm];
  if (regionDisplay && /^[A-Z]{2}$/.test(norm)) {
    try {
      return regionDisplay.of(norm) || norm;
    } catch {
      return norm;
    }
  }
  return norm === 'UNKNOWN' ? 'Unknown' : norm;
}

export function getCountryFlag(code: string): string {
  const norm = normalizeCountryCode(code);
  if (norm === 'INTL') return '🌐';
  if (!/^[A-Z]{2}$/.test(norm)) return '📺';
  const codePoints = [...norm].map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function normalizeLanguageCode(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  if (LANGUAGE_MAP[cleaned]) return cleaned;
  // Reverse lookup if full name provided
  for (const [code, name] of Object.entries(LANGUAGE_MAP)) {
    if (name.toLowerCase() === cleaned && code.length === 2) {
      return code;
    }
  }
  return cleaned;
}

export function getLanguageName(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return 'Unknown';
  if (LANGUAGE_MAP[cleaned]) return LANGUAGE_MAP[cleaned];
  if (langDisplay && /^[a-z]{2,3}$/.test(cleaned)) {
    try {
      const name = langDisplay.of(cleaned);
      if (name && name.toLowerCase() !== cleaned) return name;
    } catch {
      // ignore
    }
  }
  return raw.trim().charAt(0).toUpperCase() + raw.trim().slice(1);
}

export function parseLanguagesList(raw?: string): { codes: string[]; names: string[] } {
  if (!raw) return { codes: [], names: [] };
  const parts = raw
    .split(/[;,|/]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const codes: string[] = [];
  const names: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const name = getLanguageName(part);
    const code = normalizeLanguageCode(part);
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      codes.push(code);
      names.push(name);
    }
  }

  return { codes, names };
}

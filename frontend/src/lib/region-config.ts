import { translateOrgUnitNameToTamil } from './org-unit-translations';

const KNOWN_REGION_TRANSLATIONS_TA: Record<string, string> = {
  'cuddalore east district': 'கடலூர் கிழக்கு மாவட்டம்',
  'cuddalore east': 'கடலூர் கிழக்கு',
  'cuddalore district': 'கடலூர் மாவட்டம்',
  'cuddalore': 'கடலூர்',
  'kurinjipadi constituency': 'குறிஞ்சிப்பாடி தொகுதி',
  'kurinjipadi assembly constituency': 'குறிஞ்சிப்பாடி சட்டமன்றத் தொகுதி',
  'kurinjipadi': 'குறிஞ்சிப்பாடி',
  'kurunjipadi': 'குறிஞ்சிப்பாடி',
};

const HAS_TAMIL_REGEX = /[\u0B80-\u0BFF]/;

function stripSuffix(value: string, suffixes: RegExp[]): string {
  let result = value.trim();
  for (const re of suffixes) {
    result = result.replace(re, '').trim();
  }
  return result;
}

function toTamilRegionName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (HAS_TAMIL_REGEX.test(trimmed)) return trimmed;
  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
  if (KNOWN_REGION_TRANSLATIONS_TA[normalized]) {
    return KNOWN_REGION_TRANSLATIONS_TA[normalized];
  }
  return translateOrgUnitNameToTamil(trimmed);
}

function appendEnglishSuffix(base: string, suffix: string): string {
  const clean = base.trim();
  if (!clean) return '';
  if (new RegExp(`\\b${suffix}$`, 'i').test(clean)) return clean;
  return `${clean} ${suffix}`;
}

function appendTamilSuffix(base: string, suffix: string): string {
  const clean = base.trim();
  if (!clean) return '';
  if (clean.endsWith(suffix)) return clean;
  return `${clean} ${suffix}`;
}

const DISTRICT_SUFFIXES = [/\s+district$/i, /\s+மாவட்டம்$/];
const CONSTITUENCY_SUFFIXES = [
  /\s+assembly\s+constituency$/i,
  /\s+constituency$/i,
  /\s+சட்டமன்றத்\s+தொகுதி$/,
  /\s+சட்டமன்ற\s+தொகுதி$/,
  /\s+தொகுதி$/,
];

/**
 * Base Party District name without suffix (e.g. "Cuddalore East" / "கடலூர் கிழக்கு").
 */
export function getPartyDistrictName(locale: string = 'en'): string {
  const rawEn =
    process.env.NEXT_PUBLIC_PARTY_DISTRICT ||
    process.env.NEXT_PUBLIC_FORM_PARTY_DISTRICT ||
    'Cuddalore East';
  const baseEn = stripSuffix(rawEn, DISTRICT_SUFFIXES) || rawEn.trim();

  if (locale === 'ta') {
    const rawTa = process.env.NEXT_PUBLIC_PARTY_DISTRICT_TA;
    if (rawTa && rawTa.trim()) {
      return stripSuffix(rawTa, DISTRICT_SUFFIXES) || rawTa.trim();
    }
    return stripSuffix(toTamilRegionName(baseEn), DISTRICT_SUFFIXES) || toTamilRegionName(baseEn);
  }

  return baseEn;
}

/**
 * Full Party District label with District suffix (e.g. "Cuddalore East District" / "கடலூர் கிழக்கு மாவட்டம்").
 */
export function getPartyDistrictLabel(locale: string = 'en'): string {
  const base = getPartyDistrictName(locale);
  return locale === 'ta'
    ? appendTamilSuffix(base, 'மாவட்டம்')
    : appendEnglishSuffix(base, 'District');
}

/**
 * Base Revenue/Administrative District name without suffix (e.g. "Cuddalore" / "கடலூர்").
 */
export function getDistrictName(locale: string = 'en'): string {
  const rawEn =
    process.env.NEXT_PUBLIC_DISTRICT_NAME ||
    process.env.NEXT_PUBLIC_FORM_DISTRICT ||
    'Cuddalore';
  const baseEn = stripSuffix(rawEn, DISTRICT_SUFFIXES) || rawEn.trim();

  if (locale === 'ta') {
    const rawTa = process.env.NEXT_PUBLIC_DISTRICT_NAME_TA;
    if (rawTa && rawTa.trim()) {
      return stripSuffix(rawTa, DISTRICT_SUFFIXES) || rawTa.trim();
    }
    return stripSuffix(toTamilRegionName(baseEn), DISTRICT_SUFFIXES) || toTamilRegionName(baseEn);
  }

  return baseEn;
}

/**
 * Full Revenue/Administrative District label (e.g. "Cuddalore District" / "கடலூர் மாவட்டம்").
 */
export function getDistrictLabel(locale: string = 'en'): string {
  const base = getDistrictName(locale);
  return locale === 'ta'
    ? appendTamilSuffix(base, 'மாவட்டம்')
    : appendEnglishSuffix(base, 'District');
}

/**
 * Base Constituency name without suffix (e.g. "Kurinjipadi" / "குறிஞ்சிப்பாடி").
 */
export function getConstituencyName(locale: string = 'en'): string {
  const rawEn =
    process.env.NEXT_PUBLIC_CONSTITUENCY_NAME ||
    process.env.NEXT_PUBLIC_FORM_CONSTITUENCY ||
    'Kurinjipadi';
  const baseEn = stripSuffix(rawEn, CONSTITUENCY_SUFFIXES) || rawEn.trim();

  if (locale === 'ta') {
    const rawTa = process.env.NEXT_PUBLIC_CONSTITUENCY_NAME_TA;
    if (rawTa && rawTa.trim()) {
      return stripSuffix(rawTa, CONSTITUENCY_SUFFIXES) || rawTa.trim();
    }
    return stripSuffix(toTamilRegionName(baseEn), CONSTITUENCY_SUFFIXES) || toTamilRegionName(baseEn);
  }

  return baseEn;
}

/**
 * Full Constituency label (e.g. "Kurinjipadi Constituency" / "குறிஞ்சிப்பாடி தொகுதி").
 */
export function getConstituencyLabel(locale: string = 'en'): string {
  const base = getConstituencyName(locale);
  return locale === 'ta'
    ? appendTamilSuffix(base, 'தொகுதி')
    : appendEnglishSuffix(base, 'Constituency');
}

/**
 * Full Assembly Constituency label (e.g. "Kurinjipadi Assembly Constituency" / "குறிஞ்சிப்பாடி சட்டமன்ற தொகுதி").
 */
export function getAssemblyConstituencyLabel(locale: string = 'en'): string {
  const base = getConstituencyName(locale);
  return locale === 'ta'
    ? appendTamilSuffix(base, 'சட்டமன்ற தொகுதி')
    : appendEnglishSuffix(base, 'Assembly Constituency');
}

/**
 * Assembly Constituency code (e.g. "AC-156").
 */
export function getConstituencyCode(): string {
  return (process.env.NEXT_PUBLIC_CONSTITUENCY_CODE || 'AC-156').trim();
}

/**
 * Constituency with code (e.g. "Kurinjipadi (AC-156)").
 */
export function getConstituencyWithCode(locale: string = 'en'): string {
  const name = getConstituencyName(locale);
  const code = getConstituencyCode();
  return code ? `${name} (${code})` : name;
}

/**
 * District Secretary header details for printouts (English & Tamil).
 */
export function getDistrictSecretaryDetails(locale: string = 'en'): {
  name: string;
  title: string;
} {
  if (locale === 'ta') {
    return {
      name: (process.env.NEXT_PUBLIC_DISTRICT_SECRETARY_NAME_TA || 'திரு. B. ராஜ்குமார்').trim(),
      title: (
        process.env.NEXT_PUBLIC_DISTRICT_SECRETARY_TITLE_TA ||
        `${getPartyDistrictName('ta')} மாவட்டச் செயலாளர் | வீட்டு வசதி மற்றும் நகர்ப்புற வளர்ச்சித் துறை அமைச்சர், தமிழ்நாடு அரசு`
      ).trim(),
    };
  }

  return {
    name: (process.env.NEXT_PUBLIC_DISTRICT_SECRETARY_NAME || 'Thiru B. Rajkumar').trim(),
    title: (
      process.env.NEXT_PUBLIC_DISTRICT_SECRETARY_TITLE ||
      `${getPartyDistrictLabel('en')} Secretary | Minister for Housing and Urban Development, Government of Tamil Nadu`
    ).trim(),
  };
}

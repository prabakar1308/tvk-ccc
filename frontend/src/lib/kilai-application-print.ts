import { formatDesignation } from '@/components/cadre-card';
import { translatePersonNameToTamil } from '@/lib/name-translations';
import { translateOrgUnitNameToTamil } from '@/lib/org-unit-translations';
import { translateAreaToTamil } from '@/lib/area-translations';
import {
  getPartyDistrictLabel,
  getConstituencyLabel,
  getDistrictLabel,
} from '@/lib/region-config';

export const KILAI_POSTS_TA = [
  'செயலாளர்',
  'இணைச் செயலாளர்',
  'பொருளாளர்',
  'துணைச் செயலாளர்',
  'செயற்குழு உறுப்பினர்',
] as const;

export interface KilaiApplicationFormValues {
  id: string;
  districtTa: string;
  postTa: string;
  nameTa: string;
  addressTa: string;
  phone: string;
  memberId: string;
  voterId: string;
  aadhaarNumber: string;
  ddNumber: string;
  photoUrl?: string | null;
  includePhoto?: boolean;
}

export interface KilaiCadreInput {
  id?: string;
  name?: string;
  nameTa?: string;
  phone?: string | null;
  memberId?: string | null;
  voterId?: string | null;
  aadhaarNumber?: string | null;
  photoUrl?: string | null;
  role?: string | null;
  village?: string | null;
  panchayat?: string | null;
  area?: string | null;
  officeBearerRoles?: { role: string }[];
  translations?: { ta?: { name?: string } };
  district?: { name?: string; translations?: { ta?: { name?: string } } };
  union?: { name?: string; translations?: { ta?: { name?: string } } };
  homeKilai?: { name?: string; tamilName?: string; translations?: { ta?: { name?: string } } };
}

export interface KilaiContextInfo {
  districtName?: string;
  districtNameTa?: string;
  unionName?: string;
  unionNameTa?: string;
  panchayatName?: string;
  panchayatNameTa?: string;
  kilaiName?: string;
  kilaiNameTa?: string;
  villageName?: string;
}

function escapeHtml(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toTamilIfNeeded(value?: string | null, type: 'person' | 'org' | 'area' = 'area'): string {
  if (!value) return '';
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  // Extract Tamil segment if formatted like "English Name (தமிழ் பெயர்)"
  const parenTaMatch = trimmed.match(/\(([^()]*[\u0B80-\u0BFF][^()]*)\)/);
  if (parenTaMatch) return parenTaMatch[1].trim();
  if (/[\u0B80-\u0BFF]/.test(trimmed)) return trimmed;
  if (type === 'person') return translatePersonNameToTamil(trimmed);
  if (type === 'org') return translateOrgUnitNameToTamil(trimmed);
  return translateAreaToTamil(trimmed);
}

/**
 * Resolves a cadre's role into one of the standard Tamil Kilai post labels.
 */
export function resolveKilaiPostTa(cadre: KilaiCadreInput): string {
  const rawRole = cadre?.officeBearerRoles?.[0]?.role || cadre?.role || '';
  if (!rawRole) return '';
  const formatted = formatDesignation(rawRole, 'ta');
  if (formatted === 'கிளை செயலாளர்') return 'செயலாளர்';
  if (formatted === 'கிளை தலைவர்') return 'தலைவர்';
  if (formatted.includes('இணைச் செயலாளர்') || formatted.includes('இணை செயலாளர்')) {
    return 'இணைச் செயலாளர்';
  }
  if (formatted.includes('துணைச் செயலாளர்') || formatted.includes('துணை செயலாளர்')) {
    return 'துணைச் செயலாளர்';
  }
  return formatted;
}

const FORM_LOCATION_TRANSLATIONS_TA: Record<string, string> = {
  'cuddalore east district': 'கடலூர் கிழக்கு மாவட்டம்',
  'cuddalore east': 'கடலூர் கிழக்கு மாவட்டம்',
  'kurinjipadi constituency': 'குறிஞ்சிப்பாடி சட்டமன்றத் தொகுதி',
  'kurinjipadi assembly constituency': 'குறிஞ்சிப்பாடி சட்டமன்றத் தொகுதி',
  'cuddalore district': 'கடலூர் மாவட்டம்',
};

function translateFormEnvLocationToTamil(value?: string | null, fallback: string = ''): string {
  const raw = (value || fallback).trim();
  if (!raw) return '';
  if (/[\u0B80-\u0BFF]/.test(raw)) return raw;
  const normalized = raw.toLowerCase().replace(/\s+/g, ' ').trim();
  if (FORM_LOCATION_TRANSLATIONS_TA[normalized]) {
    return FORM_LOCATION_TRANSLATIONS_TA[normalized];
  }
  return translateOrgUnitNameToTamil(raw);
}

function getDefaultPartyDistrictTa(): string {
  if (process.env.NEXT_PUBLIC_FORM_PARTY_DISTRICT) {
    return translateFormEnvLocationToTamil(process.env.NEXT_PUBLIC_FORM_PARTY_DISTRICT);
  }
  return getPartyDistrictLabel('ta');
}

function getDefaultConstituencyTa(): string {
  if (process.env.NEXT_PUBLIC_FORM_CONSTITUENCY) {
    return translateFormEnvLocationToTamil(process.env.NEXT_PUBLIC_FORM_CONSTITUENCY);
  }
  return getConstituencyLabel('ta');
}

function getDefaultAddressDistrictTa(): string {
  if (process.env.NEXT_PUBLIC_FORM_DISTRICT) {
    return translateFormEnvLocationToTamil(process.env.NEXT_PUBLIC_FORM_DISTRICT);
  }
  return getDistrictLabel('ta');
}

/**
 * Builds an editable default form payload from a Cadre record and optional Kilai context.
 */
export function buildDefaultKilaiFormValues(
  cadre: KilaiCadreInput,
  context?: KilaiContextInfo
): KilaiApplicationFormValues {
  const districtTa = getDefaultPartyDistrictTa();

  const rawName =
    cadre?.translations?.ta?.name ||
    cadre?.nameTa ||
    cadre?.name ||
    '';
  const nameTa = toTamilIfNeeded(rawName, 'person');

  const postTa = resolveKilaiPostTa(cadre);

  // Compose Tamil address: Village, Panchayat, Constituency, District (no union name)
  const addressParts: string[] = [];
  const village = cadre?.village || context?.villageName;
  const panchayat = context?.panchayatNameTa || cadre?.panchayat || context?.panchayatName || cadre?.area;
  const constituencyTa = getDefaultConstituencyTa();
  const addressDistrictTa = getDefaultAddressDistrictTa();

  if (village) addressParts.push(toTamilIfNeeded(village, 'area'));
  if (panchayat) {
    const panchayatTa = toTamilIfNeeded(panchayat, 'area');
    if (panchayatTa && !addressParts.includes(panchayatTa)) {
      addressParts.push(panchayatTa);
    }
  }
  if (constituencyTa && !addressParts.includes(constituencyTa)) {
    addressParts.push(constituencyTa);
  }
  if (addressDistrictTa && !addressParts.includes(addressDistrictTa)) {
    addressParts.push(addressDistrictTa);
  }

  // Keep Voter ID and Member ID identical
  const unifiedId = String(cadre?.voterId || cadre?.memberId || '').trim().toUpperCase();

  return {
    id: cadre?.id || Math.random().toString(36).slice(2),
    districtTa,
    postTa,
    nameTa,
    addressTa: addressParts.filter(Boolean).join(', '),
    phone: cadre?.phone ? String(cadre.phone).trim() : '',
    memberId: unifiedId,
    voterId: unifiedId,
    aadhaarNumber: cadre?.aadhaarNumber ? String(cadre.aadhaarNumber).replace(/\D/g, '') : '',
    ddNumber: '',
    photoUrl: cadre?.photoUrl || null,
    includePhoto: Boolean(cadre?.photoUrl),
  };
}

function splitAadhaarChunks(raw?: string): [string, string, string] {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return ['', '', ''];
  return [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8, 12)];
}

function formatDisplayPhone(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  return raw || '';
}

function renderSingleApplicationPageHtml(
  form: KilaiApplicationFormValues,
  origin: string
): string {
  const [aadhaar1, aadhaar2, aadhaar3] = splitAadhaarChunks(form.aadhaarNumber);
  const showPhoto = form.includePhoto !== false && Boolean(form.photoUrl);

  const flagSrc = `${origin}/forms/tvk-flag.png`;
  const leadersSrc = `${origin}/forms/leaders-strip.png`;
  const vijaySrc = `${origin}/forms/vijay-portrait.png`;

  return `
    <section class="form-page">
      <header class="tvk-header">
        <div class="header-top-row">
          <div class="flag-col">
            <img src="${escapeHtml(flagSrc)}" alt="TVK Flag" class="flag-img" />
          </div>
          <div class="center-col">
            <div class="leaders-wrap">
              <img src="${escapeHtml(leadersSrc)}" alt="Ideological Leaders" class="leaders-img" />
            </div>
            <div class="party-name">தமிழக வெற்றிக் கழகம்</div>
            <div class="party-slogan">பிறப்பொக்கும் எல்லா உயிர்க்கும்!</div>
            <div class="hq-address">
              <span class="pin-dot" aria-hidden="true">📍</span>
              <span>பிளாட் எண்: 275, சி ஷோர் டவுன், 8 ஆவது அவென்யூ, பனையூர்,<br/>கிழக்கு கடற்கரைச் சாலை, சென்னை - 600119.</span>
            </div>
          </div>
          <div class="vijay-col">
            <img src="${escapeHtml(vijaySrc)}" alt="Thalapathy Vijay" class="vijay-img" />
          </div>
        </div>
      </header>

      <div class="form-body">
        <div class="title-block">
          <h1>தமிழக வெற்றிக் கழகம் உட்கட்சி நிர்வாகிகள் தேர்தல் - 2026</h1>
          <h2>கிளைக் கழகப் (வார்டு) பதவிகளுக்கான விண்ணப்பம்</h2>
        </div>

        <div class="top-fields-grid">
          <div class="top-left-fields">
            <div class="field-row">
              <div class="field-label">கழக மாவட்டம் :</div>
              <div class="field-box">${escapeHtml(form.districtTa)}</div>
            </div>
            <div class="field-row">
              <div class="field-label">போட்டியிடும் பதவி :</div>
              <div class="field-box">${escapeHtml(form.postTa)}</div>
            </div>
            <div class="field-row">
              <div class="field-label">பெயர் :</div>
              <div class="field-box">${escapeHtml(form.nameTa)}</div>
            </div>
            <div class="field-row field-row-top">
              <div class="field-label pt-1">முகவரி :</div>
              <div class="field-box field-box-tall">${escapeHtml(form.addressTa)}</div>
            </div>
          </div>

          <div class="photo-box">
            ${
              showPhoto
                ? `<img src="${escapeHtml(form.photoUrl)}" alt="${escapeHtml(form.nameTa)}" class="cadre-photo" />`
                : ''
            }
          </div>
        </div>

        <div class="lower-fields">
          <div class="field-row">
            <div class="field-label">அலைபேசி எண் :</div>
            <div class="field-box mono">${escapeHtml(formatDisplayPhone(form.phone))}</div>
          </div>
          <div class="field-row">
            <div class="field-label">உறுப்பினர் அட்டை எண் :</div>
            <div class="field-box mono">${escapeHtml(form.memberId)}</div>
          </div>
          <div class="field-row">
            <div class="field-label">வாக்காளர் அடையாள அட்டை எண் :</div>
            <div class="field-box mono">${escapeHtml(form.voterId || form.memberId)}</div>
          </div>
          <div class="field-row">
            <div class="field-label">ஆதார் எண் :</div>
            <div class="aadhaar-boxes">
              <div class="field-box mono center">${escapeHtml(aadhaar1)}</div>
              <div class="field-box mono center">${escapeHtml(aadhaar2)}</div>
              <div class="field-box mono center">${escapeHtml(aadhaar3)}</div>
            </div>
          </div>
          <div class="field-row">
            <div class="field-label">DD எண் :</div>
            <div class="field-box mono">${escapeHtml(form.ddNumber)}</div>
          </div>
        </div>

        <p class="declaration">
          கழகத்தின் உறுதிமொழி, கொள்கைகள், கொள்கைத் தலைவர்கள், தேர்தல் விதிகள் மற்றும் நிபந்தனைகளை முழுமையாக ஏற்றுக் கொண்டு, மேற்க்குறிப்பிட்ட விவரங்கள் அனைத்தும் உண்மை என்று கழகத் தலைமைக்கு உறுதி அளிக்கிறேன்.
        </p>

        <div class="footer-section">
          <div class="posts-legend">
            <h3>கிளைக் கழகப் பதவிகள்</h3>
            <ol>
              <li>1. செயலாளர்</li>
              <li>2. இணைச் செயலாளர்</li>
              <li>3. பொருளாளர்</li>
              <li>4. துணைச் செயலாளர்</li>
              <li>5. செயற்குழு உறுப்பினர்</li>
            </ol>
          </div>
          <div class="signature-block">
            <div class="signature-label">இப்படிக்கு</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Generates printable A4 Tamil Kilai Application Form(s) and triggers browser Print / Save-as-PDF.
 */
export function printKilaiApplicationFormsPdf(forms: KilaiApplicationFormValues[]) {
  if (typeof window === 'undefined' || !forms || forms.length === 0) return;

  const origin = window.location.origin;
  const pagesHtml = forms.map((form) => renderSingleApplicationPageHtml(form, origin)).join('');
  const docTitle =
    forms.length === 1
      ? `TVK_Kilai_Application_2026_${forms[0].memberId || forms[0].nameTa || 'Cadre'}`
      : `TVK_Kilai_Applications_2026_${forms.length}_Cadres`;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="ta">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(docTitle)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
      <style>
        @page {
          size: A4 portrait;
          margin: 0;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0;
          padding: 0;
          background: #ffffff;
          color: #111827;
          font-family: 'Noto Sans Tamil', 'Nirmala UI', 'Latha', 'Vijaya', system-ui, -apple-system, sans-serif;
          letter-spacing: 0;
        }
        .form-page {
          width: 210mm;
          height: 296mm;
          margin: 0 auto;
          background: #ffffff;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          page-break-after: always;
          break-after: page;
        }
        .form-page:last-child {
          page-break-after: auto;
          break-after: auto;
        }

        /* Header Banner */
        .tvk-header {
          background: linear-gradient(180deg, #FEF9C3 0%, #FEFCE8 55%, #FFFFFF 100%);
          padding: 7mm 10mm 4mm 10mm;
          border-bottom: 1.5px solid #FDE68A;
        }
        .header-top-row {
          display: grid;
          grid-template-columns: 34mm 1fr 38mm;
          align-items: end;
          gap: 3mm;
        }
        .flag-col {
          display: flex;
          justify-content: flex-start;
          align-items: flex-start;
          padding-bottom: 2mm;
        }
        .flag-img {
          width: 32mm;
          height: auto;
          max-height: 44mm;
          object-fit: contain;
        }
        .center-col {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-bottom: 1mm;
        }
        .leaders-wrap {
          margin-bottom: 2mm;
        }
        .leaders-img {
          height: 15.5mm;
          width: auto;
          max-width: 100%;
          object-fit: contain;
          border-radius: 2px;
        }
        .party-name {
          font-size: 20pt;
          font-weight: 900;
          color: #8F0A1B;
          line-height: 1.15;
          letter-spacing: 0.2px;
          text-shadow: 0 1px 0 #FDE047;
        }
        .party-slogan {
          font-size: 11.5pt;
          font-weight: 800;
          color: #1F2937;
          margin-top: 1mm;
        }
        .hq-address {
          margin-top: 1.2mm;
          font-size: 7.4pt;
          font-weight: 600;
          color: #374151;
          line-height: 1.35;
          display: inline-flex;
          align-items: flex-start;
          justify-content: center;
          gap: 1.2mm;
        }
        .pin-dot {
          font-size: 8pt;
          line-height: 1.2;
        }
        .vijay-col {
          display: flex;
          justify-content: flex-end;
          align-items: flex-end;
        }
        .vijay-img {
          width: 38mm;
          height: auto;
          max-height: 46mm;
          object-fit: contain;
        }

        /* Form Body */
        .form-body {
          flex: 1;
          padding: 6mm 14mm 10mm 14mm;
          display: flex;
          flex-direction: column;
        }
        .title-block {
          text-align: center;
          margin-bottom: 7mm;
        }
        .title-block h1 {
          margin: 0;
          font-size: 13.8pt;
          font-weight: 800;
          color: #991B1B;
          line-height: 1.3;
        }
        .title-block h2 {
          margin: 2.2mm 0 0 0;
          font-size: 11.2pt;
          font-weight: 800;
          color: #111827;
        }

        /* Upper grid: left 4 fields + right photo box */
        .top-fields-grid {
          display: grid;
          grid-template-columns: 1fr 37mm;
          gap: 6mm;
          align-items: start;
        }
        .top-left-fields {
          display: flex;
          flex-direction: column;
          gap: 4.5mm;
        }
        .photo-box {
          width: 37mm;
          height: 46mm;
          border: 1.2px solid #4B5563;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .cadre-photo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: top center;
          display: block;
        }

        /* Field rows */
        .lower-fields {
          margin-top: 4.5mm;
          width: calc(100% - 43mm);
          display: flex;
          flex-direction: column;
          gap: 4.5mm;
        }
        .field-row {
          display: flex;
          align-items: center;
          gap: 2.5mm;
          width: 100%;
        }
        .field-row-top {
          align-items: flex-start;
        }
        .field-label {
          flex: 0 0 auto;
          min-width: 47mm;
          font-size: 9.8pt;
          font-weight: 700;
          color: #111827;
          white-space: nowrap;
          letter-spacing: 0;
        }
        .pt-1 {
          padding-top: 1.5mm;
        }
        .field-box {
          flex: 1 1 0%;
          min-width: 0;
          min-height: 8.6mm;
          border: 1.2px solid #4B5563;
          background: #ffffff;
          padding: 1.4mm 2.8mm;
          font-size: 10pt;
          font-weight: 600;
          color: #1D4ED8;
          display: flex;
          align-items: center;
          line-height: 1.3;
          word-break: break-word;
        }
        .field-box-tall {
          min-height: 20mm;
          align-items: flex-start;
          padding-top: 2mm;
          white-space: pre-wrap;
        }
        .field-box.mono {
          font-family: 'Roboto Mono', 'Noto Sans Tamil', monospace;
          font-size: 10pt;
          letter-spacing: 0.4px;
        }
        .field-box.center {
          justify-content: center;
          text-align: center;
          padding-left: 1.5mm;
          padding-right: 1.5mm;
        }
        .aadhaar-boxes {
          flex: 1 1 0%;
          min-width: 0;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 2.5mm;
        }

        /* Declaration */
        .declaration {
          margin: 9mm 0 0 0;
          font-size: 9.8pt;
          font-weight: 600;
          color: #111827;
          line-height: 1.65;
          text-align: justify;
        }

        /* Footer */
        .footer-section {
          margin-top: auto;
          padding-top: 8mm;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .posts-legend h3 {
          margin: 0 0 2mm 0;
          font-size: 10.2pt;
          font-weight: 800;
          color: #991B1B;
        }
        .posts-legend ol {
          list-style: none;
          margin: 0;
          padding: 0;
          font-size: 9.6pt;
          font-weight: 700;
          color: #1F2937;
          line-height: 1.6;
        }
        .signature-block {
          text-align: center;
          padding-top: 1mm;
          padding-right: 6mm;
          min-width: 45mm;
        }
        .signature-label {
          font-size: 10.5pt;
          font-weight: 700;
          color: #111827;
        }
      </style>
    </head>
    <body>
      ${pagesHtml}
    </body>
    </html>
  `;

  let printFrame = document.getElementById('tvk-kilai-app-print-iframe') as HTMLIFrameElement | null;
  if (!printFrame) {
    printFrame = document.createElement('iframe');
    printFrame.id = 'tvk-kilai-app-print-iframe';
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);
  }

  const frameDoc = printFrame.contentDocument || printFrame.contentWindow?.document;
  if (!frameDoc) {
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(htmlContent);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 600);
    }
    return;
  }

  frameDoc.open();
  frameDoc.write(htmlContent);
  frameDoc.close();

  const triggerPrintWhenReady = async () => {
    try {
      const imgs = Array.from(frameDoc.images || []);
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                const done = () => resolve();
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
                setTimeout(done, 2500);
              })
        )
      );
      if (frameDoc.fonts && frameDoc.fonts.ready) {
        await Promise.race([
          frameDoc.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      }
    } finally {
      setTimeout(() => {
        printFrame?.contentWindow?.focus();
        printFrame?.contentWindow?.print();
      }, 150);
    }
  };

  void triggerPrintWhenReady();
}

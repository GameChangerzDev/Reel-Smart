export const REGULATIONS_FRESHNESS_WINDOW_DAYS = 30;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseRetrievedAt(retrievedAt: unknown): Date | null {
  if (typeof retrievedAt !== 'string') return null;

  const date = new Date(retrievedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatRegulationsRetrievedAt(retrievedAt: unknown): string | null {
  const date = parseRetrievedAt(retrievedAt);
  if (!date) return null;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);

  return `Retrieved by Reel-Smart: ${formattedDate}`;
}

type RegulationShareRule = {
  species?: string;
  minSize?: string | number;
  bagLimit?: string | number;
  notes?: string;
};

type RegulationShareData = {
  state: string;
  agency?: string;
  licenseRequired?: boolean;
  licenseInfo?: string;
  freshwater?: RegulationShareRule[];
  saltwater?: RegulationShareRule[];
  generalNotes?: string[];
};

type RegulationShareSource = {
  title?: string;
  url: string;
};

export function buildRegulationsShareMessage(
  data: RegulationShareData,
  retrievalLabel: string | null,
  sources: RegulationShareSource[]
): string {
  const formatRules = (rules: RegulationShareRule[] | undefined) =>
    Array.isArray(rules) && rules.length
      ? rules
          .map(
            (rule) =>
              `• ${rule.species ?? 'Species'} — Minimum size: ${rule.minSize ?? 'Not specified'}; Bag limit: ${rule.bagLimit ?? 'Not specified'}${rule.notes ? `; Notes: ${rule.notes}` : ''}`
          )
          .join('\n')
      : 'No rules listed.';

  return [
    `Fishing regulations for ${data.state}`,
    `Agency: ${data.agency ?? 'Not specified'}`,
    `License required: ${data.licenseRequired ? 'Yes' : 'No'}`,
    data.licenseInfo ? `License information: ${data.licenseInfo}` : '',
    '',
    'Freshwater',
    formatRules(data.freshwater),
    '',
    'Saltwater',
    formatRules(data.saltwater),
    '',
    ...(Array.isArray(data.generalNotes) && data.generalNotes.length
      ? ['General rules', ...data.generalNotes.map((note) => `• ${note}`), '']
      : []),
    retrievalLabel ?? 'Retrieval time unavailable.',
    'This is when Reel-Smart retrieved these results, not an agency verification date.',
    '',
    'Official sources',
    ...(sources.length
      ? sources.map((source) => `${source.title || 'Official source'}\n${source.url}`)
      : ['No official source links available.']),
    '',
    'Confirm current rules with the official agency before fishing.',
  ].join('\n');
}

export function isRegulationsRetrievalOutdated(retrievedAt: unknown, now = Date.now()): boolean {
  const date = parseRetrievedAt(retrievedAt);
  if (!date || !Number.isFinite(now)) return false;

  const age = now - date.getTime();
  return age > REGULATIONS_FRESHNESS_WINDOW_DAYS * MS_PER_DAY;
}

export interface AnglerProfile {
  display_name: string;
  first_name: string;
  last_name: string;
  username: string;
  phone: string;
  date_of_birth: string;
  avatar_url: string;
  home_state: string;
  fav_species: string;
  bio: string;
  years_fishing: string;
  preferred_water: string;
  fishing_style: string;
  boat_type: string;
  favorite_locations: string;
  preferred_techniques: string[];
}

export const EMPTY_PROFILE: AnglerProfile = {
  display_name: '',
  first_name: '',
  last_name: '',
  username: '',
  phone: '',
  date_of_birth: '',
  avatar_url: '',
  home_state: '',
  fav_species: '',
  bio: '',
  years_fishing: '',
  preferred_water: '',
  fishing_style: '',
  boat_type: '',
  favorite_locations: '',
  preferred_techniques: [],
};

export const WATER_OPTIONS = ['Freshwater', 'Saltwater', 'Both'] as const;

export const EXPERIENCE_OPTIONS = [
  'Beginner (< 1 yr)',
  '1–3 years',
  '3–10 years',
  '10+ years',
  'Tournament / Guide',
] as const;

export const STYLE_OPTIONS = [
  'Bass Fishing',
  'Fly Fishing',
  'Ice Fishing',
  'Deep Sea',
  'Surf Casting',
  'Kayak Fishing',
  'Pier Fishing',
  'Trolling',
  'Other',
] as const;

export const TECHNIQUE_OPTIONS = [
  'Topwater',
  'Jigging',
  'Trolling',
  'Drop Shot',
  'Fly Casting',
  'Live Bait',
  'Surf Casting',
  'Crankbaits',
  'Bottom Fishing',
  'Sight Fishing',
] as const;

export interface PersonalBestSummary {
  species: string;
  weightDisplay: string;
  dateDisplay: string;
  locationName: string;
}

export interface FishingStats {
  total: number;
  freshwater: number;
  saltwater: number;
  species: number;
  trips: number;
  heaviest: any | null;
  longest: any | null;
  personalBest: PersonalBestSummary | null;
}

export function mapApiProfile(
  data: Record<string, any> | null | undefined,
  fallbackName = '',
  fallbackAvatar = ''
): AnglerProfile {
  if (!data) {
    return {
      ...EMPTY_PROFILE,
      display_name: fallbackName,
      avatar_url: fallbackAvatar,
    };
  }

  let techniques: string[] = [];
  if (Array.isArray(data.preferred_techniques)) {
    techniques = data.preferred_techniques.filter(
      (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0
    );
  } else if (typeof data.preferred_techniques === 'string') {
    try {
      const parsed = JSON.parse(data.preferred_techniques);
      if (Array.isArray(parsed)) {
        techniques = parsed.filter(
          (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0
        );
      }
    } catch {
      techniques = [];
    }
  }

  return {
    display_name: data.display_name ?? fallbackName ?? '',
    first_name: data.first_name ?? '',
    last_name: data.last_name ?? '',
    username: data.username ?? '',
    phone: data.phone ?? '',
    date_of_birth: data.date_of_birth ?? '',
    avatar_url: data.avatar_url ?? '',
    home_state: data.home_state ?? '',
    fav_species: data.fav_species ?? '',
    bio: data.bio ?? '',
    years_fishing: data.years_fishing ?? '',
    preferred_water: data.preferred_water ?? '',
    fishing_style: data.fishing_style ?? '',
    boat_type: data.boat_type ?? '',
    favorite_locations: data.favorite_locations ?? '',
    preferred_techniques: techniques,
  };
}

export function formatCatchWeight(weightLb: unknown, metricUnits: boolean): string {
  const num = parseFloat(String(weightLb ?? ''));
  if (!Number.isFinite(num) || num <= 0) return '';
  if (metricUnits) {
    return `${(num * 0.45359237).toFixed(1)} kg`;
  }
  return `${Number(num.toFixed(1))} lb`;
}

export function formatCatchLength(lengthIn: unknown, metricUnits: boolean): string {
  const num = parseFloat(String(lengthIn ?? ''));
  if (!Number.isFinite(num) || num <= 0) return '';
  if (metricUnits) {
    return `${(num * 2.54).toFixed(1)} cm`;
  }
  return `${Number(num.toFixed(1))}"`;
}

export function formatCatchDate(rawDate: unknown): string {
  if (!rawDate || typeof rawDate !== 'string') return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function computeFishingStats(catches: any[], metricUnits: boolean): FishingStats {
  const safeCatches = Array.isArray(catches) ? catches : [];
  const speciesSet = new Set<string>();
  const tripDays = new Set<string>();

  let freshwater = 0;
  let saltwater = 0;
  let heaviest: any | null = null;
  let heaviestWeight = 0;
  let longest: any | null = null;
  let longestLength = 0;

  for (const c of safeCatches) {
    if (c?.water_type === 'Freshwater') freshwater += 1;
    if (c?.water_type === 'Saltwater') saltwater += 1;

    if (typeof c?.species === 'string' && c.species.trim()) {
      speciesSet.add(c.species.trim().toLowerCase());
    }

    const rawDate = c?.caught_at ?? c?.created_at;
    if (typeof rawDate === 'string' && rawDate.trim()) {
      const d = new Date(rawDate);
      if (!Number.isNaN(d.getTime())) {
        tripDays.add(d.toISOString().slice(0, 10));
      }
    }

    const w = parseFloat(String(c?.estimated_weight_lb ?? ''));
    if (Number.isFinite(w) && w > heaviestWeight) {
      heaviestWeight = w;
      heaviest = c;
    }

    const len = parseFloat(String(c?.estimated_length_in ?? ''));
    if (Number.isFinite(len) && len > longestLength) {
      longestLength = len;
      longest = c;
    }
  }

  const trips = safeCatches.length === 0 ? 0 : Math.max(tripDays.size, 1);

  const personalBest: PersonalBestSummary | null = heaviest
    ? {
        species: heaviest.species || 'Unknown species',
        weightDisplay: formatCatchWeight(heaviest.estimated_weight_lb, metricUnits),
        dateDisplay: formatCatchDate(heaviest.caught_at ?? heaviest.created_at),
        locationName: heaviest.location_name || '',
      }
    : null;

  return {
    total: safeCatches.length,
    freshwater,
    saltwater,
    species: speciesSet.size,
    trips,
    heaviest,
    longest,
    personalBest,
  };
}

export type ProfileValidationErrors = Partial<Record<keyof AnglerProfile, string>>;

export function validateProfileDraft(draft: AnglerProfile): {
  valid: boolean;
  errors: ProfileValidationErrors;
} {
  const errors: ProfileValidationErrors = {};

  const username = draft.username.trim().replace(/^@+/, '');
  if (username && !/^[a-zA-Z0-9._-]{2,30}$/.test(username)) {
    errors.username = 'Use 2–30 letters, numbers, dots, underscores, or hyphens.';
  }

  const phone = draft.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    if (!/^[+()0-9\s.-]{7,25}$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = 'Enter a valid phone number (7–15 digits).';
    }
  }

  const dob = draft.date_of_birth.trim();
  if (dob) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
    if (!match) {
      errors.date_of_birth = 'Use YYYY-MM-DD format (for example, 1988-05-14).';
    } else {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      const isExact =
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day;
      if (!isExact || year < 1900 || parsed.getTime() > Date.now()) {
        errors.date_of_birth = 'Enter a valid past date.';
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

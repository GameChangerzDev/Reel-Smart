import { getNearbySpecies, type Species, type WaterType } from '../data/species';

const COASTAL_ZONES = [
  { latMin: 24, latMax: 32, lngMin: -98, lngMax: -80 },
  { latMin: 32, latMax: 47, lngMin: -77, lngMax: -66 },
  { latMin: 32, latMax: 49, lngMin: -125, lngMax: -116 },
  { latMin: 54, latMax: 72, lngMin: -170, lngMax: -130 },
  { latMin: 18, latMax: 23, lngMin: -161, lngMax: -154 },
];

export type NearbySpeciesFallback = Species & { isTournamentSpecies: boolean };

export type NearbySpeciesAccessResult = {
  waterType: WaterType;
  species: NearbySpeciesFallback[];
  usingFallback: boolean;
  error?: unknown;
};

type NearbySpeciesResponse = Pick<Response, 'ok' | 'status' | 'json'>;
export type NearbySpeciesFetcher = (url: string) => Promise<NearbySpeciesResponse>;

export function hasCoordinates(
  coords: { latitude?: number | null; longitude?: number | null } | null | undefined
): coords is { latitude: number; longitude: number } {
  return (
    coords != null &&
    Number.isFinite(coords.latitude) &&
    Number.isFinite(coords.longitude)
  );
}

export function getNearbySpeciesFallback(lat: number, lng: number): {
  waterType: WaterType;
  species: NearbySpeciesFallback[];
} {
  const waterType: WaterType = COASTAL_ZONES.some(
    (zone) =>
      lat >= zone.latMin &&
      lat <= zone.latMax &&
      lng >= zone.lngMin &&
      lng <= zone.lngMax
  )
    ? 'Saltwater'
    : 'Freshwater';

  const tournamentSpecies = /bass|walleye|muskie|muskellunge|red drum|snook|tarpon|trout|tuna|cobia|permit|mackerel|grouper|snapper/i;

  return {
    waterType,
    species: getNearbySpecies(waterType)
      .slice(0, 6)
      .map((species) => ({
        ...species,
        isTournamentSpecies: tournamentSpecies.test(species.name),
      })),
  };
}

export async function getNearbySpeciesForAccess(
  lat: number,
  lng: number,
  isSubscribed: boolean,
  fetcher: NearbySpeciesFetcher = (url) => fetch(url),
  baseUrl: string = process.env.EXPO_PUBLIC_APP_URL ?? ''
): Promise<NearbySpeciesAccessResult> {
  const fallback = getNearbySpeciesFallback(lat, lng);
  if (!isSubscribed) return { ...fallback, usingFallback: true };

  try {
    const response = await fetcher(
      `${baseUrl}/api/nearby-species?lat=${lat}&lng=${lng}`
    );
    const data: any = await response.json();
    if (!response.ok) {
      throw new Error(
        [data?.error, data?.detail].filter(Boolean).join(' ') || `HTTP ${response.status}`
      );
    }
    if (data?.error) throw new Error(data.error);
    if (!Array.isArray(data?.species) || data.species.length === 0) {
      throw new Error('Regional species list was empty');
    }

    const waterType: WaterType =
      data.waterType === 'Saltwater' || data.waterType === 'Freshwater'
        ? data.waterType
        : fallback.waterType;
    return { species: data.species, waterType, usingFallback: false };
  } catch (error) {
    return { ...fallback, usingFallback: true, error };
  }
}

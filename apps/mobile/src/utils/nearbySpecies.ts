import { getNearbySpecies, type Species, type WaterType } from '../data/species';

const COASTAL_ZONES = [
  { latMin: 24, latMax: 32, lngMin: -98, lngMax: -80 },
  { latMin: 32, latMax: 47, lngMin: -77, lngMax: -66 },
  { latMin: 32, latMax: 49, lngMin: -125, lngMax: -116 },
  { latMin: 54, latMax: 72, lngMin: -170, lngMax: -130 },
  { latMin: 18, latMax: 23, lngMin: -161, lngMax: -154 },
];

export type NearbySpeciesFallback = Species & { isTournamentSpecies: boolean };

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

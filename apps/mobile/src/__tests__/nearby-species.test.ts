import {
  getNearbySpeciesFallback,
  getNearbySpeciesForAccess,
  hasCoordinates,
} from '../utils/nearbySpecies';

describe('nearby species location handling', () => {
  it('accepts a valid zero-coordinate location fix', () => {
    const coords = { latitude: 0, longitude: 0 };

    expect(hasCoordinates(coords)).toBe(true);
    expect(getNearbySpeciesFallback(coords.latitude, coords.longitude).waterType).toBe(
      'Freshwater'
    );
  });

  it('rejects missing or non-finite coordinates', () => {
    expect(hasCoordinates(null)).toBe(false);
    expect(hasCoordinates({ latitude: 0 })).toBe(false);
    expect(hasCoordinates({ latitude: Number.NaN, longitude: 0 })).toBe(false);
  });
});

describe('nearby species subscription access', () => {
  it('returns the bundled common guide for free users without requesting regional results', async () => {
    const fetcher = jest.fn(async (_url: string) => ({
      ok: true,
      status: 200,
      json: async () => ({ species: [{ name: 'Regional only' }], waterType: 'Saltwater' }),
    }));

    const result = await getNearbySpeciesForAccess(40, -73, false, fetcher, 'https://api.test');

    expect(fetcher).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      ...getNearbySpeciesFallback(40, -73),
      usingFallback: true,
    });
  });

  it('loads regional results for Pro users', async () => {
    const regionalSpecies = [{ id: 'regional-1', name: 'Bluefish' }];
    const fetcher = jest.fn(async (_url: string) => ({
      ok: true,
      status: 200,
      json: async () => ({ species: regionalSpecies, waterType: 'Saltwater' }),
    }));

    const result = await getNearbySpeciesForAccess(40, -73, true, fetcher, 'https://api.test');

    expect(fetcher).toHaveBeenCalledWith(
      'https://api.test/api/nearby-species?lat=40&lng=-73'
    );
    expect(result).toEqual({
      species: regionalSpecies,
      waterType: 'Saltwater',
      usingFallback: false,
    });
  });

  it('returns the bundled guide for Pro users when the regional request fails', async () => {
    const networkError = new Error('network unavailable');
    const fetcher = jest.fn(async (_url: string) => {
      throw networkError;
    });

    const result = await getNearbySpeciesForAccess(40, -73, true, fetcher, 'https://api.test');

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      ...getNearbySpeciesFallback(40, -73),
      usingFallback: true,
      error: networkError,
    });
  });
});

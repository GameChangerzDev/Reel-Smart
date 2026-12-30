import { getNearbySpeciesFallback, hasCoordinates } from '../utils/nearbySpecies';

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

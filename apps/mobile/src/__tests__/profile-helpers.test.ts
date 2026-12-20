import {
  EMPTY_PROFILE,
  computeFishingStats,
  mapApiProfile,
  validateProfileDraft,
} from '../utils/profileHelpers';

describe('profileHelpers', () => {
  it('computes fishing stats, trips, and personal best in imperial and metric units', () => {
    const catches = [
      {
        id: '1',
        species: 'Largemouth Bass',
        water_type: 'Freshwater',
        estimated_weight_lb: 6.5,
        estimated_length_in: 21,
        caught_at: '2026-10-12T14:00:00.000Z',
        location_name: 'Lake Toho',
      },
      {
        id: '2',
        species: 'largemouth bass',
        water_type: 'Freshwater',
        estimated_weight_lb: 4.2,
        estimated_length_in: 18,
        caught_at: '2026-10-12T17:30:00.000Z',
      },
      {
        id: '3',
        species: 'Redfish',
        water_type: 'Saltwater',
        estimated_weight_lb: 10,
        estimated_length_in: 28,
        caught_at: '2026-11-03T11:00:00.000Z',
        location_name: 'Tampa Bay',
      },
    ];

    const imperial = computeFishingStats(catches, false);
    expect(imperial.total).toBe(3);
    expect(imperial.species).toBe(2);
    expect(imperial.trips).toBe(2);
    expect(imperial.personalBest?.species).toBe('Redfish');
    expect(imperial.personalBest?.weightDisplay).toBe('10 lb');
    expect(imperial.personalBest?.locationName).toBe('Tampa Bay');
    expect(imperial.personalBest?.dateDisplay).toContain('2026');

    const metric = computeFishingStats(catches, true);
    expect(metric.personalBest?.weightDisplay).toBe('4.5 kg');
  });

  it('returns clean empty stats when there are no catches', () => {
    const stats = computeFishingStats([], false);
    expect(stats.total).toBe(0);
    expect(stats.species).toBe(0);
    expect(stats.trips).toBe(0);
    expect(stats.personalBest).toBeNull();
  });

  it('validates username, phone, and date of birth', () => {
    expect(validateProfileDraft(EMPTY_PROFILE).valid).toBe(true);

    const invalid = validateProfileDraft({
      ...EMPTY_PROFILE,
      username: 'bad handle!',
      phone: '123',
      date_of_birth: '1999-02-31',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.username).toBeTruthy();
    expect(invalid.errors.phone).toBeTruthy();
    expect(invalid.errors.date_of_birth).toBeTruthy();

    const valid = validateProfileDraft({
      ...EMPTY_PROFILE,
      username: '@captain_sam',
      phone: '+1 (555) 234-5678',
      date_of_birth: '1988-05-14',
    });
    expect(valid.valid).toBe(true);
  });

  it('maps API profile payloads including preferred_techniques arrays', () => {
    const mapped = mapApiProfile(
      {
        first_name: 'Sam',
        last_name: 'Waters',
        username: 'sam_w',
        preferred_techniques: ['Topwater', 'Jigging'],
      },
      'Fallback Name',
      'https://example.com/a.jpg'
    );
    expect(mapped.first_name).toBe('Sam');
    expect(mapped.preferred_techniques).toEqual(['Topwater', 'Jigging']);
    expect(mapped.display_name).toBe('Fallback Name');
  });
});

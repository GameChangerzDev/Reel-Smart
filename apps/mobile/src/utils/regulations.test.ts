import {
  buildRegulationsShareMessage,
  formatRegulationsRetrievedAt,
  isRegulationsRetrievalOutdated,
  REGULATIONS_FRESHNESS_WINDOW_DAYS,
} from './regulations';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('buildRegulationsShareMessage', () => {
  it('shares the selected state rules, retrieval context, and official source links', () => {
    const message = buildRegulationsShareMessage(
      {
        state: 'Florida',
        agency: 'Florida Fish and Wildlife Conservation Commission',
        licenseRequired: true,
        licenseInfo: 'A license is required for most anglers.',
        freshwater: [{ species: 'Bass', minSize: 'No minimum', bagLimit: '5' }],
        saltwater: [{ species: 'Redfish', minSize: '18–27 inches', bagLimit: '1' }],
        generalNotes: ['Check seasonal closures.'],
      },
      'Retrieved by Reel-Smart: Dec 7, 2026, 9:30 AM',
      [{ title: 'Florida fishing regulations', url: 'https://myfwc.com/fishing/' }]
    );

    expect(message).toContain('Fishing regulations for Florida');
    expect(message).toContain('• Bass — Minimum size: No minimum; Bag limit: 5');
    expect(message).toContain('• Redfish — Minimum size: 18–27 inches; Bag limit: 1');
    expect(message).toContain('• Check seasonal closures.');
    expect(message).toContain('Retrieved by Reel-Smart: Dec 7, 2026, 9:30 AM');
    expect(message).toContain(
      'This is when Reel-Smart retrieved these results, not an agency verification date.'
    );
    expect(message).toContain('Florida fishing regulations\nhttps://myfwc.com/fishing/');
  });

  it('labels missing retrieval times and source links explicitly', () => {
    const message = buildRegulationsShareMessage({ state: 'Alaska' }, null, []);

    expect(message).toContain('Retrieval time unavailable.');
    expect(message).toContain('This is when Reel-Smart retrieved these results');
    expect(message).toContain('No official source links available.');
  });
});

describe('formatRegulationsRetrievedAt', () => {
  it('labels a valid retrieval timestamp as retrieved by Reel-Smart', () => {
    const timestamp = '2026-12-07T14:30:00.000Z';
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp));

    expect(formatRegulationsRetrievedAt(timestamp)).toBe(
      `Retrieved by Reel-Smart: ${formattedDate}`
    );
  });

  it.each([undefined, null, '', 'not-a-date', 1])(
    'does not display an invalid retrieval timestamp (%s)',
    (timestamp) => {
      expect(formatRegulationsRetrievedAt(timestamp)).toBeNull();
    }
  );
});

describe('isRegulationsRetrievalOutdated', () => {
  const now = Date.parse('2026-12-07T14:30:00.000Z');

  it('does not warn within the freshness window or exactly at its boundary', () => {
    const atBoundary = new Date(now - REGULATIONS_FRESHNESS_WINDOW_DAYS * DAY_MS).toISOString();
    const recent = new Date(now - 2 * DAY_MS).toISOString();

    expect(isRegulationsRetrievalOutdated(atBoundary, now)).toBe(false);
    expect(isRegulationsRetrievalOutdated(recent, now)).toBe(false);
  });

  it('warns when the retrieval timestamp is older than the freshness window', () => {
    const oldTimestamp = new Date(
      now - REGULATIONS_FRESHNESS_WINDOW_DAYS * DAY_MS - 1
    ).toISOString();

    expect(isRegulationsRetrievalOutdated(oldTimestamp, now)).toBe(true);
  });

  it.each([undefined, null, '', 'not-a-date', 1])(
    'does not warn for a missing or invalid retrieval timestamp (%s)',
    (timestamp) => {
      expect(isRegulationsRetrievalOutdated(timestamp, now)).toBe(false);
    }
  );

  it('does not warn for a timestamp in the future', () => {
    const futureTimestamp = new Date(now + DAY_MS).toISOString();

    expect(isRegulationsRetrievalOutdated(futureTimestamp, now)).toBe(false);
  });
});

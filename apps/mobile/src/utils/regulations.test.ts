import { formatRegulationsRetrievedAt } from './regulations';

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

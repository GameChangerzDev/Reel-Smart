export function formatRegulationsRetrievedAt(retrievedAt: unknown): string | null {
  if (typeof retrievedAt !== 'string') return null;

  const date = new Date(retrievedAt);
  if (Number.isNaN(date.getTime())) return null;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);

  return `Retrieved by Reel-Smart: ${formattedDate}`;
}

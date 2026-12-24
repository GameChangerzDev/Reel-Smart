import { readFileSync } from 'fs';
import { join } from 'path';

// The guide is shown worldwide, so it must not state harvest rules for any place.
it('states no size, bag or permit limits in the species guide', () => {
  const guide = readFileSync(join(__dirname, '../data/species.ts'), 'utf8');

  expect(guide).not.toMatch(/(bag|slot|size) limits? (\d|of \d|typically|common)/i);
  expect(guide).not.toMatch(/minimum (size |length )?\d|\d+-fish|permit required|regulations:/i);
});

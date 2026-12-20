export interface Achievement {
  id: string;
  emoji: string;
  title: string;
  description: string;
  requirement: number;
  metric: 'total' | 'freshwater' | 'saltwater' | 'species' | 'weight';
  color: string;
  bg: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_catch',
    emoji: '🎣',
    title: 'First Cast',
    description: 'Log your very first catch',
    requirement: 1,
    metric: 'total',
    color: '#059669',
    bg: '#ECFDF5',
  },
  {
    id: 'five_catches',
    emoji: '⭐',
    title: 'Getting the Hang of It',
    description: 'Log 5 total catches',
    requirement: 5,
    metric: 'total',
    color: '#D97706',
    bg: '#FEF3C7',
  },
  {
    id: 'ten_catches',
    emoji: '🏅',
    title: 'Regular Angler',
    description: 'Log 10 total catches',
    requirement: 10,
    metric: 'total',
    color: '#7C3AED',
    bg: '#EDE9FE',
  },
  {
    id: 'twenty_five_catches',
    emoji: '🥈',
    title: 'Dedicated Fisherman',
    description: 'Log 25 total catches',
    requirement: 25,
    metric: 'total',
    color: '#6B7280',
    bg: '#F3F4F6',
  },
  {
    id: 'fifty_catches',
    emoji: '🥇',
    title: 'Master Angler',
    description: 'Log 50 total catches',
    requirement: 50,
    metric: 'total',
    color: '#F59E0B',
    bg: '#FEF9C3',
  },
  {
    id: 'fresh_five',
    emoji: '💧',
    title: 'Lake Life',
    description: 'Catch 5 freshwater fish',
    requirement: 5,
    metric: 'freshwater',
    color: '#0369A1',
    bg: '#E0F2FE',
  },
  {
    id: 'salt_five',
    emoji: '🌊',
    title: 'Gone Coastal',
    description: 'Catch 5 saltwater fish',
    requirement: 5,
    metric: 'saltwater',
    color: '#1E40AF',
    bg: '#EFF6FF',
  },
  {
    id: 'species_three',
    emoji: '📖',
    title: 'Explorer',
    description: 'Identify 3 different species',
    requirement: 3,
    metric: 'species',
    color: '#065F46',
    bg: '#ECFDF5',
  },
  {
    id: 'species_seven',
    emoji: '🐟',
    title: 'Species Expert',
    description: 'Identify 7 different species',
    requirement: 7,
    metric: 'species',
    color: '#047857',
    bg: '#D1FAE5',
  },
  {
    id: 'big_fish',
    emoji: '🦈',
    title: 'Big Fish',
    description: 'Catch a fish over 5 lbs',
    requirement: 5,
    metric: 'weight',
    color: '#B91C1C',
    bg: '#FEE2E2',
  },
  {
    id: 'monster_fish',
    emoji: '🏆',
    title: 'Monster Catch',
    description: 'Catch a fish over 20 lbs',
    requirement: 20,
    metric: 'weight',
    color: '#DC2626',
    bg: '#FEF2F2',
  },
];

/** Compute progress for a single achievement given a catch array */
export function getAchievementProgress(
  a: Achievement,
  catches: any[]
): { current: number; done: boolean; pct: number } {
  let current = 0;
  if (a.metric === 'total') current = catches.length;
  if (a.metric === 'freshwater')
    current = catches.filter((c) => c.water_type === 'Freshwater').length;
  if (a.metric === 'saltwater')
    current = catches.filter((c) => c.water_type === 'Saltwater').length;
  if (a.metric === 'species') current = new Set(catches.map((c) => c.species)).size;
  if (a.metric === 'weight')
    current = catches.reduce((max, c) => Math.max(max, parseFloat(c.estimated_weight_lb) || 0), 0);
  const done = current >= a.requirement;
  const pct = Math.min(1, current / a.requirement);
  return { current, done, pct };
}

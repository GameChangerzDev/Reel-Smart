export type WaterType = 'Freshwater' | 'Saltwater';
export type ConservationStatus =
  | 'Least Concern'
  | 'Near Threatened'
  | 'Vulnerable'
  | 'Regulated'
  | 'Stable';

export interface Species {
  id: string;
  name: string;
  scientificName: string;
  waterType: WaterType;
  emoji: string;
  accentColor: string;
  imageUrl: string;
  identificationTips: string[];
  averageSize: { length: string; weight: string };
  recordSize: { length: string; weight: string; location: string; year: number };
  habitat: string;
  preferredBait: string[];
  bestSeason: string[];
  bestTimes: string[];
  regulations: string;
  conservationStatus: ConservationStatus;
  description: string;
  funFact: string;
}

export const FRESHWATER_SPECIES_BASE: Species[] = [
  {
    id: 'largemouth-bass',
    name: 'Largemouth Bass',
    scientificName: 'Micropterus salmoides',
    waterType: 'Freshwater',
    emoji: '🐟',
    accentColor: '#2E7D32',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/3df2df2e-0ae5-432d-ae1c-a7cb9ebdad4b.jpg`,
    identificationTips: [
      'Upper jaw extends past the eye',
      'Deep notch between dorsal fins',
      'Dark lateral stripe along body',
      'Greenish body with white/yellow belly',
      'Large mouth — key distinguishing feature',
    ],
    averageSize: { length: '12–20 in', weight: '1–4 lbs' },
    recordSize: {
      length: '38.5 in',
      weight: '22 lbs 4 oz',
      location: 'Montgomery Lake, GA',
      year: 1932,
    },
    habitat:
      'Warm, weedy lakes, ponds, reservoirs, and slow-moving rivers. Prefers structure like logs, lily pads, docks, and submerged vegetation.',
    preferredBait: [
      'Plastic worms',
      'Crankbaits',
      'Spinnerbaits',
      'Topwater frogs',
      'Live shiners',
      'Jigs',
    ],
    bestSeason: ['Spring', 'Summer', 'Fall'],
    bestTimes: ['Early morning (dawn–9am)', 'Late evening (5pm–dusk)', 'Overcast days'],
    regulations:
      'Slot limits vary by state. Many areas require 14–18" minimum length. Check local regulations before fishing.',
    conservationStatus: 'Least Concern',
    description:
      'The most popular game fish in North America. Known for explosive strikes and acrobatic fights. Thrives in warm, vegetated waters across the US.',
    funFact:
      'Largemouth Bass can detect vibrations through their lateral line, making them excellent hunters even in murky water.',
  },
  {
    id: 'smallmouth-bass',
    name: 'Smallmouth Bass',
    scientificName: 'Micropterus dolomieu',
    waterType: 'Freshwater',
    emoji: '🐠',
    accentColor: '#5D4037',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/bcec4409-3008-4212-85ab-2d40be1a0a1d.jpg`,
    identificationTips: [
      'Upper jaw does NOT extend past the eye',
      'Bronze/brown coloring with vertical bars',
      'Red/orange eyes',
      'Shallow notch between dorsal fins',
      'Prefers clearer, cooler water than largemouth',
    ],
    averageSize: { length: '10–18 in', weight: '0.5–3 lbs' },
    recordSize: {
      length: '27 in',
      weight: '11 lbs 15 oz',
      location: 'Dale Hollow Lake, TN',
      year: 1955,
    },
    habitat:
      'Clear, rocky rivers and lakes with gravel or rocky bottoms. Prefers cooler water than largemouth bass. Found around boulders and current breaks.',
    preferredBait: [
      'Tube jigs',
      'Drop shot rigs',
      'Crawfish imitations',
      'Ned rigs',
      'Finesse worms',
      'Spinners',
    ],
    bestSeason: ['Spring', 'Fall'],
    bestTimes: ['Early morning', 'Evening', 'Night during summer'],
    regulations:
      'Minimum size 12" in most states. Catch-and-release encouraged for trophy fish. Verify state-specific rules.',
    conservationStatus: 'Least Concern',
    description:
      'Pound-for-pound one of the hardest fighting freshwater fish. Prefers clear, cooler rivers and lakes with rocky structure.',
    funFact:
      'Smallmouth Bass are known as "Bronzebacks" due to their bronze-brown coloration, and can jump multiple times when hooked.',
  },
  {
    id: 'bluegill',
    name: 'Bluegill',
    scientificName: 'Lepomis macrochirus',
    waterType: 'Freshwater',
    emoji: '🫧',
    accentColor: '#1565C0',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/a4f040c9-49dc-4bc6-8928-0e4d1d0e22ac.jpg`,
    identificationTips: [
      'Blue/purple "ear" flap on gill cover',
      'Dark spot at base of dorsal fin',
      'Olive-green to dark body',
      'Orange/yellow belly on males',
      'Deep, saucer-shaped body',
    ],
    averageSize: { length: '6–10 in', weight: '0.25–1 lb' },
    recordSize: { length: '15 in', weight: '4 lbs 12 oz', location: 'Ketona Lake, AL', year: 1950 },
    habitat:
      'Shallow, warm lakes and ponds near vegetation, brush, and docks. Tolerates a wide range of water quality conditions.',
    preferredBait: ['Worms', 'Crickets', 'Small jigs', 'Flies', 'Beetles', 'Corn'],
    bestSeason: ['Spring', 'Summer'],
    bestTimes: ['Mid-morning to early afternoon', 'Evening during summer'],
    regulations:
      'Generous bag limits in most states (25–50 per day). No minimum size in many areas. Great beginner fish.',
    conservationStatus: 'Least Concern',
    description:
      'The quintessential panfish. Great for beginners and kids due to their abundance and willingness to bite. Excellent table fare.',
    funFact:
      'Male Bluegill aggressively guard nests and will bite anything that comes near — making them very easy to catch during spawning season.',
  },
  {
    id: 'crappie',
    name: 'Black Crappie',
    scientificName: 'Pomoxis nigromaculatus',
    waterType: 'Freshwater',
    emoji: '⚫',
    accentColor: '#37474F',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/bc36375d-a3b7-44d9-8df6-1ce6f78e5a6d.jpg`,
    identificationTips: [
      'Black/dark speckled pattern on silver body',
      '7–8 dorsal spines (vs. 5–6 in white crappie)',
      'Irregular black spotting (not vertical bars)',
      'Large mouth for body size',
      'Prefers clearer water than white crappie',
    ],
    averageSize: { length: '7–12 in', weight: '0.25–1.5 lbs' },
    recordSize: {
      length: '19.3 in',
      weight: '6 lbs 0 oz',
      location: 'Westwego Canal, LA',
      year: 1969,
    },
    habitat:
      'Clear lakes and ponds with abundant aquatic vegetation, brush piles, and submerged timber. Often schools in open water.',
    preferredBait: [
      'Small jigs (1/16–1/8 oz)',
      'Minnows',
      'Small spinners',
      'Crappie tubes',
      'Beetle spins',
    ],
    bestSeason: ['Spring', 'Fall', 'Winter'],
    bestTimes: ['Dawn and dusk', 'Night fishing under lights', 'Overcast days'],
    regulations:
      'Bag limits typically 25–30 fish per day. Minimum size 9–10" in regulated areas. Check state rules.',
    conservationStatus: 'Least Concern',
    description:
      'One of the most popular panfish in America. Delicious flavor and found in large schools. Called "Speckled Bass" or "Papermouths" by anglers.',
    funFact:
      'Crappie have very thin, paper-like mouths — which is why they are nicknamed "Papermouths" and why a steady retrieve is critical to avoid tearing the hook.',
  },
  {
    id: 'catfish',
    name: 'Channel Catfish',
    scientificName: 'Ictalurus punctatus',
    waterType: 'Freshwater',
    emoji: '🐈',
    accentColor: '#616161',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/db6fdfc3-976c-424e-9132-02b78ea48f39.jpg`,
    identificationTips: [
      'Long whiskers (barbels) around mouth',
      'Slate-blue to grey coloring',
      'Scattered black spots on sides (in smaller fish)',
      'Forked tail — distinguishes from flathead',
      'Sharp pectoral and dorsal spines',
    ],
    averageSize: { length: '12–24 in', weight: '1–10 lbs' },
    recordSize: {
      length: '52 in',
      weight: '58 lbs',
      location: 'Santee-Cooper Reservoir, SC',
      year: 1964,
    },
    habitat:
      'Rivers, reservoirs, and lakes with muddy or sandy bottoms. Prefers deep holes, river channels, and areas with cover.',
    preferredBait: [
      'Chicken liver',
      'Stink bait',
      'Nightcrawlers',
      'Cut shad',
      'Dip bait',
      'Crayfish',
    ],
    bestSeason: ['Summer', 'Spring'],
    bestTimes: ['Night (best)', 'Dusk and dawn', 'After heavy rains'],
    regulations:
      'Bag limits 10–25 fish per day in most states. No minimum size in many areas. Trophy fish (over 30 lbs) increasingly protected.',
    conservationStatus: 'Least Concern',
    description:
      'One of the most widely distributed and popular fish in North America. Excellent eating and will take a wide variety of baits.',
    funFact:
      'Catfish have taste receptors covering their entire body — they can "taste" the water around them to locate food without seeing it.',
  },
  {
    id: 'rainbow-trout',
    name: 'Rainbow Trout',
    scientificName: 'Oncorhynchus mykiss',
    waterType: 'Freshwater',
    emoji: '🌈',
    accentColor: '#AD1457',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/01c34ede-bbe5-4624-aa28-29ee6a9cc0d2.jpg`,
    identificationTips: [
      'Pink/red lateral stripe along sides',
      'Black spots on body and fins',
      'Silvery sides with olive-green back',
      'Small adipose fin between dorsal and tail',
      'White-tipped pectoral fins',
    ],
    averageSize: { length: '12–20 in', weight: '0.5–5 lbs' },
    recordSize: { length: '45 in', weight: '48 lbs', location: 'Bell Island, AK', year: 1970 },
    habitat:
      'Cold, clear, well-oxygenated streams, rivers, and mountain lakes. Requires water temperatures below 70°F to thrive.',
    preferredBait: [
      'PowerBait',
      'Flies',
      'Spinners',
      'Salmon eggs',
      'Small spoons',
      'Nightcrawlers',
    ],
    bestSeason: ['Spring', 'Fall', 'Winter'],
    bestTimes: ['Early morning', 'Evening', 'Overcast days'],
    regulations:
      'Heavily regulated. Many trophy streams require catch-and-release. Check state/federal regulations — varies widely.',
    conservationStatus: 'Least Concern',
    description:
      "America's favorite trout and a cornerstone of fly fishing culture. Requires cold, clean water and is an indicator of ecosystem health.",
    funFact:
      'Rainbow Trout that migrate to the ocean and return to freshwater to spawn are called "Steelhead" and can grow to over 40 pounds.',
  },
  {
    id: 'northern-pike',
    name: 'Northern Pike',
    scientificName: 'Esox lucius',
    waterType: 'Freshwater',
    emoji: '🦈',
    accentColor: '#388E3C',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/7b458283-8179-411c-91e4-56fac168a30b.jpg`,
    identificationTips: [
      'Long, torpedo-shaped body',
      'Green/yellow body with bean-shaped spots',
      'Duck-bill shaped snout',
      'Large mouth with sharp teeth',
      'Single dorsal fin set far back on body',
    ],
    averageSize: { length: '18–36 in', weight: '2–10 lbs' },
    recordSize: {
      length: '52.5 in',
      weight: '55 lbs 1 oz',
      location: 'Sacrow Lake, Germany',
      year: 1986,
    },
    habitat:
      'Weedy, shallow bays of lakes and slow-moving rivers. Prefers cool to cold water with heavy vegetation for ambush predation.',
    preferredBait: [
      'Large spoons',
      'Jerkbaits',
      'Large spinners',
      'Suckers (live/dead)',
      'Bucktail spinners',
    ],
    bestSeason: ['Early Spring', 'Fall', 'Winter (ice fishing)'],
    bestTimes: ['Morning', 'Evening', 'Overcast periods'],
    regulations:
      'Size and bag limits vary significantly. Many trophy fisheries are catch-and-release only. Steel leaders required — sharp teeth.',
    conservationStatus: 'Least Concern',
    description:
      'An apex predator of northern waters. Known for ferocious strikes and powerful runs. Requires wire leaders due to extremely sharp teeth.',
    funFact:
      'Northern Pike will eat virtually anything, including ducklings, frogs, and even smaller pike. They are the "wolf" of the freshwater world.',
  },
  {
    id: 'walleye',
    name: 'Walleye',
    scientificName: 'Sander vitreus',
    waterType: 'Freshwater',
    emoji: '👁️',
    accentColor: '#F57C00',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/bdb824d8-f70a-482f-a8ee-e40095f6a1ed.jpg`,
    identificationTips: [
      'Large, glassy, opaque eyes (reflect light)',
      'Olive/gold coloring with brassy hue',
      'White tip on lower lobe of tail fin',
      'Black blotch at rear of first dorsal fin',
      'Sharp canine teeth',
    ],
    averageSize: { length: '14–25 in', weight: '1–8 lbs' },
    recordSize: {
      length: '36 in',
      weight: '25 lbs 0 oz',
      location: 'Mabou, Nova Scotia',
      year: 1943,
    },
    habitat:
      'Large lakes, rivers, and reservoirs with sandy or rocky bottoms. Prefers cooler water and is often found in deep areas during summer.',
    preferredBait: [
      'Jigs with minnows',
      'Nightcrawler rigs',
      'Crankbaits',
      'Blade baits',
      'Jigging spoons',
    ],
    bestSeason: ['Spring', 'Fall', 'Winter (ice fishing)'],
    bestTimes: ['At night (very light-sensitive)', 'Dusk and dawn', 'Overcast/windy days'],
    regulations:
      'Minimum size typically 15–18". Bag limits of 6 fish per day in many states. Heavily managed in the Great Lakes region.',
    conservationStatus: 'Least Concern',
    description:
      'The most sought-after eating fish in North America. Their light-sensitive eyes make them most active at dawn, dusk, and night.',
    funFact:
      'Walleye eyes have a special reflective layer (tapetum lucidum) that glows in the dark — giving them a massive advantage hunting in low-light conditions.',
  },
];

const FRESHWATER_EXTRAS: Species[] = [
  {
    id: 'muskellunge',
    name: 'Muskellunge',
    scientificName: 'Esox masquinongy',
    waterType: 'Freshwater',
    emoji: '🦷',
    accentColor: '#2E7D32',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/7d6d6b78-14c4-4180-a752-36c2eaf86e23.jpg`,
    identificationTips: [
      'Torpedo-shaped body, longest North American freshwater predator',
      'Dark olive-green with light spots or vertical bars',
      'Duck-bill snout with 14–18 sensory pores on lower jaw',
      'Forked tail with pointed lobes',
      'No scales on lower half of cheek and gill cover',
    ],
    averageSize: { length: '30–50 in', weight: '10–30 lbs' },
    recordSize: {
      length: '60.25 in',
      weight: '67 lbs 8 oz',
      location: 'Lake Court Oreilles, WI',
      year: 1949,
    },
    habitat:
      'Large, clear lakes and rivers with abundant weedy cover. Prefers cooler water (65–70°F). Lurks near weed edges and rocky points for ambush.',
    preferredBait: [
      'Large bucktail spinners',
      'Jerkbaits (Suick, Rapala)',
      'Glide baits',
      'Large rubber tails',
      'Figure-8 technique at boatside',
    ],
    bestSeason: ['Fall', 'Early Spring', 'Summer evenings'],
    bestTimes: ['Dawn and dusk', 'Overcast days with chop', 'Post-cold front calm'],
    regulations:
      'Strictly regulated. Minimum 36–54" depending on state. Most anglers practice catch-and-release. Handle with care — sharp teeth and gills.',
    conservationStatus: 'Regulated',
    description:
      'The "Fish of Ten Thousand Casts" — North America\'s largest freshwater predator and the ultimate trophy for freshwater anglers. Requires patience, large gear, and wire leaders.',
    funFact:
      'Muskies often follow a lure right to the boat without striking — a technique called the "figure-8" at boatside can trigger a last-second strike from these curious giants.',
  },
  {
    id: 'yellow-perch',
    name: 'Yellow Perch',
    scientificName: 'Perca flavescens',
    waterType: 'Freshwater',
    emoji: '🟡',
    accentColor: '#F57F17',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/0309de7c-6255-4ab9-9115-a667e25f6492.jpg`,
    identificationTips: [
      'Bright yellow-green body with 6–8 dark vertical bars',
      'Orange-red lower fins (pelvic and anal fins)',
      'Two dorsal fins (spiny + soft)',
      'Small, moderately-sized mouth',
      'Rough, comb-like scales',
    ],
    averageSize: { length: '6–10 in', weight: '0.25–1 lb' },
    recordSize: { length: '18 in', weight: '4 lbs 3.5 oz', location: 'Bordentown, NJ', year: 1865 },
    habitat:
      'Clear to moderately turbid lakes, ponds, and slow rivers. Prefers sand or gravel bottoms near weeds. Schools tightly in open water.',
    preferredBait: [
      'Small jigs (1/16 oz)',
      'Live minnows',
      'Wax worms',
      'Mealworms',
      'Tiny spoons',
      'Ice jigs',
    ],
    bestSeason: ['Spring', 'Winter (ice fishing)', 'Fall'],
    bestTimes: ['Morning and evening', 'Active all day in winter under ice', 'Follow the school'],
    regulations:
      'Generous bag limits (25–50). No minimum size in most areas. Hugely popular ice fishing target in the Midwest and Great Lakes.',
    conservationStatus: 'Least Concern',
    description:
      'One of the best-tasting freshwater fish in North America. Schools tightly and can provide non-stop action. A staple of Midwest ice fishing culture.',
    funFact:
      'Yellow Perch schools follow precise pecking orders — the largest fish eat first, then step aside for smaller fish. Catching one often means the school is right there.',
  },
  {
    id: 'brook-trout',
    name: 'Brook Trout',
    scientificName: 'Salvelinus fontinalis',
    waterType: 'Freshwater',
    emoji: '🌺',
    accentColor: '#C62828',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/39600ca2-5322-477e-ae4d-eb16365b118c.jpg`,
    identificationTips: [
      'Worm-like (vermiculated) markings on back and dorsal fin',
      'Red spots with blue halos on sides',
      'White and black edges on lower fins',
      'Orange-red belly on spawning males',
      'Technically a char, not a true trout',
    ],
    averageSize: { length: '6–15 in', weight: '0.2–2 lbs' },
    recordSize: {
      length: '31.5 in',
      weight: '14 lbs 8 oz',
      location: 'Nipigon River, Ontario',
      year: 1915,
    },
    habitat:
      'Cold, clean, highly oxygenated mountain streams and spring-fed lakes. Requires water temps below 65°F. Found in headwater streams and wilderness lakes.',
    preferredBait: [
      'Dry flies',
      'Nymphs',
      'Live worms',
      'Small spinners',
      'Salmon eggs',
      'Small streamers',
    ],
    bestSeason: ['Spring', 'Fall', 'Summer (high elevation)'],
    bestTimes: ['Early morning before 9am', 'Evening hatch', 'Cloudy afternoons'],
    regulations:
      'Heavily regulated in most states. Many streams are catch-and-release fly fishing only. Often strictly limited in wilderness areas.',
    conservationStatus: 'Least Concern',
    description:
      'The most beautiful native trout of eastern North America. A symbol of clean water and wilderness. Prized equally by fly fishers for looks, taste, and habitat.',
    funFact:
      'Brook Trout are actually char (closely related to Arctic char and lake trout), not true trout. They are the only trout native to the eastern United States.',
  },
  {
    id: 'brown-trout',
    name: 'Brown Trout',
    scientificName: 'Salmo trutta',
    waterType: 'Freshwater',
    emoji: '🟤',
    accentColor: '#795548',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/ef15dfd1-740f-4817-bb11-641bb34d9964.jpg`,
    identificationTips: [
      'Golden-brown body with black AND red spots',
      'Red/orange spots with white or cream halos',
      'Less spots on tail than rainbow trout',
      'Square (not forked) tail',
      'Adipose fin often has orange edge',
    ],
    averageSize: { length: '10–20 in', weight: '0.5–4 lbs' },
    recordSize: {
      length: '43.75 in',
      weight: '44 lbs 8 oz',
      location: 'Little Red River, AR',
      year: 1992,
    },
    habitat:
      'Cool, clear rivers, streams, and spring-fed lakes. More tolerant of slightly warmer and murkier water than brook trout. Prefers deep pools and undercut banks.',
    preferredBait: [
      'Large streamers',
      'Nightcrawlers',
      'Rapala minnow baits',
      'Dry flies (evening)',
      'Stonefly nymphs',
    ],
    bestSeason: ['Fall (spawning)', 'Spring', 'Winter in tailwaters'],
    bestTimes: [
      'Night (especially for large fish)',
      'Late evening during hatches',
      'Early morning',
    ],
    regulations:
      'Varies widely. Many trophy fisheries catch-and-release only. Stocked heavily in many states — check wild vs. stocked regulations.',
    conservationStatus: 'Least Concern',
    description:
      'Originally from Europe, now one of the most popular sport fish in the US. Known for being highly selective and difficult to fool. Large brown trout are mostly nocturnal.',
    funFact:
      'Brown Trout are the most fussy, hardest-to-catch trout. They can inspect a fly closely before refusing it and learn to avoid lures they have seen repeatedly.',
  },
  {
    id: 'common-carp',
    name: 'Common Carp',
    scientificName: 'Cyprinus carpio',
    waterType: 'Freshwater',
    emoji: '🏅',
    accentColor: '#8D6E63',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/e994152a-865b-48f7-8fac-55cad574fc50.jpg`,
    identificationTips: [
      'Large, heavy body with big golden-bronze scales',
      'Two barbels (whiskers) on upper lip',
      'Long dorsal fin with hard serrated spine',
      'Forked tail with orange tint',
      'Lips protrude downward for bottom feeding',
    ],
    averageSize: { length: '16–30 in', weight: '5–20 lbs' },
    recordSize: {
      length: '45 in',
      weight: '57 lbs 13 oz',
      location: 'Tidal Basin, Greenville, TX',
      year: 1987,
    },
    habitat:
      'Warm, slow rivers, lakes, ponds, and reservoirs. Highly adaptable — tolerates low-oxygen, murky water that other fish cannot survive.',
    preferredBait: [
      'Corn kernels (whole)',
      'Dough bait / boilies',
      'Bread balls',
      'Nightcrawlers',
      'Tiger nuts',
      'Hair rigs (European style)',
    ],
    bestSeason: ['Spring', 'Summer', 'Early Fall'],
    bestTimes: [
      'Early morning when carp are feeding on surface',
      'Evening',
      'Calm sunny days watching for feeding fish',
    ],
    regulations:
      'Few restrictions in the US. Considered invasive in many waters — some states prohibit live release. No bag limits in most areas.',
    conservationStatus: 'Least Concern',
    description:
      'Wildly underrated in the US but considered elite sport fish in Europe. Carp fight incredibly hard, grow enormous, and are very cunning. Growing cult following in the US.',
    funFact:
      'Carp can live over 50 years in the wild and have a remarkable memory — they learn to avoid specific baits and locations where they have been caught before.',
  },
];

export const SALTWATER_SPECIES_BASE: Species[] = [
  {
    id: 'red-drum',
    name: 'Red Drum',
    scientificName: 'Sciaenops ocellatus',
    waterType: 'Saltwater',
    emoji: '🔴',
    accentColor: '#BF360C',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/b2f1134b-5d80-4044-b7ab-d11d9e270e2a.jpg`,
    identificationTips: [
      'Copper-bronze coloring',
      '1–5 black spots near tail (eyespots)',
      'Slightly undershot mouth',
      'Rounded tail fin',
      'Makes a drumming sound using swim bladder',
    ],
    averageSize: { length: '18–30 in', weight: '2–15 lbs' },
    recordSize: { length: '55 in', weight: '94 lbs 2 oz', location: 'Avon, NC', year: 1984 },
    habitat:
      'Shallow coastal bays, estuaries, marshes, and surf zones. Loves grass flats, oyster bars, and brackish tidal creeks.',
    preferredBait: [
      'Cut mullet',
      'Shrimp',
      'Crab',
      'Gold spoons',
      'Soft plastic shrimp',
      'Popping corks',
    ],
    bestSeason: ['Fall', 'Spring', 'Summer'],
    bestTimes: ['Incoming/outgoing tides', 'Early morning', 'Late afternoon'],
    regulations:
      'Slot limits common (18–27"). One fish over slot per day in many states. Check Gulf/Atlantic state regulations.',
    conservationStatus: 'Least Concern',
    description:
      'One of the most exciting inshore targets. Known for tailing in shallow water and making powerful runs. Iconic species of the Gulf and Atlantic coasts.',
    funFact:
      'Red Drum have spots near their tail that act as "false eyes" to confuse predators — making them attack the tail instead of the head.',
  },
  {
    id: 'snook',
    name: 'Common Snook',
    scientificName: 'Centropomus undecimalis',
    waterType: 'Saltwater',
    emoji: '〰️',
    accentColor: '#FF8F00',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/f7d26343-2122-49a0-828b-e224acd08aaf.jpg`,
    identificationTips: [
      'Distinctive black lateral line runs to tail',
      'Protruding lower jaw',
      'Yellow/gold pectoral fins',
      'Silver-tan coloring',
      'Concave/sloping head profile',
    ],
    averageSize: { length: '18–36 in', weight: '2–15 lbs' },
    recordSize: {
      length: '52 in',
      weight: '53 lbs 10 oz',
      location: 'Parismina Ranch, Costa Rica',
      year: 1978,
    },
    habitat:
      'Mangrove shorelines, bridges, inlets, and passes. Ambushes baitfish in tidal current. Also found in freshwater rivers in Florida.',
    preferredBait: ['Live pilchards', 'Pinfish', 'MirrOlure lures', 'Topwater plugs', 'Jerkbaits'],
    bestSeason: ['Summer', 'Spring', 'Fall'],
    bestTimes: ['Outgoing tide at night under lights', 'Dawn at inlets', 'After storms'],
    regulations:
      'Protected in many areas. Florida: slot limit 28–33" Atlantic, 28–32" Gulf. Closed seasons Dec–Jan. Verify current rules.',
    conservationStatus: 'Near Threatened',
    description:
      'The holy grail of inshore fishing. Cold-sensitive and only found in warm coastal waters. Known for powerful runs and line-cutting gill plates.',
    funFact:
      'Snook are protandric hermaphrodites — all snook are born male and the largest males will change to female as they grow older.',
  },
  {
    id: 'tarpon',
    name: 'Tarpon',
    scientificName: 'Megalops atlanticus',
    waterType: 'Saltwater',
    emoji: '🪝',
    accentColor: '#78909C',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/7aa4d6e0-995a-4878-984f-a12b77cc24d2.jpg`,
    identificationTips: [
      'Massive silver scales (size of your palm)',
      'Large upturned mouth',
      'Deeply forked tail',
      'Can breathe air from surface (primitive lung)',
      'Can reach 8 feet in length',
    ],
    averageSize: { length: '36–72 in', weight: '25–100 lbs' },
    recordSize: {
      length: '95 in',
      weight: '286 lbs 9 oz',
      location: 'Lake Maracaibo, Venezuela',
      year: 1956,
    },
    habitat:
      'Coastal bays, mangrove estuaries, passes, and offshore. Also enters freshwater rivers. Migrates along Gulf and Atlantic coasts seasonally.',
    preferredBait: [
      'Live crabs (blue crab)',
      'Live mullet',
      'Threadfin herring',
      'Large swimbaits',
      'Flies',
    ],
    bestSeason: ['Spring', 'Summer'],
    bestTimes: [
      'Early morning during migration',
      'Slack tides around passes',
      'Night under bridge lights',
    ],
    regulations:
      'Mostly catch-and-release. Florida requires a $50 tarpon tag to keep one. IGFA rules require immediate release in tournaments.',
    conservationStatus: 'Vulnerable',
    description:
      'The "Silver King" — one of the most thrilling sport fish in the world. Jumps 10+ feet out of the water when hooked. Primarily catch-and-release.',
    funFact:
      'Tarpon are ancient fish — they have remained virtually unchanged for over 100 million years, making them living fossils.',
  },
  {
    id: 'flounder',
    name: 'Southern Flounder',
    scientificName: 'Paralichthys lethostigma',
    waterType: 'Saltwater',
    emoji: '🥞',
    accentColor: '#795548',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/00fe762b-1161-4980-bfed-dd33472235f0.jpg`,
    identificationTips: [
      'Both eyes on LEFT side of body (left-eye flounder)',
      'Brown with spots/blotches on top',
      'Flat, oval-shaped body',
      'White underside',
      'Lies on sandy/muddy bottoms',
    ],
    averageSize: { length: '12–20 in', weight: '1–5 lbs' },
    recordSize: {
      length: '33 in',
      weight: '20 lbs 9 oz',
      location: 'Nassau Sound, FL',
      year: 1983,
    },
    habitat:
      'Shallow sandy and muddy flats, estuaries, and inlets. Often lies buried in sand/mud near structure waiting to ambush prey.',
    preferredBait: [
      'Live mud minnows (best)',
      'Berkley Gulp shrimp',
      'Vertical jigs',
      'Live shrimp',
      'Finger mullet',
    ],
    bestSeason: ['Fall (migration)', 'Summer', 'Spring'],
    bestTimes: ['Outgoing tide', 'Night gigging', 'Around structure and channel edges'],
    regulations:
      'Minimum size 12–14". Bag limits of 10 fish per day in most Gulf states. Fall run triggers strict regulations. Verify current closures.',
    conservationStatus: 'Regulated',
    description:
      'Masters of camouflage that lie flat on the bottom. Delicious white, flaky meat. The fall "flounder run" is one of the most anticipated events in coastal fishing.',
    funFact:
      'Baby flounder are born with eyes on both sides of their head. As they mature, one eye migrates to join the other, and the fish then lives flat on the bottom.',
  },
  {
    id: 'speckled-trout',
    name: 'Speckled Trout',
    scientificName: 'Cynoscion nebulosus',
    waterType: 'Saltwater',
    emoji: '🔵',
    accentColor: '#0277BD',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/08b9c473-7142-4ff8-8495-50bc749a176d.jpg`,
    identificationTips: [
      'Silver body with black spots above lateral line',
      'Two large canine teeth in upper jaw',
      'Yellow/gold inside mouth',
      'Soft, tender flesh (handle carefully)',
      'No barbels or chin pores',
    ],
    averageSize: { length: '14–22 in', weight: '1–5 lbs' },
    recordSize: {
      length: '39 in',
      weight: '17 lbs 7 oz',
      location: "Mason's Beach, VA",
      year: 1977,
    },
    habitat:
      'Shallow estuaries, grass flats, and tidal creeks year-round. Follows baitfish schools and loves structure near drop-offs.',
    preferredBait: [
      'Soft plastic shrimp under popping corks',
      'MirrOlures',
      'Live shrimp',
      'Topwater lures',
      'Suspending jerkbaits',
    ],
    bestSeason: ['Fall', 'Winter', 'Spring'],
    bestTimes: ['Early morning on grass flats', 'Overcast days', 'Incoming tide'],
    regulations:
      'Slot limits common (14–20"). Bag limits 5–10 fish. Winter closures in some Gulf Coast areas for trophy fish protection.',
    conservationStatus: 'Least Concern',
    description:
      'The most popular inshore species in the Gulf of Mexico. Their distinctive "pop" sound when biting makes them exciting to catch. Excellent eating fish.',
    funFact:
      'Speckled Trout are also called "Cynoscion" which means "dog tooth" in Greek — referencing their two large canine teeth at the front of the upper jaw.',
  },
  {
    id: 'grouper',
    name: 'Gag Grouper',
    scientificName: 'Mycteroperca microlepis',
    waterType: 'Saltwater',
    emoji: '🟤',
    accentColor: '#4E342E',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/bbc6a272-ba8e-4597-9d0b-2e6d332fbb64.jpg`,
    identificationTips: [
      'Brownish-gray body with worm-like markings',
      'Large, bass-like body shape',
      'Slightly notched tail',
      'Protractile mouth for suction feeding',
      'Fins have white/blue-gray margins',
    ],
    averageSize: { length: '18–36 in', weight: '5–25 lbs' },
    recordSize: { length: '52 in', weight: '80 lbs 6 oz', location: 'Destin, FL', year: 1993 },
    habitat:
      'Rocky reefs, ledges, artificial reefs, and hard bottom offshore. Juveniles found in shallow grass flats and estuaries.',
    preferredBait: [
      'Whole squid',
      'Live pinfish',
      'Live grunts',
      'Deep-diving jigs',
      'Electric eel jigs',
    ],
    bestSeason: ['Summer', 'Fall', 'Winter offshore'],
    bestTimes: ['During strong current', 'Morning and evening on reef structures'],
    regulations:
      'Heavily managed. Gulf: season usually June–Dec, 24" minimum, 3-fish bag limit. Atlantic varies. Federal permits required offshore.',
    conservationStatus: 'Near Threatened',
    description:
      'One of the most prized reef fish in the southeastern US. Known for powerful, bottom-diving runs when hooked. Must reel fast before they reach structure.',
    funFact:
      'Gag Grouper are protogynous hermaphrodites — they are born female and some transition to male as they grow. The largest grouper are always male.',
  },
  {
    id: 'red-snapper',
    name: 'Red Snapper',
    scientificName: 'Lutjanus campechanus',
    waterType: 'Saltwater',
    emoji: '🩷',
    accentColor: '#C62828',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/1b87171a-d178-491f-a79c-1f49e74fc6c0.jpg`,
    identificationTips: [
      'Vivid red/pink coloring all over body',
      'Large red eyes',
      'Pointed anal fin',
      'Sharp canine teeth',
      'Triangular snout profile',
    ],
    averageSize: { length: '16–28 in', weight: '2–20 lbs' },
    recordSize: {
      length: '40 in',
      weight: '50 lbs 4 oz',
      location: 'Gulf of Mexico, LA',
      year: 1996,
    },
    habitat:
      'Offshore reefs, oil platforms, artificial reefs, and hard bottom at 30–200+ ft depth. Juveniles in shallower nearshore reefs.',
    preferredBait: ['Cut squid', 'Cigar minnows', 'Shrimp', 'Red snapper jigs', 'Vermilion jigs'],
    bestSeason: ['Summer', 'Fall'],
    bestTimes: ['Strong tide changes', 'Around structure edges', 'Early morning offshore'],
    regulations:
      'Federal season typically June–Aug (Gulf). 16" minimum, 2-fish bag limit. Strictly managed. Requires federal fishing permit offshore.',
    conservationStatus: 'Regulated',
    description:
      'The most regulated and highly sought-after offshore fish in the Gulf of Mexico. Famous for delicious, white meat and their short but fiercely managed season.',
    funFact:
      'Red Snapper can live to over 50 years old. Older fish (20+ years) are the most important spawners — this is why strict size and bag limits exist.',
  },
];

const SALTWATER_EXTRAS: Species[] = [
  {
    id: 'striped-bass',
    name: 'Striped Bass',
    scientificName: 'Morone saxatilis',
    waterType: 'Saltwater',
    emoji: '🦓',
    accentColor: '#37474F',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/a1124a1d-1a2a-44a6-b62c-9715daa65921.jpg`,
    identificationTips: [
      '7–8 distinct horizontal black stripes along silver body',
      'Large, powerful build with forked tail',
      'Olive-green back fading to silver then white belly',
      'Two dorsal fins (spiny + soft, separated)',
      'Large mouth with rough patches (not teeth)',
    ],
    averageSize: { length: '18–36 in', weight: '5–30 lbs' },
    recordSize: { length: '54 in', weight: '81 lbs 14 oz', location: 'Westport, MA', year: 2011 },
    habitat:
      'Anadromous — lives in saltwater but spawns in freshwater rivers. Found along entire US Atlantic coast, also landlocked in many reservoirs.',
    preferredBait: [
      'Live bunker (menhaden)',
      'Large swimbaits',
      'Metal jigs',
      'Eels (live/rigged)',
      'Topwater plugs',
      'Bucktail jigs',
    ],
    bestSeason: ['Spring (spawning run)', 'Fall (migration)', 'Winter (deep holes)'],
    bestTimes: [
      'Night (especially under bridge lights)',
      'Incoming tide at inlets',
      'Dawn at surf line',
    ],
    regulations:
      'Strictly managed — size limits 28–35" depending on state. 1-fish bag limits common. Check Atlantic coast state rules carefully.',
    conservationStatus: 'Regulated',
    description:
      'The most iconic striped fish on the East Coast. Incredible fighter that migrates thousands of miles along the Atlantic coast. The surf fishing target of legends.',
    funFact:
      'Striped Bass migrate up to 900 miles between their summer feeding grounds in New England and their winter habitat in the mid-Atlantic. Individual fish can be tracked for 20+ years.',
  },
  {
    id: 'mahi-mahi',
    name: 'Mahi-Mahi',
    scientificName: 'Coryphaena hippurus',
    waterType: 'Saltwater',
    emoji: '🌈',
    accentColor: '#00838F',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/9023aca1-3b92-4734-b9bb-e431aae00103.jpg`,
    identificationTips: [
      'Brilliant iridescent gold, green, and blue colors',
      'Blunt, square head (males have prominent forehead)',
      'Long single dorsal fin running full length of body',
      'Deeply forked tail fin',
      'Colors fade rapidly after death to grey-yellow',
    ],
    averageSize: { length: '24–36 in', weight: '8–25 lbs' },
    recordSize: {
      length: '87 in',
      weight: '87 lbs',
      location: 'Papagallo Gulf, Costa Rica',
      year: 1976,
    },
    habitat:
      'Open ocean near floating debris, weed lines (sargassum), and current edges. Highly migratory, following warm surface currents. Found worldwide in tropical/subtropical seas.',
    preferredBait: [
      'Ballyhoo (rigged)',
      'Flying fish',
      'Squid',
      'Mahi jigs (gold/green)',
      'Topwater poppers',
    ],
    bestSeason: ['Spring', 'Summer', 'Early Fall'],
    bestTimes: [
      'Working weed lines mid-morning',
      'Around floating debris',
      'Trolling warm current edges',
    ],
    regulations:
      'Federal 20" fork length minimum. 10-fish bag limit per person. No closed season. Check NOAA regulations for specific areas.',
    conservationStatus: 'Least Concern',
    description:
      'The most spectacularly colored fish in the ocean. Lightning-fast, high-jumping, and one of the best-tasting offshore species. Grows incredibly fast — 5+ lbs per month.',
    funFact:
      "Mahi-Mahi are among the fastest-growing fish on earth — they can reach 40+ lbs in their first year of life, and rarely live beyond 5 years. That's why they're so abundant.",
  },
  {
    id: 'yellowfin-tuna',
    name: 'Yellowfin Tuna',
    scientificName: 'Thunnus albacares',
    waterType: 'Saltwater',
    emoji: '⚡',
    accentColor: '#F9A825',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/927d93e9-1ce4-4d7f-a4c5-7bd99628f5c4.jpg`,
    identificationTips: [
      'Bright yellow dorsal fin, anal fin, and finlets',
      'Metallic blue-black back with silver/white belly',
      'Long yellow stripe along the body (on larger fish)',
      'Torpedo-shaped, perfectly streamlined body',
      'Scimitar-shaped pectoral fins',
    ],
    averageSize: { length: '30–60 in', weight: '20–100 lbs' },
    recordSize: {
      length: '94 in',
      weight: '427 lbs',
      location: 'Revillagigedo Islands, Mexico',
      year: 1977,
    },
    habitat:
      'Deep, warm, blue offshore water (68°F+). Travels in massive schools with porpoises, marlin, and other tunas. Follows temperature breaks and underwater canyon edges.',
    preferredBait: [
      'Chunked tuna/bonito',
      'Whole squid',
      'Live blue runners',
      'Speed jigs (250–500g)',
      'Cedar plugs on trolling spread',
    ],
    bestSeason: ['Summer', 'Fall (Gulf of Mexico)', 'Year-round in tropical waters'],
    bestTimes: [
      'Around temperature/color changes offshore',
      'Birds/baitfish boils',
      'First and last light',
    ],
    regulations:
      'Federal HMS permit required. No minimum size. 3-fish bag limit per person in the Atlantic. Pacific regulations vary significantly.',
    conservationStatus: 'Near Threatened',
    description:
      'One of the most powerful, fastest fish in the ocean — capable of 47+ mph bursts. Hauling in a big yellowfin is one of the most physically demanding fights in fishing.',
    funFact:
      'Yellowfin Tuna can regulate their body temperature to be warmer than the surrounding water — making them able to dive into cold, deep water to chase prey without losing speed.',
  },
  {
    id: 'cobia',
    name: 'Cobia',
    scientificName: 'Rachycentron canadum',
    waterType: 'Saltwater',
    emoji: '🎯',
    accentColor: '#5D4037',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/f4cb47ca-7bcc-4b74-8ced-bf6705940407.jpg`,
    identificationTips: [
      'Dark brown body with white lateral stripe from eye to tail',
      'Broad, flat head resembling a shark',
      '8–9 short, separate dorsal spines ahead of main dorsal fin',
      'Long, torpedo-shaped body',
      'Rounded tail (not deeply forked)',
    ],
    averageSize: { length: '24–48 in', weight: '10–50 lbs' },
    recordSize: {
      length: '72 in',
      weight: '135 lbs 9 oz',
      location: 'Shark Bay, Australia',
      year: 1985,
    },
    habitat:
      'Offshore around structure: buoys, oil platforms, anchored ships, and reefs. Also inshore near rays, turtles, and sharks — they follow these creatures to feed.',
    preferredBait: [
      'Live eels',
      'Live blue crabs',
      'Jigs with bucktail',
      'Large paddletail swimbaits',
      'Live pinfish',
    ],
    bestSeason: ['Spring (inshore migration)', 'Summer offshore', 'Fall'],
    bestTimes: [
      'Following rays and turtles on the surface',
      'Around offshore platforms',
      'Morning around buoys',
    ],
    regulations:
      'Minimum size 33" in most states. Bag limits of 2–3 fish per day. Check Gulf and Atlantic regulations separately.',
    conservationStatus: 'Least Concern',
    description:
      'Considered pound-for-pound one of the hardest fighting inshore/nearshore fish. Cobia are known for following rays and turtles — and can be sight-cast to on the surface.',
    funFact:
      'Cobia are one of the only fish that genuinely follow manta rays, sea turtles, and sharks to scavenge their leftovers — making them surprisingly easy to locate by spotting their host.',
  },
  {
    id: 'permit',
    name: 'Permit',
    scientificName: 'Trachinotus falcatus',
    waterType: 'Saltwater',
    emoji: '💿',
    accentColor: '#0277BD',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/a8a5deff-a682-4b51-aae1-23b5d97c2136.jpg`,
    identificationTips: [
      'Deep, oval disc-shaped body with steep forehead',
      'Deeply forked, scythe-like tail (sickle-shaped lobes)',
      'Silver-blue body with orange-yellow belly patch',
      'Small mouth for body size',
      'Dorsal and anal fins are tall and pointed (falcate)',
    ],
    averageSize: { length: '16–28 in', weight: '5–20 lbs' },
    recordSize: { length: '45.5 in', weight: '60 lbs', location: 'Munson Island, FL', year: 1971 },
    habitat:
      'Shallow tropical flats, sandy beaches, and reef edges. Feeds on crabs and urchins by rooting in the sand — often "tailing" with tail out of water.',
    preferredBait: [
      'Live crab (best)',
      'Frozen/dead crab under float',
      'Avalon-style jig',
      'Permit flies',
      'Sand fleas',
    ],
    bestSeason: ['Spring', 'Summer', 'Fall'],
    bestTimes: [
      'Incoming tide on flats (tailing fish)',
      'Around reef edges',
      'High sun for sight-casting',
    ],
    regulations:
      'Slot limit 11–22" in Florida. 2-fish bag limit. Many fly anglers practice 100% catch-and-release. Highly protected species.',
    conservationStatus: 'Regulated',
    description:
      'The most difficult and revered fish in fly fishing. Landing a permit on fly is considered the ultimate flats achievement. They are notoriously selective and spooky.',
    funFact:
      'Permit are so difficult to catch on fly that landing just one is a career highlight for most fly anglers. Some guides have worked flats for 20+ years without landing one.',
  },
  {
    id: 'king-mackerel',
    name: 'King Mackerel',
    scientificName: 'Scomberomorus cavalla',
    waterType: 'Saltwater',
    emoji: '⚔️',
    accentColor: '#546E7A',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/40ede610-df5e-45e9-9366-a78a315b5610.jpg`,
    identificationTips: [
      'Long, slender silver body with iridescent sheen',
      'Lateral line dips sharply below second dorsal fin',
      'Sharp, fang-like teeth clearly visible',
      'Small finlets between tail and second dorsal fin',
      'No yellow spots (distinguishes from Spanish mackerel)',
    ],
    averageSize: { length: '24–48 in', weight: '8–40 lbs' },
    recordSize: {
      length: '72 in',
      weight: '93 lbs',
      location: 'San Juan, Puerto Rico',
      year: 1999,
    },
    habitat:
      'Open coastal and offshore water, usually 30–200ft depth. Follows baitfish schools along Gulf and Atlantic coasts. Often around inlets and nearshore reefs.',
    preferredBait: [
      'Live bluefish/menhaden (slow-trolled)',
      'Cigar minnows',
      'Spoons (silver/chrome)',
      'Large in-line spinners',
      'Stinger-rigged baits',
    ],
    bestSeason: ['Spring (Gulf northward migration)', 'Fall (southward)'],
    bestTimes: [
      'Early morning',
      'Around bait schools on surface',
      'Live bait near reefs and wrecks',
    ],
    regulations:
      'Minimum size 24". Bag limits 3 fish per day south of 29°N (FL), 2 fish elsewhere in Gulf. Atlantic rules differ — check NOAA current regulations.',
    conservationStatus: 'Least Concern',
    description:
      'The "Smoker King" — blazing-fast fish known for scorching runs that empty reels. Famous for Gulf fishing tournaments and revered for their white, flaky meat.',
    funFact:
      'King Mackerel can swim at 45 mph in short bursts. They slash through baitfish schools with their razor-sharp teeth, then circle back to eat the pieces — a deadly hunting strategy.',
  },
  {
    id: 'sheepshead',
    name: 'Sheepshead',
    scientificName: 'Archosargus probatocephalus',
    waterType: 'Saltwater',
    emoji: '🦷',
    accentColor: '#455A64',
    imageUrl: `${process.env.EXPO_PUBLIC_APP_URL}/anything-uploads/d8763e76-8841-4b2c-a6c4-8bd54a9b3d90.jpg`,
    identificationTips: [
      'Distinct black and white vertical stripes (5–7 bars)',
      'Human-like protruding front teeth for crushing shells',
      'Deep, compressed body with sharp dorsal spines',
      'Blunt head and small lips',
      'Found near structure — pilings, jetties, oyster bars',
    ],
    averageSize: { length: '12–20 in', weight: '1–6 lbs' },
    recordSize: { length: '35 in', weight: '21 lbs 4 oz', location: 'Bald Point, FL', year: 1981 },
    habitat:
      'Structure-oriented species: dock pilings, jetty rocks, bridges, and oyster bars. Moves inshore in spring, offshore to reefs in winter.',
    preferredBait: [
      'Sand fleas (fiddler crabs) — #1 bait',
      'Live/frozen shrimp',
      'Oyster meat',
      'Small fiddler crabs',
      'Barnacles scraped from pilings',
    ],
    bestSeason: ['Winter (offshore reefs)', 'Spring (inshore spawning)', 'Fall'],
    bestTimes: [
      'Around moving tides at structure',
      'Morning on dock pilings',
      'Incoming tide over oyster beds',
    ],
    regulations:
      'Minimum size 12–14". Bag limits 10–15 fish per day. Popular spring and winter species on the Gulf and South Atlantic coasts.',
    conservationStatus: 'Least Concern',
    description:
      'The "Convict Fish" — famous for their prison-stripe pattern and extremely hard mouths. Known as the most frustrating fish to hook, requiring a fast, precise strike.',
    funFact:
      'Sheepshead have human-like incisors and molars because they eat barnacles, oysters, and crabs — they need teeth strong enough to crush hard shells just like humans eating nuts.',
  },
];

export const FRESHWATER_SPECIES: Species[] = [...FRESHWATER_SPECIES_BASE, ...FRESHWATER_EXTRAS];

export const SALTWATER_SPECIES: Species[] = [...SALTWATER_SPECIES_BASE, ...SALTWATER_EXTRAS];

export const ALL_SPECIES = [...FRESHWATER_SPECIES, ...SALTWATER_SPECIES];

export function getSpeciesById(id: string): Species | undefined {
  return ALL_SPECIES.find((s) => s.id === id);
}

export function getNearbySpecies(waterType: WaterType): Species[] {
  return ALL_SPECIES.filter((s) => s.waterType === waterType);
}

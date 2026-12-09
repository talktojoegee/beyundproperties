export function money(value: number) {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function pretty(iso: string) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${iso}T00:00:00`));
}

export type Intent = 'rent' | 'lease' | 'sale';
export type HomeType =
  | 'Apartment'
  | 'House'
  | 'Townhouse'
  | 'Penthouse'
  | 'Warehouse';

export type Listing = {
  slug: string;
  title: string;
  intent: Intent;
  price: number;
  beds: number;
  baths: number;
  sqm: number;
  parking: number;
  suburb: string;
  suburbSlug: string;
  address: string;
  type: HomeType;
  featured: boolean;
  images: string[];
  blurb: string;
  story: string[];
  amenities: string[];
  agentId: string;
  year: number;
  available: string;
  bond?: number;
};

export type Agent = {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  focus: string;
  bio: string;
};

export type Suburb = {
  slug: string;
  name: string;
  image: string;
  tram: string;
  median: string;
  line: string;
  body: string;
};

export type Article = {
  slug: string;
  title: string;
  lede: string;
  date: string;
  minutes: number;
  image: string;
  author: string;
  paragraphs: string[];
};

export type Unit = {
  id: string;
  title: string;
  address: string;
  suburb: string;
  beds: number;
  baths: number;
  sqm: number;
  image: string;
  pw: number;
  bond: number;
  leaseStart: string;
  leaseEnd: string;
  occupants: string[];
  pets: string;
  parking: string;
  listingSlug?: string;
  tenantId: string | null;
};

export const intentLabel: Record<Intent, string> = {
  rent: 'For rent',
  lease: 'For lease',
  sale: 'For sale',
};

export function priceLabel(listing: { intent: Intent; price: number }) {
  if (listing.intent === 'rent') return `${money(listing.price)} pw`;
  if (listing.intent === 'lease') return `${money(listing.price)} p.a.`;
  return money(listing.price);
}

export const agents: Agent[] = [
  {
    id: 'camilla',
    name: 'Camilla Kendrick',
    role: 'Sales director',
    phone: '+61 3 9000 2140',
    email: 'camilla@advantage.com.au',
    focus: 'Toorak, Brighton, Richmond',
    bio: 'Camilla runs private sales. She would rather walk a house twice than dress a price.',
  },
  {
    id: 'noah',
    name: 'Noah Adler',
    role: 'Leasing lead',
    phone: '+61 3 9000 2144',
    email: 'noah@advantage.com.au',
    focus: 'Weekly lets across the inner suburbs',
    bio: 'Noah keeps the rental book honest: photos that match the rooms, and applications answered within a day.',
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    role: 'Owner liaison',
    phone: '+61 3 9000 2188',
    email: 'priya@advantage.com.au',
    focus: 'Portfolios and statements',
    bio: 'Priya is who owners call when a month looks wrong. She reads the ledger before she reads the email.',
  },
  {
    id: 'leah',
    name: 'Leah Okoye',
    role: 'Resident manager',
    phone: '+61 3 9000 2190',
    email: 'leah@advantage.com.au',
    focus: 'The desk after the keys change hands',
    bio: 'Leah stays with the household: rent, repairs, renewals, and the notice you would rather not write.',
  },
];

export const listings: Listing[] = [
  {
    slug: 'toorak-garden',
    title: 'Toorak garden house',
    intent: 'sale',
    price: 3450000,
    beds: 4,
    baths: 3,
    sqm: 320,
    parking: 2,
    suburb: 'Toorak',
    suburbSlug: 'toorak',
    address: '18 Lansell Road, Toorak VIC 3142',
    type: 'House',
    featured: true,
    images: [
      '/photos/house-dusk.jpg',
      '/photos/pool-house.jpg',
      '/photos/living-luxe.jpg',
      '/photos/kitchen.jpg',
      '/photos/bath.jpg',
    ],
    blurb:
      'A quiet house behind a high fence, with a pool the evening light actually reaches.',
    story: [
      'Set one street back from the noise, the house is planned as a series of rooms that open only when you want them to. The pool sits on the north edge. The kitchen is stone and timber, not a showroom.',
      'Camilla is selling it off-market first. Inspections are private, twenty minutes, and not stacked.',
    ],
    amenities: [
      'North pool',
      'Study',
      'Cellar',
      'Ducted heat',
      'Alarm',
      'Two car garage',
    ],
    agentId: 'camilla',
    year: 2016,
    available: '2026-12-18',
  },
  {
    slug: 'james-street-windsor',
    title: 'James Street townhouse',
    intent: 'rent',
    price: 890,
    beds: 3,
    baths: 2,
    sqm: 142,
    parking: 1,
    suburb: 'Windsor',
    suburbSlug: 'windsor',
    address: '5 James Street, Windsor VIC 3181',
    type: 'Townhouse',
    featured: true,
    images: [
      '/photos/terrace.jpg',
      '/photos/interior-warm.jpg',
      '/photos/bedroom-soft.jpg',
      '/photos/kitchen.jpg',
    ],
    blurb:
      'Three levels, a courtyard, and a walk to Chapel Street that does not feel like a parade.',
    story: [
      'Vacant and freshly painted. The middle floor is the living room; bedrooms sit above the street. The courtyard takes a table for four.',
      'Available now on a 12-month residential tenancy. Bond is four weeks. Pets considered if they are already well behaved.',
    ],
    amenities: [
      'Courtyard',
      'Dishwasher',
      'Split systems',
      'Storage cage',
      'Intercom',
      'One car space',
    ],
    agentId: 'noah',
    year: 2008,
    available: '2026-12-12',
    bond: 3560,
  },
  {
    slug: 'brighton-pool',
    title: 'Brighton pool house',
    intent: 'sale',
    price: 4280000,
    beds: 5,
    baths: 4,
    sqm: 410,
    parking: 2,
    suburb: 'Brighton',
    suburbSlug: 'brighton',
    address: '42 Bay Street, Brighton VIC 3186',
    type: 'House',
    featured: true,
    images: [
      '/photos/villa-pool.jpg',
      '/photos/pool-house.jpg',
      '/photos/living-bright.jpg',
      '/photos/bath.jpg',
      '/photos/kitchen.jpg',
    ],
    blurb:
      'White pavilion, long pool, and a garden that does the work of a second living room.',
    story: [
      "The house is essentially one storey under a deep eave. Glass slides away on the pool side. Upstairs is a single parents' room with its own terrace.",
      'Held in one family since it was built. The price is the price — we are not running an auction for the theatre of it.',
    ],
    amenities: [
      'Heated pool',
      'Outdoor kitchen',
      'Lift provision',
      'Solar',
      'EV charger',
      'Wine store',
    ],
    agentId: 'camilla',
    year: 2019,
    available: '2026-12-20',
  },
  {
    slug: 'harbour-residences',
    title: 'Harbour residences',
    intent: 'rent',
    price: 760,
    beds: 2,
    baths: 2,
    sqm: 86,
    parking: 1,
    suburb: 'Docklands',
    suburbSlug: 'docklands',
    address: '120 Harbour Esplanade, Docklands VIC 3008',
    type: 'Apartment',
    featured: true,
    images: [
      '/photos/apartment.jpg',
      '/photos/airy.jpg',
      '/photos/living-beige.jpg',
      '/photos/bedroom-white.jpg',
    ],
    blurb:
      'A wide two-bedroom with the water on the long side of the living room.',
    story: [
      'Not the small investor special. The living room is the width of the apartment, and the second bedroom takes a proper bed.',
      'Building has a gym and a concierge who actually answers. Twelve-month let, furnished if you need it for the first month.',
    ],
    amenities: [
      'Water aspect',
      'Concierge',
      'Gym',
      'Two bathrooms',
      'Storage',
      'One car space',
    ],
    agentId: 'noah',
    year: 2014,
    available: '2027-01-06',
    bond: 3040,
  },
  {
    slug: 'fitzroy-warehouse',
    title: 'Fitzroy warehouse',
    intent: 'lease',
    price: 86000,
    beds: 0,
    baths: 2,
    sqm: 220,
    parking: 0,
    suburb: 'Fitzroy',
    suburbSlug: 'fitzroy',
    address: '71 Rose Street, Fitzroy VIC 3065',
    type: 'Warehouse',
    featured: false,
    images: [
      '/photos/office.jpg',
      '/photos/interior-warm.jpg',
      '/photos/glass.jpg',
    ],
    blurb: 'A single-floor warehouse for a studio that has outgrown a terrace.',
    story: [
      'Polished concrete, a kitchen that can feed a team, and a meeting room that is not a cupboard. Street windows on two sides.',
      'Three-year lease, options to extend. Outgoings quoted separately. Inspections on Tuesdays.',
    ],
    amenities: [
      'Kitchen',
      'Meeting room',
      'Bike store',
      'NBN',
      'After-hours access',
      'Street windows',
    ],
    agentId: 'leah',
    year: 1924,
    available: '2027-02-01',
  },
  {
    slug: 'southbank-executive',
    title: 'Southbank executive',
    intent: 'lease',
    price: 94000,
    beds: 2,
    baths: 2,
    sqm: 110,
    parking: 1,
    suburb: 'Southbank',
    suburbSlug: 'southbank',
    address: '8 Kavanagh Street, Southbank VIC 3006',
    type: 'Apartment',
    featured: true,
    images: [
      '/photos/living-luxe.jpg',
      '/photos/bedroom-white.jpg',
      '/photos/kitchen.jpg',
      '/photos/towers.jpg',
    ],
    blurb:
      'A furnished apartment let by the year, for a posting that should still feel like a home.',
    story: [
      'Fully furnished, linen included, cleaner fortnightly for the first quarter. The building faces the arts precinct rather than the freeway.',
      'Corporate or private names both fine. Minimum term twelve months. Utilities in the rent.',
    ],
    amenities: [
      'Furnished',
      'Concierge',
      'Pool',
      'Two baths',
      'Car space',
      'Utilities included',
    ],
    agentId: 'priya',
    year: 2018,
    available: '2027-01-15',
  },
  {
    slug: 'stkilda-light',
    title: 'St Kilda light',
    intent: 'rent',
    price: 640,
    beds: 1,
    baths: 1,
    sqm: 52,
    parking: 0,
    suburb: 'St Kilda',
    suburbSlug: 'st-kilda',
    address: '27 Fitzroy Street, St Kilda VIC 3182',
    type: 'Apartment',
    featured: false,
    images: [
      '/photos/airy.jpg',
      '/photos/bedroom-soft.jpg',
      '/photos/living-beige.jpg',
    ],
    blurb:
      'A calm one-bedroom three floors above Fitzroy Street, with a real kitchen.',
    story: [
      'The windows face the side street, not the tram. You can hear the beach on a quiet morning and not much else.',
      'Unfurnished. No parking — there is a permit queue, and we will not pretend otherwise.',
    ],
    amenities: [
      'Side aspect',
      'Full kitchen',
      'Built-in robe',
      'Split system',
      'Lift',
      'Intercom',
    ],
    agentId: 'noah',
    year: 2004,
    available: '2026-12-19',
    bond: 2560,
  },
  {
    slug: 'richmond-terrace',
    title: 'Richmond terrace',
    intent: 'sale',
    price: 1690000,
    beds: 3,
    baths: 2,
    sqm: 168,
    parking: 1,
    suburb: 'Richmond',
    suburbSlug: 'richmond',
    address: '9 Dickmann Street, Richmond VIC 3121',
    type: 'Townhouse',
    featured: true,
    images: [
      '/photos/house-front.jpg',
      '/photos/living-bright.jpg',
      '/photos/kitchen.jpg',
      '/photos/bedroom-white.jpg',
    ],
    blurb:
      'A rebuilt terrace with the original front and a new room at the back for actual living.',
    story: [
      'The facade is 1890. Everything past the second doorway is 2021: a kitchen you can stand in two at a time, and a courtyard that is not a lightwell.',
      'One owner since the rebuild. Happy to sell with a long settlement if you are selling something else first.',
    ],
    amenities: [
      'Courtyard',
      'Study nook',
      'Hydronic panels',
      'Stone kitchen',
      'One car',
      'Storage',
    ],
    agentId: 'camilla',
    year: 2021,
    available: '2027-01-20',
  },
  {
    slug: 'carlton-penthouse',
    title: 'Carlton penthouse',
    intent: 'rent',
    price: 1280,
    beds: 3,
    baths: 2,
    sqm: 154,
    parking: 2,
    suburb: 'Carlton',
    suburbSlug: 'carlton',
    address: 'Level 12, 88 Lygon Street, Carlton VIC 3053',
    type: 'Penthouse',
    featured: false,
    images: [
      '/photos/living-luxe.jpg',
      '/photos/towers.jpg',
      '/photos/bath.jpg',
      '/photos/kitchen.jpg',
      '/photos/bedroom-white.jpg',
    ],
    blurb:
      'Top floor, three bedrooms, and a terrace that looks back over the university.',
    story: [
      'The lift opens into the apartment. The terrace is deep enough for a table without blocking the door.',
      'Offered furnished or unfurnished. The furnished rent is the figure on the card. Twelve months, then month to month if you both still want it.',
    ],
    amenities: [
      'Private terrace',
      'Two car spaces',
      'Study',
      'Fireplace',
      'Storage',
      'Lift-to-door',
    ],
    agentId: 'priya',
    year: 2011,
    available: '2027-02-02',
    bond: 5120,
  },
  {
    slug: 'collingwood-studio',
    title: 'Collingwood studio',
    intent: 'rent',
    price: 545,
    beds: 1,
    baths: 1,
    sqm: 44,
    parking: 0,
    suburb: 'Collingwood',
    suburbSlug: 'collingwood',
    address: '15 Peel Street, Collingwood VIC 3066',
    type: 'Apartment',
    featured: false,
    images: [
      '/photos/apartment.jpg',
      '/photos/kitchen.jpg',
      '/photos/interior-warm.jpg',
    ],
    blurb:
      'A single bedroom with a separate kitchen — not a studio pretending.',
    story: [
      'Ground rules: the bedroom has a door. The kitchen has a cooker with four burners. The building is small, twelve apartments, no pool to maintain and ignore.',
      'Suitable for one person. We will not lease it to a couple and call it generous.',
    ],
    amenities: [
      'Separate bedroom',
      'Full kitchen',
      'Shared roof',
      'Bike rail',
      'Heating',
      'Intercom',
    ],
    agentId: 'noah',
    year: 2017,
    available: '2026-12-15',
    bond: 2180,
  },
];

export const suburbs: Suburb[] = [
  {
    slug: 'toorak',
    name: 'Toorak',
    image: '/photos/house-dusk.jpg',
    tram: 'Tram 58 · Heyington station',
    median: 'Houses rarely start under $3m',
    line: 'High fences, old gardens, and a village that still closes early.',
    body: 'Toorak is where Advantage sells quietly. Most of the book never reaches a portal. If you want a house here, ask Camilla before you ask the internet.',
  },
  {
    slug: 'windsor',
    name: 'Windsor',
    image: '/photos/terrace.jpg',
    tram: 'Tram 5, 64 · Windsor station',
    median: 'Townhouses cluster near $1.4m',
    line: 'Chapel Street at one end, a residential grid at the other.',
    body: 'Windsor works when you want the street life without living on it. James Street, currently for rent, is the pattern: a townhouse, a courtyard, a walk.',
  },
  {
    slug: 'brighton',
    name: 'Brighton',
    image: '/photos/villa-pool.jpg',
    tram: 'Train to Brighton Beach',
    median: 'Beach-side houses sit well above $4m',
    line: 'Bayside light, and houses planned around the garden.',
    body: 'The pool house on Bay Street is the sort of Brighton home we will actually stand behind: one family, one price, no theatre.',
  },
  {
    slug: 'docklands',
    name: 'Docklands',
    image: '/photos/towers.jpg',
    tram: 'Tram 70, 86 · Southern Cross nearby',
    median: 'Two-beds often let between $700 and $850 pw',
    line: 'Water, wind, and apartments that vary more than the brochures admit.',
    body: 'We manage a loft on Lorimer and we are leasing another on Harbour Esplanade. Ask which way the apartment faces before you ask about the gym.',
  },
  {
    slug: 'fitzroy',
    name: 'Fitzroy',
    image: '/photos/office.jpg',
    tram: 'Tram 11, 86 · Brunswick Street',
    median: 'Warehouses lease by the square metre, not the bedroom',
    line: 'Terraces, warehouses, and a street that feeds itself.',
    body: 'The Rose Street warehouse is a workplace, not a conversion with a mezzanine bed. If you need a home, look one street over — we will say so.',
  },
  {
    slug: 'southbank',
    name: 'Southbank',
    image: '/photos/glass.jpg',
    tram: 'Tram 1, 58 · Arts precinct',
    median: 'Executive lets cluster near $90k a year furnished',
    line: 'Towers, the river, and a walk to the arts centre.',
    body: 'Southbank suits a year-long posting. Our Kavanagh Street apartment is furnished and let by the year, utilities in the rent.',
  },
  {
    slug: 'st-kilda',
    name: 'St Kilda',
    image: '/photos/airy.jpg',
    tram: 'Tram 16, 96 · The Esplanade',
    median: 'One-beds hover around $600–$680 pw',
    line: 'The beach, the cake shops, and streets that are louder than they look.',
    body: 'We only lease St Kilda apartments that face away from the tram. Fitzroy Street is a place to visit, not a bedroom wall.',
  },
  {
    slug: 'richmond',
    name: 'Richmond',
    image: '/photos/house-front.jpg',
    tram: 'Tram 70, 78 · Richmond station',
    median: 'Rebuilt terraces sit near $1.6m',
    line: 'Victoria Street, the MCG, and a grid of small houses.',
    body: 'Richmond rewards a house that kept its front and replaced its back. Dickmann Street is that house, and it is for sale.',
  },
  {
    slug: 'carlton',
    name: 'Carlton',
    image: '/photos/living-luxe.jpg',
    tram: 'Tram 1, 6 · Lygon Street',
    median: 'Penthouses are scarce and priced like houses',
    line: 'The university, the market, and long terraces.',
    body: 'Lygon Street at the top of a building is a different suburb from Lygon Street at the door. The penthouse we have is the former.',
  },
  {
    slug: 'collingwood',
    name: 'Collingwood',
    image: '/photos/interior-warm.jpg',
    tram: 'Tram 86 · Smith Street',
    median: 'Small apartments from the mid $500s pw',
    line: 'Warehouses, pubs, and new buildings on small lots.',
    body: 'Collingwood fills up with studios that are not quite apartments. Peel Street is a one-bedroom with a door. We are particular about that.',
  },
];

export const articles: Article[] = [
  {
    slug: 'block-buying',
    title: 'What block buying is, and what it is not',
    lede: 'We buy buildings, not slogans. Here is the actual sequence, and where a single apartment still makes sense.',
    date: '2026-11-12',
    minutes: 6,
    image: '/photos/towers.jpg',
    author: 'Priya Nair',
    paragraphs: [
      'A block purchase is a whole building, or enough of it to decide what happens next. The point is not a discount for its own sake. The point is control: who leases, what gets repaired, and whether the fifth floor is sold or held.',
      'We start with the building, not the brochure. Services, fire, the lift contract, the leases already in place. If the rent roll is fiction, the building is not cheap at any price.',
      'Investors on the waiting list see apartments before they are listed. That is the second step in the public site, and it is literal. If you are not on the list, you are not late — you are simply in the later round.',
      'Sometimes the right buy is still one apartment. Richmond and Windsor are full of them. We will say so, rather than stretch a house into a strategy.',
    ],
  },
  {
    slug: 'renewal-math',
    title: 'How a renewal number is actually made',
    lede: 'The offer is a weekly rent, a term, and the three lets we compared it with. You should be able to see all three.',
    date: '2026-10-28',
    minutes: 5,
    image: '/photos/living-bright.jpg',
    author: 'Leah Okoye',
    paragraphs: [
      'Ninety days before a lease ends, the desk prices a renewal. Not a surprise letter on day eighty-nine. A number, a term, and the homes it was checked against.',
      'We look at the same building first, then the same street, then the suburb. A new tower two kilometres away is not a comparable, even if the photograph is nicer.',
      'A longer term can be slightly softer. Twelve months is the headline. Eighteen or twenty-four is a conversation, not a trick. The resident desk lets you choose before you accept.',
      'If the number is wrong, counter it. Counters are read by a person. The form is only so we have the figure in writing.',
    ],
  },
  {
    slug: 'south-yarra-hold',
    title: 'A South Yarra hold, three years on',
    lede: 'Bought for $799,000 in 2023. Valued now at $1,150,000. The interesting part is what we did not renovate.',
    date: '2026-09-04',
    minutes: 4,
    image: '/photos/living-beige.jpg',
    author: 'Camilla Kendrick',
    paragraphs: [
      'The apartment was tired in the way that scares photographers and not residents: honest paint, a working kitchen, a balcony that faced the right way.',
      'We replaced the seal on the sliding door, the tapware, and the light. We did not gut the kitchen to raise the rent by forty dollars.',
      'It has been let continuously. The household in it now is renewing. The value is the hold, not a flip we can put on a slide.',
      'If you want the same pattern, say so. If you want a renovation story, there are other agencies who enjoy that more than we do.',
    ],
  },
];

export const faqs = [
  {
    q: 'How does block buying work?',
    a: 'We buy a whole building, or enough of it to set the rules. Leases in place are read before anyone talks about the view. Apartments are offered to the waiting list first, then to the open book.',
  },
  {
    q: 'How is a renewal priced?',
    a: 'Ninety days out, against lets in the same building and street. You see the comparables. A longer term can be a little softer. Counter-offers are read by Leah, not by a template.',
  },
  {
    q: 'What does management cost?',
    a: "5.5% of rent collected, plus GST. Leasing a vacant home is a separate fee of two weeks' rent. Statements show the fee on the same line as the rent.",
  },
  {
    q: 'Can residents pay from the desk?',
    a: 'Yes. Rent is charged monthly from the weekly figure. You can pay the open month by card, and turn autopay on for the first of the month.',
  },
  {
    q: 'How do I give notice?',
    a: 'From the resident desk, under Move-out. In Victoria the usual notice is 28 days. The bond checklist lives on that page, including keys, a clean, and a forwarding address.',
  },
];

export const steps = [
  {
    n: '01',
    title: 'We source whole apartment blocks',
    body: 'Entire buildings, bought with a plan for the hold — services, leases, and all — not a single glossy apartment and a hope.',
  },
  {
    n: '02',
    title: 'The waiting list buys direct',
    body: 'Off-market first. If you are on the list, you see the number before a portal does. If you are not, the open book comes next.',
  },
  {
    n: '03',
    title: 'Targeted works, not a gut',
    body: 'Seals, light, the tap that failed, the kitchen if it truly failed. We do not renovate for the photograph.',
  },
  {
    n: '04',
    title: 'Then your individual home',
    body: 'Lease it, live in it, or sell it. The resident desk stays after settlement. That is the part most agencies skip.',
  },
];

export const testimonials = [
  {
    id: 'elise',
    project: 'Held apartment, South Yarra',
    quote:
      'The renewal arrived with three comparable lets attached. We could see the number. We signed in a week.',
    name: 'Elise Tran',
    place: 'Resident',
    image: '/photos/living-bright.jpg',
  },
  {
    id: 'marcus',
    project: 'Townhouse, Richmond',
    quote:
      'Camilla told us the courtyard was small before we asked. The house was still the right house. That is a rare order of events.',
    name: 'Marcus Adeyemi',
    place: 'Buyer',
    image: '/photos/house-front.jpg',
  },
  {
    id: 'helen',
    project: 'Portfolio of three',
    quote:
      'The statement matches the rent. When December came in short, I could see whose month it was without sending an email.',
    name: 'Helen Cho',
    place: 'Owner',
    image: '/photos/towers.jpg',
  },
];

export const caseStudy = {
  bought: 799000,
  now: 1150000,
  year: 2023,
  title: 'Positive feedback from a home we held',
  body: 'A South Yarra apartment bought for $799,000 in 2023, valued now at $1,150,000. Let the whole time. The works were a door seal, tapware, and light.',
  href: '/insights/south-yarra-hold',
  images: [
    '/photos/living-bright.jpg',
    '/photos/kitchen.jpg',
    '/photos/bedroom-soft.jpg',
  ],
};

export const units: Record<string, Unit> = {
  darling: {
    id: 'darling',
    title: 'Pavilion, 14 Darling Street',
    address: '14 Darling Street, South Yarra VIC 3141',
    suburb: 'South Yarra',
    beds: 2,
    baths: 2,
    sqm: 98,
    image: '/photos/living-bright.jpg',
    pw: 785,
    bond: 3140,
    leaseStart: '2025-03-01',
    leaseEnd: '2027-02-28',
    occupants: ['Maya Ellison'],
    pets: 'None on the lease',
    parking: 'Secure bay B12',
    tenantId: 'maya',
  },
  lorimer: {
    id: 'lorimer',
    title: 'Harbour loft, 88 Lorimer Street',
    address: '88 Lorimer Street, Docklands VIC 3008',
    suburb: 'Docklands',
    beds: 2,
    baths: 1,
    sqm: 84,
    image: '/photos/apartment.jpg',
    pw: 740,
    bond: 2960,
    leaseStart: '2025-10-01',
    leaseEnd: '2027-09-30',
    occupants: ['Jonah Hale', 'Sam Hale'],
    pets: 'One cat, approved',
    parking: 'Stacker 4',
    tenantId: 'jonah',
  },
  windsor: {
    id: 'windsor',
    title: '5 James Street',
    address: '5 James Street, Windsor VIC 3181',
    suburb: 'Windsor',
    beds: 3,
    baths: 2,
    sqm: 142,
    image: '/photos/terrace.jpg',
    pw: 890,
    bond: 3560,
    leaseStart: '',
    leaseEnd: '',
    occupants: [],
    pets: 'Considered',
    parking: 'One open space',
    listingSlug: 'james-street-windsor',
    tenantId: null,
  },
};

export const services = [
  {
    title: 'Block acquisition',
    body: 'Whole buildings, priced off the rent roll and the plant — not the render. Waiting-list buyers see stock first.',
  },
  {
    title: 'Leasing',
    body: 'Weekly residential lets and longer executive leases. Photographs of the rooms you will stand in. Applications answered inside a day.',
  },
  {
    title: 'Management',
    body: '5.5% plus GST of rent collected. A resident manager with a name. Repairs tracked, not forwarded into a void.',
  },
  {
    title: 'Private sale',
    body: 'Off-market when that is the right room, public when it is not. One price, private inspections, no theatre.',
  },
];

export const roles = [
  {
    id: 'leasing-coord',
    title: 'Leasing coordinator',
    where: 'Collins Street · full time',
    body: 'You run inspections, applications, and the first phone call. You like a calendar that is true.',
  },
  {
    id: 'trade-desk',
    title: 'Trade desk',
    where: 'Hybrid · full time',
    body: 'You book the plumber, tell the resident the window, and close the job when it is actually done.',
  },
];

export type Doc = {
  id: string;
  title: string;
  unitId: 'darling' | 'lorimer' | 'all';
  kind: string;
  updated: string;
  body: string;
};

export const documents: Doc[] = [
  {
    id: 'lease-darling',
    title: 'Residential tenancy agreement',
    unitId: 'darling',
    kind: 'Lease',
    updated: '2025-03-01',
    body: "Parties: Amira Shah (landlord, care of Advantage) and Maya Ellison (renter).\nPremises: 14 Darling Street, South Yarra.\nTerm: 1 March 2025 to 28 February 2027.\nRent: $785 per week, charged monthly at $3,402, due on the 1st.\nBond: $3,140, lodged with the RTBA.\nUse: residential. No sub-let without written consent.\nAccess: Advantage may enter for inspection with 7 days' notice, or sooner in an emergency.",
  },
  {
    id: 'condition-darling',
    title: 'Condition report',
    unitId: 'darling',
    kind: 'Report',
    updated: '2025-03-02',
    body: 'Entry condition, signed by both parties.\nLiving room: timber floor, light wear at the balcony door. Walls freshly painted.\nKitchen: stone benchtop, all burners tested. Dishwasher seal noted as sound at entry — the later weep is a maintenance item, not an entry fault.\nBoth bathrooms: silicone intact.\nRenter additions: none.',
  },
  {
    id: 'lease-lorimer',
    title: 'Residential tenancy agreement',
    unitId: 'lorimer',
    kind: 'Lease',
    updated: '2025-10-01',
    body: 'Parties: Amira Shah (landlord, care of Advantage) and Jonah Hale (renter), occupant Sam Hale.\nPremises: 88 Lorimer Street, Docklands.\nTerm: 1 October 2025 to 30 September 2027.\nRent: $740 per week, charged monthly at $3,207.\nBond: $2,960, lodged.\nPet: one cat, named on the schedule. No further animals without consent.',
  },
  {
    id: 'bond',
    title: 'Bond lodgement receipt',
    unitId: 'all',
    kind: 'Receipt',
    updated: '2025-03-04',
    body: 'Bond held by the Residential Tenancies Bond Authority, not by Advantage.\nDarling Street: $3,140, receipt RTBA-44190.\nLorimer Street: $2,960, receipt RTBA-44812.\nRelease at the end of the tenancy requires a signed bond claim or an application. The move-out page lists what usually holds a bond up: keys, cleaning, and damage beyond fair wear.',
  },
  {
    id: 'rules',
    title: 'House rules',
    unitId: 'all',
    kind: 'Rules',
    updated: '2026-01-15',
    body: 'Quiet hours 10pm–7am.\nRubbish to the chute, not the lift lobby. Recycling on Sundays.\nBikes in the bike room, not the hallway.\nGuest suite and rooftop only with a booking.\nSmoking is outside, and not on the timber terrace.\nThe concierge can hold a spare key. Advantage does not keep one unless you have asked us to.',
  },
];

export const notices = [
  {
    id: 'lift',
    title: 'Lift 2 offline for a morning',
    date: '2026-12-12',
    unitId: 'darling' as const,
    body: 'Lift 2 at 14 Darling Street is booked for a controller replacement on Friday 12 December, 8:00–12:00. Lift 1 stays in service. If you are moving something that will not fit, tell concierge the day before.',
  },
  {
    id: 'waste',
    title: 'Holiday waste collection',
    date: '2026-12-20',
    unitId: 'all' as const,
    body: 'Council collection skips Saturday 26 December and resumes Monday 28 December. The chute room will be cleared on the Sunday afternoon so it does not become a second lobby.',
  },
  {
    id: 'pool',
    title: 'Pool hours over January',
    date: '2026-12-18',
    unitId: 'lorimer' as const,
    body: 'The Lorimer pool heater runs 6:00–9:00 and 16:00–20:00 through January. It is not a fault if the water is cool at noon. Lap times stay unbooked; please do not reserve a lane with a towel and leave.',
  },
  {
    id: 'fire',
    title: 'Annual fire alarm test',
    date: '2027-01-08',
    unitId: 'all' as const,
    body: 'A five-minute alarm test on Wednesday 8 January at 10:00. You do not need to leave the building. If the alarm continues past ten minutes, treat it as real and use the stairs.',
  },
];

export const amenities: Record<
  string,
  { id: string; name: string; note: string; slots: string[] }[]
> = {
  darling: [
    {
      id: 'roof',
      name: 'Rooftop',
      note: 'Evenings. No glass on the pavers.',
      slots: ['17:00–19:00', '19:00–21:00'],
    },
    {
      id: 'gym',
      name: 'Gym',
      note: 'Level 1. Towel from concierge.',
      slots: ['06:30–08:00', '12:00–13:30', '18:00–19:30'],
    },
    {
      id: 'guest',
      name: 'Guest suite',
      note: 'One night. Book a week ahead.',
      slots: ['Overnight'],
    },
  ],
  lorimer: [
    {
      id: 'cinema',
      name: 'Cinema',
      note: 'Eight seats. You bring the film.',
      slots: ['18:00–21:00'],
    },
    {
      id: 'gym',
      name: 'Gym',
      note: 'Ground floor, behind reception.',
      slots: ['06:00–07:30', '17:30–19:00'],
    },
    {
      id: 'board',
      name: 'Boardroom',
      note: 'A work call, not a party.',
      slots: ['09:00–12:00', '13:00–16:00'],
    },
  ],
};

export const moveChecks = [
  { id: 'notice', label: "28 days' notice is dated and sent" },
  { id: 'keys', label: 'Keys, fobs and remotes are accounted for' },
  { id: 'clean', label: 'A professional clean is booked' },
  { id: 'utilities', label: 'Utilities in my name will be closed' },
  { id: 'forward', label: 'A forwarding address is ready for the bond' },
];

export type PropertySearch = {
  intent: 'all' | Intent;
  q: string;
  beds: number;
  type: string;
  sort: 'featured' | 'price-asc' | 'price-desc';
  suburb: string;
};

export function propertySearch(
  partial: Partial<PropertySearch> = {},
): PropertySearch {
  return {
    intent: 'all',
    q: '',
    beds: 0,
    type: 'all',
    sort: 'featured',
    suburb: 'all',
    ...partial,
  };
}

const intents: Intent[] = ['rent', 'lease', 'sale'];
const sorts = ['featured', 'price-asc', 'price-desc'] as const;

export function parsePropertySearch(
  search: Record<string, unknown>,
): PropertySearch {
  const intent = intents.find((item) => item === search.intent) ?? 'all';
  const sort = sorts.find((item) => item === search.sort) ?? 'featured';
  const bedsRaw =
    typeof search.beds === 'number' ? search.beds : Number(search.beds);
  return propertySearch({
    intent,
    q: typeof search.q === 'string' ? search.q : '',
    beds: Number.isFinite(bedsRaw) ? bedsRaw : 0,
    type: typeof search.type === 'string' && search.type ? search.type : 'all',
    sort,
    suburb:
      typeof search.suburb === 'string' && search.suburb
        ? search.suburb
        : 'all',
  });
}

export function filterListings(search: PropertySearch) {
  const query = search.q.trim().toLowerCase();
  const matched = listings.filter((listing) => {
    if (search.intent !== 'all' && listing.intent !== search.intent)
      return false;
    if (search.beds && listing.beds < search.beds) return false;
    if (search.type !== 'all' && listing.type !== search.type) return false;
    if (search.suburb !== 'all' && listing.suburbSlug !== search.suburb)
      return false;
    if (!query) return true;
    const hay =
      `${listing.title} ${listing.suburb} ${listing.address} ${listing.type} ${listing.blurb}`.toLowerCase();
    return hay.includes(query);
  });
  const sortFn = (a: Listing, b: Listing) => {
    if (search.sort === 'price-asc') return a.price - b.price;
    if (search.sort === 'price-desc') return b.price - a.price;
    return Number(b.featured) - Number(a.featured);
  };
  return intents
    .filter((intent) => search.intent === 'all' || search.intent === intent)
    .map((intent) => ({
      intent,
      items: matched.filter((item) => item.intent === intent).sort(sortFn),
    }))
    .filter((group) => group.items.length > 0);
}

export function getListing(slug: string) {
  return listings.find((listing) => listing.slug === slug) ?? null;
}

export function getAgent(id: string) {
  return agents.find((agent) => agent.id === id) ?? agents[0];
}

export function getArticle(slug: string) {
  return articles.find((article) => article.slug === slug) ?? null;
}

export function getSuburb(slug: string) {
  return suburbs.find((suburb) => suburb.slug === slug) ?? null;
}

export function similarListings(listing: Listing) {
  return listings
    .filter(
      (item) =>
        item.slug !== listing.slug &&
        (item.suburb === listing.suburb || item.intent === listing.intent),
    )
    .slice(0, 3);
}

export const homeTypes: HomeType[] = [
  'Apartment',
  'House',
  'Townhouse',
  'Penthouse',
  'Warehouse',
];

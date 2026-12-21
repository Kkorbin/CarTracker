/* Scoring rules derived from CRITERIA.md. Edit here to retune what "good" means. */

const CRITERIA = {
  currentYear: 2026,
  milesPerYear: 11000,

  // Retargeted 2026-12-20 for the EV search: as cheap as possible, NOTHING over
  // $25,000 sticker. Price is scored on a slope (cheaper always scores higher), not
  // in bands. budgetLow = full marks; ceiling = hard limit (dealbreaker above it).
  price: { budgetLow: 12000, target: 18000, stretch: 22000, ceiling: 25000 },
  // 25k-50k miles is the sweet spot; 60k is a hard limit (dealbreaker above it).
  miles: { idealLow: 25000, idealHigh: 50000, hardHigh: 60000 },
  year:  { preferredLow: 2021, preferredHigh: 2024 },

  // Minimum acceptable trim per model. Empty for the EV search: any trim is fine.
  // Matched case-insensitively as substrings, e.g. 'ioniq 5': ['sel', 'limited'].
  trimFloor: {},

  // EPA-rated range in miles (listing field `range`). Below `floor` is a real
  // limitation for Phoenix summer driving with the A/C on.
  range: { great: 250, good: 220, ok: 200, floor: 150 },

  // Reweighted 2026-09-19. The old table treated Apple CarPlay as essential and capped
  // any car without it at 75 — which buried 2018 cars that have the entire driver-assist
  // suite and lack only the head unit. CarPlay is the ONE item here that can be added
  // later: Mazda sells an official factory retrofit for the 2016-2018 CX-5 at roughly
  // $400-500 installed. Radar cruise, AEB and blind-spot cannot be retrofitted at any
  // sane price, so those now carry the weight instead.
  safety: [
    { id: 'carplay', label: 'Apple CarPlay', weight: 4,
      retrofit: { cost: 450, note: 'Aftermarket head units with CarPlay are ~$400-500 installed on most cars. Not possible on a Tesla.' } },
    { id: 'acc',  label: 'Adaptive cruise control',     weight: 7 },
    { id: 'bsm',  label: 'Blind-spot monitoring',       weight: 6 },
    { id: 'aeb',  label: 'Automatic emergency braking', weight: 6 },
    { id: 'rcta', label: 'Rear cross-traffic alert',    weight: 4 },
    { id: 'lane', label: 'Lane departure / keep assist', weight: 3 },
  ],

  comfort: [
    { id: 'heatedseats',  label: 'Heated seats' },
    { id: 'liftgate',     label: 'Power liftgate' },
    { id: 'moonroof',     label: 'Moonroof' },
    { id: 'leather',      label: 'Leather / leatherette' },
    { id: 'powerseats',   label: 'Power seats' },
    { id: 'memoryseats',  label: 'Memory seats' },
    { id: 'remotestart',  label: 'Remote start' },
  ],

  // EV weights 2026-12-20: price leads ("as low as possible"), range added, trim dropped.
  weights: { safety: 20, price: 30, miles: 20, title: 15, range: 10, year: 5 },

  // Hard ceilings applied when a dealbreaker is present, so no amount of
  // equipment or low mileage can float a car you said you'd avoid.
  caps: {
    brandedTitle:     35,  // salvage / rebuilt / flood / other branded
    majorDamage:      45,  // major or structural damage
    overBudget:       40,  // sticker above the $25,000 hard limit
    overMiles:        40,  // over the 60,000-mile hard limit
    // The old missingEssential cap (75, for Apple CarPlay) is gone. A cap is for
    // things that cannot be undone — a branded title, structural damage. A missing
    // head unit is a $450 afternoon at a dealer, and capping for it was hiding
    // otherwise excellent 2018 cars.
  },

  // Arizona purchase costs.
  fees: {
    // TPT ("sales tax") = state + county + CITY, and the city portion is levied at
    // the DEALER's city, not the buyer's. City rates are retail (business code 017)
    // from the ADOR Transaction Privilege Tax rate table effective 2026-01-01.
    //
    // Some cities tax the portion of a single item above a threshold at a lower rate,
    // which is exactly a car purchase. Phoenix does: 2.8% up to $14,338 and 2.0% on
    // the rest. The previous table had Phoenix at a flat 2.3% city rate, which was
    // stale; the real effective rate on a car is about 8.8-8.9%, not 8.6%.
    //
    // Mesa checks against a real dealer proposal: 5.6 + 0.7 + 2.0 = 8.3%, exactly
    // what Courtesy Kia charged on $23,600.
    tpt: {
      state: 0.056,
      county: { maricopa: 0.007, pima: 0.005 },
      city: {
        phoenix:    { county: 'maricopa', rate: 0.028, singleOver: 14338, singleRate: 0.020 },
        avondale:   { county: 'maricopa', rate: 0.025 },
        tolleson:   { county: 'maricopa', rate: 0.025, singleOver: 5000, singleRate: 0.020 },
        mesa:       { county: 'maricopa', rate: 0.020 },
        gilbert:    { county: 'maricopa', rate: 0.020 },
        peoria:     { county: 'maricopa', rate: 0.018 },
        scottsdale: { county: 'maricopa', rate: 0.017 },
        chandler:   { county: 'maricopa', rate: 0.015 },
        tucson:     { county: 'pima',     rate: 0.026 },
      },
      // Unknown dealer city: Phoenix, the highest effective rate listed, so the error
      // runs toward over-estimating rather than a pleasant surprise that is not real.
      fallbackCity: 'phoenix',
      // A delivered car (Carvana) is taxed where it is delivered, not where it ships
      // from, so the buyer's own city applies.
      deliveredCity: 'mesa',
    },

    // Arizona does not cap dealer doc fees. Used where a listing doesn't state one.
    defaultDocFee: 599,

    // Title $4 + registration $8 + plate $5 + air quality $1.50 + AQ compliance $0.25.
    // One-year registration. The old $32 "public safety fee" was repealed and is not
    // included. A two-year registration pays these once but VLT for both years.
    titleRegPlate: 18.75,

    // Vehicle License Tax, collected at registration. Assessed on 60% of the
    // ORIGINAL MSRP, reduced 16.25% for each year since new, taxed at $2.89 per
    // $100 of that value. What you actually pay for the car is irrelevant to it,
    // which is why a cheap late-model car still carries a high VLT.
    vlt: { assessedShare: 0.60, annualDecline: 0.1625, ratePer100: 2.89 },
  },

  // Financing defaults. These are starting points for the estimate, not a quote —
  // your own pre-approval rate is the number that matters, so it's editable.
  finance: { downPayment: 3000, apr: 8.5, termMonths: 60 },

  // Applies to every car, on top of whatever that specific listing needs checked.
  // Written as things to DO, in the order you'd do them.
  standardChecks: [
    'Run the VIN check on the card for UNREPAIRED recalls on this specific car, and have the dealer complete any that come back (free at a franchise dealer)',
    'Get an independent pre-purchase inspection — not the selling dealer\'s',
    'Test drive on the freeway, not just around the block',
    'Check tire tread and date codes — four tires is ~$800',
    'Confirm the out-the-door number in writing before agreeing to anything',
    'Ask what add-ons are pre-installed and whether they can be removed',
    'EV: get a battery health (state-of-health) report. A dealer scan or a third-party report like Recurrent is fine',
    'EV: confirm how much battery warranty is left (most are 8 yr / 100k mi from the original sale) and that it transfers to you',
    'EV: check the charge port, charging cable (mobile charger included?) and do a DC fast-charge session if you can',
    'EV: no federal used-EV tax credit for purchases after Sept 30, 2025. Do not let a seller price one in',
    'EV: Arizona\'s reduced alt-fuel registration tax ends at sale. Budget the normal VLT',
  ],
};

/* ---------- helpers ---------- */

function expectedMiles(year) {
  const age = Math.max(0, CRITERIA.currentYear - year);
  return age * CRITERIA.milesPerYear;
}

// Ratio of actual to age-expected mileage, bucketed the way CRITERIA.md describes.
function mileageBand(miles, year) {
  const expected = expectedMiles(year);
  if (expected <= 0) return { band: 'excellent', ratio: 0 };
  const ratio = miles / expected;
  if (ratio <= 0.60) return { band: 'excellent', ratio };
  if (ratio <= 0.90) return { band: 'good', ratio };
  if (ratio <= 1.10) return { band: 'normal', ratio };
  if (ratio <= 1.35) return { band: 'upper end', ratio };
  if (ratio <= 1.70) return { band: 'high', ratio };
  return { band: 'very high', ratio };
}

function trimMeetsFloor(model, trim) {
  const key = String(model || '').toLowerCase().replace(/\s+/g, '');
  const floors = CRITERIA.trimFloor[key] || CRITERIA.trimFloor[String(model || '').toLowerCase()];
  if (!floors) return null;            // unknown model — don't judge
  if (!trim) return false;
  const t = String(trim).toLowerCase();
  return floors.some(f => t.includes(f));
}

/* ---------- Arizona cost of purchase ---------- */

// Tax on a given price at a given dealer location. Returns the tax, the effective
// rate it works out to, and whether the city was actually in the table.
function tptFor(location, price) {
  const T = CRITERIA.fees.tpt;
  let key = String(location || '').split(',')[0].trim().toLowerCase();
  if (key.startsWith('deliver')) key = T.deliveredCity;
  const known = Object.prototype.hasOwnProperty.call(T.city, key);
  const c = T.city[known ? key : T.fallbackCity];
  const p = Number(price) || 0;
  const base = p * (T.state + (T.county[c.county] || 0));
  const city = (c.singleOver && p > c.singleOver)
    ? c.singleOver * c.rate + (p - c.singleOver) * c.singleRate
    : p * c.rate;
  const tax = base + city;
  return { tax, rate: p ? tax / p : 0, known };
}

function estimateVlt(msrp, year) {
  const base = Number(msrp);
  if (!base) return null;
  const { assessedShare, annualDecline, ratePer100 } = CRITERIA.fees.vlt;
  const age = Math.max(0, CRITERIA.currentYear - Number(year));
  const assessed = base * assessedShare * Math.pow(1 - annualDecline, age);
  return (assessed / 100) * ratePer100;
}

// Everything you actually hand over to drive away, not just the advertised price.
/* ---------- cost to own ----------
   The stated plan is to keep this car until it is worn out, which makes the sticker
   the wrong number to optimise. At Phoenix fuel prices the gap between a 25 mpg RAV4
   and a 29 mpg CR-V is a few thousand dollars over the ownership horizon, which is
   larger than most of the price differences on the board. This puts that on the card.

   Everything here is an assumption, stated out loud rather than buried, so a figure
   you disagree with can be argued with instead of quietly trusted. */

const OWN = {
  horizonMiles: 150000,   // ~13.5 years at 11k/yr, i.e. "until it dies"

  // AAA Phoenix-Mesa average for regular unleaded, 16 Sep 2026.
  gasPerGallon: 4.66,
  // APS ~12.8c, SRP ~11.9c per kWh; a Phoenix-metro midpoint.
  kwhPrice: 0.125,

  // Maintenance and repair per mile, from RepairPal's published average annual cost
  // by brand over 12,000 miles/yr. These are averages across a brand's whole range,
  // not a promise about one car, and they exclude tyres and collision work.
  maintPerMile: {
    Toyota: 441 / 12000,
    Honda:  428 / 12000,
    Mazda:  462 / 12000,
    Subaru: 617 / 12000,
    Nissan: 500 / 12000,
  },
  maintPerMileDefault: 500 / 12000,
  // No oil changes, far less brake wear from regenerative braking. Applied to EVs.
  evMaintDiscount: 0.4,
};

let MPG = null;   // loaded from data/mpg.json, EPA figures keyed year|make|model|drive

function setMpgTable(t) { MPG = t || null; }

function mpgFor(v) {
  if (!MPG) return null;
  return MPG[`${v.year}|${v.make}|${v.model}|${v.drive || 'fwd'}`] || null;
}

// Fuel or electricity plus maintenance over the horizon. Deliberately EXCLUDES the
// purchase price, insurance and tyres: purchase price is already the headline number,
// and insurance cannot be estimated honestly without the driver's own details.
function costToOwn(v, horizon) {
  const e = mpgFor(v);
  if (!e || !e.comb) return null;
  const miles = horizon || OWN.horizonMiles;

  let energy, energyNote;
  if (e.isElectric) {
    // combE is kWh per 100 miles. Fall back to converting MPGe if it is missing.
    const kwhPer100 = e.kwh100 || (3370.5 / e.comb);
    energy = (miles / 100) * kwhPer100 * OWN.kwhPrice;
    energyNote = `${kwhPer100.toFixed(0)} kWh/100mi at ${(OWN.kwhPrice * 100).toFixed(1)}c`;
  } else {
    energy = (miles / e.comb) * OWN.gasPerGallon;
    energyNote = `${e.comb} mpg at $${OWN.gasPerGallon.toFixed(2)}/gal`;
  }

  let perMile = OWN.maintPerMile[v.make] ?? OWN.maintPerMileDefault;
  if (e.isElectric) perMile *= OWN.evMaintDiscount;
  const maint = miles * perMile;

  return {
    miles, energy, maint, total: energy + maint,
    perMile: (energy + maint) / miles,
    comb: e.comb, isElectric: !!e.isElectric, energyNote,
    years: miles / (CRITERIA.milesPerYear || 11000),
  };
}

// How long this listing has sat. The single most useful negotiating fact found so far:
// a car listed last week at a sharp price means move now, a car at 90+ days means the
// dealer is carrying it and knows it.
function daysOnLot(v) {
  if (!v.listedDate) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.listedDate.trim());
  if (!m) return null;
  const then = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((now - then) / 86400000);
}

function lotPressure(days) {
  if (days == null) return null;
  if (days >= 90)  return { rank: 'high',   label: 'Sitting',      hint: 'Long past the point where a dealer wants it gone. Open well under asking.' };
  if (days >= 45)  return { rank: 'medium', label: 'Slow',         hint: 'Has not moved in a while. There is room to negotiate.' };
  if (days >= 14)  return { rank: 'normal', label: 'Normal',       hint: 'Ordinary time on market.' };
  return             { rank: 'fresh',  label: 'Just listed', hint: 'New to the market. Little pressure on the dealer yet, but priced sharp it will go fast.' };
}

// Arizona does not tax a casual sale between private parties: no transaction
// privilege tax, no use tax at registration, and no doc fee because there is no
// dealer to charge one. On an $18,000 car that is roughly $1,550 of tax plus $600
// of doc fee — about 12% — so treating a private listing like a dealer listing
// overstates its real cost by around two thousand dollars.
// The trade is that A.R.S. 44-1267's 15-day/500-mile implied warranty covers DEALER
// sales only. Private party is as-is, and that saving is partly the risk the dealer
// was charging to carry.
function isPrivateSale(v) {
  return (v.sellerType || 'dealer') === 'private';
}

function outTheDoor(v) {
  const price = Number(v.price) || 0;
  const priv = isPrivateSale(v);
  const t = priv ? { tax: 0, rate: 0, known: true } : tptFor(v.location, price);
  const rate = t.rate;
  const tax = t.tax;
  const docKnown = v.docFee != null && v.docFee !== '';
  const doc = priv ? 0 : (docKnown ? Number(v.docFee) : CRITERIA.fees.defaultDocFee);
  const reg = CRITERIA.fees.titleRegPlate;
  const vlt = estimateVlt(v.msrp, v.year);
  // Online sellers ship. A cheap car 1,300 miles away is not a cheap car.
  const shipping = Number(v.shipping) || 0;

  return {
    price, rate, tax, doc, reg, vlt, shipping, private: priv,
    total: price + tax + doc + reg + (vlt || 0) + shipping,
    docIsEstimate: !docKnown && !priv,
    vltIsEstimate: Boolean(v.msrpEstimated),
    cityKnown: t.known,
  };
}

// Standard amortised loan payment. Handles 0% without dividing by zero.
function monthlyPayment(principal, apr, months) {
  const p = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Number(months) || 1);
  const r = (Number(apr) || 0) / 100 / 12;
  if (p === 0) return 0;
  if (r === 0) return p / n;
  const f = Math.pow(1 + r, n);
  return p * r * f / (f - 1);
}

/* ---------- recalls (NHTSA, free, no key) ---------- */

const _recallCache = new Map();

async function fetchRecalls(v) {
  const key = `${v.year}|${v.make}|${v.model}`.toLowerCase();
  if (_recallCache.has(key)) return _recallCache.get(key);

  const url = 'https://api.nhtsa.gov/recalls/recallsByVehicle'
    + `?make=${encodeURIComponent(v.make)}`
    + `&model=${encodeURIComponent(v.model)}`
    + `&modelYear=${encodeURIComponent(v.year)}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  const list = (data.results || []).map(r => ({
    campaign: r.NHTSACampaignNumber,
    component: r.Component,
    summary: r.Summary,
    consequence: r.Consequence,
    remedy: r.Remedy,
    // NHTSA flags the severe ones explicitly.
    parkIt: Boolean(r.parkIt),
    parkOutside: Boolean(r.parkOutSide),
  }));
  _recallCache.set(key, list);
  return list;
}

/* ---------- what a comparable car actually sells for ---------- */

// KBB's own widget will not hand over a number to automation, so this derives a
// range from the local listings we collected instead. Same make and model, similar
// mileage and year — and it names how many cars are behind the number so you can
// judge it, which a single KBB figure never tells you.
function comparableRange(v, points) {
  const lc = s => String(s || '').toLowerCase();  // Carvana writes ARIYA, cars.com Ariya
  if (!Array.isArray(points) || !points.length) return null;

  const pick = (milesWindow, yearWindow) => points.filter(p =>
    lc(p.make) === lc(v.make) && lc(p.model) === lc(v.model) &&
    Math.abs(p.miles - v.miles) <= milesWindow &&
    Math.abs(p.year - v.year) <= yearWindow
  );

  let set = pick(15000, 2);
  let widened = false;
  if (set.length < 3) { set = pick(25000, 3); widened = true; }
  if (set.length < 3) return null;

  const prices = set.map(p => p.price).sort((a, b) => a - b);
  const mid = Math.floor(prices.length / 2);
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;

  return {
    low: prices[0],
    high: prices[prices.length - 1],
    median,
    n: prices.length,
    widened,
    delta: v.price - median,
  };
}

// NHTSA's public API is year/make/model only — there is no VIN endpoint, and their
// VIN tool is reCAPTCHA-protected, so per-car status has to be a link you click.
// Manufacturers run their own VIN lookups, which are usually the faster route.
const MFR_RECALL_LOOKUP = {
  honda:  'https://owners.honda.com/recalls-campaigns',
  toyota: 'https://www.toyota.com/recall/',
  mazda:  'https://www.mazdausa.com/owners/recalls',
  subaru: 'https://www.subaru.com/vehicle-recalls.html',
};

function mfrRecallUrl(make) {
  return MFR_RECALL_LOOKUP[String(make || '').toLowerCase()] || null;
}

/* ---------- brand longevity ---------- */

// Share of each brand's vehicles that reach 250,000 miles (iSeeCars, 395M vehicles
// analysed, 2026). Overall average is 5.4%. This is the single most relevant
// published statistic for a keep-until-it-dies plan — far more so than 3-year
// dependability studies, which are dominated by infotainment complaints.
// Gas-engine 250k-mile data (iSeeCars) does not apply to EVs; emptied 2026-12-20.
const BRAND_250K = {};
const BRAND_250K_AVG = 5.4;

/* ---------- powertrain longevity ---------- */

// The plan is to keep the car until it dies, so what matters is how far the
// powertrain goes, not what the badge resells for. Each entry is the known
// life-limiting component for that model, with the repair that ends the car.
// Advisory only — deliberately not folded into the 0-100 score, because these are
// properties of the engine family rather than of this particular car's history.
const LONGEVITY = [
  // EV edition, 2026-12-20. On an EV the battery is the life-limiting part, and
  // Phoenix heat is the main thing that wears it. Cooling design matters most.
  {
    match: v => v.make === 'Nissan' && /leaf/i.test(v.model || ''),
    rank: 'caution',
    text: 'The Leaf battery is air-cooled, with no active thermal management. Phoenix ' +
          'summers degrade it noticeably faster than liquid-cooled packs. Check the ' +
          'battery-health bars or a state-of-health report before anything else.',
  },
  {
    match: v => v.make === 'Chevrolet' && /bolt/i.test(v.model || ''),
    rank: 'ok',
    text: 'Liquid-cooled. Every 2017-2022 Bolt was recalled for battery fire risk and most ' +
          'got new modules or a new pack, with a fresh 8yr/100k battery warranty from the ' +
          'replacement date. Confirm by VIN that the recall work was done.',
  },
  {
    match: v => /ioniq|ev6|gv60/i.test(v.model || ''),
    rank: 'ok',
    text: 'Liquid-cooled E-GMP battery that handles heat well. Check by VIN that the ICCU ' +
          '(charging control unit) recall was done; a failed ICCU stops 12V charging.',
  },
  {
    match: v => v.make === 'Tesla',
    rank: 'strong',
    text: 'Liquid-cooled pack with a good real-world degradation record. Battery warranty ' +
          'is 8 years and 100k-120k miles depending on model.',
  },
  {
    match: v => true,
    rank: 'ok',
    text: 'The battery is the life-limiting part. Ask whether it is liquid-cooled (best for ' +
          'Phoenix heat) and get a state-of-health report.',
  },
];

function longevityFor(v) {
  return LONGEVITY.find(l => l.match(v)) || null;
}

// How much of the original sticker the car still commands, and how fast it shed the
// rest. With a keep-until-it-dies plan this is context for why a price is what it is,
// not a decision factor — you never realise resale you do not collect.
function depreciation(v) {
  const msrp = Number(v.msrp);
  if (!msrp) return null;
  const age = Math.max(0, CRITERIA.currentYear - Number(v.year));
  const retained = Number(v.price) / msrp;
  const lost = 1 - retained;
  return {
    msrp,
    retainedPct: retained * 100,
    lostPct: lost * 100,
    age,
    lostPerYear: age > 0 ? (lost * 100) / age : null,
    milesPerYear: age > 0 ? Math.round(Number(v.miles) / age) : Number(v.miles),
  };
}

function kbbUrl(v) {
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `https://www.kbb.com/${slug(v.make)}/${slug(v.model)}/${v.year}/`;
}

/* ---------- Arizona registration quirks ---------- */

// Area A (Phoenix metro) exempts the five newest model years. Everything older
// tests every two years before it can be registered.
function needsEmissionsTest(year) {
  return (CRITERIA.currentYear - Number(year)) >= 5;
}

/* ---------- scoring ---------- */

function scoreListing(v) {
  const parts = [];
  const flags = [];
  // Dealbreakers can't be expressed as weights — losing all 15 title points still
  // leaves 85, which would let a rebuilt-title wreck outrank a clean car. Anything
  // pushed here caps the final score outright.
  const caps = [];
  const W = CRITERIA.weights;

  // --- Safety (20) ---
  let safetyPts = 0;
  const safetyMax = CRITERIA.safety.reduce((s, f) => s + f.weight, 0);
  for (const f of CRITERIA.safety) {
    if (v.features && v.features[f.id]) safetyPts += f.weight;
    else if (f.retrofit) {
      // Missing but fixable — say what it costs rather than treating it as a defect.
      flags.push({ level: 'warn',
                   text: `No ${f.label} — retrofittable, ~$${f.retrofit.cost}` });
    } else {
      // Missing and NOT fixable at any reasonable price. This is the real loss.
      flags.push({ level: 'bad', text: `No ${f.label} (cannot be retrofitted)` });
    }
  }
  const safety = (safetyPts / safetyMax) * W.safety;
  parts.push({ label: 'Safety', got: safety, max: W.safety });

  // --- Price (30) --- cheaper always scores higher; over the ceiling is a dealbreaker
  const p = Number(v.price) || 0;
  const P = CRITERIA.price;
  let priceScore;
  if (p <= P.budgetLow) priceScore = 1;
  else if (p <= P.ceiling) priceScore = 1 - 0.65 * (p - P.budgetLow) / (P.ceiling - P.budgetLow);
  else priceScore = 0;
  if (p > P.ceiling) {
    flags.push({ level: 'bad', text: `$${p.toLocaleString()} is over the $${P.ceiling.toLocaleString()} limit` });
    caps.push(CRITERIA.caps.overBudget);
  } else if (p > P.stretch) flags.push({ level: 'warn', text: `$${p.toLocaleString()} is near the top of the budget` });
  const price = priceScore * W.price;
  parts.push({ label: 'Price', got: price, max: W.price });

  // --- Mileage (20) --- 25k-50k sweet spot; over 60k is a dealbreaker
  const m = Number(v.miles) || 0;
  const { band, ratio } = mileageBand(m, Number(v.year));
  const M = CRITERIA.miles;
  const inSweetSpot = m >= M.idealLow && m <= M.idealHigh;
  let mileScore;
  if (m < M.idealLow)        mileScore = 1;
  else if (m <= M.idealHigh) mileScore = 0.95;
  else if (m <= M.hardHigh)  mileScore = 0.6;
  else                       mileScore = 0.1;
  if (m > M.hardHigh) {
    flags.push({ level: 'bad', text: `${m.toLocaleString()} miles is over the ${M.hardHigh.toLocaleString()} limit` });
    caps.push(CRITERIA.caps.overMiles);
  }
  const miles = mileScore * W.miles;
  const mileLabel = inSweetSpot ? 'sweet spot' : m < M.idealLow ? 'low' : m <= M.hardHigh ? 'a bit high' : 'over limit';
  parts.push({ label: `Mileage (${mileLabel})`, got: miles, max: W.miles });

  // --- Title & history (15) ---
  let titleScore = { clean: 1, unknown: 0.5, salvage: 0, rebuilt: 0, flood: 0, 'other-branded': 0.1 }[v.title] ?? 0.5;
  const branded = ['salvage', 'rebuilt', 'flood', 'other-branded'].includes(v.title);
  if (branded) {
    flags.push({ level: 'bad', text: `${v.title} title` });
    caps.push(CRITERIA.caps.brandedTitle);
  }
  if (v.title === 'unknown') flags.push({ level: 'warn', text: 'Title status not stated' });
  const accPenalty = { none: 0, unknown: 0.2, minor: 0.3, major: 0.8 }[v.accidents] ?? 0.2;
  if (v.accidents === 'major') {
    flags.push({ level: 'bad', text: 'Major / structural damage' });
    caps.push(CRITERIA.caps.majorDamage);
  }
  titleScore = Math.max(0, titleScore - accPenalty);
  const title = titleScore * W.title;
  parts.push({ label: 'Title & history', got: title, max: W.title });

  // --- Range (10) --- EPA range in miles from the listing's `range` field
  const R = CRITERIA.range;
  const rng = Number(v.range) || 0;
  let rangeScore;
  if (!rng) { rangeScore = 0.5; flags.push({ level: 'warn', text: 'EPA range not recorded' }); }
  else if (rng >= R.great) rangeScore = 1;
  else if (rng >= R.good)  rangeScore = 0.8;
  else if (rng >= R.ok)    rangeScore = 0.6;
  else if (rng >= R.floor) rangeScore = 0.35;
  else { rangeScore = 0.1; flags.push({ level: 'warn', text: `Only ${rng} mi of range` }); }
  const meets = trimMeetsFloor(v.model, v.trim);
  if (meets === false) flags.push({ level: 'warn', text: `${v.trim || 'Trim'} is below your floor for ${v.model}` });
  const rangePts = rangeScore * W.range;
  parts.push({ label: rng ? `Range (${rng} mi)` : 'Range', got: rangePts, max: W.range });

  // --- Year (5) ---
  const y = Number(v.year) || 0;
  let yearScore;
  if (y >= CRITERIA.year.preferredLow && y <= CRITERIA.year.preferredHigh) yearScore = 1;
  else if (y > CRITERIA.year.preferredHigh) yearScore = 1;
  else if (y === CRITERIA.year.preferredLow - 1) yearScore = 0.6;
  else yearScore = 0.25;
  const year = yearScore * W.year;
  parts.push({ label: 'Year', got: year, max: W.year });

  // --- Bonuses (up to +5, uncapped total stays <= 100) ---
  let bonus = 0;
  if (v.drive === 'awd') bonus += 2;
  const comfortCount = CRITERIA.comfort.filter(c => v.features && v.features[c.id]).length;
  bonus += Math.min(3, comfortCount * 0.5);

  const base = safety + price + miles + title + rangePts + year;
  let total = Math.max(0, Math.min(100, Math.round(base + bonus)));

  // A single dealbreaker holds the whole score down, no matter how good the rest is.
  const cap = caps.length ? Math.min(...caps) : 100;
  if (total > cap) {
    total = cap;
    flags.push({ level: 'bad', text: `Score capped at ${cap} — dealbreaker present` });
  }

  // Value sanity check: unusually cheap for the spec is worth investigating.
  if (p > 0 && p < 9000 && y >= 2021) {
    flags.push({ level: 'warn', text: 'Suspiciously cheap — check for salvage, rental, or hidden fees' });
  }

  return { total, parts, flags, band, ratio, expected: expectedMiles(y) };
}

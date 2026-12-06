// Our mortgage company's cover pool, and how much of it the rules count.
//
// Every loan is the same size, and a pool is described by the spread of its
// loan-to-value ratios (LTV: what is owed over what the home is worth today),
// as a few bands with the loans spread evenly inside each band. That makes the
// eligible value an exact integral rather than a sum over sampled loans, and
// verify/check-numbers.mjs checks it against 100,000 loans counted one by one.

// CRR Art. 129(1c), as amended by Regulation (EU) 2019/2160 and in force in
// Norway since 8 July 2022: a home loan counts toward the cover up to 80% of the
// home's value, loan by loan, for the whole life of the loan.
export const LIMIT = 0.8;
// The Norwegian limit before 8 July 2022.
export const OLD_LIMIT = 0.75;
// Finansforetaksforskriften § 11-7: the cover must exceed the bonds' nominal
// value by at least 5%.
export const OC_MIN = 0.05;
// Our issuer's own promise to its bond buyers: cover of 120% of the bonds.
export const CUSHION = 0.2;

export const LOAN_M = 2.4; // million kroner per loan
export const N_POOL = 1000; // loans in the pool
export const N_BANK = 1250; // loans the bank holds in all, pool included
export const POOL_BN = (N_POOL * LOAN_M) / 1000; // 2.4 billion
export const BANK_BN = (N_BANK * LOAN_M) / 1000; // 3.0 billion
export const BONDS_BN = POOL_BN / (1 + CUSHION); // 2.0 billion

// The spread-out pool, in bands of LTV with each band's share of the loans.
const SPREAD = [
  { a: 0.1, b: 0.4, w: 0.2 },
  { a: 0.4, b: 0.5, w: 0.15 },
  { a: 0.5, b: 0.6, w: 0.18 },
  { a: 0.6, b: 0.7, w: 0.22 },
  { a: 0.7, b: 0.8, w: 0.25 },
];
export const meanLTV = (pool) => pool.reduce((s, g) => s + (g.w * (g.a + g.b)) / 2, 0);
const M = meanLTV(SPREAD);
// A pool with the same average, every loan within four points of it.
const BUNCHED = [{ a: M - 0.04, b: M + 0.04, w: 1 }];
export const POOLS = { spread: SPREAD, bunched: BUNCHED };

// The share of one loan that counts after prices fall by d.
export const loanShare = (ltv, d, limit = LIMIT) => Math.min(1, (limit * (1 - d)) / ltv);
// A loan's LTV once prices have fallen by d.
export const ltvAfter = (ltv, d) => ltv / (1 - d);

// The share of a pool's lending that counts after a fall of d. Within a band
// [a, b], a loan counts in full if its LTV today is at most c = limit(1 - d),
// and in part, c / LTV, above that; the integral of c / x is c ln(b / lo).
export function eligibleShare(pool, d, limit = LIMIT) {
  const c = limit * (1 - d);
  let s = 0;
  for (const g of pool) {
    if (g.b <= c) { s += g.w; continue; }
    const lo = Math.max(g.a, c);
    s += g.w * ((lo - g.a) / (g.b - g.a) + (c * Math.log(g.b / lo)) / (g.b - g.a));
  }
  return s;
}
export const lostShare = (pool, d, limit = LIMIT) => 1 - eligibleShare(pool, d, limit) / eligibleShare(pool, 0, limit);

// The share of a pool's loans pushed past the limit by a fall of d.
export function overShare(pool, d, limit = LIMIT) {
  const c = limit * (1 - d);
  return pool.reduce((s, g) => s + g.w * Math.min(1, Math.max(0, (g.b - Math.max(g.a, c)) / (g.b - g.a))), 0);
}

// The first fall that takes any cover: when the pool's highest LTV reaches the limit.
export const firstLoss = (pool, limit = LIMIT) => Math.max(0, 1 - Math.max(...pool.map((g) => g.b)) / limit);
// The fall the average loan could take before reaching the limit: the received sum.
export const naiveRoom = (pool, limit = LIMIT) => 1 - meanLTV(pool) / limit;

// The LTV of the loan at quantile u of a pool, for drawing the loans one by one.
export function ltvAt(pool, u) {
  let acc = 0;
  for (const g of pool) {
    if (u <= acc + g.w) return g.a + ((u - acc) / g.w) * (g.b - g.a);
    acc += g.w;
  }
  return pool[pool.length - 1].b;
}

// Cover as a multiple of the bonds, when the bonds were sized at 120% cover.
export const coverRatio = (pool, d, limit = LIMIT) => ((1 + CUSHION) * eligibleShare(pool, d, limit)) / eligibleShare(pool, 0, limit);
// What the cover would be if it fell in step with prices.
export const proportionalRatio = (d) => (1 + CUSHION) * (1 - d);

export function bisect(f, lo, hi) {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if (flo * fm <= 0) hi = mid;
    else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}
// The fall at which cover reaches the legal 105%.
export const breachFall = (pool) => bisect((d) => coverRatio(pool, d) - (1 + OC_MIN), 0, 0.95);
// The same if cover fell in step with prices.
export const proportionalBreach = 1 - (1 + OC_MIN) / (1 + CUSHION);
// The fall at which the two pools have lost the same share of their cover.
export const poolsCross = () => bisect((d) => eligibleShare(SPREAD, d) - eligibleShare(BUNCHED, d), 0.3, 0.8);

// What the bank does next. It tops the pool up with more loans like the ones
// already in it, enough to keep its promised 120% ("keep") or only the legal
// 105% ("legal"). It never takes loans out. Returns billions of kroner.
export function pledged(d, policy = "keep", pool = SPREAD) {
  const target = policy === "keep" ? 1 + CUSHION : 1 + OC_MIN;
  return Math.max(POOL_BN, (target * BONDS_BN) / eligibleShare(pool, d));
}
export const perKrone = (d, policy = "keep") => pledged(d, policy) / BONDS_BN;
export const pledgedShare = (d, policy = "keep") => Math.min(1, pledged(d, policy) / BANK_BN);
export const freeLeft = (d, policy = "keep") => Math.max(0, BANK_BN - pledged(d, policy));
// The fall at which the bank has nothing left to add.
export const runOut = (policy = "keep") => bisect((d) => pledged(d, policy) - BANK_BN, 0, 0.95);
// The fall at which the bank first has to add anything.
export const firstTopUp = (policy = "keep") => (policy === "keep" ? 0 : breachFall(SPREAD));

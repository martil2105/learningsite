/*
  Stiglitz and Weiss's adverse-selection model (1981, section I), in a
  two-outcome version, and their incentive example (section II).

  Every borrower wants a loan of 1 for a project that costs 1. A project
  succeeds with chance p and then pays RBAR / p; if it fails it pays nothing.
  So every project returns RBAR on average, and a lower p is a riskier project
  with the same mean (a mean-preserving spread). Each borrower pledges
  collateral C, which the bank keeps if the project fails. Everybody is
  risk-neutral.
*/
export const RBAR = 1.1; // every project returns 10% on average
export const C = 0.5;    // collateral, half the loan

// A borrower with chance p, at loan rate r: her expected profit, and what the
// bank expects back per krone lent, minus the krone.
export const profit = (p, r, c = C, rbar = RBAR) => rbar - c - p * (1 + r - c);
export const bankReturn = (p, r, c = C) => c + p * (1 + r - c) - 1;
// She applies if her expected profit is at least zero, that is if p is at most
// the cutoff. The cutoff falls as the rate rises: the safest leave first.
export const cutoff = (r, c = C, rbar = RBAR) => (rbar - c) / (1 + r - c);

// Two populations of borrowers, each a mix of uniform bands of p.
export const POPS = {
  two: [
    { a: 0.96, b: 1.0, w: 0.6 },  // the safe group
    { a: 0.82, b: 0.86, w: 0.4 }, // the risky group
  ],
  one: [{ a: 0.82, b: 1.0, w: 1.0 }],
};
// The share of borrowers with chance at most x, and the sum of their chances.
export function below(pop, x) {
  let mass = 0, sum = 0;
  for (const g of pop) {
    const hi = Math.min(Math.max(x, g.a), g.b);
    mass += (g.w * (hi - g.a)) / (g.b - g.a);
    sum += (g.w * (hi - g.a) * (hi + g.a)) / (2 * (g.b - g.a)); // factored, so it stays accurate as hi nears a
  }
  return { mass, sum };
}
// Who applies at rate r, and what the bank expects to earn per krone lent.
export function pool(pop, r, c = C, rbar = RBAR) {
  const x = cutoff(r, c, rbar);
  const { mass, sum } = below(pop, x);
  const meanP = mass > 0 ? sum / mass : NaN;
  return { r, cutoff: x, share: mass, meanP, ret: mass > 0 ? c + meanP * (1 + r - c) - 1 : NaN };
}
// The highest rate at which anyone still applies.
export const rmax = (pop, c = C, rbar = RBAR) => (rbar - c) / Math.min(...pop.map((g) => g.a)) - 1 + c;

// The funds we can lend, as a share of all borrowers, given the return we can pay
// depositors: nothing at 2%, everyone at 8%.
export const funds = (ret) => Math.min(1, Math.max(0, (ret - 0.02) / 0.06));

// Solve f(r) = 0 on [lo, hi] by bisection, f changing sign once.
export function bisect(f, lo, hi) {
  let flo = f(lo);
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2, fm = f(m); if ((fm > 0) === (flo > 0)) { lo = m; flo = fm; } else hi = m; }
  return (lo + hi) / 2;
}
// The rate above the dip that earns as much as the rate r0 does.
export function twin(pop, r0) {
  const v = pool(pop, r0).ret, top = rmax(pop);
  // the bottom of the dip, then the climb
  let low = r0, lowV = v;
  for (let r = r0; r < top; r += 0.0001) { const q = pool(pop, r).ret; if (q < lowV) { lowV = q; low = r; } }
  return bisect((r) => pool(pop, r).ret - v, low, top - 1e-12);
}
// The rate at which the applicants and the funds are equal, between lo and hi.
export const clearing = (pop, lo, hi) => bisect((r) => funds(pool(pop, r).ret) - pool(pop, r).share, lo, hi);

/*
  The incentive example. One borrower with a choice of two projects: a safe
  one that succeeds 98% of the time and returns 12% on average, and a risky
  one that succeeds 78% of the time and returns 0.4% on average. She picks
  whichever gives her the higher expected profit.
*/
export const SAFE = { p: 0.98, rbar: 1.12 };
export const RISKY = { p: 0.78, rbar: 1.004 };
// The rate at which she is indifferent: 1 + r = C + (Rb - Ra) / (pb - pa).
export const switchRate = (c = C) => c + (SAFE.rbar - RISKY.rbar) / (SAFE.p - RISKY.p) - 1;
export function choose(r, c = C) {
  const s = profit(SAFE.p, r, c, SAFE.rbar), k = profit(RISKY.p, r, c, RISKY.rbar);
  const pick = s >= k ? SAFE : RISKY;
  const best = Math.max(s, k);
  return { safe: s, risky: k, pick: pick === SAFE ? "safe" : "risky", borrows: best >= 0, ret: best >= 0 ? bankReturn(pick.p, r, c) : NaN };
}
// The highest rate at which she still borrows (on the risky project).
export const lastRate = (c = C) => c + (RISKY.rbar - c) / RISKY.p - 1;

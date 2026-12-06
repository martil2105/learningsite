/*
  The IRB capital formula for a loan to a company (CRR Art. 153 as amended by
  CRR3, which dropped the old 1.06 scaling factor), and the pieces of a loan's
  price built on it. Every rate here is a yearly fraction of the amount lent.

  K is the capital per krone lent: the loss in a 1-in-1,000 year beyond the
  expected loss, times a maturity adjustment. The risk weight is 12.5 K, so
  that 8% of the risk-weighted amount is K. A bank that holds equity of RATIO
  times its risk-weighted assets holds RATIO * 12.5 * K per krone lent.
*/
import { normCdf as Phi, normInv as PhiInv } from "./stats.js";

export const Q = 0.999;        // the confidence level in the formula
export const PD_FLOOR = 0.0005; // CRR3's input floor for a company's PD
export const LGD = 0.4;        // F-IRB's loss for senior unsecured loans to companies under CRR3
export const M = 2.5;          // effective maturity in years (1 to 5)
export const RATIO = 0.16;     // equity held, as a share of risk-weighted assets
export const PREMIUM = 0.08;   // what a krone of equity costs over a krone of funding, a year
export const FUNDING = 0.04;   // the bank's funding rate, a year
export const COSTS = 0.003;    // running costs, a year

// The asset correlation for companies: 24% for the safest, 12% for the riskiest.
export function corpR(pd) {
  const w = (1 - Math.exp(-50 * pd)) / (1 - Math.exp(-50));
  return 0.12 * w + 0.24 * (1 - w);
}

// The maturity adjustment: 1 at one year, more for longer loans, most for good borrowers.
export const bOf = (pd) => (0.11852 - 0.05478 * Math.log(pd)) ** 2;
export function maturityAdj(pd, m = M) {
  const b = bOf(pd);
  return (1 + (m - 2.5) * b) / (1 - 1.5 * b);
}

// The chance of default in a 1-in-1,000 bad year, given the long-run chance pd.
export function badYearPD(pd, R = corpR(pd), q = Q) {
  return Phi((PhiInv(pd) + Math.sqrt(R) * PhiInv(q)) / Math.sqrt(1 - R));
}

export const capitalK = (pd, lgd = LGD, m = M) => lgd * (badYearPD(pd) - pd) * maturityAdj(pd, m);
export const riskWeight = (pd, lgd = LGD, m = M) => 12.5 * capitalK(pd, lgd, m);
export const expectedLoss = (pd, lgd = LGD) => pd * lgd;
export const equityHeld = (pd, lgd = LGD, m = M, ratio = RATIO) => ratio * riskWeight(pd, lgd, m);
export const capitalCost = (pd, lgd = LGD, m = M, ratio = RATIO, premium = PREMIUM) => premium * equityHeld(pd, lgd, m, ratio);

// The rate split into its parts.
export function price({ pd, lgd = LGD, m = M, ratio = RATIO, premium = PREMIUM, funding = FUNDING, costs = COSTS }) {
  const el = expectedLoss(pd, lgd), cap = capitalCost(pd, lgd, m, ratio, premium);
  return {
    pd, lgd, m, ratio, premium, funding, costs, el, cap,
    credit: el + cap,
    rate: funding + costs + el + cap,
    rw: riskWeight(pd, lgd, m),
    equity: equityHeld(pd, lgd, m, ratio),
    capShare: cap / (el + cap),
  };
}

// The chance of default at which the capital cost equals the expected loss.
// The loss given default multiplies both, so it can't move the crossing.
export function crossover({ lgd = LGD, m = M, ratio = RATIO, premium = PREMIUM } = {}) {
  const f = (lp) => { const pd = Math.exp(lp); return capitalCost(pd, lgd, m, ratio, premium) - expectedLoss(pd, lgd); };
  let lo = Math.log(PD_FLOOR), hi = Math.log(0.3);
  if (f(lo) <= 0) return PD_FLOOR;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return Math.exp((lo + hi) / 2);
}

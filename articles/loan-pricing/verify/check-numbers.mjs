// Every number on the page, from src/irb.js, in page order and rounded as the
// page rounds. The bad-year chance is checked against an independent route (the
// 99.9% quantile of Vasicek's distribution found by bisection on its CDF) and a
// sampled one, the risk weights against the Basel Committee's illustrative
// table, and the two identities (the loss given default can't move the
// crossing; only the product of the equity ratio and its premium can) across
// grids.
import * as I from "../src/irb.js";
import { PD_GRID, START } from "../src/grid.js";
import { normCdf as Phi, normInv as PhiInv } from "../src/stats.js";
import { mulberry32 } from "../src/rng.js";

let fails = 0, n = 0;
function eq(name, a, b, tol = 1e-9) {
  n++;
  const good = Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  if (!good) { fails++; console.log(`FAIL ${name}: ${a} vs ${b}`); } else console.log(`ok   ${name}: ${+(+a).toPrecision(8)}`);
}
function truth(name, cond, detail = "") { n++; if (!cond) { fails++; console.log(`FAIL ${name} ${detail}`); } else console.log(`ok   ${name}${detail ? "  (" + detail + ")" : ""}`); }
const r0 = (x) => +x.toFixed(0), r1 = (x) => +x.toFixed(1), r2 = (x) => +x.toFixed(2);
const pc0 = (x) => r0(100 * x), pc1 = (x) => r1(100 * x), pc2 = (x) => r2(100 * x);
const bp = (x) => Math.round(1e4 * x);
const P = (pd, o = {}) => I.price({ pd, ...o });
const our = P(0.001);

console.log("-- the loan and the bank");
{
  eq("funding 4%", I.FUNDING, 0.04, 0);
  eq("running costs 0.3%", I.COSTS, 0.003, 0);
  eq("loss given default 40%", I.LGD, 0.4, 0);
  eq("maturity two and a half years", I.M, 2.5, 0);
  eq("equity 16% of risk-weighted assets", I.RATIO, 0.16, 0);
  eq("equity costs 8 points over funding", I.PREMIUM, 0.08, 0);
  eq("the slider starts at our company's 0.1%", PD_GRID[START], 0.001, 0);
  eq("expected loss 0.1% x 40% = 0.04% of the loan a year", pc2(our.el), 0.04, 0);
  eq("which is 4 basis points", bp(our.el), 4, 0);
}

console.log("-- the guess card");
{
  eq("we need about 0.38% a year", pc2(our.credit), 0.38, 0);
  eq("0.04% of it for the expected loss", pc2(our.el), 0.04, 0);
  eq("and 0.34% for the equity", pc2(our.cap), 0.34, 0);
  truth("'about 0.4%' is the closest of the three choices", Math.abs(our.credit - 0.004) < Math.abs(our.credit - 0.001));
}

console.log("-- the rate on one loan");
{
  eq("our rate comes to 4.68%", pc2(our.rate), 4.68, 0);
  eq("4 basis points for the expected loss", bp(our.el), 4, 0);
  eq("34 basis points for the equity", bp(our.cap), 34, 0);
  eq("4.22 kroner of equity per 100 kroner", r2(100 * our.equity), 4.22, 0);
  eq("105 years of expected losses", r0(our.equity / our.el), 105, 0);
  eq("89% of the charge for credit risk pays for the equity", pc0(our.capShare), 89, 0);
  eq("the readout's risk weight behind it, 26.4%", pc1(our.rw), 26.4, 0);
  const ten = P(0.1);
  truth("10% is on the slider's grid", PD_GRID.includes(0.1));
  eq("at 10% the expected loss is 400 basis points", bp(ten.el), 400, 0);
  eq("and the capital cost 220", bp(ten.cap), 220, 0);
  truth("so the expected loss is the bigger part at 10%", ten.el > ten.cap);
  let up = true;
  for (let i = 1; i < PD_GRID.length; i++) {
    const a = P(PD_GRID[i - 1]), b = P(PD_GRID[i]);
    if (!(b.el / a.el > b.cap / a.cap)) up = false;
  }
  truth("along the slider the expected loss grows faster than the capital cost at every step", up);
}

console.log("-- two costs with different shapes");
{
  const x = I.crossover();
  eq("the costs cross at 3.96%", pc2(x), 3.96, 0);
  eq("where they really are equal", I.capitalCost(x) / I.expectedLoss(x), 1, 1e-12);
  truth("below it the capital cost is bigger", I.capitalCost(x * 0.9) > I.expectedLoss(x * 0.9) && I.capitalCost(0.0005) > I.expectedLoss(0.0005));
  truth("above it the expected loss is bigger", I.capitalCost(x * 1.1) < I.expectedLoss(x * 1.1) && I.capitalCost(0.2) < I.expectedLoss(0.2));
  // the identity: the loss given default can't move the crossing
  let worst = 0;
  for (let l = 0.1; l <= 0.7501; l += 0.05) worst = Math.max(worst, Math.abs(I.crossover({ lgd: l }) / x - 1));
  eq("the crossing is the same at every loss given default on the slider", worst, 0, 1e-15);
  const twenty = P(0.001, { lgd: 0.2 });
  eq("at an LGD of 20% the expected loss halves to 2 basis points", bp(twenty.el), 2, 0);
  eq("and the capital cost halves to 17", bp(twenty.cap), 17, 0);
  eq("halves, exactly", twenty.cap / our.cap, 0.5, 1e-15);
  // and the split of the charge doesn't move with the LGD
  eq("the capital share of the charge is the same at an LGD of 20%", twenty.capShare, our.capShare, 1e-15);
  truth("20% is on the LGD slider's grid", Math.abs((0.2 - 0.1) / 0.05 - Math.round((0.2 - 0.1) / 0.05)) < 1e-9);
}

console.log("-- the bad year");
{
  // an independent route to the bad-year chance: the 99.9% quantile of
  // Vasicek's distribution of the default rate, by bisection on its CDF
  const vasCdf = (x, p, R) => Phi((Math.sqrt(1 - R) * PhiInv(x) - PhiInv(p)) / Math.sqrt(R));
  const q999 = (p, R) => { let lo = 1e-12, hi = 1 - 1e-12; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (vasCdf(m, p, R) < 0.999) lo = m; else hi = m; } return (lo + hi) / 2; };
  let worst = 0;
  for (const p of PD_GRID) worst = Math.max(worst, Math.abs(q999(p, I.corpR(p)) / I.badYearPD(p) - 1));
  eq("the formula's bad-year chance is the 99.9% quantile of the default rate", worst, 0, 1e-9);
  // and a sampled route: the default rate in the 1,000th-worst of a million economies
  const u = mulberry32(2026); const rate = [];
  const p = 0.001, R = I.corpR(p);
  for (let i = 0; i < 1000000; i++) { let a = u(); while (a === 0) a = u(); const z = PhiInv(a); rate.push(Phi((PhiInv(p) - Math.sqrt(R) * z) / Math.sqrt(1 - R))); }
  rate.sort((a, b) => a - b);
  const sampled = rate[Math.floor(0.999 * rate.length)];
  truth("a million simulated economies agree within sampling error", Math.abs(sampled / I.badYearPD(p) - 1) < 0.02, `${(100 * sampled).toFixed(3)}% vs ${(100 * I.badYearPD(p)).toFixed(3)}%`);
  eq("our company: 0.1% becomes 3.42%", pc2(I.badYearPD(0.001)), 3.42, 0);
  eq("34 times as high", r0(I.badYearPD(0.001) / 0.001), 34, 0);
  eq("a 1% company goes to 14%", pc0(I.badYearPD(0.01)), 14, 0);
  eq("14 times as high", r0(I.badYearPD(0.01) / 0.01), 14, 0);
  eq("a 10% company goes to 41%", pc0(I.badYearPD(0.1)), 41, 0);
  eq("only 4.1 times as high", r1(I.badYearPD(0.1) / 0.1), 4.1, 0);
  let falling = true;
  for (let i = 1; i < PD_GRID.length; i++) if (!(I.badYearPD(PD_GRID[i]) / PD_GRID[i] < I.badYearPD(PD_GRID[i - 1]) / PD_GRID[i - 1])) falling = false;
  truth("the multiplier falls at every step of the slider", falling);
  eq("the correlation runs from 24% for the safest", I.corpR(1e-9), 0.24, 1e-6);
  eq("down to 12% for the riskiest", I.corpR(1), 0.12, 1e-12);
  let eqPerEl = true;
  for (let i = 1; i < PD_GRID.length; i++) if (!(P(PD_GRID[i]).equity / P(PD_GRID[i]).el < P(PD_GRID[i - 1]).equity / P(PD_GRID[i - 1]).el)) eqPerEl = false;
  truth("so the equity per krone of expected loss falls as the chance of default rises", eqPerEl);
}

console.log("-- what decides where they cross");
{
  eq("16% times 8 points is 1.28%", pc2(I.RATIO * I.PREMIUM), 1.28, 0);
  truth("12%, 6 points and 20% are on the sliders' grids", [0.12, 0.16, 0.2].every((v) => Math.abs((v - 0.08) / 0.01 - Math.round((v - 0.08) / 0.01)) < 1e-9) && Math.abs((0.06 - 0.04) / 0.01 - 2) < 1e-9);
  eq("12% at 8 points: the price of capital falls to 0.96%", pc2(0.12 * 0.08), 0.96, 0);
  eq("and the crossing moves down to 2.65%", pc2(I.crossover({ ratio: 0.12, premium: 0.08 })), 2.65, 0);
  eq("16% at 6 points gives the same crossing", I.crossover({ ratio: 0.16, premium: 0.06 }), I.crossover({ ratio: 0.12, premium: 0.08 }), 1e-12);
  eq("20% at 8 points moves it up to 5.51%", pc2(I.crossover({ ratio: 0.2, premium: 0.08 })), 5.51, 0);
  // only the product matters, across the sliders' whole range
  let worst = 0;
  for (let a = 0.08; a <= 0.2001; a += 0.01) for (let b = 0.04; b <= 0.1201; b += 0.01) {
    const c = a * b, a2 = 0.1, b2 = c / a2;
    worst = Math.max(worst, Math.abs(I.crossover({ ratio: a, premium: b }) / I.crossover({ ratio: a2, premium: b2 }) - 1));
  }
  eq("anywhere on the sliders, the crossing depends on the product alone", worst, 0, 1e-12);
  let rising = true, prev = 0;
  for (let c = 0.003; c <= 0.025; c += 0.001) { const x = I.crossover({ ratio: c / 0.08, premium: 0.08 }); if (!(x > prev)) rising = false; prev = x; }
  truth("a higher price of capital always moves the crossing up (a wider band pays mostly for equity)", rising);
  eq("equity's share at 0.1% with the starting settings, 89%", pc0(P(0.001).capShare), 89, 0);
}

console.log("-- a longer loan");
{
  eq("the maturity adjustment is 1 at a year, for every borrower", Math.max(...PD_GRID.map((p) => Math.abs(I.maturityAdj(p, 1) - 1))), 0, 1e-15);
  let up = true;
  for (const p of PD_GRID) for (let m = 1.5; m <= 5; m += 0.5) if (!(I.maturityAdj(p, m) > I.maturityAdj(p, m - 0.5))) up = false;
  truth("and grows with maturity up to five years", up);
  eq("our company at one year: 21 basis points", bp(I.capitalCost(0.001, 0.4, 1)), 21, 0);
  eq("at five years: 55", bp(I.capitalCost(0.001, 0.4, 5)), 55, 0);
  eq("2.57 times as much", r2(I.capitalCost(0.001, 0.4, 5) / I.capitalCost(0.001, 0.4, 1)), 2.57, 0);
  eq("a 1% borrower: 1.69", r2(I.capitalCost(0.01, 0.4, 5) / I.capitalCost(0.01, 0.4, 1)), 1.69, 0);
  eq("a 10% borrower: only 1.26", r2(I.capitalCost(0.1, 0.4, 5) / I.capitalCost(0.1, 0.4, 1)), 1.26, 0);
  truth("1 and 5 years are on the maturity slider's grid", [1, 5].every((v) => Math.abs((v - 1) / 0.5 - Math.round((v - 1) / 0.5)) < 1e-9));
  eq("the slider starts at the formula's 2.5 years", I.M, 2.5, 0);
}

console.log("-- the maths");
{
  // the risk weights against the Basel Committee's illustrative table for
  // corporate exposures (LGD 45%, M 2.5, before any scaling factor)
  const table = [[0.0005, 19.65], [0.001, 29.65], [0.01, 92.32], [0.1, 193.09], [0.2, 238.23]];
  let worst = 0;
  for (const [p, rw] of table) worst = Math.max(worst, Math.abs(100 * I.riskWeight(p, 0.45) - rw));
  truth("the risk weights match the Basel Committee's illustrative table to a hundredth of a point", worst < 0.006, `worst ${worst.toFixed(4)}`);
  eq("12.5 is one over 8%", 12.5 * 0.08, 1, 1e-15);
  // capital cost / expected loss = 12.5 c MA (m - 1)
  let worstId = 0;
  for (const p of PD_GRID) for (const l of [0.1, 0.4, 0.75]) {
    const lhs = I.capitalCost(p, l) / I.expectedLoss(p, l);
    const rhs = 12.5 * I.RATIO * I.PREMIUM * I.maturityAdj(p) * (I.badYearPD(p) / p - 1);
    worstId = Math.max(worstId, Math.abs(lhs / rhs - 1));
  }
  eq("capital cost / expected loss = 12.5 x c x MA x (m - 1), at every PD and LGD", worstId, 0, 1e-13);
  eq("for our company the ratio comes to 8.4", r1(our.cap / our.el), 8.4, 0);
  eq("the 0.05% floor is the slider's first stop", PD_GRID[0], I.PD_FLOOR, 0);
  eq("and gives a risk weight of 17.5%", pc1(I.riskWeight(I.PD_FLOOR)), 17.5, 0);
}

console.log("-- the conclusion");
{
  // a 10% rise in the price of capital raises the safest borrowers' credit margins most in proportion
  const rise = (pd) => P(pd, { premium: I.PREMIUM * 1.1 }).credit / P(pd).credit - 1;
  truth("when the price of capital rises, the safest borrowers' credit margins rise most in proportion", rise(0.001) > rise(0.01) && rise(0.01) > rise(0.1), `${(100 * rise(0.001)).toFixed(1)}% vs ${(100 * rise(0.01)).toFixed(1)}% vs ${(100 * rise(0.1)).toFixed(1)}%`);
}

console.log(fails ? `\n${fails} CHECKS FAILED of ${n}` : `\nALL ${n} CHECKS PASS`);
process.exit(fails ? 1 : 0);

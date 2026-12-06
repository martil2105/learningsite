// Every number on the page, from src/cover.js, in page order and rounded as
// the page rounds. The closed-form cover is checked against 100,000 loans
// counted one by one, the bound E(d) >= (1 - d) E(0) on random pools with
// loans already past the limit, the slope identity against a finite
// difference, and each verdict in the README's claim table.
import * as C from "../src/cover.js";
import { mulberry32 } from "../src/rng.js";

let fails = 0, n = 0;
function eq(name, a, b, tol = 1e-9) {
  n++;
  const good = Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  if (!good) { fails++; console.log(`FAIL ${name}: ${a} vs ${b}`); } else console.log(`ok   ${name}: ${+(+a).toPrecision(8)}`);
}
function truth(name, cond, detail = "") { n++; if (!cond) { fails++; console.log(`FAIL ${name} ${detail}`); } else console.log(`ok   ${name}${detail ? "  (" + detail + ")" : ""}`); }
const pc0 = (x) => +(100 * x).toFixed(0), pc1 = (x) => +(100 * x).toFixed(1);
const S = C.POOLS.spread, B = C.POOLS.bunched;

console.log("-- the rules and our company");
{
  eq("the limit for home loans is 80%", C.LIMIT, 0.8, 0);
  eq("it was 75% before July 2022", C.OLD_LIMIT, 0.75, 0);
  eq("the legal minimum is 5% over the bonds", C.OC_MIN, 0.05, 0);
  eq("we promise 120% cover", 1 + C.CUSHION, 1.2, 1e-15);
  eq("a 2.4 million loan on a 4 million home has an LTV of 60%", 2.4 / 4, 0.6, 1e-15);
  eq("1,000 loans of 2.4 million is 2.4 billion", C.POOL_BN, 2.4, 1e-15);
  eq("behind 2 billion of bonds", C.BONDS_BN, 2.0, 1e-15);
  truth("the LTVs run from 10% to the limit", Math.min(...S.map((g) => g.a)) === 0.1 && Math.max(...S.map((g) => g.b)) === C.LIMIT);
  eq("the bands' shares add to one", S.reduce((s, g) => s + g.w, 0), 1, 1e-15);
  eq("the average LTV is 54.7%", pc1(C.meanLTV(S)), 54.7, 0);
  eq("all of our pool counts before any fall", C.eligibleShare(S, 0), 1, 1e-15);
  eq("the received sum: the average loan reaches 80% after a 31.6% fall", pc1(C.naiveRoom(S)), 31.6, 0);
}

console.log("-- the closed form against loans counted one by one");
{
  const N = 100000;
  const counted = (pool, d, limit = C.LIMIT) => {
    let s = 0;
    for (let j = 0; j < N; j++) s += C.loanShare(C.ltvAt(pool, (j + 0.5) / N), d, limit);
    return s / N;
  };
  for (const d of [0, 0.05, 0.2, 0.3, 0.343, 0.4, 0.6]) eq(`spread pool at a ${pc1(d)}% fall`, C.eligibleShare(S, d), counted(S, d), 1e-6);
  for (const d of [0.25, 0.3, 0.45]) eq(`bunched pool at a ${pc0(d)}% fall`, C.eligibleShare(B, d), counted(B, d), 1e-6);
  eq("and under the old 75% limit at a 20% fall", C.eligibleShare(S, 0.2, C.OLD_LIMIT), counted(S, 0.2, C.OLD_LIMIT), 1e-6);
  const over = (d) => { let k = 0; for (let j = 0; j < N; j++) if (C.ltvAfter(C.ltvAt(S, (j + 0.5) / N), d) > C.LIMIT) k++; return k / N; };
  eq("loans past the limit at a 20% fall, counted", C.overShare(S, 0.2), over(0.2), 1e-4);
}

console.log("-- the guess card and the lab");
{
  eq("a 20% fall takes 4.2% of our cover", pc1(C.lostShare(S, 0.2)), 4.2, 0);
  eq("which is 101 million kroner", Math.round(C.lostShare(S, 0.2) * C.POOL_BN * 1000), 101, 0);
  truth("it isn't nothing: our highest loans cross at once", C.firstLoss(S) === 0 && C.lostShare(S, 0.01) > 0);
  truth("more than a third of our loans are past the line at 20%", C.overShare(S, 0.2) > 1 / 3 && C.overShare(S, 0.2) < 0.5, pc1(C.overShare(S, 0.2)) + "%");
  eq("a loan at 70% ends up at 87.5% after a 20% fall", pc1(C.ltvAfter(0.7, 0.2)), 87.5, 0);
  eq("and still counts for 91% of what's owed", pc0(C.loanShare(0.7, 0.2)), 91, 0);
  eq("in step with prices, a 12.5% fall takes 120% to 105%", pc1(C.proportionalBreach), 12.5, 0);
  eq("check: 120% x (1 - 12.5%) is 105%", C.proportionalRatio(C.proportionalBreach), 1.05, 1e-12);
  eq("our pool reaches 105% at a 34.3% fall", pc1(C.breachFall(S)), 34.3, 0);
  eq("and there it is at 105%", C.coverRatio(S, C.breachFall(S)), 1.05, 1e-12);
  truth("at a 40% fall our cover is below the bonds", C.coverRatio(S, 0.4) < 1, pc1(C.coverRatio(S, 0.4)) + "%");
  truth("the slider's 20%, 30% and 40% are on its grid of 1%", [0.2, 0.3, 0.4].every((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9));
}

console.log("-- one loan");
{
  eq("a loan at 64% reaches the limit after a 20% fall", pc1(1 - 0.64 / C.LIMIT), 20, 0);
  eq("a loan at 40% after a fall of half", 1 - 0.4 / C.LIMIT, 0.5, 1e-15);
  eq("a loan at 64% counts for 2.10 million at a 30% fall", +(C.LOAN_M * C.loanShare(0.64, 0.3)).toFixed(2), 2.1, 0);
  eq("a loan at 10% kinks only after an 87.5% fall", 1 - 0.1 / C.LIMIT, 0.875, 1e-15);
  let flat = true, step = true;
  for (let i = 0; i <= 100; i++) {
    const d = i / 100, l = 0.64, k = 1 - l / C.LIMIT;
    if (d <= k && C.loanShare(l, d) !== 1) flat = false;
    if (d > k && Math.abs(C.loanShare(l, d) - (C.LIMIT * (1 - d)) / l) > 1e-15) step = false;
  }
  truth("each loan is flat until its kink, then falls in step with prices", flat && step);
}

console.log("-- same average, different pools");
{
  eq("the bunched pool has the same average, 54.7%", C.meanLTV(B), C.meanLTV(S), 1e-15);
  eq("its loans lie within four points of it", (B[0].b - B[0].a) / 2, 0.04, 1e-12);
  eq("it loses nothing until a 26.6% fall", pc1(C.firstLoss(B)), 26.6, 0);
  eq("and nothing just before", C.lostShare(B, C.firstLoss(B) - 1e-6), 0, 1e-12);
  eq("at a 30% fall we've lost 9.6%", pc1(C.lostShare(S, 0.3)), 9.6, 0);
  truth("and the bunched pool less than 1%", C.lostShare(B, 0.3) < 0.01, pc1(C.lostShare(B, 0.3)) + "%");
  eq("the losses meet at a 49.6% fall", pc1(C.poolsCross()), 49.6, 0);
  truth("past that our pool keeps more", C.eligibleShare(S, 0.55) > C.eligibleShare(B, 0.55) && C.eligibleShare(S, 0.45) < C.eligibleShare(B, 0.45));
  eq("the bunched pool reaches 105% at a 40.3% fall", pc1(C.breachFall(B)), 40.3, 0);
  eq("the readout's 0.8% for the bunched pool at 30%", pc1(C.lostShare(B, 0.3)), 0.8, 0);
}

console.log("-- what the bank does next");
{
  eq("the bank holds 1,250 loans, 3 billion kroner", C.BANK_BN, 3.0, 1e-15);
  eq("2.4 billion are in our pool, 80% of them", C.POOL_BN / C.BANK_BN, 0.8, 1e-15);
  eq("before any fall, 1.20 kroner of loans per krone of bonds", +C.perKrone(0).toFixed(2), 1.2, 0);
  eq("at a 30% fall, 1.33", +C.perKrone(0.3).toFixed(2), 1.33, 0);
  eq("and 88.5% of the bank's loans pledged", pc1(C.pledgedShare(0.3)), 88.5, 0);
  eq("at a 43.4% fall the bank has none left", pc1(C.runOut("keep")), 43.4, 0);
  eq("there, pledged equals the whole book", C.pledged(C.runOut("keep")), C.BANK_BN, 1e-12);
  eq("keeping only 105%, nothing moves until 34.3%", pc1(C.firstTopUp("legal")), 34.3, 0);
  truth("and nothing moves before it", C.pledged(0.34, "legal") === C.POOL_BN && C.pledged(0.35, "legal") > C.POOL_BN);
  truth("after which the loans go in just the same: both keep the same cover per pledged krone", Math.abs(C.pledged(0.45, "legal") / C.pledged(0.45, "keep") - 1.05 / 1.2) < 1e-12);
  truth("the topped-up pool is back at 120% of the bonds", Math.abs((C.pledged(0.3) * C.eligibleShare(S, 0.3)) / C.BONDS_BN - 1.2) < 1e-12);
  eq("keeping only 105%, the bank runs out at 53.2%", pc1(C.runOut("legal")), 53.2, 0);
}

console.log("-- the maths");
{
  // E(d) >= (1 - d) E(0) for random pools, loans already past the limit included
  const rnd = mulberry32(20261207);
  let worst = Infinity, pools = 0;
  for (let t = 0; t < 2000; t++) {
    const k = 2 + Math.floor(rnd() * 60);
    const ltv = Array.from({ length: k }, () => 0.02 + 1.3 * rnd());
    const bal = Array.from({ length: k }, () => 0.2 + 4 * rnd());
    const E = (d) => ltv.reduce((s, l, i) => s + Math.min(bal[i], C.LIMIT * (bal[i] / l) * (1 - d)), 0);
    for (const d of [0.01, 0.1, 0.2, 0.35, 0.5, 0.8, 0.99]) worst = Math.min(worst, (E(d) - (1 - d) * E(0)) / E(0));
    pools++;
  }
  truth("cover never falls faster than prices, in 2,000 random pools", worst >= -1e-12, `worst margin ${worst.toExponential(2)}`);
  // the slider's slate pool, which pass 1 refuted
  eq("the slate's 60-75% book loses 5.66% at a 20% fall, not more than 20%", +(100 * C.lostShare([{ a: 0.6, b: 0.75, w: 1 }], 0.2)).toFixed(2), 5.66, 0);
  // slope identity: -E'(d) = 0.8 * sum of V over loans past the limit, per krone of balance
  for (const d of [0.1, 0.2, 0.3]) {
    const h = 1e-6;
    const fd = -(C.eligibleShare(S, d + h) - C.eligibleShare(S, d - h)) / (2 * h);
    const N = 200000;
    let sumV = 0;
    for (let j = 0; j < N; j++) { const l = C.ltvAt(S, (j + 0.5) / N); if (l / (1 - d) > C.LIMIT) sumV += 1 / l; }
    eq(`the slope at a ${pc0(d)}% fall is 0.8 times the value of the homes past the limit`, fd, (C.LIMIT * sumV) / N, 1e-4);
  }
  eq("the legal minimum in the maths is 1.05", 1 + C.OC_MIN, 1.05, 1e-15);
}

console.log(fails ? `\n${fails} CHECKS FAILED of ${n}` : `\nALL ${n} CHECKS PASS`);
process.exit(fails ? 1 : 0);

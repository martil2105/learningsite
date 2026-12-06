// Every number on the page, from src/sw.js, in page order and rounded as the
// page rounds. The closed-form pool is checked against a sampled population,
// the marginal borrower's identity at every rate, the shape of the return
// (a dip with its top at the highest rate; no dip for one spread-out group),
// and the incentive example against a direct comparison of profits.
import * as S from "../src/sw.js";
import { mulberry32 } from "../src/rng.js";

let fails = 0, n = 0;
function eq(name, a, b, tol = 1e-9) {
  n++;
  const good = Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  if (!good) { fails++; console.log(`FAIL ${name}: ${a} vs ${b}`); } else console.log(`ok   ${name}: ${+(+a).toPrecision(8)}`);
}
function truth(name, cond, detail = "") { n++; if (!cond) { fails++; console.log(`FAIL ${name} ${detail}`); } else console.log(`ok   ${name}${detail ? "  (" + detail + ")" : ""}`); }
const r1 = (x) => +x.toFixed(1), r2 = (x) => +x.toFixed(2);
const pc0 = (x) => +(100 * x).toFixed(0), pc1 = (x) => r1(100 * x), pc2 = (x) => r2(100 * x);
const two = S.POPS.two, one = S.POPS.one;
const P = (r, pop = two) => S.pool(pop, r);
const onGrid = (v, lo, step) => Math.abs((v - lo) / step - Math.round((v - lo) / step)) < 1e-9;

console.log("-- the world");
{
  eq("every project returns 10% on average: chance x payoff", 0.83 * (S.RBAR / 0.83), 1.1, 1e-15);
  eq("collateral is half the loan", S.C, 0.5, 0);
  eq("six in ten are safe", two[0].w, 0.6, 0);
  truth("safe projects succeed 96% to 100% of the time, risky ones 82% to 86%", two[0].a === 0.96 && two[0].b === 1 && two[1].a === 0.82 && two[1].b === 0.86);
  eq("the single spread-out group has the same range of risks", one[0].a + one[0].b, two[1].a + two[0].b, 0);
  // Theorem 2: the cutoff falls as the rate rises, so the safest leave first
  let falling = true;
  for (let r = 0; r < 0.23; r += 0.005) if (!(S.cutoff(r + 0.005) < S.cutoff(r))) falling = false;
  truth("as the rate rises the cutoff falls: the safest are the first to stop applying", falling);
  // a borrower with a riskier project gains more from a loan at the same rate
  let riskier = true;
  for (let r = 0; r < 0.23; r += 0.01) for (let p = 0.82; p < 1; p += 0.01) if (!(S.profit(p, r) > S.profit(p + 0.01, r))) riskier = false;
  truth("the riskier her project, the more a loan is worth to her", riskier);
}

console.log("-- the guess card");
{
  eq("at 10% we earn 5.44%", pc2(P(0.1).ret), 5.44, 0);
  eq("at 12% we'd earn 3.81%", pc2(P(0.12).ret), 3.81, 0);
  truth("so it goes down", P(0.12).ret < P(0.1).ret);
}

console.log("-- who applies");
{
  // the closed form against a sampled population of 400,000 firms
  const u = mulberry32(1981); const N = 400000; const firms = [];
  for (let i = 0; i < N; i++) { const g = u() < 0.6 ? two[0] : two[1]; firms.push(g.a + (g.b - g.a) * u()); }
  let worst = 0;
  for (const r of [0.05, 0.1, 0.11, 0.12, 0.15, 0.2, 0.22]) {
    const app = firms.filter((p) => S.profit(p, r) >= 0);
    const ret = app.reduce((s, p) => s + S.bankReturn(p, r), 0) / app.length;
    worst = Math.max(worst, Math.abs(ret - P(r).ret), Math.abs(app.length / N - P(r).share));
  }
  truth("a sampled population of firms agrees with the closed form (sampling tolerance)", worst < 0.003, `worst ${worst.toFixed(5)}`);
  eq("at 10% everyone applies", P(0.1).share, 1, 1e-12);
  eq("and the safest borrower is only just willing: her profit is zero", S.profit(1, 0.1), 0, 1e-15);
  const safeLeft = (P(0.12).share - 0.4) / 0.6;
  truth("at 12% four in five of the safe group drop out", Math.abs(1 - safeLeft - 0.8) < 0.025, `${(100 * (1 - safeLeft)).toFixed(1)}%`);
  eq("so 52% of our firms still apply", pc0(P(0.12).share), 52, 0);
  eq("the average chance falls from 92.4%", pc1(P(0.1).meanP), 92.4, 0);
  eq("to 86.8%", pc1(P(0.12).meanP), 86.8, 0);
  eq("and what we earn to 3.81%", pc2(P(0.12).ret), 3.81, 0);
  eq("by 12.5% the safe group has gone: only the risky 40% apply", P(0.125).share, 0.4, 1e-12);
  truth("10%, 12% and 12.5% are on the slider's grid", [0.1, 0.12, 0.125].every((v) => onGrid(v, 0, 0.005)));
  // the marginal borrower's identity and Theorem 3
  let worstM = 0;
  for (let r = 0; r <= 0.2317; r += 0.0005) worstM = Math.max(worstM, Math.abs(S.bankReturn(S.cutoff(r), r) - (S.RBAR - 1)));
  eq("the borrower at the cutoff hands us the projects' 10%, at every rate", worstM, 0, 1e-15);
  let t3 = true;
  for (let r = 0; r <= 0.23; r += 0.01) for (let p = 0.82; p < S.cutoff(r) - 0.01; p += 0.01) if (!(S.bankReturn(p, r) < S.bankReturn(p + 0.01, r) && S.bankReturn(p, r) < S.RBAR - 1)) t3 = false;
  truth("everyone riskier pays us less (the third theorem)", t3);
}

console.log("-- the hill in the paper");
{
  const v = (r) => P(r).ret;
  truth("10% is a peak before the dip", v(0.1) > v(0.0995) && v(0.1) > v(0.1005));
  eq("it earns 5.44%", pc2(v(0.1)), 5.44, 0);
  let dipMin = Infinity, dipAt = 0;
  for (let r = 0.1; r <= 0.2; r += 0.0005) if (v(r) < dipMin) { dipMin = v(r); dipAt = r; }
  eq("the dip bottoms out at 12.5%", r1(100 * dipAt), 12.5, 0);
  eq("at 2.50%", pc2(v(0.125)), 2.5, 0);
  const top = S.rmax(two);
  eq("the highest rate anyone pays is 23.2%", pc1(top), 23.2, 0);
  eq("where our return reaches the projects' 10%", v(top - 1e-12), 0.1, 1e-9);
  let below = true, best = -1, bestAt = 0;
  for (let r = 0; r < top; r += 0.0005) { if (!(v(r) < 0.1)) below = false; if (v(r) > best) { best = v(r); bestAt = r; } }
  truth("below that rate it's always under 10%, and it's highest at the end of the range", below && bestAt > 0.23);
  let up = true;
  for (let r = 0; r < S.rmax(one) - 0.0005; r += 0.0005) if (!(P(r + 0.0005, one).ret > P(r, one).ret)) up = false;
  truth("one spread-out group: no dip, the return rises with the rate", up);
  eq("and it too reaches 10% at the top", P(S.rmax(one) - 1e-12, one).ret, 0.1, 1e-9);
}

console.log("-- rationing, and a second rate");
{
  const f10 = S.funds(P(0.1).ret);
  eq("at 10% we can fund 57%", pc0(f10), 57, 0);
  eq("so 43% are turned away", pc0(P(0.1).share - f10), 43, 0);
  truth("depositors give nothing at 2% and enough for everyone at 8%", S.funds(0.02) === 0 && S.funds(0.08) === 1);
  const rm = S.clearing(two, 0.125, 0.19);
  eq("the queue clears at 14.8%", pc1(rm), 14.8, 0);
  eq("where applicants and funds are equal", S.funds(P(rm).ret), P(rm).share, 1e-9);
  eq("only the risky group applies there", P(rm).share, 0.4, 1e-12);
  eq("and we'd earn 4.40%", pc2(P(rm).ret), 4.4, 0);
  truth("which is less than at 10%, so a bank prefers 10% and the queue", P(rm).ret < P(0.1).ret);
  const tw = S.twin(two, 0.1);
  eq("the curve passes 5.44% again at 16%", pc0(tw), 16, 0);
  eq("earning as much as at 10%", P(tw).ret, P(0.1).ret, 1e-9);
  truth("at 16% the risky firms apply and nobody is turned away", P(0.16).share === 0.4 && S.funds(P(0.16).ret) >= P(0.16).share);
  // the safe firms left out would pay a little more than 10% but not 16%
  const maxRate = (p) => (S.RBAR - S.C) / p - 1 + S.C;
  truth("safe firms would pay more than 10% but at most 12.5%, under 16%", maxRate(0.999) > 0.1 && maxRate(0.96) <= 0.125 + 1e-12 && maxRate(0.96) < tw);
  truth("16% and 14.8% are within the slider's range", tw < 0.23 && rm < 0.23);
}

console.log("-- when the rate changes the project");
{
  eq("the safe project succeeds 98% of the time", S.SAFE.p, 0.98, 0);
  eq("and returns 12% on average", pc0(S.SAFE.rbar - 1), 12, 0);
  eq("the risky one 78%", S.RISKY.p, 0.78, 0);
  eq("and 0.4% on average", pc1(S.RISKY.rbar - 1), 0.4, 0);
  const sw = S.switchRate();
  eq("she switches at 8%", sw, 0.08, 1e-12);
  eq("where her two profits are equal", S.profit(S.SAFE.p, sw, undefined, S.SAFE.rbar), S.profit(S.RISKY.p, sw, undefined, S.RISKY.rbar), 1e-12);
  truth("below it she picks the safe project, above it the risky one", S.choose(0.079).pick === "safe" && S.choose(0.081).pick === "risky");
  eq("we earn 6.84% at 8%", pc2(S.choose(0.08).ret), 6.84, 0);
  eq("just above 8% our return drops to -4.76%", pc2(S.bankReturn(S.RISKY.p, sw)), -4.76, 0);
  const last = S.lastRate();
  eq("the highest rate she'll pay is 14.6%", pc1(last), 14.6, 0);
  eq("where we earn the risky project's 0.4%", S.choose(last - 1e-12).ret, S.RISKY.rbar - 1, 1e-9);
  let best = -1, bestAt = 0;
  for (let r = 0; r <= last; r += 0.0005) { const c = S.choose(r); if (c.borrows && c.ret > best) { best = c.ret; bestAt = r; } }
  truth("the hill is real: our best rate is the switch", Math.abs(bestAt - 0.08) < 0.0006, `${(100 * bestAt).toFixed(2)}%`);
  truth("a higher rate takes most from the project that repays most often", S.SAFE.p > S.RISKY.p);
  // with equal averages she'd always prefer the risky project
  let always = true;
  for (let r = 0; r <= 0.2; r += 0.005) if (!(S.profit(S.RISKY.p, r, undefined, S.SAFE.rbar) > S.profit(S.SAFE.p, r, undefined, S.SAFE.rbar))) always = false;
  truth("if both earned the same on average, she'd always pick the risky one", always);
  truth("8% and the readouts' rates are on the slider's grid", onGrid(0.08, 0, 0.005) && onGrid(0.145, 0, 0.005));
}

console.log("-- the maths");
{
  eq("R-bar is 1.1", S.RBAR, 1.1, 0);
  eq("the cutoff formula at 10% gives 1, the safest borrower", S.cutoff(0.1), 1, 1e-15);
  eq("the switch formula gives 8%", S.C + (S.SAFE.rbar - S.RISKY.rbar) / (S.SAFE.p - S.RISKY.p) - 1, 0.08, 1e-12);
}

console.log(fails ? `\n${fails} CHECKS FAILED of ${n}` : `\nALL ${n} CHECKS PASS`);
process.exit(fails ? 1 : 0);

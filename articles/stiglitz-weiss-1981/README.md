# stiglitz-weiss-1981 (Cb2) 📄

Credit row 2, `credit/banking`, Stage 1 of the credit curriculum slate (project
doc `claude/credit-curriculum-slate.md`). Built 7 December 2026 in the cloud
container. Needs Cb1 (`loan-pricing`); Mi36 (`adverse-selection`, not built) is
not needed, since the selection argument is built inline.

**Kind:** result (a paper's model and theorems, rebuilt). **Shape:** paper
explainer, claim → rebuild → aftermath, with `PaperCard` under the title: a
guess card → `PoolLab` (the hook: borrowers by their chance of success, shaded
by whether they apply at the slider's rate, and what the bank expects back from
each) → `ReturnFigure` (the bank's return at every rate; two groups or one
spread-out group) → `RationingFigure` (firms that apply against firms the bank
can fund) → `IncentiveFigure` (one borrower, two projects) → the maths → what
came later → costs.

## The model

Two-outcome projects: a loan of 1 for a project of cost 1 that succeeds with
chance p and then pays R̄/p (R̄ = 1.1), else nothing; collateral C = 0.5;
limited liability; risk-neutral. Two groups: 60% with p in [0.96, 1], 40% with p
in [0.82, 0.86]; the comparison population is one band [0.82, 1]. Deposits fund
(ρ − 2%)/6% of the borrowers, capped at 0 and 1. Incentive example: safe
project p = 0.98, mean 12%; risky p = 0.78, mean 0.4%.

## Claims and verdicts

| Paper's claim (as usually cited) | Verdict in our rebuild |
|---|---|
| As the rate rises, the safest stop applying first (Theorem 2) | The cutoff (R̄ − C)/(1 + r − C) falls with r. At 10% everyone applies (the safest borrower's profit is exactly 0), 5.44%; at 12% four in five of the safe group leave, 52% apply, average chance 92.4% → 86.8%, 3.81%; by 12.5% only the risky 40% are left. A sampled population of 400,000 firms agrees |
| The riskier the loan, the less the bank earns (Theorem 3) | Yes, and the borrower at the cutoff pays exactly R̄ − 1 = 10% at every rate (identity) |
| The bank's return is a hill (Figure 1, Theorem 4 with groups) | Two groups: a local peak of 5.44% at 10%, a dip to 2.50% at 12.5%, then a climb to 10% at 23.2%, the highest rate anyone pays (the global maximum, as Arnold and Riley 2009 proved). One spread-out group: no dip, the return only rises |
| So there's credit rationing (Theorem 5) | At 10%, 57% can be funded and 43% are turned away; the queue clears at 14.8% where the bank earns 4.40% < 5.44%. But 16% earns 5.44% again, so the risky firms turned away at 10% can borrow at 16%; only safe firms (willing to pay up to 12.5%) are left out. Arnold and Riley: rationing needs two rates, and is unlikely unless the distribution is special |
| The incentive effect (Theorem 7) | Switch at 8% (identity: 1 + r = C + (R̄s − R̄r)/(ps − pr)); 6.84% just below, −4.76% just above, climbing only to 0.4% at 14.6%. Here the hill is real (best rate = the switch), because the risky project earns less on average; with equal averages she'd always pick the risky one |

## Numbers on the page

`verify/check-numbers.mjs` (62 checks) re-derives every number in page order
from `src/sw.js`, including a sampled population against the closed form, the
marginal identity at every rate, the shape of both return curves and the
incentive example's global maximum. `verify/check-browser.mjs` (106 checks at
390px and 1280px) puts the marginal borrower on the 10% line at four rates,
checks the blue band and line stop at the cutoff, reads the peak, the twin and
the top back through the axes, checks the one-group line only rises, reads the
meeting circle and the gap in the rationing figure, and the switch and the drop
in the incentive figure.

## Sources

Stiglitz and Weiss (1981), read for Theorems 1–5 and 7 and Figure 1 (text via a
course copy; the theorem statements were checked against it). Arnold and Riley
(2009), from its abstracts and Arnold's 2005 discussion paper. De Meza and Webb
(1987) and Bester (1985) from their abstracts and later summaries.

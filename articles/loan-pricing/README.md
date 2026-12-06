# loan-pricing (Cb1)

Credit row 1, `credit/banking`, Stage 1 of the credit curriculum slate (project
doc `claude/credit-curriculum-slate.md`). Built 6–7 December 2026 in the cloud
container. Needs Fm9 (`capital-structure`); the IRB formula is explained inline
(Ci1, `irb-risk-weight-function`, comes later in reading order).

**Kind:** model (the IRB corporate formula, CRR Art. 153 under CRR3, plus a
RAROC-style price). **Shape:** question first → lab → build-up: a guess card,
then `PriceLab` (the hook: one loan's rate as a stacked bar on a fixed axis and
the credit part as a 100% bar, one slider for the chance of default) → two
costs with different shapes (`CostCurves`: EL and capital cost on log–log axes,
LGD slider) → why the equity flattens (`BadYear`: the 1-in-1,000-year PD
against the long-run PD) → what decides the crossing (`CapitalPrice`: equity
ratio and premium sliders, capital's share of the credit margin) → a longer
loan (`MaturityFigure`: capital cost relative to one year, three borrowers) →
the maths → costs.

## The model

rate = funding (4%) + running costs (0.3%) + PD × LGD + premium × ratio × RW,
RW = 12.5 K, K = LGD × (PD₉₉.₉ − PD) × MA, with the corporate correlation (24%
→ 12%) and maturity adjustment. LGD 40% (F-IRB senior unsecured to companies
under CRR3), M 2.5, equity 16% of risk-weighted assets (DNB's CET1 expectation
in 2026 was about 16.4%), equity costing 8 points over funding. PD on a grid
from CRR3's 0.05% floor to 20%.

## Claims and verdicts

| Received claim | Verdict |
|---|---|
| The credit part of a rate pays for expected loss; twice the PD, about twice the margin | At PD 0.1%: EL 4 bp, capital cost 34 bp, 89% of the 38 bp credit margin; rate 4.68%; 4.22 kr of equity per 100 kr, 105 years of expected loss. Doubling the PD raises the credit margin 54% (checked at 0.1% → 0.2%). At 10%: EL 400 bp, capital 220 bp |
| Capital is a modest add-on | Only for weak borrowers. The costs cross at PD 3.96% |
| Collateral mainly cuts the expected-loss part | LGD multiplies both parts (identity): the crossing is the same at every LGD and capital's share of the margin doesn't move. At LGD 20%: 2 bp and 17 bp |
| Capital rises in proportion to risk | Capital cost / EL = 12.5 × c × MA × (m − 1) (identity at every PD and LGD), 8.4 for our company. The bad-year multiplier m is 34 at 0.1% (3.42%), 14 at 1% (14%), 4.1 at 10% (41%), so equity per unit of EL falls along the whole grid |
| (the crossing) | Depends on c = ratio × premium alone (identity across the sliders): 1.28% → 3.96%; 0.96% (12% × 8 or 16% × 6) → 2.65%; 1.6% → 5.51%; rises with c everywhere |
| A longer loan costs about the same per year | MA = 1 at one year for every PD; at PD 0.1% the capital cost goes 21 → 55 bp from one year to five (×2.57), ×1.69 at 1%, ×1.26 at 10% |
| (the floor and the formula) | The risk weights match the Basel Committee's illustrative corporate table (LGD 45%, M 2.5) to 0.004 points; the bad-year PD equals the 99.9% quantile of Vasicek's distribution (bisection) and a million sampled economies; the 0.05% floor gives our loan 17.5% |
| (conclusion) | A 10% rise in the price of capital raises credit margins by 8.9% at PD 0.1%, 7.2% at 1%, 3.5% at 10% |

## Numbers on the page

`verify/check-numbers.mjs` (72 checks) re-derives every number in page order
from `src/irb.js`. `verify/check-browser.mjs` (108 checks at 390px and 1280px)
reads the stacked bar back through its axis, checks the credit split, puts the
crossing circle on both lines and asserts it doesn't move sideways at LGDs of
10%, 20% and 75% while the lines do, reads the bad-year dot and ring back on
log axes, draws the same line and circle at 12% × 8 points and 16% × 6 points,
and reads the maturity lines at five years.

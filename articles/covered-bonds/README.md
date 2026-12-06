# covered-bonds

**The cover behind a covered bond.** Credit row 3 (Cb3). A Norwegian mortgage
company's cover pool on the day the quarterly revaluation arrives: each home
loan counts only up to 80% of its home's value, so a fall in house prices takes
cover only from the loans it pushes past the limit, and only the part past it.
Concept with an institutional parameter; case first.

The pool is ours: 1,000 equal loans of 2.4 million kroner, LTVs in five bands
(10–40% 20%, 40–50% 15%, 50–60% 18%, 60–70% 22%, 70–80% 25%), average 54.7%,
behind 2 billion kroner of bonds (120% cover); the bank holds 1,250 such loans.
Everything is in `src/cover.js`, in closed form.

## Claims and verdicts

Asserted in `verify/check-numbers.mjs`.

| Received claim | Verdict |
|---|---|
| The slate's hypothesis: for a book bunched at 60–75% LTV, a 20% price fall removes clearly more than 20% of eligible value | **Refuted for every pool.** Each loan's eligible part min(B, 0.8(1−d)V) is at least (1−d)·min(B, 0.8V), so E(d) ≥ (1−d)E(0); checked on 2,000 random pools, loans already past the limit included. The 60–75% book loses 5.66% at a 20% fall |
| The cover falls with house prices: a 20% fall takes a fifth of it | Our pool loses 4.2% (101 million kroner of 2.4 billion) at 20%, 9.6% at 30%, 17.0% at 40%. More than a third of the loans are past the limit at 20%, and each loses only its part past it (a loan at 70% ends at 87.5% and still counts for 91%) |
| The average LTV is the room: at 54.7%, prices can fall 31.6% before the limit bites | The limit bites loan by loan. Our top loans sit at 80% and lose from the first point; a pool bunched within four points of the same average loses nothing until 26.6%, then faster (0.8% at 30% against our 9.6%). Their losses meet at a 49.6% fall, past which the spread pool keeps more |
| A 20% cushion over the bonds lasts a 12.5% fall (1 − 1.05/1.2) | Lasts to 34.3% before cover reaches the legal 105% (bunched: 40.3%); at 40% our cover is under the bonds |
| When cover falls, the bondholders bear it | The issuer must restore it. Keeping 120% with loans like the pool's takes 1.33 kr of loans per krone of bonds at a 30% fall (1.20 before), 88.5% of the bank's loans pledged (80% before), and the bank runs out at a 43.4% fall. Keeping only 105%, nothing moves until 34.3%, and the bank runs out at 53.2% |

Identities, not tolerances: the closed form equals 100,000 loans counted one by
one; the slope −E′(d) equals 0.8 times the value of the homes whose loans are
past the limit.

## Quoted, not derived

The 80% limit, loan by loan, for the whole life of the loan (CRR Art. 129(1c),
inserted by Regulation (EU) 2019/2160); 75% in Norway before 8 July 2022; the
5% minimum over the bonds' nominal value (finansforetaksforskriften § 11-7);
defaulted loans don't count (§ 11-4); only specialised credit institutions
issue covered bonds in Norway, and most issuers revalue every home quarterly
with an automated valuation model (ECBC Fact Book, Norway chapter); covered
bonds are about half of Norwegian banks' market funding (Finansdepartementet,
17 December 2021). Read 6 December 2026.

## Commands

- `npm install`, `npm run build`, `npm run check`
- `./verify/ship.sh`, then the browser checks in `verify/check-browser.mjs`
  against the extracted tarball (port 8798)

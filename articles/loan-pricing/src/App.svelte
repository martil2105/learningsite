<script>
  /* App.svelte for loan-pricing */
  import "./finance.css";
  import Meta from "./Components/Meta.svelte";
  import Logo from "./Components/Logo.svelte";
  import Title from "./Components/Title.svelte";
  import Conclusion from "./Components/Conclusion.svelte";
  import Resources from "./Components/Resources.svelte";
  import Figure from "./Components/Figure.svelte";
  import GuessCard from "./Components/GuessCard.svelte";
  import PriceLab from "./Components/PriceLab.svelte";
  import CostCurves from "./Components/CostCurves.svelte";
  import BadYear from "./Components/BadYear.svelte";
  import CapitalPrice from "./Components/CapitalPrice.svelte";
  import MaturityFigure from "./Components/MaturityFigure.svelte";
  import katexify from "./katexify.js";

  const rateEq = katexify("\\text{rate} = f + \\text{costs} + \\text{PD} \\times \\text{LGD} + 12.5 \\, c \\, K", true);
  const kEq = katexify(
    "K = \\text{LGD} \\times (\\text{PD}_{\\text{bad}} - \\text{PD}) \\times \\text{MA}, \\qquad \\text{PD}_{\\text{bad}} = N\\!\\left(\\frac{N^{-1}(\\text{PD}) + \\sqrt{R} \\, N^{-1}(0.999)}{\\sqrt{1 - R}}\\right)",
    true
  );
  const splitEq = katexify(
    "\\text{PD} \\times \\text{LGD} + 12.5 \\, c \\, K = \\text{LGD} \\times \\left[ \\, \\text{PD} + 12.5 \\, c \\, \\text{MA} \\, (\\text{PD}_{\\text{bad}} - \\text{PD}) \\, \\right]",
    true
  );
</script>

<Meta />

<div class="page-wrap">
  <Logo />
  <Title />

  <main class="content-container">
    <section class="body-text">
      <p>
        Let's say we run the lending desk at a bank, and a company asks to borrow 100 million kroner for a few years. It's a sound business.
        Our analysts put its chance of defaulting in any given year at 0.1%, and if it did default, we'd expect to lose 40% of what we lent.
        What interest rate should we ask for?
      </p>
      <p>
        The usual answer starts with what the money costs us and adds something for the risk, and the part for the risk is often described
        as covering the losses we expect. For a borrower like ours, though, the losses we expect turn out to be a small part of the answer.
        Most of what we charge for credit risk pays for something else: the equity our bank has to hold in case this turns out to be a very
        bad year.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Four parts of a rate</h3>
      <p>
        Let's build the rate up from its parts. First, we have to raise the money, and our bank's <span class="bold">funding rate</span> is 4%
        a year. Second, someone has to arrange the loan and keep an eye on it, which costs us about 0.3% of the loan a year.
      </p>
      <p>
        Third, some loans go bad. The <span class="bold">expected loss</span> is the chance of default, called the
        <span class="bold">PD</span> (probability of default), times the share of the loan we'd lose if it happened, called the
        <span class="bold">LGD</span> (loss given default). For our company that's 0.1% times 40%, or 0.04% of the loan a year. A
        <span class="bold">basis point</span> is a hundredth of a percentage point, so that's 4 basis points, and we'll count the small parts
        of the rate that way.
      </p>
      <p>
        The fourth part is the easiest to forget. Regulators don't let a bank fund its loans with borrowed money alone, because a bank with
        nothing in reserve fails the first time its losses come in above average. So our bank holds <span class="bold">equity</span>, money
        from its shareholders that takes losses before anyone else does. How much it holds depends on the loan. A formula from the regulators
        turns each loan's PD and LGD into a <span class="bold">risk weight</span>, and our bank holds equity worth 16% of its loans'
        risk-weighted amounts. That's close to what Finanstilsynet, the Norwegian supervisor, expects of the country's largest bank. We'll
        treat the formula as given for now and take it apart in a later article.
      </p>
      <p>
        Equity costs more than borrowed money, since shareholders are the first to lose and want paying for it. Let's say each krone of equity
        costs us 8 points a year more than a krone of funding. The <span class="bold">capital cost</span> of a loan is the equity it needs
        times those 8 points. Here's a question before we add the four parts up.
      </p>
    </section>

    <GuessCard />

    <section class="body-text">
      <p>
        You can see the whole rate in the chart below. The first bar adds up the four parts, and the second bar splits the part for credit risk
        in two.
      </p>
    </section>

    <Figure id="fig-price" title="The rate on one loan" sub="Drag the chance of default.">
      {#snippet children(w)}
        <PriceLab width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The blue part of each bar is what we charge for the equity, and the pink part is what we charge for the losses we expect.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        At a 0.1% chance of default, our rate comes to 4.68%. That's 4% for funding, 0.3% for running costs, 4 basis points for the expected
        loss and 34 basis points for the equity. For every 100 kroner we lend, we hold 4.22 kroner of equity, which is 105 years of expected
        losses. So 89% of what we charge for credit risk pays for the equity.
      </p>
      <p>
        If you drag the chance of default up, you'll see the expected loss grow quickly and the capital cost grow slowly. At 10%, the expected
        loss is 400 basis points a year and the capital cost is 220, so now the expected loss is the bigger part.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Two costs with different shapes</h3>
      <p>
        The chart below plots both costs against the chance of default. Both axes are on a log scale, so a borrower ten times as risky sits
        one step further along, and a cost ten times as large sits one step higher.
      </p>
    </section>

    <Figure id="fig-costs" title="Expected loss against the cost of equity" sub="Drag the loss given default.">
      {#snippet children(w)}
        <CostCurves width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">Both lines are in basis points a year. The circle marks the chance of default at which they're equal.</p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        On these axes the expected loss is a straight line, since it's proportional to the chance of default. The capital cost starts well
        above it and rises more slowly, so the two lines cross at a chance of default of 3.96%. Below that, most of the price of credit risk
        is the price of equity. Above it, most of the price is the losses we expect.
      </p>
      <p>
        Now try dragging the loss given default, and you'll see both lines move together. A lower LGD, which is what better collateral gives
        us, moves both lines down by the same step, and a higher one moves both up. At 20%, our company's expected loss halves to 2 basis points and its capital cost halves to 17. The crossing
        doesn't move at all, because the regulators' formula for the equity is itself proportional to the LGD, so the LGD multiplies both
        costs. Collateral makes a loan cheaper, but it can't turn a price that's mostly equity into one that's mostly expected loss.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Why does the equity flatten out?</h3>
      <p>
        The regulators' formula asks a question about a very bad year, the kind we'd expect about once in a thousand years. In a year like
        that, what share of borrowers like ours would default? Our equity has to cover the losses in that year beyond the ones we expected
        anyway.
      </p>
      <p>
        A bad year raises everybody's chance of default, but not by the same factor. The formula pictures each borrower's fortunes as partly
        its own and partly the economy's. It gives the economy a bigger say for the safest borrowers, through a
        <span class="bold">correlation</span> that runs from 24% for them down to 12% for the riskiest. A safe company also needs something
        unusual to go wrong before it defaults, and a deep recession is that kind of thing.
      </p>
    </section>

    <Figure id="fig-bad" title="The chance of default in a bad year" sub="Drag the long-run chance of default.">
      {#snippet children(w)}
        <BadYear width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The dashed line is an ordinary year, where the chance of default is its long-run value. The blue curve is the chance in the
          formula's bad year, and the line between the ring and the dot is how far it moves.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        For our company, a bad year takes the chance of default from 0.1% to 3.42%, which is 34 times as high. A company with a 1% chance goes
        to 14%, which is 14 times as high, and one with a 10% chance goes to 41%, only 4.1 times as high. The safest borrowers are the ones a
        bad year changes most, so they need the most equity for each krone of expected loss. If you drag the long-run chance up, you'll see the
        dot and the ring draw closer together. That's why the capital cost in the chart before this one starts so far above the expected loss
        and flattens as the chance of default rises.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What decides where they cross?</h3>
      <p>
        The crossing at 3.96% came from our two assumptions about equity: how much we hold, 16% of the risk-weighted amount, and what it costs,
        8 points over funding. Let's change them.
      </p>
    </section>

    <Figure id="fig-capital" title="Equity's share of the charge for credit risk" sub="Drag how much equity the bank holds and what it costs.">
      {#snippet children(w)}
        <CapitalPrice width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The blue line is the share of the charge for credit risk that pays for equity, and the grey line is where it starts. The circle marks
          where the share falls to a half.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        As you move the two sliders, you'll find that only their product matters. Let's call it the <span class="bold">price of capital</span>: 16% times
        8 points is 1.28% of a loan's risk-weighted amount each year. If you set the equity to 12% and leave the cost at 8 points, the price of
        capital falls to 0.96% and the crossing moves down to 2.65%. Setting 16% and 6 points gives the same price and the same crossing.
        Holding 20% at 8 points moves it up to 5.51%. So when regulators raise capital requirements, or shareholders want more for their risk,
        a wider band of borrowers ends up paying mostly for equity.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">A longer loan</h3>
      <p>
        So far our loan's maturity has been two and a half years, which is what the formula assumes unless a bank measures it. A longer loan
        gives the borrower more time to get into trouble before it's repaid, and the formula charges for that with a
        <span class="bold">maturity adjustment</span>. It's 1 for a loan of a year or less and grows with maturity up to five years, where it
        stops.
      </p>
    </section>

    <Figure id="fig-maturity" title="Capital cost against maturity" sub="Drag the maturity.">
      {#snippet children(w)}
        <MaturityFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">Each line shows a loan's capital cost as a multiple of a one-year loan to the same borrower.</p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        If you drag the maturity out to five years, you'll see the blue line climb fastest. For our company, going from a one-year loan to a
        five-year loan takes the capital cost from 21 to 55 basis points a year, 2.57 times as much. For a borrower with a 1% chance of default, the same move multiplies it by 1.69, and for one with a 10% chance by only 1.26. The
        regulators built the adjustment from a model of how a loan loses value when its borrower is downgraded before it's repaid. A good
        borrower has the furthest to fall, so the adjustment adds the most for good borrowers. For them, most of the extra rate on a longer loan
        is the price of extra equity.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">The maths</h3>
      <p>Let's write the whole price down. With a funding rate {@html katexify("f")} and a price of capital {@html katexify("c")}, the rate is</p>
      <div class="math-display">{@html rateEq}</div>
      <p>where {@html katexify("K")}, the capital per krone lent, is</p>
      <div class="math-display">{@html kEq}</div>
      <p>
        Here {@html katexify("N")} is the normal distribution, {@html katexify("R")} is the correlation and MA is the maturity adjustment. The
        12.5 turns {@html katexify("K")} into a risk weight, since it's one over 8%, the minimum share of risk-weighted assets a bank must hold
        as capital. The two parts that depend on credit risk add up to
      </p>
      <div class="math-display">{@html splitEq}</div>
      <p>
        The LGD sits outside the brackets, which is why collateral can't move the crossing, and the price of capital is the only thing about
        equity inside them. If we divide the capital cost by the expected loss, we get 12.5 × c × MA × (m − 1). Here m is the bad-year
        multiplier from the third chart, and for our company the ratio comes to 8.4. The regulators also put a floor under the PD: in the formula,
        no company's chance of default can be below 0.05%, which would give our loan a risk weight of 17.5%.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What this costs you</h3>
      <p>Our pricing was simple on purpose, and it left a few things out.</p>
      <p>
        First, we treated the 8-point premium for equity as fixed. As the article on capital structure showed, a firm with more equity is
        safer, so its equity costs less. Anat Admati and Martin Hellwig argue that the cost to society of making banks hold more equity is far
        smaller than the premium suggests. Part of the gap is real for the bank, though, because interest on debt reduces its taxes and
        dividends don't.
      </p>
      <p>
        Second, a bank doesn't have to price on the regulators' formula. Many use their own estimate of the capital a loan ties up, and measure
        each business by its <span class="bold">risk-adjusted return on capital</span>, or RAROC. Bank of America started building a system
        like that for all of its businesses in 1993.
      </p>
      <p>
        Third, rates are set in a market. Competition decides the margin a bank can get, so our sum tells us which loans earn the return our
        shareholders want at the price on offer.
      </p>
      <p>
        And finally, the formula isn't always what decides the equity. Banks that use their own models also face floors, such as a minimum
        average risk weight on Norwegian mortgages and an output floor that ties their risk-weighted assets to the simpler standardised approach.
        Once a floor binds, a loan's equity stops depending on its chance of default, and later articles in this sequence look at what that
        does to prices.
      </p>
    </section>

    <Conclusion />
    <Resources />
  </main>
</div>

<style>
  .page-wrap {
    min-height: 100vh;
  }
  :global(.body-text .body-header) {
    max-width: 100%;
  }
  :global(sub), :global(sup) {
    text-transform: none;
  }
  .content-container {
    max-width: 720px;
    margin: 0 auto;
    padding: 0 1rem 4rem 1rem;
  }
</style>

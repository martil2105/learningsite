<script>
  /* App.svelte for covered-bonds */
  import "./finance.css";
  import Meta from "./Components/Meta.svelte";
  import Logo from "./Components/Logo.svelte";
  import Title from "./Components/Title.svelte";
  import Conclusion from "./Components/Conclusion.svelte";
  import Resources from "./Components/Resources.svelte";
  import Figure from "./Components/Figure.svelte";
  import GuessCard from "./Components/GuessCard.svelte";
  import PoolLab from "./Components/PoolLab.svelte";
  import KinkFigure from "./Components/KinkFigure.svelte";
  import SpreadFigure from "./Components/SpreadFigure.svelte";
  import TopUpFigure from "./Components/TopUpFigure.svelte";
  import katexify from "./katexify.js";

  const coverEq = katexify("E(d) = \\sum_i \\min\\big(B_i,\\; 0.8\\,(1-d)\\,V_i\\big)", true);
  const boundEq = katexify("E(d) \\;\\ge\\; (1-d)\\,E(0)", true);
  const slopeEq = katexify("-E'(d) = 0.8 \\sum_{i \\,\\text{past the limit}} V_i", true);
</script>

<Meta />

<div class="page-wrap">
  <Logo />
  <Title />

  <main class="content-container">
    <section class="body-text">
      <p>
        It's the start of a new quarter at our mortgage company, and a fresh value has just come in for every home we've lent against. House
        prices have fallen. Our company belongs to a Norwegian savings bank, and it does one thing. It holds home loans bought from the bank and
        pays for them by selling <span class="bold">covered bonds</span>, which are bonds whose buyers have the first claim on those loans if
        we can't pay them. In Norway only a specialised company like ours may issue them, and covered bonds make up about half of what
        Norwegian banks borrow in the markets.
      </p>
      <p>
        The loans behind our bonds are called the <span class="bold">cover pool</span>, and the new home values decide how much of it still
        counts. So our question this morning is a practical one. How much cover did the fall in prices just take from us?
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">How much of a loan counts</h3>
      <p>
        A loan's <span class="bold">loan-to-value ratio</span>, or LTV, is what the borrower still owes divided by what the home is worth
        today. A loan of 2.4 million kroner on a home worth 4 million has an LTV of 60%. The rules let a home loan count toward our cover only
        up to 80% of the home's value. They apply that limit loan by loan, for the whole life of the loan. So a loan whose LTV climbs past 80%
        stays in our pool, but only the part up to the limit counts. Until July 2022, Norway's limit was 75%.
      </p>
      <p>
        Our cover also has to be worth more than our bonds. The law says it must exceed the bonds' face value by at least 5%, and we've promised
        our bond buyers more than that: cover of 120% of the bonds. Our pool holds 1,000 loans of 2.4 million kroner each, which is 2.4 billion
        in all, behind 2 billion of bonds. The loans' LTVs run from 10% up to the limit, and their average is 54.7%.
      </p>
      <p>
        Here's the sum most of us would do first. If our average loan is at 54.7%, prices can fall by 31.6% before it reaches 80%, so a smaller
        fall shouldn't touch our cover at all. Let's put that to the test.
      </p>
    </section>

    <GuessCard />

    <section class="body-text">
      <h3 class="body-header">The new values come in</h3>
      <p>
        Let's revalue our pool. In the figure below, each bar stands for ten of our loans, lined up from the lowest LTV to the highest, and its
        height is their LTV at the new home values. If you drag the slider to lower house prices, you'll see every bar grow, because the
        same debt now sits on a cheaper home. Any part of a bar above the 80% line stops counting.
      </p>
    </section>

    <Figure id="fig-pool" title="Our pool after a fall in house prices" sub="Drag the fall in house prices.">
      {#snippet children(w)}
        <PoolLab width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          Each bar is ten loans, and its pink top is the part past the limit. Below, the blue curve is our cover as a share of the bonds, and the
          dashed line is where it would be if it fell in step with prices. The open circles mark where each reaches the legal minimum.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        If you stop the slider at 20%, you'll see that more than a third of our loans have crossed the line, yet we keep almost all of our cover. That's because a loan that
        crosses keeps everything below the line and loses only the part above it, which starts out small. A loan at 70% before the fall, for
        example, ends up at 87.5% and still counts for 91% of what's owed.
      </p>
      <p>
        The curve shows where this leaves our promise. If our cover fell in step with prices, a fall of 12.5% would take us from 120% of the
        bonds down to the legal 105%. Our pool doesn't get there until prices have fallen 34.3%. Notice, too, that the curve steepens as the fall
        deepens, because more of our loans are past the line. At a 40% fall our cover is below the bonds themselves.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">One loan at a time</h3>
      <p>
        Why does the cover bend like that? Let's look at a single loan. As long as its LTV stays under 80%, the whole loan counts, however far
        prices fall. Once a fall pushes it over, the part that counts is 80% of the home's value, and that falls in step with prices. So each
        loan's cover is flat, then a straight line down, with a kink where it meets the limit.
      </p>
    </section>

    <Figure id="fig-kink" title="One loan's cover as prices fall" sub="Drag the loan's LTV before the fall.">
      {#snippet children(w)}
        <KinkFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The blue line is the part of one 2.4 million kroner loan that counts, and the dot is its kink. The grey lines are loans that start at
          other LTVs.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        The kink comes at a fall of one minus the loan's LTV divided by 80%. A loan at 64% reaches it after a 20% fall, and a loan at 40% only
        after a fall of half. If you drag the LTV down, you'll see the kink move right. Our pool's cover is the sum of a thousand of these lines, each with its kink in its own place. The first loans to
        kink are the ones with the highest LTVs, and more join them as the fall goes on, which is why the total bends.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Same average, different pools</h3>
      <p>
        This is where our first sum went wrong. It treated the pool as if every loan sat at the average of 54.7%, so it waited until a 31.6%
        fall for the first kink. In our pool, though, the loans with the highest LTVs kink almost at once, and the ones near 10% never kink in
        any fall we'd worry about.
      </p>
      <p>
        To see how much the spread matters, let's compare our pool with one that has the same average LTV but every loan within four points
        of it. You can switch between the two in the figure.
      </p>
    </section>

    <Figure id="fig-spread" title="Two pools with the same average LTV" sub="Switch between the pools.">
      {#snippet children(w)}
        <SpreadFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The top panel shows how the selected pool's loans are spread, with the other pool in outline. The bottom panel shows the share of
          cover each pool has lost, and the open circle is where the two losses meet.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        The bunched pool loses nothing at all until a fall of 26.6%, when its highest loans reach the limit. Then it loses cover quickly,
        because its loans cross together. Ours starts losing at once, but slowly. At a 30% fall we've lost 9.6% of our cover and the bunched
        pool has lost less than 1%. The two losses only meet at a fall of 49.6%. Past that, our pool keeps more, because its loans at low LTVs
        sit on homes worth several times what's owed on them.
      </p>
      <p>
        So the average LTV doesn't tell us when cover starts to go. The top of the spread does, and the rest of it decides how fast cover goes
        after that. That's why it's worth reading a pool's whole spread of LTVs, and not just its average.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What the bank does next</h3>
      <p>
        So far we've let our cover fall and watched. In practice we'd have to act. If cover drops below 105% we're breaking the law, and if it
        drops below the 120% we promised, we're breaking our word to the bond buyers. So we'd buy more loans from the bank and add them to the
        pool. Let's assume the new loans look like the ones already there, and that the bank holds 1,250 of them, 3 billion kroner in all, of
        which 2.4 billion are already ours.
      </p>
    </section>

    <Figure id="fig-topup" title="What a fall in prices takes from the bank" sub="Drag the fall, and switch the cover we keep.">
      {#snippet children(w)}
        <TopUpFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The bar is the bank's home loans, coloured if they're pledged to our pool and grey if they're free. The curves show how many kroner
          of loans sit behind each krone of bonds, with the dashed line where the bank has none left to give.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        If we keep our promise, a 30% fall means 1.33 kroner of loans behind every krone of bonds, up from 1.20, and 88.5% of the bank's home
        loans pledged to our pool, up from 80%. At a fall of 43.4% the bank has none left to add. If you switch to keeping only the legal 105%,
        you'll see that nothing moves until a fall of 34.3%, because our cushion takes the first part of the fall. After that, the loans go in
        just the same.
      </p>
      <p>
        Notice who has carried the fall so far. Our bond buyers haven't lost anything, since their cover is back where it was. The loans that
        moved are ones the bank's depositors and other lenders could have been paid from if it failed. In other words, the rest of the bank
        keeps our cover topped up, and that's part of what keeps covered bonds so safe. Only if our company itself failed would the bond
        buyers have to rely on the pool, and even then they'd keep a claim on the company for anything the pool didn't cover.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">The maths</h3>
      <p>
        Let's write our cover down. Loan {@html katexify("i")} has a balance {@html katexify("B_i")} on a home worth {@html katexify("V_i")},
        and prices fall by a share {@html katexify("d")}. The cover is the sum, over our loans, of the part of each that counts:
      </p>
      <div class="math-display">{@html coverEq}</div>
      <p>
        Each term is one of the kinked lines from earlier, and none of them ever falls faster than in proportion to prices. To see why, notice
        that {@html katexify("B_i")} is at least {@html katexify("(1-d)B_i")}, so each term is at least the minimum of
        {@html katexify("(1-d)B_i")} and {@html katexify("0.8(1-d)V_i")}, which is {@html katexify("1-d")} times the loan's cover before the
        fall. Adding up the loans gives the same bound for the whole pool:
      </p>
      <div class="math-display">{@html boundEq}</div>
      <p>
        How fast the cover falls depends only on the loans already past the limit, since every other loan's term is flat:
      </p>
      <div class="math-display">{@html slopeEq}</div>
      <p>
        A small fall takes cover only through the few loans at the top of the pool, and the rate grows as more of them cross. The fall that
        brings us down to the legal minimum is the {@html katexify("d")} at which {@html katexify("E(d) = 1.05\\,D")}, where
        {@html katexify("D")} is the face value of our bonds. We find it by searching along the curve, since there's no neat formula for it.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What this costs you</h3>
      <p>
        Our pool is simple in four ways that matter. First, we've lowered every home's value by the same share. Real falls differ by region and
        by kind of home, and a fall that lands hardest where LTVs are highest takes more cover than the same average fall spread evenly.
      </p>
      <p>
        Second, cover is measured at the values a valuation model gives, and most issuers update those values every quarter. In a fast fall
        the test reads the pool late, so the cover we report can be better than the cover we have.
      </p>
      <p>
        Third, nobody in our pool defaults. A loan in default stops counting altogether, so a downturn that brings defaults with the fall in
        prices takes more cover than our curves show. And finally, our top-up assumes the bank has loans like ours to add. If its free loans
        are mostly ones already near the limit, each adds less cover, and the bank runs out sooner.
      </p>
      <p>
        On the other side, the part of a loan above the limit isn't lost to the bond buyers. It stays in the pool, and if our company failed
        they'd collect it like any other payment. The limit decides what counts toward the test, not what the pool is worth to them, so the
        test is stricter than the money behind it.
      </p>
    </section>

    <Conclusion />
    <Resources />
  </main>
</div>

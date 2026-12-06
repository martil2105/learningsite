<script>
  /* App.svelte for stiglitz-weiss-1981 */
  import "./finance.css";
  import Meta from "./Components/Meta.svelte";
  import Logo from "./Components/Logo.svelte";
  import Title from "./Components/Title.svelte";
  import PaperCard from "./Components/PaperCard.svelte";
  import Conclusion from "./Components/Conclusion.svelte";
  import Resources from "./Components/Resources.svelte";
  import Figure from "./Components/Figure.svelte";
  import GuessCard from "./Components/GuessCard.svelte";
  import PoolLab from "./Components/PoolLab.svelte";
  import ReturnFigure from "./Components/ReturnFigure.svelte";
  import RationingFigure from "./Components/RationingFigure.svelte";
  import IncentiveFigure from "./Components/IncentiveFigure.svelte";
  import katexify from "./katexify.js";

  const cutEq = katexify("\\hat p(r) = \\frac{\\bar R - C}{1 + r - C}", true);
  const retEq = katexify("\\rho(p, r) = C + p \\, (1 + r - C) - 1, \\qquad \\rho(\\hat p, r) = \\bar R - 1", true);
  const swEq = katexify("1 + r = C + \\frac{\\bar R_{\\text{safe}} - \\bar R_{\\text{risky}}}{p_{\\text{safe}} - p_{\\text{risky}}}", true);
</script>

<Meta />

<div class="page-wrap">
  <Logo />
  <Title />

  <PaperCard>
    {#snippet cite()}
      Stiglitz, J. E. and Weiss, A. (1981), "Credit rationing in markets with imperfect information", <em>American Economic Review</em>,
      71(3), 393–410.
    {/snippet}
    {#snippet claims()}
      When a bank can't tell safe borrowers from risky ones, a higher rate can lower what it earns, by driving the safest borrowers away
      and by tempting the rest towards riskier projects. So a bank with more applicants than money may turn some away instead of raising
      its rate.
    {/snippet}
    {#snippet rebuild()}
      The argument about who applies, with two groups of borrowers whose projects earn the same on average, our bank's return at every
      rate, and the example where one borrower chooses between two projects.
    {/snippet}
    {#snippet later()}
      Arnold and Riley proved that in the model about who applies, the return can't peak in the middle, so rationing needs a second loan
      rate. De Meza and Webb found too much lending under other assumptions, and Bester showed that collateral can sort borrowers.
    {/snippet}
  </PaperCard>

  <main class="content-container">
    <section class="body-text">
      <p>
        Let's say we run a bank that lends to small firms, and this year more firms want to borrow than we have money for. The usual advice is
        to raise our rate until the queue shrinks to what we can lend. That's how most markets work, and it's what a first course in economics
        would lead us to expect.
      </p>
      <p>
        Joseph Stiglitz and Andrew Weiss argued in 1981 that a bank might sensibly not do that. If we can't tell safe borrowers from risky
        ones, a higher rate changes who applies, and it can leave us earning less on each loan. So a bank with a queue may prefer to turn some
        applicants away, even ones who'd happily pay more. That's called <span class="bold">credit rationing</span>: among applicants who look
        the same to us, some get a loan and others don't.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Who applies at a higher rate?</h3>
      <p>
        Let's build their world. Each of our applicants wants to borrow a million kroner for a project that costs a million kroner. Every
        project returns 10% on average, but some are riskier than others. A project succeeds with some chance, and then it pays enough to make
        the average 10%. If it fails, it's worth nothing. Each borrower also pledges collateral worth half the loan, which we keep if her
        project fails.
      </p>
      <p>
        Our borrowers come in two groups. Six in ten of them run safe projects, which succeed between 96% and 100% of the time, and the rest
        run risky projects that succeed between 82% and 86% of the time. We can't see a borrower's group or her chance of success, so we have
        to offer everyone the same rate.
      </p>
      <p>
        Now let's look at it from the borrower's side. If her project succeeds she pays us back and keeps the rest, and if it fails she loses
        her collateral and walks away from the loan. So she keeps the upside and shares the downside with us, and the riskier her project, the
        more that's worth to her. As our rate rises, the first borrowers to decide that a loan isn't worth it are the safest ones. That's
        Stiglitz and Weiss's second theorem: as the rate goes up, the safest applicants are the first to stop applying. Here's a question
        before we look at the numbers.
      </p>
    </section>

    <GuessCard />

    <section class="body-text">
      <p>
        In the chart below, the first panel shows our borrowers by their chance of success, and the second shows what we expect to earn from
        each of them.
      </p>
    </section>

    <Figure id="fig-pool" title="Who applies at our rate" sub="Drag the loan rate.">
      {#snippet children(w)}
        <PoolLab width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          Blue borrowers apply at this rate and grey ones don't. The circle marks the borrower who's only just willing to apply.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        At 10%, everyone applies and we earn 5.44% on each krone we lend. Notice that the safest borrower, whose project can't fail, is only
        just willing to borrow. If you drag the rate to 12%, four in five of the safe group drop out, so only 52% of our firms still apply. The
        average chance of success among our applicants falls from 92.4% to 86.8%, and what we earn falls to 3.81%. By 12.5% the safe group has
        gone completely.
      </p>
      <p>
        The second panel shows something neat. The borrower who's only just willing to apply, at the circle, hands us 10%, the average return
        on every project. That's because her expected profit is zero, so all of what her project earns on average comes to us. Everyone riskier
        keeps something for themselves and pays us less, which is Stiglitz and Weiss's third theorem: the riskier the loan, the less we expect
        to earn from it.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">The hill in the paper</h3>
      <p>
        Stiglitz and Weiss drew what a bank earns against its rate as a hill. It rises, reaches a peak, and then falls, because beyond some
        point the borrowers we lose are worth more than the extra interest. The chart below draws our bank's return at every rate.
      </p>
    </section>

    <Figure id="fig-return" title="What we earn at each rate" sub="Switch the population of borrowers.">
      {#snippet children(w)}
        <ReturnFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The blue line is what we earn per krone lent, and the dashed line is the average return on every project. The pink dot marks the
          rate above the dip that earns as much as the peak before it.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        With our two groups, the curve climbs to 5.44% at 10% and then falls as the safe group leaves, down to 2.50% at 12.5%. That's the hill,
        and it's their fourth theorem: when borrowers come in distinct groups, what the bank earns drops each time a group stops applying.
        But the curve doesn't stay down. With only the risky group left, a higher rate just means more interest, and as the riskiest borrowers
        drop out too, our return climbs all the way to 10% at 23.2%, the highest rate anyone will pay. At that rate the only borrowers left
        are the ones who are only just willing to apply, and each of them hands us 10%.
      </p>
      <p>
        That isn't a quirk of our numbers. Lutz Arnold and John Riley proved in 2009 that in Stiglitz and Weiss's model, with borrowers spread
        across a range of risks, the return can't be a hill with its top in the middle. Its highest point is the highest rate at which anyone
        borrows, though it can dip on the way, as ours does. If you switch to a single spread-out group, with the same range of risks, you'll
        see that the dip disappears and the return simply rises with the rate.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">Rationing, and a second rate</h3>
      <p>
        So where does rationing come from? Let's say depositors give us more money the more we can pay them, from nothing when we can pay 2%
        to enough for every applicant when we can pay 8%. The chart below compares how many firms apply with how many we can fund.
      </p>
    </section>

    <Figure id="fig-ration" title="Applicants and the money to lend them" sub="Drag the loan rate.">
      {#snippet children(w)}
        <RationingFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The blue line is the share of firms that apply, and the pink line is the share we can fund at the return each rate earns. The
          circle is where they meet.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        At 10%, every firm applies but we can fund only 57% of them, so 43% are turned away, though many of them would pay more. If you drag
        the rate up, you'll see the queue clear at 14.8%, where only the risky group applies, but there we'd earn just 4.40% a krone. A bank that wants to earn
        as much as it can prefers 10% and the queue, and that's Stiglitz and Weiss's credit rationing. Their fifth theorem says that when the return
        peaks in the middle of its range, some supply of deposits leads to a queue like this one.
      </p>
      <p>
        Look back at the chart of what we earn, though. The curve passes 5.44% a second time, at 16%, the pink dot. A lender earns as much at
        16% as at 10%, so the risky firms turned away at 10% can borrow at 16% instead. In our example, the only firms left without a loan are
        safe ones, which would pay a little more than 10% but not 16%. Arnold and Riley showed that this is general: if credit is rationed in
        this model, there must be at least two loan rates, and everyone willing to pay the higher one gets a loan. Their numerical work also
        found that unless the mix of borrowers is rather special, the two-rate outcome is unlikely.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">When the rate changes the project</h3>
      <p>
        Stiglitz and Weiss had a second reason why a higher rate can hurt us, which is that it can change what a borrower does with the money.
        Let's give one borrower a choice of two projects. The safe one succeeds 98% of the time and returns 12% on average. The risky one
        succeeds 78% of the time and returns only 0.4% on average, but it pays more when it works.
      </p>
    </section>

    <Figure id="fig-incentive" title="One borrower, two projects" sub="Drag the loan rate.">
      {#snippet children(w)}
        <IncentiveFigure width={w} />
      {/snippet}
      {#snippet caption()}
        <p class="caption">
          The first panel shows the borrower's expected profit from each project, and the second shows what we earn from her loan. The circle
          marks the rate at which she switches.
        </p>
      {/snippet}
    </Figure>

    <section class="body-text">
      <p>
        At low rates she picks the safe project, and we earn more as our rate rises, up to 6.84% at 8%. Just above 8% the risky project becomes
        worth more to her, because a higher rate takes the most from the project that repays most often. She switches, and our return drops to
        −4.76%. If you keep dragging, you'll see it climb again, but only to 0.4% at 14.6%, the highest rate she'll pay. That's Stiglitz and
        Weiss's seventh theorem at work: a higher rate pushes a borrower who's on the fence towards the project that fails more often.
      </p>
      <p>
        Here the hill is real, with its top in the middle at 8%. That's because the risky project earns less on average, which it has to here.
        If both projects earned the same on average, she'd always prefer the risky one, since she keeps its upside and shares its downside with
        us.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">The maths</h3>
      <p>
        Let's write the model down. A borrower whose project succeeds with chance {@html katexify("p")} applies at rate
        {@html katexify("r")} when her expected profit is at least zero, which happens when {@html katexify("p")} is at most a cutoff:
      </p>
      <div class="math-display">{@html cutEq}</div>
      <p>
        Here {@html katexify("\\bar R")} is what a project pays on average per krone, 1.1 for us, and {@html katexify("C")} is the collateral,
        0.5. What we expect back from her, per krone lent, is {@html katexify("\\rho")}:
      </p>
      <div class="math-display">{@html retEq}</div>
      <p>
        It rises with {@html katexify("p")}, and at the cutoff it comes to the projects' average return, whatever the rate. Our return at rate
        {@html katexify("r")} is the average of {@html katexify("\\rho")} over the applicants. As the rate rises towards the highest one anyone
        pays, the applicants shrink to the borrowers at the cutoff, so our return climbs back to {@html katexify("\\bar R - 1")}. With two
        projects, the borrower is indifferent where
      </p>
      <div class="math-display">{@html swEq}</div>
      <p>which comes to 8% for our pair.</p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What came later</h3>
      <p>
        Stiglitz shared the 2001 Nobel prize in economics for work on markets where one side knows more than the other, and credit rationing is
        one of the best-known examples of that work. The paper's central point is that interest rates can't be counted on to clear loan markets
        by themselves. What later work questioned is how often the model produces rationing, and which way the failure goes.
      </p>
      <p>
        First, David de Meza and David Webb looked in 1987 at lenders who know what projects pay when they succeed, but not how likely they
        are to succeed. There the problem flips: too many projects get funded, and a higher rate would help.
      </p>
      <p>
        Second, Helmut Bester showed in 1985 that banks can sort borrowers by offering a choice of contracts. Safe borrowers accept more
        collateral in return for a lower rate, risky ones prefer a higher rate with less collateral, and when borrowers have enough to pledge,
        nobody is turned away.
      </p>
      <p>
        And third, there's the result we rebuilt here. Arnold and Riley showed that the hill can't have its top in the middle in the basic model,
        so rationing there needs two rates, and they found it unlikely.
      </p>
    </section>

    <section class="body-text">
      <h3 class="body-header">What this costs you</h3>
      <p>Our version kept the model's assumptions, and a few of them matter.</p>
      <p>
        First, everyone is risk-neutral and there's only one period. Real borrowers care about losing their collateral, and real banks lend to
        the same firms again and again, learning about them as they go.
      </p>
      <p>
        Second, we assumed we can't tell borrowers apart at all. Real banks score applicants, read their accounts and watch how they handle
        their loans, which is the subject of the next stage of this sequence. Screening doesn't remove the problem, but it narrows the range of
        risks a bank has to treat alike.
      </p>
      <p>
        Third, our deposits rose in a straight line we made up, and the rate at which the queue clears depends on it.
      </p>
      <p>
        And finally, the example with two projects needed a risky project that earns less on average. That's plausible, but it's an
        assumption, not a result.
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

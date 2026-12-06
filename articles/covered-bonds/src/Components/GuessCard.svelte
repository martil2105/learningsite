<script>
  /* The question before the lab: how much cover does a 20% fall take? */
  import { POOLS, POOL_BN, lostShare } from "../cover.js";
  import { pct } from "../format.js";
  let picked = $state("");
  const lost = lostShare(POOLS.spread, 0.2);
  let answer = $derived(
    (picked === "few" ? "That's right." : "About 4%.") +
      ` A 20% fall takes ${pct(lost, 1)} of our cover, ${Math.round(lost * POOL_BN * 1000)} million kroner out of 2.4 billion.` +
      " It isn't nothing, because our loans with the highest LTVs cross the limit straight away. It's far from a fifth, because most of the pool stays under it."
  );
</script>

<div class="guess" id="guess">
  <p class="q">
    House prices fall 20% everywhere at once. How much of our pool's cover does that take?
  </p>
  <div class="buttons">
    <button type="button" data-g="none" class:on={picked === "none"} onclick={() => (picked = "none")}>None of it</button>
    <button type="button" data-g="fifth" class:on={picked === "fifth"} onclick={() => (picked = "fifth")}>About a fifth</button>
    <button type="button" data-g="few" class:on={picked === "few"} onclick={() => (picked = "few")}>About 4%</button>
  </div>
  {#if picked}
    <p class="a" id="guess-answer">{answer}</p>
  {/if}
</div>

<style>
  .guess { border: 2px solid var(--ink); background: white; padding: 1.1rem 1.3rem; margin: 1.8rem 0; }
  .q { font-weight: 700; margin: 0 0 0.8rem 0; font-size: 1.05rem; line-height: 1.45; }
  .buttons { display: flex; gap: 8px; flex-wrap: wrap; }
  button { font: inherit; font-size: 0.9rem; border: 1px solid #cfd3db; background: white; padding: 6px 14px; border-radius: 999px; cursor: pointer; color: var(--ink-soft); }
  button.on { background: var(--ink); color: white; border-color: var(--ink); }
  .a { margin: 0.9rem 0 0 0; font-size: 0.98rem; line-height: 1.5; }
</style>

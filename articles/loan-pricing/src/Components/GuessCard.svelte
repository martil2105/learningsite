<script>
  /* The question before the lab: how much does a safe loan's credit risk cost? */
  import { price } from "../irb.js";
  import { pct } from "../format.js";
  let picked = $state("");
  const p = price({ pd: 0.001 });
  let answer = $derived(
    (picked === "four" ? "That's right." : "It's more than that.") +
      ` We need about ${pct(p.credit, 2)} a year. Only ${pct(p.el, 2)} of it pays for the expected loss, and the other ${pct(p.cap, 2)} pays for the equity.`
  );
</script>

<div class="guess" id="guess">
  <p class="q">
    Our company has a 0.1% chance of defaulting in a year, and we'd lose 40% of the loan if it did, so the expected loss is 0.04% of the
    loan a year. On top of funding and running costs, how much should we charge for the credit risk?
  </p>
  <div class="buttons">
    <button type="button" data-g="el" class:on={picked === "el"} onclick={() => (picked = "el")}>About 0.04%, the expected loss</button>
    <button type="button" data-g="tenth" class:on={picked === "tenth"} onclick={() => (picked = "tenth")}>About 0.1%</button>
    <button type="button" data-g="four" class:on={picked === "four"} onclick={() => (picked = "four")}>About 0.4%</button>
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

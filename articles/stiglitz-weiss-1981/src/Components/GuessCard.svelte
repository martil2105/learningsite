<script>
  /* The question before the lab: does a higher rate earn the bank more? */
  import { POPS, pool } from "../sw.js";
  import { pct } from "../format.js";
  let picked = $state("");
  const a = pool(POPS.two, 0.1), b = pool(POPS.two, 0.12);
  let answer = $derived(
    (picked === "down" ? "That's right." : "It goes down.") +
      ` At 12% we'd earn ${pct(b.ret, 2)} on each krone, down from ${pct(a.ret, 2)}, because most of the safe group stops applying.`
  );
</script>

<div class="guess" id="guess">
  <p class="q">
    We lend at 10%, and more firms apply than we can fund. If we raise our rate to 12%, what happens to what we earn on each krone we lend?
  </p>
  <div class="buttons">
    <button type="button" data-g="up" class:on={picked === "up"} onclick={() => (picked = "up")}>It goes up</button>
    <button type="button" data-g="same" class:on={picked === "same"} onclick={() => (picked = "same")}>It stays about the same</button>
    <button type="button" data-g="down" class:on={picked === "down"} onclick={() => (picked = "down")}>It goes down</button>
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

<script>
  /*
    One loan of 2.4 million kroner: the part that counts as prices fall. It is
    flat at the whole loan until the loan's LTV reaches 80%, then 80% of the
    home's value, which falls in step with prices. Faint lines are loans at
    other LTVs; the dot is the kink of the highlighted one.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { LIMIT, LOAN_M, loanShare } from "../cover.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let ltv = $state(0.64);
  const H = 260, m = { top: 14, right: 18, bottom: 44, left: 46 };
  const DMAX = 0.7;
  let X = $derived(linear(0, DMAX, m.left, width - m.right));
  const Y = linear(0, 2.6, H - m.bottom, m.top);
  const DS = Array.from({ length: 141 }, (_, i) => (i * DMAX) / 140);
  const kinkOf = (l) => Math.max(0, 1 - l / LIMIT);
  const ptsFor = (l) => [...DS, kinkOf(l)].sort((a, b) => a - b).map((t) => [t, LOAN_M * loanShare(l, t)]);
  const FAINT = [0.4, 0.55, 0.7, 0.8];
  let faint = $derived(FAINT.map((l) => ({ l, d: pathOf(ptsFor(l).map(([t, v]) => [X(t), Y(v)])) })));
  let main = $derived(pathOf(ptsFor(ltv).map(([t, v]) => [X(t), Y(v)])));
  let kink = $derived(kinkOf(ltv));
  let at30 = $derived(LOAN_M * loanShare(ltv, 0.3));
</script>

<div class="controls">
  <Slider id="kf-ltv" label="The loan's LTV before the fall" min={0.3} max={0.8} step={0.01} bind:value={ltv} format={(v) => pct(v, 0)} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="The part of one loan that counts, against the fall in house prices" class="kink-panel">
  <g class="axis axis-y">
    {#each [0, 0.5, 1, 1.5, 2, 2.5] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{t.toFixed(1)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H - m.bottom} y2={H - m.bottom} />
    {#each [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7] as t (t)}
      <g transform="translate({X(t)},{H - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H - 6} text-anchor="middle">fall in house prices</text>
  </g>
  {#each faint as f (f.l)}
    <path class="faint-line" d={f.d} fill="none" stroke="#c3c9d1" stroke-width="1.4" />
  {/each}
  <path class="loan-line" d={main} fill="none" stroke="var(--c1)" stroke-width="2.6" />
  <circle class="kink" cx={X(kink)} cy={Y(LOAN_M)} r="5.5" fill="var(--c1)" stroke="white" stroke-width="1.5" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>million kroner of our loan that count</span>
  <span><i style="background:#c3c9d1"></i>loans at 40%, 55%, 70% and 80%</span>
</div>

<div class="readouts">
  <Readout id="kf-kink" label="Reaches the limit after a fall of" value={pct(kink, 0)} />
  <Readout id="kf-30" label="Counts at a 30% fall" value={`${at30.toFixed(2)} million kr`} />
</div>

<style>
  svg { display: block; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

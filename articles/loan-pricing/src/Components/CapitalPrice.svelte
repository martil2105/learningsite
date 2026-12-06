<script>
  /*
    Capital's share of the charge for credit risk against the chance of
    default. Two sliders, how much equity the bank holds and what it costs over
    funding; only their product (the price of capital) moves the line. The
    grey line is where the line starts, the circle is where the share is a half.
  */
  import { log, linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { price, crossover, PD_FLOOR, RATIO, PREMIUM } from "../irb.js";
  import { pct, pdFmt } from "../format.js";

  let { width } = $props();
  let ratio = $state(RATIO);
  let premium = $state(PREMIUM);
  const H = 260, m = { top: 14, right: 18, bottom: 44, left: 46 };
  let X = $derived(log(PD_FLOOR, 0.2, m.left, width - m.right));
  const Y = linear(0, 1, H - m.bottom, m.top);
  const PDS = Array.from({ length: 161 }, (_, i) => PD_FLOOR * Math.pow(0.2 / PD_FLOOR, i / 160));
  const MINOR = [0.0005, 0.002, 0.005, 0.02, 0.05, 0.2];
  const share = (p, r, q) => price({ pd: p, ratio: r, premium: q }).capShare;
  let ref = $derived(pathOf(PDS.map((p) => [X(p), Y(share(p, RATIO, PREMIUM))])));
  let line = $derived(pathOf(PDS.map((p) => [X(p), Y(share(p, ratio, premium))])));
  let cross = $derived(crossover({ ratio, premium }));
</script>

<div class="controls">
  <Slider id="cp-ratio" label="Equity held, of risk-weighted assets" min={0.08} max={0.2} step={0.01} bind:value={ratio} format={(v) => pct(v, 0)} width={300} />
  <Slider id="cp-prem" label="Its cost over funding" min={0.04} max={0.12} step={0.01} bind:value={premium} format={(v) => (100 * v).toFixed(0) + " points"} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="Capital's share of the charge for credit risk against the chance of default" class="share-panel">
  <g class="axis axis-y">
    {#each [0, 0.25, 0.5, 0.75, 1] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H - m.bottom} y2={H - m.bottom} />
    {#each MINOR as t (t)}<line class="minor" x1={X(t)} x2={X(t)} y1={H - m.bottom} y2={H - m.bottom + 3} />{/each}
    {#each [0.001, 0.01, 0.1] as t (t)}
      <g transform="translate({X(t)},{H - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pdFmt(t)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H - 6} text-anchor="middle">chance of default, a year</text>
  </g>
  <line class="half" x1={m.left} x2={width - m.right} y1={Y(0.5)} y2={Y(0.5)} stroke="var(--ink)" stroke-width="1" stroke-dasharray="4 3" />
  <path class="ref-line" d={ref} fill="none" stroke="#8a94a2" stroke-width="1.6" />
  <path class="share-line" d={line} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <circle class="cross" cx={X(cross)} cy={Y(0.5)} r="6" fill="white" stroke="var(--ink)" stroke-width="2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>with these settings</span>
  <span><i style="background:#8a94a2"></i>at 16% and 8 points</span>
</div>

<div class="readouts">
  <Readout id="cp-c" label="Price of capital" value={pct(ratio * premium, 2)} />
  <Readout id="cp-x" label="Equity is half the charge at" value={pct(cross, 2)} />
  <Readout id="cp-s" label="Equity's share at 0.1%" value={pct(share(0.001, ratio, premium), 0)} />
</div>

<style>
  svg { display: block; }
  svg line.minor { stroke: #b9c0c7; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

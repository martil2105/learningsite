<script>
  /*
    Expected loss (pink) and capital cost (blue) against the chance of default,
    both axes logarithmic, in basis points a year. The loss given default
    multiplies both, so dragging it moves both lines by the same distance on the
    log axis and leaves the crossing where it is.
  */
  import { log } from "../chart.js";
  import { pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { expectedLoss, capitalCost, crossover, PD_FLOOR } from "../irb.js";
  import { pct, bp, pdFmt } from "../format.js";

  let { width } = $props();
  let lgd = $state(0.4);
  const H = 300, m = { top: 26, right: 18, bottom: 44, left: 46 };
  let X = $derived(log(PD_FLOOR, 0.2, m.left, width - m.right));
  const Y = log(0.5, 2000, H - m.bottom, m.top);
  const PDS = Array.from({ length: 161 }, (_, i) => PD_FLOOR * Math.pow(0.2 / PD_FLOOR, i / 160));
  const MINOR = [0.0005, 0.002, 0.005, 0.02, 0.05, 0.2];
  let elPath = $derived(pathOf(PDS.map((p) => [X(p), Y(1e4 * expectedLoss(p, lgd))])));
  let capPath = $derived(pathOf(PDS.map((p) => [X(p), Y(1e4 * capitalCost(p, lgd))])));
  const cross = crossover();
  let cy = $derived(Y(1e4 * expectedLoss(cross, lgd)));
</script>

<div class="controls">
  <Slider id="cc-lgd" label="Loss given default" min={0.1} max={0.75} step={0.05} bind:value={lgd} format={(v) => pct(v, 0)} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="Expected loss and capital cost against the chance of default" class="cost-panel">
  <text class="unit" x={m.left - 6} y={m.top - 12} text-anchor="start">basis points a year</text>
  <g class="axis axis-y">
    {#each [1, 10, 100, 1000] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{t.toLocaleString("en-GB")}</text>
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
  <line class="cross-v" x1={X(cross)} x2={X(cross)} y1={cy} y2={H - m.bottom} stroke="#8a94a2" stroke-width="1" stroke-dasharray="3 3" />
  <path class="el-line" d={elPath} fill="none" stroke="var(--c2)" stroke-width="2.4" />
  <path class="cap-line" d={capPath} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <circle class="cross" cx={X(cross)} cy={cy} r="6" fill="white" stroke="var(--ink)" stroke-width="2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c2)"></i>expected loss</span>
  <span><i style="background:var(--c1)"></i>capital cost</span>
</div>

<div class="readouts">
  <Readout id="cc-x" label="The costs cross at" value={pct(cross, 2)} />
  <Readout id="cc-el" label="Expected loss at 0.1%" value={bp(expectedLoss(0.001, lgd))} />
  <Readout id="cc-cap" label="Capital cost at 0.1%" value={bp(capitalCost(0.001, lgd))} />
</div>

<style>
  svg { display: block; }
  svg text.unit { font-size: 11px; fill: var(--muted); }
  svg line.minor { stroke: #b9c0c7; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

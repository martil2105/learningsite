<script>
  /*
    The chance of default in the formula's 1-in-1,000 bad year (blue) against
    the long-run chance, both on log axes, with an ordinary year as the dashed
    diagonal. The gap between the ring and the dot is the bad-year multiplier.
  */
  import { log, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { badYearPD, corpR, PD_FLOOR } from "../irb.js";
  import { PD_GRID, START } from "../grid.js";
  import { pct, pdFmt, times } from "../format.js";

  let { width } = $props();
  let idx = $state(START);
  const H = 300, m = { top: 14, right: 18, bottom: 44, left: 46 };
  let X = $derived(log(PD_FLOOR, 0.2, m.left, width - m.right));
  const Y = log(PD_FLOOR, 1, H - m.bottom, m.top);
  const PDS = Array.from({ length: 161 }, (_, i) => PD_FLOOR * Math.pow(0.2 / PD_FLOOR, i / 160));
  const MINOR = [0.0005, 0.002, 0.005, 0.02, 0.05, 0.2];
  let curve = $derived(pathOf(PDS.map((p) => [X(p), Y(badYearPD(p))])));
  let diag = $derived(pathOf([PD_FLOOR, 0.2].map((p) => [X(p), Y(p)])));
  let pd = $derived(PD_GRID[idx]);
  let bad = $derived(badYearPD(pd));
</script>

<div class="controls">
  <Slider id="by-pd" label="Long-run chance of default" min={0} max={PD_GRID.length - 1} step={1} bind:value={idx} format={(i) => pdFmt(PD_GRID[i])} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="The chance of default in a bad year against the long-run chance" class="bad-panel">
  <g class="axis axis-y">
    {#each [0.001, 0.01, 0.1, 1] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{pdFmt(t)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H - m.bottom} y2={H - m.bottom} />
    {#each MINOR as t (t)}<line class="minor" x1={X(t)} x2={X(t)} y1={H - m.bottom} y2={H - m.bottom + 3} />{/each}
    {#each [0.001, 0.01, 0.1] as t (t)}
      <g transform="translate({X(t)},{H - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pdFmt(t)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H - 6} text-anchor="middle">long-run chance of default, a year</text>
  </g>
  <path class="diag" d={diag} fill="none" stroke="#8a94a2" stroke-width="1.6" stroke-dasharray="5 4" />
  <path class="bad-curve" d={curve} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <line class="gap" x1={X(pd)} x2={X(pd)} y1={Y(bad)} y2={Y(pd)} stroke="var(--ink)" stroke-width="1.2" />
  <circle class="ring" cx={X(pd)} cy={Y(pd)} r="5" fill="white" stroke="#8a94a2" stroke-width="2" />
  <circle class="dot" cx={X(pd)} cy={Y(bad)} r="5.5" fill="var(--c1)" stroke="white" stroke-width="1.2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>a 1-in-1,000 bad year</span>
  <span><i class="dash"></i>an ordinary year</span>
</div>

<div class="readouts">
  <Readout id="by-bad" label="In a bad year" value={pct(bad, 2)} />
  <Readout id="by-mult" label="Times the long-run chance" value={times(bad / pd)} />
  <Readout id="by-r" label="Correlation in the formula" value={pct(corpR(pd), 1)} />
</div>

<style>
  svg { display: block; }
  svg line.minor { stroke: #b9c0c7; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
  .legend i.dash { background: repeating-linear-gradient(90deg, #8a94a2 0 5px, transparent 5px 9px); }
</style>

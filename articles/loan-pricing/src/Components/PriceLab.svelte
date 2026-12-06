<script>
  /*
    The hook. One loan's rate as a stacked bar on a fixed 0-16% axis (funding,
    running costs, expected loss, capital cost), and below it the part for
    credit risk as a 100% bar split into expected loss and capital cost. One
    slider: the chance of default, on PD_GRID.
  */
  import { linear } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { price } from "../irb.js";
  import { PD_GRID, START } from "../grid.js";
  import { pct, bp, kr, pdFmt } from "../format.js";

  let { width } = $props();
  let idx = $state(START);
  let p = $derived(price({ pd: PD_GRID[idx] }));
  const m = { left: 14, right: 20 };
  let X = $derived(linear(0, 0.16, m.left, width - m.right));
  let segs = $derived.by(() => {
    const parts = [
      { k: "funding", v: p.funding, fill: "#8a94a2" },
      { k: "costs", v: p.costs, fill: "#c3c9d1" },
      { k: "el", v: p.el, fill: "var(--c2)" },
      { k: "cap", v: p.cap, fill: "var(--c1)" },
    ];
    let at = 0;
    return parts.map((s) => { const o = { ...s, x0: X(at), x1: X(at + s.v) }; at += s.v; return o; });
  });
  let S = $derived(linear(0, 1, m.left, width - m.right));
  let split = $derived(S(1 - p.capShare));
</script>

<div class="controls">
  <Slider id="pl-pd" label="Chance of default, a year" min={0} max={PD_GRID.length - 1} step={1} bind:value={idx} format={(i) => pdFmt(PD_GRID[i])} width={300} />
</div>

<p class="panel-title">The whole rate</p>
<svg {width} height="72" viewBox="0 0 {width} 72" role="img" aria-label="The loan's rate split into funding, running costs, expected loss and capital cost" class="rate-panel">
  {#each segs as s (s.k)}
    <rect class="seg seg-{s.k}" x={s.x0} y="8" width={Math.max(0, s.x1 - s.x0)} height="26" fill={s.fill} />
  {/each}
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1="42" y2="42" />
    {#each [0, 0.04, 0.08, 0.12, 0.16] as t (t)}
      <g transform="translate({X(t)},42)"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
  </g>
</svg>

<p class="panel-title">The part for credit risk</p>
<svg {width} height="52" viewBox="0 0 {width} 52" role="img" aria-label="The part of the rate for credit risk, split into expected loss and capital cost" class="split-panel">
  <text class="share-el" x={m.left} y="13" text-anchor="start">expected loss {pct(1 - p.capShare, 0)}</text>
  <text class="share-cap" x={width - m.right} y="13" text-anchor="end">equity {pct(p.capShare, 0)}</text>
  <rect class="bar-el" x={m.left} y="20" width={Math.max(0, split - m.left)} height="26" fill="var(--c2)" />
  <rect class="bar-cap" x={split} y="20" width={Math.max(0, width - m.right - split)} height="26" fill="var(--c1)" />
</svg>
<div class="legend">
  <span><i style="background:#8a94a2"></i>funding</span>
  <span><i style="background:#c3c9d1"></i>running costs</span>
  <span><i style="background:var(--c2)"></i>expected loss</span>
  <span><i style="background:var(--c1)"></i>capital cost</span>
</div>

<div class="readouts">
  <Readout id="pl-el" label="Expected loss" value={bp(p.el)} />
  <Readout id="pl-cap" label="Capital cost" value={bp(p.cap)} />
  <Readout id="pl-eq" label="Equity per 100 kr" value={kr(100 * p.equity)} />
  <Readout id="pl-rate" label="The rate" value={pct(p.rate, 2)} />
</div>

<style>
  svg { display: block; }
  svg text.share-el, svg text.share-cap { font-size: 12px; font-weight: 600; }
  svg text.share-el { fill: #b51f4a; }
  svg text.share-cap { fill: #1a5fae; }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 12px; height: 12px; margin-right: 6px; vertical-align: -1px; }
</style>

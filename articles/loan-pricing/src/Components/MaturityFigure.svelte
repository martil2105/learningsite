<script>
  /*
    A loan's capital cost relative to a one-year loan to the same borrower,
    from one to five years, for three borrowers. The maturity adjustment grows
    fastest for the safest one.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { capitalCost } from "../irb.js";
  import { bp, pdFmt } from "../format.js";

  let { width } = $props();
  let mat = $state(2.5);
  const H = 260, m = { top: 14, right: 18, bottom: 44, left: 46 };
  let X = $derived(linear(1, 5, m.left, width - m.right));
  const Y = linear(1, 2.8, H - m.bottom, m.top);
  const B = [
    { pd: 0.001, cls: "b1", c: "var(--c1)" },
    { pd: 0.01, cls: "b2", c: "var(--c2)" },
    { pd: 0.1, cls: "b3", c: "var(--c3)" },
  ];
  const MS = Array.from({ length: 41 }, (_, i) => 1 + i * 0.1);
  const rel = (pd, mm) => capitalCost(pd, 0.4, mm) / capitalCost(pd, 0.4, 1);
  let lines = $derived(B.map((b) => ({ ...b, d: pathOf(MS.map((mm) => [X(mm), Y(rel(b.pd, mm))])) })));
</script>

<div class="controls">
  <Slider id="mf-m" label="Maturity" min={1} max={5} step={0.5} bind:value={mat} format={(v) => v.toFixed(1) + " years"} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="Capital cost relative to a one-year loan, against maturity" class="mat-panel">
  <g class="axis axis-y">
    {#each [1, 1.5, 2, 2.5] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{"×" + t}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H - m.bottom} y2={H - m.bottom} />
    {#each [1, 2, 3, 4, 5] as t (t)}
      <g transform="translate({X(t)},{H - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{t}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H - 6} text-anchor="middle">maturity, years</text>
  </g>
  <line class="now" x1={X(mat)} x2={X(mat)} y1={m.top} y2={H - m.bottom} stroke="#8a94a2" stroke-width="1" stroke-dasharray="3 3" />
  {#each lines as l (l.cls)}
    <path class="mline {l.cls}" d={l.d} fill="none" stroke={l.c} stroke-width="2.4" />
    <circle class="mdot {l.cls}" cx={X(mat)} cy={Y(rel(l.pd, mat))} r="4.5" fill={l.c} stroke="white" stroke-width="1.2" />
  {/each}
</svg>
<div class="legend">
  {#each B as b (b.cls)}<span><i style="background:{b.c}"></i>chance of default {pdFmt(b.pd)}</span>{/each}
</div>

<div class="readouts">
  {#each B as b (b.cls)}
    <Readout id="mf-{b.cls}" label="Capital cost at {pdFmt(b.pd)}" value={bp(capitalCost(b.pd, 0.4, mat))} />
  {/each}
  <Readout id="mf-r" label="Safest, against one year" value={"×" + rel(0.001, mat).toFixed(2)} />
</div>

<style>
  svg { display: block; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

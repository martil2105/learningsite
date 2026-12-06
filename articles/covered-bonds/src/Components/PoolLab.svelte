<script>
  /*
    The hook. Our 1,000 loans as 100 bars of ten, from the lowest LTV to the
    highest, each drawn at its LTV after the fall; the part of a bar above the
    80% line no longer counts. Below, our cover as a share of the bonds against
    the fall, the same if it fell in step with prices, and the legal 105%.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { POOLS, LIMIT, OC_MIN, ltvAt, ltvAfter, coverRatio, proportionalRatio, proportionalBreach, overShare, lostShare, breachFall } from "../cover.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let d = $state(0);
  const pool = POOLS.spread;
  const NB = 100;
  const LTVS = Array.from({ length: NB }, (_, k) => ltvAt(pool, (k + 0.5) / NB));
  const m = { top: 14, right: 16, bottom: 42, left: 46 };
  const H1 = 196, H2 = 250;

  const Yb = linear(0, 1.4, H1 - 24, m.top);
  let step = $derived((width - m.left - m.right) / NB);
  let barW = $derived(Math.max(0.6, step * 0.78));
  let bars = $derived(
    LTVS.map((l, k) => {
      const h = ltvAfter(l, d);
      return { k, x: m.left + k * step + (step - barW) / 2, h, under: Math.min(h, LIMIT), over: h > LIMIT };
    })
  );

  const DMAX = 0.4;
  let X = $derived(linear(0, DMAX, m.left, width - m.right));
  const Y = linear(0.7, 1.25, H2 - m.bottom, m.top);
  const DS = Array.from({ length: 161 }, (_, i) => (i * DMAX) / 160);
  let curve = $derived(pathOf(DS.map((t) => [X(t), Y(coverRatio(pool, t))])));
  let prop = $derived(pathOf(DS.map((t) => [X(t), Y(proportionalRatio(t))])));
  const BREACH = breachFall(pool);
  let cov = $derived(coverRatio(pool, d));
</script>

<div class="controls">
  <Slider id="pl-fall" label="Fall in house prices" min={0} max={0.4} step={0.01} bind:value={d} format={(v) => pct(v, 0)} width={300} />
</div>

<p class="panel-title">Each bar is ten loans, at its LTV after the fall</p>
<svg {width} height={H1} viewBox="0 0 {width} {H1}" role="img" aria-label="Our loans by their loan-to-value ratio after the fall, with the part above the 80% limit marked" class="bars-panel">
  <g class="axis axis-y">
    {#each [0, 0.4, 0.8, 1.2] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Yb(t)} y2={Yb(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Yb(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  {#each bars as b (b.k)}
    <rect class="bar-in" x={b.x} y={Yb(b.under)} width={barW} height={Yb(0) - Yb(b.under)} fill="var(--c1)" />
    {#if b.over}
      <rect class="bar-out" x={b.x} y={Yb(b.h)} width={barW} height={Yb(LIMIT) - Yb(b.h)} fill="var(--c2)" />
    {/if}
  {/each}
  <line class="limit" x1={m.left} x2={width - m.right} y1={Yb(LIMIT)} y2={Yb(LIMIT)} stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="5 3" />
  <text class="limit-label" x={m.left + 6} y={Yb(LIMIT) - 6}>limit, 80%</text>
  <text class="axis-title" x={(m.left + width - m.right) / 2} y={H1 - 6} text-anchor="middle">our loans, from the lowest LTV to the highest</text>
</svg>

<p class="panel-title">Our cover, as a share of the bonds</p>
<svg {width} height={H2} viewBox="0 0 {width} {H2}" role="img" aria-label="Cover as a share of the bonds against the fall in house prices" class="cover-panel">
  <g class="axis axis-y">
    {#each [0.7, 0.8, 0.9, 1.0, 1.1, 1.2] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H2 - m.bottom} y2={H2 - m.bottom} />
    {#each [0, 0.1, 0.2, 0.3, 0.4] as t (t)}
      <g transform="translate({X(t)},{H2 - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H2 - 6} text-anchor="middle">fall in house prices</text>
  </g>
  <line class="legal" x1={m.left} x2={width - m.right} y1={Y(1 + OC_MIN)} y2={Y(1 + OC_MIN)} stroke="var(--ink)" stroke-width="1.4" />
  <text class="legal-label" x={m.left + 6} y={Y(1 + OC_MIN) + 16}>legal 105%</text>
  <path class="prop-line" d={prop} fill="none" stroke="#8a94a2" stroke-width="1.6" stroke-dasharray="6 4" />
  <path class="cover-line" d={curve} fill="none" stroke="var(--c1)" stroke-width="2.6" />
  <circle class="prop-breach" cx={X(proportionalBreach)} cy={Y(1 + OC_MIN)} r="4.5" fill="white" stroke="#8a94a2" stroke-width="2" />
  <circle class="breach" cx={X(BREACH)} cy={Y(1 + OC_MIN)} r="5.5" fill="white" stroke="var(--c1)" stroke-width="2.2" />
  <circle class="now" cx={X(d)} cy={Y(cov)} r="6" fill="var(--c1)" stroke="white" stroke-width="1.5" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>counts toward the cover</span>
  <span><i style="background:var(--c2)"></i>past the limit, doesn't count</span>
  <span><i class="dash"></i>cover if it fell in step with prices</span>
</div>

<div class="readouts">
  <Readout id="pl-over" label="Loans past the limit" value={pct(overShare(pool, d), 0)} />
  <Readout id="pl-lost" label="Cover lost" value={pct(lostShare(pool, d), 1)} />
  <Readout id="pl-cover" label="Cover, as a share of the bonds" value={pct(cov, 1)} />
</div>

<style>
  svg { display: block; }
  svg text.limit-label, svg text.legal-label { font-size: 11px; fill: var(--ink); font-weight: 600; }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 12px; height: 12px; margin-right: 6px; vertical-align: -1px; }
  .legend i.dash { width: 18px; height: 3px; vertical-align: 3px; background: repeating-linear-gradient(90deg, #8a94a2 0 5px, transparent 5px 9px); }
</style>

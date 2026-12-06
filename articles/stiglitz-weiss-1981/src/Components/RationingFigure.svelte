<script>
  /*
    The share of firms that apply at each rate (blue) against the share we
    can fund with the deposits that rate's return attracts (pink). The circle
    is where they meet; the pink segment at the chosen rate is the firms
    turned away.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { POPS, pool, rmax, funds, clearing } from "../sw.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let r = $state(0.1);
  const pop = POPS.two;
  const H = 260, m = { top: 14, right: 18, bottom: 44, left: 46 };
  let X = $derived(linear(0, 0.24, m.left, width - m.right));
  const Y = linear(0, 1, H - m.bottom, m.top);
  const TOP = rmax(pop);
  const RS = [...Array.from({ length: Math.floor(TOP / 0.0005) + 1 }, (_, i) => i * 0.0005), TOP - 1e-9];
  let demand = $derived(pathOf(RS.map((x) => [X(x), Y(pool(pop, x).share)])));
  let supply = $derived(pathOf(RS.map((x) => [X(x), Y(funds(pool(pop, x).ret))])));
  const RM = clearing(pop, 0.125, 0.19);
  let q = $derived(pool(pop, r));
  let f = $derived(funds(q.ret));
</script>

<div class="controls">
  <Slider id="rg-r" label="Our loan rate" min={0} max={0.23} step={0.005} bind:value={r} format={(v) => pct(v, 1)} width={300} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="Firms that apply against firms the bank can fund, at each rate" class="ration-panel">
  <g class="axis axis-y">
    {#each [0, 0.25, 0.5, 0.75, 1] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H - m.bottom} y2={H - m.bottom} />
    {#each [0, 0.05, 0.1, 0.15, 0.2] as t (t)}
      <g transform="translate({X(t)},{H - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H - 6} text-anchor="middle">our loan rate</text>
  </g>
  <line class="now" x1={X(r)} x2={X(r)} y1={m.top} y2={H - m.bottom} stroke="#8a94a2" stroke-width="1" stroke-dasharray="3 3" />
  {#if q.share > f}
    <line class="gap" x1={X(r)} x2={X(r)} y1={Y(q.share)} y2={Y(f)} stroke="var(--c2)" stroke-width="5" opacity="0.35" />
  {/if}
  <path class="demand" d={demand} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <path class="supply" d={supply} fill="none" stroke="var(--c2)" stroke-width="2.4" />
  <circle class="meet" cx={X(RM)} cy={Y(pool(pop, RM).share)} r="6" fill="white" stroke="var(--ink)" stroke-width="2" />
  <circle class="d-dot" cx={X(r)} cy={Y(q.share)} r="4.5" fill="var(--c1)" stroke="white" stroke-width="1.2" />
  <circle class="s-dot" cx={X(r)} cy={Y(f)} r="4.5" fill="var(--c2)" stroke="white" stroke-width="1.2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>firms that apply</span>
  <span><i style="background:var(--c2)"></i>firms we can fund</span>
</div>

<div class="readouts">
  <Readout id="rg-apply" label="Firms that apply" value={pct(q.share, 0)} />
  <Readout id="rg-fund" label="We can fund" value={pct(f, 0)} />
  <Readout id="rg-away" label="Turned away" value={pct(Math.max(0, q.share - f), 0)} />
  <Readout id="rg-ret" label="We earn per krone lent" value={pct(q.ret, 2)} />
</div>

<style>
  svg { display: block; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

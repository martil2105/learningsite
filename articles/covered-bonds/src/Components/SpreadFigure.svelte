<script>
  /*
    Two pools with the same average LTV: ours, spread from 10% to the limit,
    and one with every loan within four points of the average. Top: how each
    pool's loans are spread over LTV. Bottom: the share of cover each has lost
    as prices fall, the selected pool darker, with the point where the losses
    meet.
  */
  import { linear, pathOf } from "../chart.js";
  import Segmented from "./Segmented.svelte";
  import Readout from "./Readout.svelte";
  import { POOLS, LIMIT, meanLTV, lostShare, firstLoss, breachFall, poolsCross } from "../cover.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let which = $state("spread");
  const COL = { spread: "var(--c1)", bunched: "var(--c3)" };
  const m = { top: 14, right: 18, bottom: 42, left: 46 };
  const H1 = 160, H2 = 250;

  let Xl = $derived(linear(0, 1, m.left, width - m.right));
  const Yd = linear(0, 15, H1 - 24, m.top);
  const bandsOf = (key) => POOLS[key].map((g, i) => ({ k: `${key}${i}`, a: g.a, b: g.b, h: g.w / (g.b - g.a) }));
  const BANDS = { spread: bandsOf("spread"), bunched: bandsOf("bunched") };
  let other = $derived(which === "spread" ? "bunched" : "spread");

  const DMAX = 0.6;
  let X = $derived(linear(0, DMAX, m.left, width - m.right));
  const Y = linear(0, 0.4, H2 - m.bottom, m.top);
  const DS = Array.from({ length: 241 }, (_, i) => (i * DMAX) / 240);
  const lossPts = (key) => [...DS, firstLoss(POOLS[key])].sort((a, b) => a - b).map((t) => [t, lostShare(POOLS[key], t)]);
  let lines = $derived(
    ["spread", "bunched"].map((key) => ({ key, d: pathOf(lossPts(key).map(([t, v]) => [X(t), Y(v)])) }))
  );
  const CROSS = poolsCross();
  const CROSS_V = lostShare(POOLS.spread, CROSS);
  let pool = $derived(POOLS[which]);
  let first = $derived(firstLoss(pool));
</script>

<div class="controls">
  <Segmented id="sf-pool" label="The pool" options={[{ value: "spread", label: "spread out (ours)" }, { value: "bunched", label: "bunched" }]} bind:value={which} />
</div>

<p class="panel-title">How the pool's loans are spread over LTV</p>
<svg {width} height={H1} viewBox="0 0 {width} {H1}" role="img" aria-label="How each pool's loans are spread over loan-to-value ratios" class="spread-panel">
  {#each BANDS[other] as b (b.k)}
    <rect class="band other" x={Xl(b.a)} y={Yd(b.h)} width={Xl(b.b) - Xl(b.a)} height={Yd(0) - Yd(b.h)} fill="none" stroke="#b9c0c7" stroke-width="1.2" />
  {/each}
  {#each BANDS[which] as b (b.k)}
    <rect class="band sel" x={Xl(b.a)} y={Yd(b.h)} width={Xl(b.b) - Xl(b.a)} height={Yd(0) - Yd(b.h)} fill={COL[which]} fill-opacity="0.85" />
  {/each}
  <line class="mean" x1={Xl(meanLTV(pool))} x2={Xl(meanLTV(pool))} y1={m.top + 12} y2={Yd(0)} stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="3 3" />
  <text class="lab" x={Xl(meanLTV(pool))} y={m.top + 7} text-anchor="middle">average</text>
  <line class="limit" x1={Xl(LIMIT)} x2={Xl(LIMIT)} y1={m.top} y2={Yd(0)} stroke="var(--ink)" stroke-width="1.6" />
  <text class="lab" x={Xl(LIMIT) + 5} y={m.top + 10}>limit</text>
  <line class="base" x1={m.left} x2={width - m.right} y1={Yd(0)} y2={Yd(0)} stroke="#b9c0c7" />
  {#each [0, 0.2, 0.4, 0.6, 0.8, 1] as t (t)}
    <text class="tick-label" x={Xl(t)} y={H1 - 8} text-anchor="middle">{pct(t, 0)}</text>
  {/each}
</svg>

<p class="panel-title">Share of the cover lost</p>
<svg {width} height={H2} viewBox="0 0 {width} {H2}" role="img" aria-label="Share of each pool's cover lost against the fall in house prices" class="loss-panel">
  <g class="axis axis-y">
    {#each [0, 0.1, 0.2, 0.3, 0.4] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H2 - m.bottom} y2={H2 - m.bottom} />
    {#each [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] as t (t)}
      <g transform="translate({X(t)},{H2 - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H2 - 6} text-anchor="middle">fall in house prices</text>
  </g>
  {#each lines as l (l.key)}
    <path class="loss-line {l.key}" d={l.d} fill="none" stroke={COL[l.key]} stroke-width={l.key === which ? 2.8 : 1.4} stroke-opacity={l.key === which ? 1 : 0.45} />
  {/each}
  <circle class="cross" cx={X(CROSS)} cy={Y(CROSS_V)} r="5" fill="white" stroke="var(--ink)" stroke-width="2" />
  <circle class="first" cx={X(first)} cy={Y(0)} r="5.5" fill={COL[which]} stroke="white" stroke-width="1.5" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>our pool, spread out</span>
  <span><i style="background:var(--c3)"></i>a bunched pool, same average</span>
</div>

<div class="readouts">
  <Readout id="sf-mean" label="Average LTV" value={pct(meanLTV(pool), 1)} />
  <Readout id="sf-first" label="First cover lost at a fall of" value={first > 0 ? pct(first, 1) : "at once"} />
  <Readout id="sf-30" label="Cover lost at a 30% fall" value={pct(lostShare(pool, 0.3), 1)} />
  <Readout id="sf-legal" label="Down to 105% at a fall of" value={pct(breachFall(pool), 1)} />
</div>

<style>
  svg { display: block; }
  svg text.lab { font-size: 11px; fill: var(--ink); font-weight: 600; }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

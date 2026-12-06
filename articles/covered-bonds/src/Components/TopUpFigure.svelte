<script>
  /*
    What the bank does next. It tops our pool up with loans like the ones
    already in it, enough to keep the promised 120% or only the legal 105%.
    Top: the bank's 3 billion kroner of home loans, pledged to our pool or
    free. Bottom: kroner of loans behind each krone of bonds against the fall,
    for both choices, with the line where the bank has no loans left.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Segmented from "./Segmented.svelte";
  import Readout from "./Readout.svelte";
  import { BANK_BN, BONDS_BN, pledged, perKrone, pledgedShare, freeLeft, runOut, firstTopUp } from "../cover.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let policy = $state("keep");
  let d = $state(0);
  const COL = { keep: "var(--c1)", legal: "var(--c3)" };
  const m = { top: 14, right: 18, bottom: 42, left: 46 };
  const HB = 64, H2 = 250;

  let Xb = $derived(linear(0, BANK_BN, m.left, width - m.right));
  let used = $derived(Math.min(BANK_BN, pledged(d, policy)));

  const DMAX = 0.5;
  let X = $derived(linear(0, DMAX, m.left, width - m.right));
  const Y = linear(1.0, 1.7, H2 - m.bottom, m.top);
  const DS = Array.from({ length: 201 }, (_, i) => (i * DMAX) / 200);
  const ptsFor = (p) => [...DS, firstTopUp(p)].sort((a, b) => a - b).map((t) => [t, perKrone(t, p)]);
  let lines = $derived(["keep", "legal"].map((p) => ({ p, d: pathOf(ptsFor(p).map(([t, v]) => [X(t), Y(Math.min(v, 1.72))])) })));
  const ALL = BANK_BN / BONDS_BN;
  let out = $derived(runOut(policy));
</script>

<div class="controls">
  <Segmented id="tu-policy" label="The cover we keep" options={[{ value: "keep", label: "our promised 120%" }, { value: "legal", label: "only the legal 105%" }]} bind:value={policy} />
  <Slider id="tu-fall" label="Fall in house prices" min={0} max={0.5} step={0.01} bind:value={d} format={(v) => pct(v, 0)} width={300} />
</div>

<p class="panel-title">The bank's home loans, 3 billion kroner</p>
<svg {width} height={HB} viewBox="0 0 {width} {HB}" role="img" aria-label="The bank's home loans, split into those pledged to the pool and those still free" class="bank-panel">
  <rect class="pledged" x={Xb(0)} y="6" width={Xb(used) - Xb(0)} height="30" fill={COL[policy]} />
  <rect class="free" x={Xb(used)} y="6" width={Math.max(0, Xb(BANK_BN) - Xb(used))} height="30" fill="#c3c9d1" />
  {#each [0, 1, 2, 3] as t (t)}
    <text class="tick-label" x={Xb(t)} y={HB - 8} text-anchor={t === 0 ? "start" : t === 3 ? "end" : "middle"}>{t} bn</text>
  {/each}
</svg>

<p class="panel-title">Kroner of loans behind each krone of bonds</p>
<svg {width} height={H2} viewBox="0 0 {width} {H2}" role="img" aria-label="Kroner of loans pledged per krone of bonds against the fall in house prices" class="per-panel">
  <g class="axis axis-y">
    {#each [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y(t)} y2={Y(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y(t) + 4} text-anchor="end">{t.toFixed(1)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H2 - m.bottom} y2={H2 - m.bottom} />
    {#each [0, 0.1, 0.2, 0.3, 0.4, 0.5] as t (t)}
      <g transform="translate({X(t)},{H2 - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H2 - 6} text-anchor="middle">fall in house prices</text>
  </g>
  <line class="all" x1={m.left} x2={width - m.right} y1={Y(ALL)} y2={Y(ALL)} stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="5 3" />
  <text class="lab" x={m.left + 6} y={Y(ALL) - 6}>every loan the bank has</text>
  {#each lines as l (l.p)}
    <path class="per-line {l.p}" d={l.d} fill="none" stroke={COL[l.p]} stroke-width={l.p === policy ? 2.8 : 1.4} stroke-opacity={l.p === policy ? 1 : 0.45} />
  {/each}
  {#if out <= DMAX}
    <circle class="out" cx={X(out)} cy={Y(ALL)} r="5.5" fill="white" stroke={COL[policy]} stroke-width="2.2" />
  {/if}
  <circle class="now" cx={X(d)} cy={Y(Math.min(perKrone(d, policy), 1.72))} r="6" fill={COL[policy]} stroke="white" stroke-width="1.5" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>keeping our promised 120%</span>
  <span><i style="background:var(--c3)"></i>keeping only the legal 105%</span>
</div>

<div class="readouts">
  <Readout id="tu-per" label="Loans per krone of bonds" value={`${perKrone(d, policy).toFixed(2)} kr`} />
  <Readout id="tu-share" label="Bank's loans pledged" value={pct(pledgedShare(d, policy), 1)} />
  <Readout id="tu-free" label="Free loans left" value={`${freeLeft(d, policy).toFixed(2)} bn kr`} />
  <Readout id="tu-out" label="None left at a fall of" value={pct(out, 1)} />
</div>

<style>
  svg { display: block; }
  svg text.lab { font-size: 11px; fill: var(--ink); font-weight: 600; }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

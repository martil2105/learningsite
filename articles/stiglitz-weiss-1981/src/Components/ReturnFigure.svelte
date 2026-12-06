<script>
  /*
    What the bank earns per krone lent at every rate, for our two groups or
    for one spread-out group with the same range of risks. The dashed line is
    the projects' average return. With two groups: the peak before the dip,
    the rate above the dip that earns the same (the twin), and the top.
  */
  import { linear, pathOf } from "../chart.js";
  import Segmented from "./Segmented.svelte";
  import Readout from "./Readout.svelte";
  import { POPS, pool, rmax, twin, RBAR } from "../sw.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let which = $state("two");
  const H = 270, m = { top: 14, right: 18, bottom: 44, left: 46 };
  let X = $derived(linear(0, 0.24, m.left, width - m.right));
  const Y = linear(-0.06, 0.12, H - m.bottom, m.top);
  let pop = $derived(POPS[which]);
  let top = $derived(rmax(pop));
  let rs = $derived([...Array.from({ length: Math.floor(top / 0.0005) + 1 }, (_, i) => i * 0.0005), top - 1e-9]);
  let curve = $derived(pathOf(rs.map((r) => [X(r), Y(pool(pop, r).ret)])));
  const PEAK = 0.1, DIP = 0.125;
  const peakV = pool(POPS.two, PEAK).ret, dipV = pool(POPS.two, DIP).ret, TWIN = twin(POPS.two, PEAK);
</script>

<div class="controls">
  <Segmented id="rf-pop" label="Our borrowers" options={[{ value: "two", label: "two groups" }, { value: "one", label: "one spread-out group" }]} bind:value={which} />
</div>

<svg {width} height={H} viewBox="0 0 {width} {H}" role="img" aria-label="What the bank earns at each loan rate" class="ret-panel">
  <g class="axis axis-y">
    {#each [-0.05, 0, 0.05, 0.1] as t (t)}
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
  <line class="avg" x1={m.left} x2={width - m.right} y1={Y(RBAR - 1)} y2={Y(RBAR - 1)} stroke="#8a94a2" stroke-width="1.2" stroke-dasharray="5 4" />
  {#if which === "two"}
    <line class="level" x1={X(PEAK)} x2={X(TWIN)} y1={Y(peakV)} y2={Y(peakV)} stroke="var(--c2)" stroke-width="1.4" stroke-dasharray="3 3" />
  {/if}
  <path class="ret-line" d={curve} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  {#if which === "two"}
    <circle class="peak" cx={X(PEAK)} cy={Y(peakV)} r="5.5" fill="var(--c1)" stroke="white" stroke-width="1.2" />
    <circle class="twin" cx={X(TWIN)} cy={Y(peakV)} r="5.5" fill="var(--c2)" stroke="white" stroke-width="1.2" />
  {/if}
  <circle class="top" cx={X(top)} cy={Y(RBAR - 1)} r="6" fill="white" stroke="var(--ink)" stroke-width="2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>what we earn per krone lent</span>
  <span><i class="dash"></i>the projects' average return</span>
</div>

<div class="readouts">
  <Readout id="rf-peak" label="Peak before the dip" value={which === "two" ? `${pct(peakV, 2)} at ${pct(PEAK, 0)}` : "none"} />
  <Readout id="rf-dip" label="Bottom of the dip" value={which === "two" ? `${pct(dipV, 2)} at ${pct(DIP, 1)}` : "none"} />
  <Readout id="rf-twin" label="The peak's return again at" value={which === "two" ? pct(TWIN, 0) : "none"} />
  <Readout id="rf-top" label="Highest rate anyone pays" value={pct(top, 1)} />
</div>

<style>
  svg { display: block; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
  .legend i.dash { background: repeating-linear-gradient(90deg, #8a94a2 0 5px, transparent 5px 9px); }
</style>

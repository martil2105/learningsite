<script>
  /*
    One borrower with two projects. First panel: her expected profit from the
    safe project (blue) and the risky one (pink); they cross at the switch
    rate. Second panel: what we earn from her loan, which drops where she
    switches and only climbs back to the risky project's average.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { SAFE, RISKY, profit, choose, switchRate, lastRate } from "../sw.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let r = $state(0.05);
  const m = { top: 12, right: 18, bottom: 44, left: 46 };
  const H1 = 190, H2 = 220;
  let X = $derived(linear(0, 0.15, m.left, width - m.right));
  const Y1 = linear(-0.04, 0.14, H1 - 12, m.top);
  const Y2 = linear(-0.08, 0.08, H2 - m.bottom, m.top);
  const SW = switchRate(), LAST = lastRate();
  const RS = Array.from({ length: 301 }, (_, i) => i * 0.0005);
  let safeLine = $derived(pathOf(RS.map((x) => [X(x), Y1(profit(SAFE.p, x, undefined, SAFE.rbar))])));
  let riskyLine = $derived(pathOf(RS.map((x) => [X(x), Y1(profit(RISKY.p, x, undefined, RISKY.rbar))])));
  let retSafe = $derived(pathOf(RS.filter((x) => x <= SW).concat([SW]).map((x) => [X(x), Y2(choose(Math.min(x, SW - 1e-12)).ret)])));
  let retRisky = $derived(pathOf([SW + 1e-12, ...RS.filter((x) => x > SW && x < LAST), LAST - 1e-12].map((x) => [X(x), Y2(choose(x).ret)])));
  let c = $derived(choose(r));
</script>

<div class="controls">
  <Slider id="if-r" label="Our loan rate" min={0} max={0.145} step={0.005} bind:value={r} format={(v) => pct(v, 1)} width={300} />
</div>

<p class="panel-title">Her expected profit from each project</p>
<svg {width} height={H1} viewBox="0 0 {width} {H1}" role="img" aria-label="The borrower's expected profit from each project, against the loan rate" class="profit-panel">
  <g class="axis axis-y">
    {#each [0, 0.05, 0.1] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y1(t)} y2={Y1(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y1(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <line class="now" x1={X(r)} x2={X(r)} y1={m.top} y2={H1 - 12} stroke="#8a94a2" stroke-width="1" stroke-dasharray="3 3" />
  <path class="safe-line" d={safeLine} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <path class="risky-line" d={riskyLine} fill="none" stroke="var(--c2)" stroke-width="2.4" />
  <circle class="switch" cx={X(SW)} cy={Y1(profit(SAFE.p, SW, undefined, SAFE.rbar))} r="5.5" fill="white" stroke="var(--ink)" stroke-width="2" />
</svg>

<p class="panel-title">What we earn from her loan, per krone lent</p>
<svg {width} height={H2} viewBox="0 0 {width} {H2}" role="img" aria-label="What the bank earns from the borrower's loan, against the loan rate" class="bank-panel">
  <g class="axis axis-y">
    {#each [-0.05, 0, 0.05] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Y2(t)} y2={Y2(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Y2(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H2 - m.bottom} y2={H2 - m.bottom} />
    {#each [0, 0.05, 0.1, 0.15] as t (t)}
      <g transform="translate({X(t)},{H2 - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H2 - 6} text-anchor="middle">our loan rate</text>
  </g>
  <line class="now" x1={X(r)} x2={X(r)} y1={m.top} y2={H2 - m.bottom} stroke="#8a94a2" stroke-width="1" stroke-dasharray="3 3" />
  <path class="ret-safe" d={retSafe} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  <path class="ret-risky" d={retRisky} fill="none" stroke="var(--c2)" stroke-width="2.4" />
  <circle class="ret-dot" cx={X(r)} cy={Y2(c.ret)} r="4.5" fill={c.pick === "safe" ? "var(--c1)" : "var(--c2)"} stroke="white" stroke-width="1.2" />
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>the safe project</span>
  <span><i style="background:var(--c2)"></i>the risky project</span>
</div>

<div class="readouts">
  <Readout id="if-pick" label="She picks" value={c.pick === "safe" ? "the safe project" : "the risky project"} />
  <Readout id="if-profit" label="Her expected profit" value={pct(Math.max(c.safe, c.risky), 2)} />
  <Readout id="if-ret" label="We earn per krone lent" value={pct(c.ret, 2)} />
</div>

<style>
  svg { display: block; }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 18px; height: 3px; margin-right: 6px; vertical-align: 3px; }
</style>

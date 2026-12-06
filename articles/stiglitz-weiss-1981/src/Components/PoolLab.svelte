<script>
  /*
    The hook. Our borrowers by their chance of success (two bands of firms,
    blue if they apply at this rate, grey if not), and below it what we expect
    back from each of them per krone lent. The borrower at the cutoff (the
    dashed line) pays us the projects' average return, 10%.
  */
  import { linear, pathOf } from "../chart.js";
  import Slider from "./Slider.svelte";
  import Readout from "./Readout.svelte";
  import { POPS, pool, bankReturn, RBAR } from "../sw.js";
  import { pct } from "../format.js";

  let { width } = $props();
  let r = $state(0.1);
  const pop = POPS.two;
  const m = { top: 22, right: 16, bottom: 40, left: 46 };
  const H1 = 130, H2 = 210;
  let X = $derived(linear(0.8, 1.0, m.left, width - m.right));
  const Yd = linear(0, 16, H1 - 6, m.top);
  const Yr = linear(-0.1, 0.25, H2 - m.bottom, 10);
  let q = $derived(pool(pop, r));
  let showCut = $derived(q.cutoff <= 1 + 1e-12);
  let bands = $derived(
    pop.flatMap((g, i) => {
      const d = g.w / (g.b - g.a);
      const s = Math.min(Math.max(q.cutoff, g.a), g.b);
      const out = [];
      if (s - g.a > 1e-9) out.push({ k: `g${i}a`, x0: g.a, x1: s, d, cls: "band apply" });
      if (g.b - s > 1e-9) out.push({ k: `g${i}b`, x0: s, x1: g.b, d, cls: "band stay" });
      return out;
    })
  );
  const PS = Array.from({ length: 81 }, (_, i) => 0.8 + i * 0.0025);
  let applyLine = $derived(pathOf([...PS.filter((p) => p < Math.min(q.cutoff, 1)), Math.min(q.cutoff, 1)].map((p) => [X(p), Yr(bankReturn(p, r))])));
  let stayLine = $derived(showCut ? pathOf([q.cutoff, ...PS.filter((p) => p > q.cutoff)].map((p) => [X(p), Yr(bankReturn(p, r))])) : "");
</script>

<div class="controls">
  <Slider id="pl-r" label="Our loan rate" min={0} max={0.23} step={0.005} bind:value={r} format={(v) => pct(v, 1)} width={300} />
</div>

<p class="panel-title">Our borrowers, by their chance of success</p>
<svg {width} height={H1} viewBox="0 0 {width} {H1}" role="img" aria-label="Borrowers by their chance of success, shaded by whether they apply" class="pool-panel">
  {#each bands as b (b.k)}
    <rect class={b.cls} x={X(b.x0)} y={Yd(b.d)} width={Math.max(0, X(b.x1) - X(b.x0))} height={Yd(0) - Yd(b.d)} fill={b.cls.includes("apply") ? "var(--c1)" : "#c3c9d1"} />
  {/each}
  <text class="group-label" x={X(0.84)} y={Yd(10) - 6} text-anchor="middle">risky group</text>
  <text class="group-label" x={X(0.98)} y={Yd(15) - 6} text-anchor="middle">safe group</text>
  <line class="base" x1={m.left} x2={width - m.right} y1={Yd(0)} y2={Yd(0)} stroke="#b9c0c7" />
  {#if showCut}
    <line class="cut" x1={X(q.cutoff)} x2={X(q.cutoff)} y1={26} y2={Yd(0)} stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="4 3" />
  {/if}
</svg>

<p class="panel-title">What we expect back from each, per krone lent</p>
<svg {width} height={H2} viewBox="0 0 {width} {H2}" role="img" aria-label="What the bank expects to earn from each borrower" class="return-panel">
  <g class="axis axis-y">
    {#each [-0.1, 0, 0.1, 0.2] as t (t)}
      <g class="grid"><line x1={m.left} x2={width - m.right} y1={Yr(t)} y2={Yr(t)} /></g>
      <text class="tick-label" x={m.left - 6} y={Yr(t) + 4} text-anchor="end">{pct(t, 0)}</text>
    {/each}
  </g>
  <g class="axis axis-x">
    <line x1={m.left} x2={width - m.right} y1={H2 - m.bottom} y2={H2 - m.bottom} />
    {#each [0.8, 0.85, 0.9, 0.95, 1.0] as t (t)}
      <g transform="translate({X(t)},{H2 - m.bottom})"><line y2="5" /><text class="tick-label" y="18" text-anchor="middle">{pct(t, 0)}</text></g>
    {/each}
    <text class="axis-title" x={(m.left + width - m.right) / 2} y={H2 - 6} text-anchor="middle">chance the project succeeds</text>
  </g>
  <line class="avg" x1={m.left} x2={width - m.right} y1={Yr(RBAR - 1)} y2={Yr(RBAR - 1)} stroke="#8a94a2" stroke-width="1.2" stroke-dasharray="5 4" />
  <path class="apply-line" d={applyLine} fill="none" stroke="var(--c1)" stroke-width="2.4" />
  {#if showCut}
    <path class="stay-line" d={stayLine} fill="none" stroke="#c3c9d1" stroke-width="2.4" />
    <line class="cut" x1={X(q.cutoff)} x2={X(q.cutoff)} y1={10} y2={H2 - m.bottom} stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="4 3" />
    <circle class="marginal" cx={X(q.cutoff)} cy={Yr(bankReturn(q.cutoff, r))} r="5.5" fill="white" stroke="var(--ink)" stroke-width="2" />
  {/if}
</svg>
<div class="legend">
  <span><i style="background:var(--c1)"></i>applies</span>
  <span><i style="background:#c3c9d1"></i>doesn't apply</span>
  <span><i class="dash"></i>the projects' average return, 10%</span>
</div>

<div class="readouts">
  <Readout id="pl-share" label="Firms that apply" value={pct(q.share, 0)} />
  <Readout id="pl-mean" label="Their average chance of success" value={pct(q.meanP, 1)} />
  <Readout id="pl-ret" label="We earn per krone lent" value={pct(q.ret, 2)} />
</div>

<style>
  svg { display: block; }
  svg text.group-label { font-size: 11px; fill: var(--ink-soft); }
  .panel-title { font-size: 0.85rem; font-weight: 700; color: var(--ink-soft); margin: 0.4rem 0 0.2rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 0.8rem; color: var(--ink-soft); margin: 0.3rem 0 0.6rem; }
  .legend i { display: inline-block; width: 12px; height: 12px; margin-right: 6px; vertical-align: -1px; }
  .legend i.dash { width: 18px; height: 3px; vertical-align: 3px; background: repeating-linear-gradient(90deg, #8a94a2 0 5px, transparent 5px 9px); }
</style>

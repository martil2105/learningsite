import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:8797";
const SHOTS = process.env.SHOTS || "";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 900 },
];

let pass = 0;
const fails = [];
const ok = (claim, cond, detail = "") =>
  cond ? pass++ : fails.push(`${claim}${detail ? ` — ${detail}` : ""}`);
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const num = async (page, sel) =>
  parseFloat(((await page.locator(sel).first().textContent()) || "").replace(/[−–]/g, "-").replace(/[^\d.\-]/g, ""));
const settle = (page) => page.waitForTimeout(80);
async function setRange(page, sel, value) {
  await page.locator(sel).evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await settle(page);
}

if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch();

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const noise = [];
  page.on("pageerror", (e) => noise.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") noise.push(`console: ${m.text()}`); });
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const at = (claim) => `${vp.name}: ${claim}`;

  // ---------------------------------------------------------- common checks
  const textLen = await page.evaluate(() => document.body.innerText.trim().length);
  ok(at("the page renders its text"), textLen > 2000, `${textLen} characters`);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(at("the page does not scroll horizontally"), overflow <= 0, `${overflow}px too wide`);

  const svgs = await page.evaluate(() =>
    [...document.querySelectorAll("svg")].filter((s) => !s.closest(".katex")).map((s) => {
      const r = s.getBoundingClientRect();
      const p = s.parentElement.getBoundingClientRect();
      return { cls: String(s.parentElement.className || "svg").slice(0, 30), over: Math.max(0, Math.round(r.right - p.right), Math.round(p.left - r.left)), vb: s.hasAttribute("viewBox") };
    })
  );
  ok(at("every chart svg fits inside its parent"), svgs.every((s) => s.over <= 1), svgs.filter((s) => s.over > 1).map((s) => `${s.cls} +${s.over}px`).join("; "));
  ok(at("every chart svg has a viewBox"), svgs.every((s) => s.vb), `${svgs.filter((s) => !s.vb).length} without`);

  const geom = async () => page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll("svg [d], svg circle, svg rect, svg line, svg text")) {
      const d = el.getAttribute("d");
      if (d && /NaN|undefined|Infinity/.test(d)) bad.push(`d=${d.slice(0, 30)}`);
      for (const a of ["cx", "cy", "x1", "y1", "x2", "y2", "x", "y", "r", "width", "height"]) {
        const v = el.getAttribute(a);
        if (v !== null && v !== "" && !/%$/.test(v) && !Number.isFinite(+v)) bad.push(`${el.tagName} ${a}=${v}`);
      }
    }
    return bad;
  });
  const g0 = await geom();
  ok(at("no NaN/undefined/Infinity in SVG geometry on load"), g0.length === 0, g0.slice(0, 3).join("; "));

  const hygiene = await page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll(".katex, svg, script, style").forEach((e) => e.remove());
    const t = clone.innerText;
    return {
      dollars: (t.match(/\$[^$\n]{0,40}[\\^_=][^$\n]{0,40}\$/) || [""])[0],
      backslash: (t.match(/\\[a-zA-Z]{3,}/) || [""])[0],
      bad: (t.match(/\bNaN\b|\bundefined\b|\bnull\b|\bInfinity\b/) || [""])[0],
      katex: document.querySelectorAll(".katex").length,
      katexErr: document.querySelectorAll(".katex-error").length,
      thanks: [...document.querySelectorAll("p")].some((p) => p.textContent.trim() === "Thanks for reading!"),
      title: (() => { const h = document.querySelector("#intro-hed"); if (!h) return -1; const r = h.getBoundingClientRect(); return Math.round(r.right - window.innerWidth); })(),
    };
  });
  ok(at("no raw $…$ LaTeX in the text"), !hygiene.dollars, hygiene.dollars);
  ok(at("no raw LaTeX commands in the text"), !hygiene.backslash, hygiene.backslash);
  ok(at("no NaN/undefined/null in the text"), !hygiene.bad, hygiene.bad);
  ok(at("KaTeX rendered, with no errors"), hygiene.katex > 0 && hygiene.katexErr === 0, `${hygiene.katex} rendered, ${hygiene.katexErr} errors`);
  ok(at('"Thanks for reading!" is a paragraph'), hygiene.thanks);
  ok(at("the title fits the viewport"), hygiene.title <= 0, `${hygiene.title}px over`);

  const outside = await page.evaluate(() => {
    const bad = [];
    for (const s of document.querySelectorAll("svg")) {
      if (s.closest(".katex")) continue;
      const r = s.getBoundingClientRect();
      for (const el of s.querySelectorAll("path, circle, rect, line, text")) {
        const b = el.getBoundingClientRect();
        if (b.width === 0 && b.height === 0) continue;
        if (b.left < r.left - 1.5 || b.right > r.right + 1.5 || b.top < r.top - 1.5 || b.bottom > r.bottom + 1.5)
          bad.push(`${s.getAttribute("class") || "svg"} ${el.tagName}.${el.getAttribute("class") || ""}`);
      }
    }
    return bad;
  });
  ok(at("nothing is drawn outside its svg"), outside.length === 0, outside.slice(0, 4).join("; "));
  const glued = await page.evaluate(() => {
    // the rendered text, laid out (flex items are separate lines), with maths and charts hidden
    const hide = [...document.querySelectorAll(".katex, svg")].filter((e) => !e.closest(".katex") || e.classList.contains("katex"));
    const was = hide.map((e) => e.style.display);
    hide.forEach((e) => (e.style.display = "none"));
    const t = document.body.innerText;
    hide.forEach((e, i) => (e.style.display = was[i]));
    return (t.match(/[\d%]·|·[\dA-Za-z]|\d[a-z]{3,}/) || [""])[0];
  });
  ok(at("no text glued to a number"), !glued, glued);
  const semis = await page.evaluate(() => [...document.querySelectorAll(".katex annotation")].map((a) => a.textContent).filter((t) => /(^|[^\\]);/.test(t)));
  ok(at("no KaTeX spacing command lost its backslash"), semis.length === 0, semis.slice(0, 2).join(" | "));

  // ---------------------------------------------------- this article's checks

  const width = vp.width;
  const check = (claim, cond, detail = "") => ok(at(claim), cond, detail);
  const txt = async (sel) => ((await page.locator(sel).first().textContent()) || "").trim();
  const clickSeg = async (id, v) => { await page.click(`#${id} button[data-value="${v}"]`); await settle(page); };
  const on = (id, v) => page.locator(`#${id} button[data-value="${v}"]`).getAttribute("aria-pressed");
  const val = (sel) => page.locator(sel).first().inputValue();
  const R = (id) => txt(`#${id} .value`);
  const has = (sel) => page.locator(sel).count();
  // read a drawn chart back: tick labels give the scales, paths and circles give the marks
  const scales = (svg) => page.evaluate((svg) => {
    const el = document.querySelector(svg);
    const num = (t) => parseFloat(t.replace("−", "-").replace(/[%,$¢]/g, ""));
    const xs = [...el.querySelectorAll(".axis-x g[transform]")].map((g) => ({ v: num(g.querySelector("text").textContent), p: +g.getAttribute("transform").match(/translate\(([-\d.]+)/)[1] }));
    const ys = [...el.querySelectorAll(".axis-y text.tick-label")].map((t) => ({ v: num(t.textContent), p: +t.getAttribute("y") - 4 }));
    return { xs, ys };
  }, svg);
  const lin = (t) => { const a = t[0], b = t[t.length - 1]; const k = (b.p - a.p) / (b.v - a.v); return { px: (v) => a.p + (v - a.v) * k, val: (p) => a.v + (p - a.p) / k }; };
  const pts = (sel) => page.evaluate((sel) => {
    const d = document.querySelector(sel).getAttribute("d");
    const n = d.match(/-?\d+(\.\d+)?/g).map(Number); const o = [];
    for (let i = 0; i + 1 < n.length; i += 2) o.push([n[i], n[i + 1]]);
    return o;
  }, sel);
  // the path's numbers are printed to two decimals, so clamp to its ends
  const yAt = (poly, px) => { const x = Math.min(Math.max(px, poly[0][0]), poly[poly.length - 1][0]); for (let i = 1; i < poly.length; i++) { const [x0, y0] = poly[i - 1], [x1, y1] = poly[i]; if (x >= x0 - 1e-6 && x <= x1 + 1e-6) return y0 + ((x - x0) / (x1 - x0 || 1)) * (y1 - y0); } return NaN; };
  const attr = (sel, a) => page.locator(sel).first().getAttribute(a);
  const nattr = async (sel, a) => +(await attr(sel, a));
  const readAt = async (svg, sel, xv) => { const sc = await scales(svg), X = lin(sc.xs), Y = lin(sc.ys); return Y.val(yAt(await pts(sel), X.px(xv))); };
  const click = async (sel) => { await page.click(sel); await settle(page); };

  // ------------------------------------------------------ stiglitz-weiss-1981 checks
  // guess card
  await click('#guess button[data-g="down"]');
  check(`guess card: down, 3.81% from 5.44% @${width}`, (await txt("#guess-answer")).startsWith("That's right.") && (await txt("#guess-answer")).includes("3.81%") && (await txt("#guess-answer")).includes("5.44%"), await txt("#guess-answer"));

  // ---- who applies: the borrower at the cutoff sits on the 10% line at every rate
  {
    const RP = ".return-panel";
    const sc = await scales(RP), X = lin(sc.xs), Y = lin(sc.ys);
    check(`pool lab at 10%: 100%, 92.4%, 5.44% @${width}`, (await R("pl-share")) === "100%" && (await R("pl-mean")) === "92.4%" && (await R("pl-ret")) === "5.44%", `${await R("pl-share")} ${await R("pl-mean")} ${await R("pl-ret")}`);
    for (const r of [0.1, 0.12, 0.15, 0.2]) {
      await setRange(page, "#pl-r", r);
      const cx = await nattr(`${RP} circle.marginal`, "cx"), cy = await nattr(`${RP} circle.marginal`, "cy");
      const avgY = await nattr(`${RP} line.avg`, "y1");
      const cut = 0.6 / (0.5 + r);
      check(`at ${100 * r}%, the marginal borrower is at chance ${(100 * cut).toFixed(2)}% and on the 10% line @${width}`, near(X.val(cx), 100 * cut, 0.15) && near(cy, avgY, 0.6) && near(Y.val(cy), 10, 0.1), `${X.val(cx).toFixed(2)} ${Y.val(cy).toFixed(2)}`);
      const line = await pts(`${RP} path.apply-line`);
      const last = line[line.length - 1];
      check(`the blue line ends at the circle (${100 * r}%) @${width}`, near(last[0], cx, 0.6) && near(last[1], cy, 0.6));
      // the applying band ends at the cutoff in the pool panel too
      const bandEnds = await page.evaluate(() => [...document.querySelectorAll(".pool-panel rect.apply")].map((b) => +b.getAttribute("x") + +b.getAttribute("width")));
      const cutX = await nattr(".pool-panel line.cut", "x1");
      check(`the blue band stops at the dashed line (${100 * r}%) @${width}`, bandEnds.length > 0 && Math.max(...bandEnds) <= cutX + 0.6 && bandEnds.some((e) => near(e, cutX, 0.6)) || (r >= 0.125 && Math.max(...bandEnds) <= cutX + 0.6), `${bandEnds.map((e) => e.toFixed(1)).join(",")} vs ${cutX.toFixed(1)}`);
    }
    await setRange(page, "#pl-r", 0.12);
    check(`at 12%: 52%, 86.8%, 3.81% @${width}`, (await R("pl-share")) === "52%" && (await R("pl-mean")) === "86.8%" && (await R("pl-ret")) === "3.81%", `${await R("pl-share")} ${await R("pl-mean")} ${await R("pl-ret")}`);
    await setRange(page, "#pl-r", 0.125);
    check(`at 12.5% only the risky 40% apply @${width}`, (await R("pl-share")) === "40%" && (await has(".pool-panel rect.apply")) === 1);
    await setRange(page, "#pl-r", 0.1);
  }

  // ---- what we earn at each rate
  {
    const FP = ".ret-panel";
    const sc = await scales(FP), X = lin(sc.xs), Y = lin(sc.ys);
    const line = await pts(`${FP} path.ret-line`);
    const at = async (c) => ({ x: X.val(await nattr(`${FP} circle.${c}`, "cx")), y: Y.val(await nattr(`${FP} circle.${c}`, "cy")), cx: await nattr(`${FP} circle.${c}`, "cx"), cy: await nattr(`${FP} circle.${c}`, "cy") });
    const pk = await at("peak"), tw = await at("twin"), tp = await at("top");
    check(`the peak sits at 10% and 5.44%, on the line @${width}`, near(pk.x, 10, 0.1) && near(pk.y, 5.44, 0.08) && near(yAt(line, pk.cx), pk.cy, 1.2), `${pk.x.toFixed(2)} ${pk.y.toFixed(2)}`);
    check(`the twin sits at 16% at the same height, on the line @${width}`, near(tw.x, 16, 0.1) && near(tw.cy, pk.cy, 0.01) && near(yAt(line, tw.cx), tw.cy, 1.2), `${tw.x.toFixed(2)}`);
    check(`the top is at 23.2% on the 10% line @${width}`, near(tp.x, 23.17, 0.1) && near(tp.y, 10, 0.08) && near(tp.cy, await nattr(`${FP} line.avg`, "y1"), 0.6));
    check(`the dip bottoms at 12.5% and 2.5% @${width}`, near(Y.val(yAt(line, X.px(12.5))), 2.5, 0.12));
    check(`no point of the line is above the 10% line @${width}`, line.every(([, y]) => y >= tp.cy - 0.6));
    check(`two-group readouts @${width}`, (await R("rf-peak")) === "5.44% at 10%" && (await R("rf-dip")) === "2.50% at 12.5%" && (await R("rf-twin")) === "16%" && (await R("rf-top")) === "23.2%", `${await R("rf-peak")} | ${await R("rf-dip")} | ${await R("rf-twin")} | ${await R("rf-top")}`);
    await clickSeg("rf-pop", "one");
    const l1 = await pts(`${FP} path.ret-line`);
    let rising = true; for (let i = 1; i < l1.length; i++) if (l1[i][1] > l1[i - 1][1] + 0.011) rising = false;
    check(`one spread-out group: the line only rises @${width}`, rising && (await has(`${FP} circle.peak`)) === 0 && (await has(`${FP} circle.twin`)) === 0);
    check(`one-group readouts say none @${width}`, (await R("rf-peak")) === "none" && (await R("rf-twin")) === "none" && (await R("rf-top")) === "23.2%");
    await clickSeg("rf-pop", "two");
  }

  // ---- rationing
  {
    const GP = ".ration-panel";
    check(`at 10%: 100% apply, 57% funded, 43% away, 5.44% @${width}`, (await R("rg-apply")) === "100%" && (await R("rg-fund")) === "57%" && (await R("rg-away")) === "43%" && (await R("rg-ret")) === "5.44%", `${await R("rg-apply")} ${await R("rg-fund")} ${await R("rg-away")} ${await R("rg-ret")}`);
    const sc = await scales(GP), X = lin(sc.xs), Y = lin(sc.ys);
    const mx = await nattr(`${GP} circle.meet`, "cx"), my = await nattr(`${GP} circle.meet`, "cy");
    check(`the curves meet at 14.8% and 40% @${width}`, near(X.val(mx), 14.76, 0.12) && near(Y.val(my), 40, 0.6), `${X.val(mx).toFixed(2)} ${Y.val(my).toFixed(2)}`);
    check(`the meeting circle is on both curves @${width}`, near(yAt(await pts(`${GP} path.demand`), mx), my, 1.2) && near(yAt(await pts(`${GP} path.supply`), mx), my, 1.2));
    check(`the gap at 10% runs from 100% down to 57% @${width}`, near(Y.val(await nattr(`${GP} line.gap`, "y1")), 100, 0.6) && near(Y.val(await nattr(`${GP} line.gap`, "y2")), 57.3, 0.8));
    await setRange(page, "#rg-r", 0.16);
    check(`at 16%: 40% apply, 57% fundable, nobody away @${width}`, (await R("rg-apply")) === "40%" && (await R("rg-fund")) === "57%" && (await R("rg-away")) === "0%" && (await has(`${GP} line.gap`)) === 0);
    await setRange(page, "#rg-r", 0.1);
  }

  // ---- one borrower, two projects
  {
    check(`at 5% she picks the safe project @${width}`, (await R("if-pick")) === "the safe project");
    await setRange(page, "#if-r", 0.08);
    check(`at 8%: safe, 6.84% @${width}`, (await R("if-pick")) === "the safe project" && (await R("if-ret")) === "6.84%", `${await R("if-pick")} ${await R("if-ret")}`);
    await setRange(page, "#if-r", 0.085);
    check(`at 8.5%: risky, −4.37% @${width}`, (await R("if-pick")) === "the risky project" && (await R("if-ret")) === "−4.37%", `${await R("if-pick")} ${await R("if-ret")}`);
    const PP = ".profit-panel", BP = ".bank-panel";
    const sx = await nattr(`${PP} circle.switch`, "cx"), sy = await nattr(`${PP} circle.switch`, "cy");
    check(`the switch circle is on both profit lines @${width}`, near(yAt(await pts(`${PP} path.safe-line`), sx), sy, 1.2) && near(yAt(await pts(`${PP} path.risky-line`), sx), sy, 1.2));
    const X = lin((await scales(BP)).xs), Y = lin((await scales(BP)).ys);
    check(`the switch is at 8% @${width}`, near(X.val(sx), 8, 0.1), X.val(sx).toFixed(2));
    const rs = await pts(`${BP} path.ret-safe`), rr = await pts(`${BP} path.ret-risky`);
    check(`our return drops from 6.84% to −4.76% at the switch @${width}`, near(Y.val(rs[rs.length - 1][1]), 6.84, 0.12) && near(Y.val(rr[0][1]), -4.76, 0.12), `${Y.val(rs[rs.length - 1][1]).toFixed(2)} ${Y.val(rr[0][1]).toFixed(2)}`);
    check(`and climbs only to 0.4% at 14.6% @${width}`, near(X.val(rr[rr.length - 1][0]), 14.6, 0.12) && near(Y.val(rr[rr.length - 1][1]), 0.4, 0.12));
    const dot = { x: await nattr(`${BP} circle.ret-dot`, "cx"), y: await nattr(`${BP} circle.ret-dot`, "cy") };
    check(`the dot is on the risky branch at 8.5% @${width}`, near(yAt(rr, dot.x), dot.y, 1.2));
    await setRange(page, "#if-r", 0.05);
  }

  if (SHOTS) {
    for (const id of await page.evaluate(() => [...document.querySelectorAll(".fin-card, #guess")].map((c) => c.id))) {
      await page.locator("#" + id).screenshot({ path: `${SHOTS}/${vp.name}-${id}.png` });
    }
    await page.locator("#intro").screenshot({ path: `${SHOTS}/${vp.name}-title.png` });
  }

  const g1 = await geom();
  ok(at("no NaN/undefined/Infinity in SVG geometry after the interactions"), g1.length === 0, g1.slice(0, 3).join("; "));
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${vp.name}-full.png`, fullPage: true });
  ok(at("no page errors or console errors"), noise.length === 0, noise.slice(0, 3).join(" | "));
  await page.close();
}

await browser.close();
if (fails.length) {
  console.log(`\n${fails.length} FAILED of ${pass + fails.length}:`);
  for (const f of fails) console.log("  FAIL " + f);
  process.exit(1);
}
console.log(`\nALL ${pass} CHECKS PASS`);

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:8796";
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

  // ------------------------------------------------------ loan-pricing checks
  const bpv = (s) => parseFloat(s.replace(/[^\d.\-]/g, ""));
  const pctv = (s) => parseFloat(s.replace("−", "-").replace(/[^\d.\-]/g, ""));
  // log axes: interpolate log10 of the tick values (tick labels like "1,000" or "0.1%")
  const logAxis = (t) => { const a = t[0], b = t[t.length - 1]; const k = (b.p - a.p) / (Math.log10(b.v) - Math.log10(a.v)); return { px: (v) => a.p + (Math.log10(v) - Math.log10(a.v)) * k, val: (p) => Math.pow(10, Math.log10(a.v) + (p - a.p) / k) }; };
  const logScales = (svg) => page.evaluate((svg) => {
    const el = document.querySelector(svg);
    const num = (t) => parseFloat(t.replace("−", "-").replace(/[%,]/g, ""));
    const xs = [...el.querySelectorAll(".axis-x g[transform]")].map((g) => ({ v: num(g.querySelector("text").textContent), p: +g.getAttribute("transform").match(/translate\(([-\d.]+)/)[1] }));
    const ys = [...el.querySelectorAll(".axis-y text.tick-label")].map((t) => ({ v: num(t.textContent), p: +t.getAttribute("y") - 4 }));
    return { xs, ys };
  }, svg);

  // guess card
  await click('#guess button[data-g="four"]');
  check(`guess card: about 0.38% a year @${width}`, (await txt("#guess-answer")).startsWith("That's right.") && (await txt("#guess-answer")).includes("0.38%") && (await txt("#guess-answer")).includes("0.34%"), await txt("#guess-answer"));

  // ---- the rate on one loan
  check(`price lab readouts at 0.1% @${width}`, (await R("pl-el")) === "4 bp" && (await R("pl-cap")) === "34 bp" && (await R("pl-eq")) === "4.22 kr" && (await R("pl-rate")) === "4.68%", `${await R("pl-el")} ${await R("pl-cap")} ${await R("pl-eq")} ${await R("pl-rate")}`);
  {
    // the stacked bar's segments read back through its axis: funding 4%, costs 0.3%, and the whole bar the rate
    const sc = await scales(".rate-panel"), X = lin(sc.xs);
    const seg = async (k) => ({ x: await nattr(`.rate-panel rect.seg-${k}`, "x"), w: await nattr(`.rate-panel rect.seg-${k}`, "width") });
    const f = await seg("funding"), c = await seg("costs"), e = await seg("el"), k = await seg("cap");
    check(`the funding segment is 4% wide on its axis @${width}`, near(X.val(f.x + f.w) - X.val(f.x), 4, 0.03), (X.val(f.x + f.w) - X.val(f.x)).toFixed(3));
    check(`the whole bar ends at the 4.68% rate @${width}`, near(X.val(k.x + k.w), 4.677, 0.03), X.val(k.x + k.w).toFixed(3));
    check(`the segments sit end to end @${width}`, near(f.x + f.w, c.x, 0.01) && near(c.x + c.w, e.x, 0.01) && near(e.x + e.w, k.x, 0.01));
    // the credit split: the blue part is 89% of the second bar
    const el = await nattr(".split-panel rect.bar-el", "width"), cap = await nattr(".split-panel rect.bar-cap", "width");
    check(`the equity part is 89% of the credit bar @${width}`, near(cap / (el + cap), 0.894, 0.003), (cap / (el + cap)).toFixed(4));
    check(`the split labels say 11% and 89% @${width}`, (await txt(".split-panel text.share-el")) === "expected loss 11%" && (await txt(".split-panel text.share-cap")) === "equity 89%");
  }
  await setRange(page, "#pl-pd", 7);
  check(`at 10%: 400 bp and 220 bp @${width}`, (await R("pl-el")) === "400 bp" && (await R("pl-cap")) === "220 bp", `${await R("pl-el")} ${await R("pl-cap")}`);
  {
    const el = await nattr(".split-panel rect.bar-el", "width"), cap = await nattr(".split-panel rect.bar-cap", "width");
    check(`at 10% the expected loss is the bigger part of the credit bar @${width}`, el > cap, `${el.toFixed(1)} vs ${cap.toFixed(1)}`);
  }
  await setRange(page, "#pl-pd", 8);
  {
    const sc = await scales(".rate-panel"), X = lin(sc.xs);
    const x = await nattr(".rate-panel rect.seg-cap", "x"), w = await nattr(".rate-panel rect.seg-cap", "width");
    check(`at 20% the bar still fits its 16% axis @${width}`, X.val(x + w) <= 16.001, X.val(x + w).toFixed(3));
  }
  await setRange(page, "#pl-pd", 1);

  // ---- two costs: the circle is on both lines, and the loss given default can't move it
  {
    const CP = ".cost-panel";
    const sc = await logScales(CP), X = logAxis(sc.xs), Y = logAxis(sc.ys);
    const cx = await nattr(`${CP} circle.cross`, "cx"), cy = await nattr(`${CP} circle.cross`, "cy");
    check(`the circle sits at a 3.96% chance of default @${width}`, near(X.val(cx), 3.96, 0.04), X.val(cx).toFixed(3));
    const a = yAt(await pts(`${CP} path.el-line`), cx), b = yAt(await pts(`${CP} path.cap-line`), cx);
    check(`the circle is on both lines @${width}`, near(a, cy, 1.2) && near(b, cy, 1.2), `${a.toFixed(1)} ${b.toFixed(1)} vs ${cy.toFixed(1)}`);
    // at 0.1% the lines read 4 and about 34 basis points
    const el01 = Y.val(yAt(await pts(`${CP} path.el-line`), X.px(0.1))), cap01 = Y.val(yAt(await pts(`${CP} path.cap-line`), X.px(0.1)));
    check(`at 0.1% the lines read 4 and 34 bp @${width}`, near(el01, 4, 0.15) && near(cap01, 33.7, 1.2), `${el01.toFixed(2)} ${cap01.toFixed(2)}`);
    const elY0 = yAt(await pts(`${CP} path.el-line`), X.px(0.1));
    for (const [v, idx] of [[0.2, "0.2"], [0.75, "0.75"], [0.1, "0.1"]]) {
      await setRange(page, "#cc-lgd", v);
      const cx2 = await nattr(`${CP} circle.cross`, "cx"), cy2 = await nattr(`${CP} circle.cross`, "cy");
      const a2 = yAt(await pts(`${CP} path.el-line`), cx2), b2 = yAt(await pts(`${CP} path.cap-line`), cx2);
      check(`at an LGD of ${idx}, the circle hasn't moved sideways and is still on both lines @${width}`, near(cx2, cx, 0.01) && near(a2, cy2, 1.2) && near(b2, cy2, 1.2), `dx ${(cx2 - cx).toFixed(3)}, ${a2.toFixed(1)} ${b2.toFixed(1)} vs ${cy2.toFixed(1)}`);
      check(`and the lines did move (${idx}) @${width}`, Math.abs(yAt(await pts(`${CP} path.el-line`), X.px(0.1)) - elY0) > 15);
      if (v === 0.2) check(`at an LGD of 20%: 2 bp and 17 bp @${width}`, (await R("cc-el")) === "2 bp" && (await R("cc-cap")) === "17 bp" && (await R("cc-x")) === "3.96%", `${await R("cc-el")} ${await R("cc-cap")} ${await R("cc-x")}`);
    }
    await setRange(page, "#cc-lgd", 0.4);
  }

  // ---- the bad year
  {
    const BP = ".bad-panel";
    check(`bad year at 0.1%: 3.42%, x34 @${width}`, (await R("by-bad")) === "3.42%" && (await R("by-mult")) === "×34", `${await R("by-bad")} ${await R("by-mult")}`);
    const sc = await logScales(BP), X = logAxis(sc.xs), Y = logAxis(sc.ys);
    const dx = await nattr(`${BP} circle.dot`, "cx"), dy = await nattr(`${BP} circle.dot`, "cy"), ry = await nattr(`${BP} circle.ring`, "cy");
    check(`the dot is on the bad-year curve @${width}`, near(yAt(await pts(`${BP} path.bad-curve`), dx), dy, 1.2));
    check(`the ring is on the ordinary-year line, at 0.1% @${width}`, near(Y.val(ry), 0.1, 0.004) && near(X.val(dx), 0.1, 0.003));
    check(`the dot reads 3.42% and the gap is x34 on the log axis @${width}`, near(Y.val(dy), 3.42, 0.08) && near(Y.val(dy) / Y.val(ry), 34.2, 0.8), `${Y.val(dy).toFixed(3)} ${(Y.val(dy) / Y.val(ry)).toFixed(2)}`);
    const gap01 = ry - dy;
    await setRange(page, "#by-pd", 4);
    check(`at 1%: 14.03%, x14 @${width}`, (await R("by-bad")) === "14.03%" && (await R("by-mult")) === "×14", `${await R("by-bad")} ${await R("by-mult")}`);
    await setRange(page, "#by-pd", 7);
    check(`at 10%: 41.24%, x4.1 @${width}`, (await R("by-bad")) === "41.24%" && (await R("by-mult")) === "×4.1", `${await R("by-bad")} ${await R("by-mult")}`);
    const gap10 = (await nattr(`${BP} circle.ring`, "cy")) - (await nattr(`${BP} circle.dot`, "cy"));
    check(`the ring and the dot are closer at 10% than at 0.1% @${width}`, gap10 < gap01 * 0.5, `${gap10.toFixed(1)} vs ${gap01.toFixed(1)}`);
    await setRange(page, "#by-pd", 1);
  }

  // ---- what decides where they cross: only the product of the two sliders
  {
    const SP = ".share-panel";
    check(`capital price at the start: 1.28%, crossing 3.96%, share 89% @${width}`, (await R("cp-c")) === "1.28%" && (await R("cp-x")) === "3.96%" && (await R("cp-s")) === "89%", `${await R("cp-c")} ${await R("cp-x")} ${await R("cp-s")}`);
    const Yl = lin((await scales(SP)).ys);
    const onHalf = async () => { const cx = await nattr(`${SP} circle.cross`, "cx"), cy = await nattr(`${SP} circle.cross`, "cy"); return near(yAt(await pts(`${SP} path.share-line`), cx), cy, 1.2) && near(Yl.val(cy), 50, 0.6); };
    check(`the circle is on the line at a half @${width}`, await onHalf());
    await setRange(page, "#cp-ratio", 0.12);
    const cx12 = await nattr(`${SP} circle.cross`, "cx");
    check(`12% at 8 points: 0.96%, crossing 2.65% @${width}`, (await R("cp-c")) === "0.96%" && (await R("cp-x")) === "2.65%" && await onHalf(), `${await R("cp-c")} ${await R("cp-x")}`);
    const l12 = await pts(`${SP} path.share-line`);
    await setRange(page, "#cp-ratio", 0.16);
    await setRange(page, "#cp-prem", 0.06);
    const cx16 = await nattr(`${SP} circle.cross`, "cx");
    const l16 = await pts(`${SP} path.share-line`);
    check(`16% at 6 points draws the same line and the same circle @${width}`, near(cx16, cx12, 0.01) && l16.length === l12.length && l16.every(([x, y], i) => near(x, l12[i][0], 0.011) && near(y, l12[i][1], 0.011)) && (await R("cp-x")) === "2.65%");
    await setRange(page, "#cp-ratio", 0.2);
    await setRange(page, "#cp-prem", 0.08);
    check(`20% at 8 points: crossing 5.51% @${width}`, (await R("cp-x")) === "5.51%" && await onHalf(), await R("cp-x"));
    await setRange(page, "#cp-ratio", 0.16);
  }

  // ---- a longer loan
  {
    const MP = ".mat-panel";
    await setRange(page, "#mf-m", 5);
    check(`five years: 55, 141 and 253 bp, x2.57 @${width}`, (await R("mf-b1")) === "55 bp" && (await R("mf-b2")) === "141 bp" && (await R("mf-b3")) === "253 bp" && (await R("mf-r")) === "×2.57", `${await R("mf-b1")} ${await R("mf-b2")} ${await R("mf-b3")} ${await R("mf-r")}`);
    // the y ticks read "×1", "×1.5", …, so strip the sign before parsing
    const ticksY = await page.evaluate((s) => [...document.querySelectorAll(`${s} .axis-y text.tick-label`)].map((t) => ({ v: parseFloat(t.textContent.replace("×", "")), p: +t.getAttribute("y") - 4 })), MP);
    const Y = lin(ticksY);
    const ys = [];
    for (const c of ["b1", "b2", "b3"]) {
      const cx = await nattr(`${MP} circle.mdot.${c}`, "cx"), cy = await nattr(`${MP} circle.mdot.${c}`, "cy");
      check(`the ${c} dot is on its line @${width}`, near(yAt(await pts(`${MP} path.mline.${c}`), cx), cy, 1.2));
      ys.push(Y.val(cy));
    }
    check(`at five years the lines read 2.57, 1.69 and 1.26 @${width}`, near(ys[0], 2.57, 0.02) && near(ys[1], 1.69, 0.02) && near(ys[2], 1.26, 0.02), ys.map((v) => v.toFixed(3)).join(" "));
    await setRange(page, "#mf-m", 1);
    check(`one year: 21 bp for our company, every line at x1 @${width}`, (await R("mf-b1")) === "21 bp" && (await R("mf-r")) === "×1.00");
    await setRange(page, "#mf-m", 2.5);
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

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:8798";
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


  // ------------------------------------------------------ covered-bonds checks
  // guess card
  await click('#guess button[data-g="fifth"]');
  check(`guess card: a fifth is wrong, about 4% @${width}`, (await txt("#guess-answer")).startsWith("About 4%."), await txt("#guess-answer"));
  await click('#guess button[data-g="few"]');
  check(`guess card: 4.2%, 101 million @${width}`, (await txt("#guess-answer")).startsWith("That's right.") && (await txt("#guess-answer")).includes("4.2%") && (await txt("#guess-answer")).includes("101 million"), await txt("#guess-answer"));

  // ---- the lab: bars at their LTV after the fall, cover against the fall
  {
    const BP = ".bars-panel", CP = ".cover-panel";
    check(`lab at 0%: 0%, 0.0%, 120.0% @${width}`, (await R("pl-over")) === "0%" && (await R("pl-lost")) === "0.0%" && (await R("pl-cover")) === "120.0%", `${await R("pl-over")} ${await R("pl-lost")} ${await R("pl-cover")}`);
    check(`100 bars, none past the limit before a fall @${width}`, (await has(`${BP} rect.bar-in`)) === 100 && (await has(`${BP} rect.bar-out`)) === 0);
    const Yb = lin((await scales(BP)).ys);
    check(`the dashed line is at 80% @${width}`, near(Yb.val(await nattr(`${BP} line.limit`, "y1")), 80, 0.3));
    const barW = await nattr(`${BP} rect.bar-in`, "width");
    check(`the bars are wide enough to see @${width}`, barW >= 0.6, barW.toFixed(2));
    const sc = await scales(CP), X = lin(sc.xs), Y = lin(sc.ys);
    const bx = await nattr(`${CP} circle.breach`, "cx"), by = await nattr(`${CP} circle.breach`, "cy");
    check(`our pool reaches 105% at a 34.3% fall @${width}`, near(X.val(bx), 34.3, 0.15) && near(Y.val(by), 105, 0.2), `${X.val(bx).toFixed(2)} ${Y.val(by).toFixed(2)}`);
    check(`and the breach circle is on the blue curve @${width}`, near(yAt(await pts(`${CP} path.cover-line`), bx), by, 0.8));
    const px = await nattr(`${CP} circle.prop-breach`, "cx");
    check(`in step with prices it would at 12.5% @${width}`, near(X.val(px), 12.5, 0.15) && near(yAt(await pts(`${CP} path.prop-line`), px), by, 0.8), X.val(px).toFixed(2));
    check(`the legal line is at 105% @${width}`, near(Y.val(await nattr(`${CP} line.legal`, "y1")), 105, 0.2));
    check(`the blue curve reads 114.9% at 20% and 99.6% at 40% @${width}`, near(await readAt(CP, "path.cover-line", 20), 114.94, 0.3) && near(await readAt(CP, "path.cover-line", 40), 99.59, 0.3), `${(await readAt(CP, "path.cover-line", 20)).toFixed(2)} ${(await readAt(CP, "path.cover-line", 40)).toFixed(2)}`);
    check(`the dashed curve reads 96% at 20% @${width}`, near(await readAt(CP, "path.prop-line", 20), 96, 0.3));

    await setRange(page, "#pl-fall", 0.2);
    check(`lab at 20%: 38%, 4.2%, 114.9% @${width}`, (await R("pl-over")) === "38%" && (await R("pl-lost")) === "4.2%" && (await R("pl-cover")) === "114.9%", `${await R("pl-over")} ${await R("pl-lost")} ${await R("pl-cover")}`);
    check(`38 bars have a pink top at 20% @${width}`, (await has(`${BP} rect.bar-out`)) === 38, String(await has(`${BP} rect.bar-out`)));
    const tops = await page.evaluate((BP) => {
      const ins = [...document.querySelectorAll(`${BP} rect.bar-in`)].map((r) => ({ x: +r.getAttribute("x"), y: +r.getAttribute("y"), h: +r.getAttribute("height") }));
      const outs = [...document.querySelectorAll(`${BP} rect.bar-out`)].map((r) => ({ x: +r.getAttribute("x"), y: +r.getAttribute("y"), h: +r.getAttribute("height") }));
      return { ins, outs };
    }, BP);
    const limY = await nattr(`${BP} line.limit`, "y1");
    const first = tops.ins[0], last = tops.outs[tops.outs.length - 1];
    check(`the lowest bar is at 13.4% after a 20% fall @${width}`, near(Yb.val(first.y), 13.44, 0.4), Yb.val(first.y).toFixed(2));
    check(`the highest bar reaches 99.75% @${width}`, near(Yb.val(last.y), 99.75, 0.4), Yb.val(last.y).toFixed(2));
    check(`every pink top starts at the limit line @${width}`, tops.outs.every((o) => near(o.y + o.h, limY, 0.6)));
    check(`every blue part past the limit stops at the line @${width}`, tops.ins.slice(62).every((b) => near(b.y, limY, 0.6)) && tops.ins.slice(0, 62).every((b) => b.y > limY));
    check(`the bars rise from left to right @${width}`, tops.ins.slice(0, 62).every((b, i, a) => i === 0 || b.y <= a[i - 1].y + 1e-6));
    const nx = await nattr(`${CP} circle.now`, "cx"), ny = await nattr(`${CP} circle.now`, "cy");
    check(`the dot is at 20% on the blue curve @${width}`, near(X.val(nx), 20, 0.1) && near(yAt(await pts(`${CP} path.cover-line`), nx), ny, 0.8));
    await setRange(page, "#pl-fall", 0.4);
    check(`lab at 40%: 68%, 17.0%, 99.6% @${width}`, (await R("pl-over")) === "68%" && (await R("pl-lost")) === "17.0%" && (await R("pl-cover")) === "99.6%", `${await R("pl-over")} ${await R("pl-lost")} ${await R("pl-cover")}`);
    check(`the highest bar stays inside the panel at 40% @${width}`, (await page.evaluate((BP) => Math.min(...[...document.querySelectorAll(`${BP} rect.bar-out`)].map((r) => +r.getAttribute("y"))), BP)) >= 0);
    await setRange(page, "#pl-fall", 0);
  }

  // ---- one loan
  {
    const KP = ".kink-panel";
    const sc = await scales(KP), X = lin(sc.xs), Y = lin(sc.ys);
    check(`one loan at 64%: kink at 20%, 2.10 million at 30% @${width}`, (await R("kf-kink")) === "20%" && (await R("kf-30")) === "2.10 million kr", `${await R("kf-kink")} ${await R("kf-30")}`);
    const kx = await nattr(`${KP} circle.kink`, "cx"), ky = await nattr(`${KP} circle.kink`, "cy");
    check(`the kink dot is at (20%, 2.4) @${width}`, near(X.val(kx), 20, 0.15) && near(Y.val(ky), 2.4, 0.02), `${X.val(kx).toFixed(2)} ${Y.val(ky).toFixed(3)}`);
    check(`the line is flat at 2.4 before the kink and 2.10 at 30% @${width}`, near(await readAt(KP, "path.loan-line", 10), 2.4, 0.01) && near(await readAt(KP, "path.loan-line", 30), 2.1, 0.015));
    check(`four grey neighbours @${width}`, (await has(`${KP} path.faint-line`)) === 4);
    await setRange(page, "#kf-ltv", 0.4);
    check(`a loan at 40% kinks at a fall of half @${width}`, (await R("kf-kink")) === "50%" && near(X.val(await nattr(`${KP} circle.kink`, "cx")), 50, 0.15));
    await setRange(page, "#kf-ltv", 0.8);
    check(`a loan at 80% kinks at once and counts 1.68 million at 30% @${width}`, (await R("kf-kink")) === "0%" && (await R("kf-30")) === "1.68 million kr" && near(await readAt(KP, "path.loan-line", 30), 1.68, 0.015), `${await R("kf-kink")} ${await R("kf-30")}`);
    await setRange(page, "#kf-ltv", 0.64);
  }

  // ---- same average, different pools
  {
    const LP = ".loss-panel";
    const sc = await scales(LP), X = lin(sc.xs), Y = lin(sc.ys);
    check(`spread pool: 54.7%, at once, 9.6%, 34.3% @${width}`, (await R("sf-mean")) === "54.7%" && (await R("sf-first")) === "at once" && (await R("sf-30")) === "9.6%" && (await R("sf-legal")) === "34.3%", `${await R("sf-mean")} ${await R("sf-first")} ${await R("sf-30")} ${await R("sf-legal")}`);
    check(`five bands drawn, the bunched pool in outline @${width}`, (await has(".spread-panel rect.band.sel")) === 5 && (await has(".spread-panel rect.band.other")) === 1);
    check(`at 30% the losses read 9.6% and 0.8% @${width}`, near(await readAt(LP, "path.loss-line.spread", 30), 9.56, 0.25) && near(await readAt(LP, "path.loss-line.bunched", 30), 0.79, 0.25), `${(await readAt(LP, "path.loss-line.spread", 30)).toFixed(2)} ${(await readAt(LP, "path.loss-line.bunched", 30)).toFixed(2)}`);
    const cx = await nattr(`${LP} circle.cross`, "cx"), cy = await nattr(`${LP} circle.cross`, "cy");
    check(`the losses meet at a 49.6% fall @${width}`, near(X.val(cx), 49.6, 0.2) && near(Y.val(cy), 26.1, 0.3) && near(yAt(await pts(`${LP} path.loss-line.spread`), cx), cy, 0.8) && near(yAt(await pts(`${LP} path.loss-line.bunched`), cx), cy, 0.8), `${X.val(cx).toFixed(2)} ${Y.val(cy).toFixed(2)}`);
    check(`our first loss is at no fall at all @${width}`, near(X.val(await nattr(`${LP} circle.first`, "cx")), 0, 0.1));
    check(`the bunched pool loses nothing before 26% @${width}`, near(await readAt(LP, "path.loss-line.bunched", 25), 0, 0.1));
    await clickSeg("sf-pool", "bunched");
    check(`bunched pool: 54.7%, 26.6%, 0.8%, 40.3% @${width}`, (await R("sf-mean")) === "54.7%" && (await R("sf-first")) === "26.6%" && (await R("sf-30")) === "0.8%" && (await R("sf-legal")) === "40.3%", `${await R("sf-mean")} ${await R("sf-first")} ${await R("sf-30")} ${await R("sf-legal")}`);
    check(`its first loss circle is at 26.6% @${width}`, near(X.val(await nattr(`${LP} circle.first`, "cx")), 26.6, 0.15));
    check(`its band is the drawn one and its line the dark one @${width}`, (await has(".spread-panel rect.band.sel")) === 1 && (await attr(`${LP} path.loss-line.bunched`, "stroke-width")) === "2.8" && (await on("sf-pool", "bunched")) === "true");
    await clickSeg("sf-pool", "spread");
  }

  // ---- what the bank does next
  {
    const PP = ".per-panel";
    const sc = await scales(PP), X = lin(sc.xs), Y = lin(sc.ys);
    const share = async () => { const p = await nattr(".bank-panel rect.pledged", "width"), f = await nattr(".bank-panel rect.free", "width"); return p / (p + f); };
    check(`keep 120% at 0%: 1.20 kr, 80.0%, 0.60 bn, none left at 43.4% @${width}`, (await R("tu-per")) === "1.20 kr" && (await R("tu-share")) === "80.0%" && (await R("tu-free")) === "0.60 bn kr" && (await R("tu-out")) === "43.4%", `${await R("tu-per")} ${await R("tu-share")} ${await R("tu-free")} ${await R("tu-out")}`);
    check(`the bar is 80% pledged @${width}`, near(await share(), 0.8, 0.004));
    check(`the dashed line is every loan the bank has, 1.5 per krone @${width}`, near(Y.val(await nattr(`${PP} line.all`, "y1")), 1.5, 0.005));
    const ox = await nattr(`${PP} circle.out`, "cx");
    check(`the bank runs out at 43.4% @${width}`, near(X.val(ox), 43.4, 0.15) && near(yAt(await pts(`${PP} path.per-line.keep`), ox), await nattr(`${PP} line.all`, "y1"), 0.8), X.val(ox).toFixed(2));
    check(`the keep curve reads 1.33 at 30% @${width}`, near(await readAt(PP, "path.per-line.keep", 30), 1.327, 0.006));
    await setRange(page, "#tu-fall", 0.3);
    check(`keep 120% at 30%: 1.33 kr, 88.5%, 0.35 bn @${width}`, (await R("tu-per")) === "1.33 kr" && (await R("tu-share")) === "88.5%" && (await R("tu-free")) === "0.35 bn kr", `${await R("tu-per")} ${await R("tu-share")} ${await R("tu-free")}`);
    check(`the bar is 88.5% pledged @${width}`, near(await share(), 0.8846, 0.004), (await share()).toFixed(4));
    const nx = await nattr(`${PP} circle.now`, "cx"), ny = await nattr(`${PP} circle.now`, "cy");
    check(`the dot is at 30% on the keep curve @${width}`, near(X.val(nx), 30, 0.1) && near(yAt(await pts(`${PP} path.per-line.keep`), nx), ny, 0.8));
    await clickSeg("tu-policy", "legal");
    check(`keep 105% at 30%: nothing moved yet, none left at 53.2% @${width}`, (await R("tu-per")) === "1.20 kr" && (await R("tu-share")) === "80.0%" && (await R("tu-free")) === "0.60 bn kr" && (await R("tu-out")) === "53.2%", `${await R("tu-per")} ${await R("tu-share")} ${await R("tu-free")} ${await R("tu-out")}`);
    check(`no run-out circle on the chart past 50% @${width}`, (await has(`${PP} circle.out`)) === 0);
    check(`the legal curve is flat at 1.2 to 34.3%, then 1.34 at 45% @${width}`, near(await readAt(PP, "path.per-line.legal", 34), 1.2, 0.004) && near(await readAt(PP, "path.per-line.legal", 45), 1.3377, 0.006), `${(await readAt(PP, "path.per-line.legal", 34)).toFixed(4)} ${(await readAt(PP, "path.per-line.legal", 45)).toFixed(4)}`);
    await clickSeg("tu-policy", "keep");
    await setRange(page, "#tu-fall", 0.5);
    check(`keep 120% at 50%: the bank has nothing left @${width}`, (await R("tu-share")) === "100.0%" && (await R("tu-free")) === "0.00 bn kr" && (await R("tu-per")) === "1.63 kr" && near(await share(), 1, 0.002), `${await R("tu-per")} ${await R("tu-share")} ${await R("tu-free")}`);
    await setRange(page, "#tu-fall", 0);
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


#!/usr/bin/env node
// Build a journey page: node .agents/skills/journey-map/scripts/build.mjs <slug>
// Reads .context/journey/<slug>/journey.json and its shots, writes
// .context/artifacts/<slug>-journey/index.html. Fails loudly on a broken spec.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const slug = process.argv[2];
if (!slug) {
  console.error("usage: build.mjs <slug>");
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(process.cwd(), ".context", "journey", slug);
const outDir = join(process.cwd(), ".context", "artifacts", `${slug}-journey`);
const spec = JSON.parse(readFileSync(join(dir, "journey.json"), "utf8"));

const VERDICTS = {
  works: "Works",
  polish: "Polish",
  fix: "Fix",
  first: "Fix first",
};
const MAX_BYTES = 7 * 1024 * 1024;
const errors = [];
const fail = (message) => errors.push(message);

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const groupIds = new Set(spec.groups.map((g) => g.id));
const stepCount = spec.steps.length;
if (stepCount < 1) fail("no steps");
for (const key of ["title", "verdictLine", "persona", "frame", "version"]) {
  if (!spec[key]) fail(`missing ${key}`);
}
if (spec.top.length > 7) fail("top lists more than 7 items");
if (spec.steps.filter((s) => s.moment).length > 4) {
  fail("moment marks more than 4 steps");
}

const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
const stepExists = (n) => Number.isInteger(n) && n >= 1 && n <= stepCount;

spec.steps.forEach((s, index) => {
  const n = index + 1;
  const where = `step ${n} (${s.title})`;
  if (!groupIds.has(s.group)) fail(`${where}: unknown group ${s.group}`);
  if (!VERDICTS[s.verdict]) fail(`${where}: unknown verdict ${s.verdict}`);
  for (const key of ["title", "scenario", "sees", "sentence"]) {
    if (!s[key]) fail(`${where}: missing ${key}`);
  }
  if (!s.image || !existsSync(join(dir, s.image))) {
    fail(`${where}: missing image ${s.image}`);
  } else if (!mime[extname(s.image).toLowerCase()]) {
    fail(`${where}: image must be png or jpg`);
  }
  const fixes = s.fixes ?? [];
  if (s.verdict === "works") {
    if (fixes.length) fail(`${where}: a Works row carries no fixes`);
  } else {
    if (!fixes.length) fail(`${where}: ${s.verdict} needs 1 to 3 fixes`);
    if (fixes.length > 3) fail(`${where}: more than 3 fixes`);
    if (s.verdict !== "polish") {
      if (!s.pattern) fail(`${where}: missing pattern`);
      if (!s.known) fail(`${where}: missing known product`);
    }
  }
});
for (const t of spec.top) {
  if (!t.steps?.length || !t.steps.every(stepExists)) {
    fail(`top "${t.title}": steps must exist`);
  }
}
for (const d of spec.decisions ?? []) {
  if (!d.steps?.every(stepExists)) fail(`decision ${d.id}: steps must exist`);
  if (!d.options?.length || !(d.pick >= 1 && d.pick <= d.options.length)) {
    fail(`decision ${d.id}: pick must name one of its options`);
  }
}
if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}

const stepLinks = (steps) =>
  steps.map((n) => `<a href="#s${n}">${n}</a>`).join("");

const counts = Object.fromEntries(
  Object.keys(VERDICTS).map((k) => [k, spec.steps.filter((s) => s.verdict === k).length]),
);
const tiles =
  `<button class="tile on" data-filter="all"><b>${stepCount}</b><span>all steps</span></button>` +
  `<button class="tile" data-filter="decide"><b>${counts.fix + counts.first}</b><span>need a decision</span></button>` +
  Object.entries(VERDICTS)
    .filter(([k]) => counts[k])
    .map(([k, label]) => `<button class="tile" data-filter="${k}"><b>${counts[k]}</b><span>${label}</span></button>`)
    .join("");

const top = spec.top
  .map(
    (t) =>
      `<li><span class="t">${esc(t.title)}</span><span class="d">${esc(t.why)}</span>Steps ${stepLinks(t.steps)}</li>`,
  )
  .join("");

const decisionsHtml = (spec.decisions ?? []).length
  ? `<h2>Decisions for you</h2><ul class="box">${spec.decisions
      .map(
        (d) =>
          `<li data-decision="${esc(d.id)}"><span class="t">${esc(d.id)}. ${esc(d.question)}</span>
  <span class="d">Steps ${stepLinks(d.steps)} Recommended: option ${d.pick}.</span>
  <div class="opts">${d.options
    .map(
      (o, i) =>
        `<label><input type="radio" name="d-${esc(d.id)}" value="option ${i + 1}"> ${i + 1}. ${esc(o)}${i + 1 === d.pick ? " (recommended)" : ""}</label>`,
    )
    .join("")}</div></li>`,
      )
      .join("")}</ul>`
  : "";

const notCovered = (spec.notCovered ?? []).length
  ? `<h2>Not covered</h2><ul class="box">${spec.notCovered
      .map((c) => `<li><span class="t">${esc(c.what)}</span><span class="d">${esc(c.why)}</span></li>`)
      .join("")}</ul>`
  : "";

const dataChanged = (spec.dataChanged ?? []).length
  ? `<h2>Data I changed</h2><ul class="box">${spec.dataChanged
      .map((c) => `<li><span class="t">${esc(c.what)}</span><span class="d">Undo: ${esc(c.undo)}</span></li>`)
      .join("")}</ul>`
  : "";

let rows = "";
let lastGroup = null;
spec.steps.forEach((s, index) => {
  const n = index + 1;
  if (s.group !== lastGroup) {
    const g = spec.groups.find((x) => x.id === s.group);
    rows += `<tr class="group" data-group="${esc(g.id)}"><td colspan="4">${esc(g.title)}<span>${esc(g.context)}</span>${g.summary ? `<div class="gv">${esc(g.summary)}</div>` : ""}</td></tr>`;
    lastGroup = s.group;
  }
  const bytes = readFileSync(join(dir, s.image)).toString("base64");
  const src = `data:${mime[extname(s.image).toLowerCase()]};base64,${bytes}`;
  const fixes = (s.fixes ?? [])
    .map((f, i) => {
      const id = `${n}.${i + 1}`;
      return `<li data-fix="${id}"><span class="no">${id}</span>${esc(f)}
  <div class="opts"><label><input type="radio" name="f-${id}" value="Do"> Do</label><label><input type="radio" name="f-${id}" value="Not now"> Not now</label><label><input type="radio" name="f-${id}" value="No"> No</label></div></li>`;
    })
    .join("");
  const meta = s.pattern
    ? `<p class="meta">${esc(s.pattern)} · known: ${esc(s.known)}</p>`
    : "";
  rows += `
<tr id="s${n}" data-step="${n}" data-group="${esc(s.group)}" data-verdict="${esc(s.verdict)}">
 <td class="n"><span>${n}</span></td>
 <td class="what"><h3>${esc(s.title)}</h3><p>${esc(s.scenario)}</p><p class="sees"><b>On screen</b>${esc(s.sees)}</p></td>
 <td class="shot"><img src="${src}" alt="Step ${n}: ${esc(s.title)}" data-full="1"></td>
 <td class="vern"><span class="chip ${esc(s.verdict)}">${VERDICTS[s.verdict]}</span>${s.moment ? ' <span class="chip moment">Moment of truth</span>' : ""}
  <p class="sentence">“${esc(s.sentence)}”</p>${meta}
  ${fixes ? `<ul class="fixes">${fixes}</ul>` : ""}
  <textarea rows="2" placeholder="Note on step ${n}"></textarea></td>
</tr>`;
});

const html = readFileSync(join(here, "..", "page.html"), "utf8")
  .replaceAll("{{TITLE}}", esc(spec.title))
  .replaceAll("{{VERDICT}}", esc(spec.verdictLine))
  .replaceAll("{{PERSONA}}", esc(spec.persona + "."))
  .replaceAll("{{FRAME}}", esc(spec.frame))
  .replaceAll("{{TILES}}", tiles)
  .replaceAll("{{TOP}}", top)
  .replaceAll("{{DECISIONS}}", decisionsHtml)
  .replaceAll("{{NOTCOVERED}}", notCovered)
  .replaceAll("{{DATA}}", dataChanged)
  .replaceAll("{{SLUGJSON}}", JSON.stringify(slug))
  .replaceAll("{{VERSION}}", String(spec.version))
  .replaceAll("{{ROWS}}", rows);

const size = Buffer.byteLength(html);
if (size > MAX_BYTES) {
  console.error(`page is ${(size / 1048576).toFixed(1)} MB, over 7 MB: crop shots or save them as jpg`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), html);
console.log(`${outDir}/index.html  ${(size / 1048576).toFixed(1)} MB  ${stepCount} steps`);

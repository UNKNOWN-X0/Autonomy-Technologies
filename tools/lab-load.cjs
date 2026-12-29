// Loads a lab page's own chapter scripts against a stand-in DOM and collects its experiments, so the challenges are read
// as the browser would see them. Used by tests/lab-challenges.test.js and tools/check-guide.py (LAB-C8).
//   node tools/lab-load.cjs <lab page>   prints {"<experiment id>": <fixed challenges>}
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");

// An object that answers any property, call or construction, so draw code loads without a browser.
function fake() {
  return new Proxy(function () {}, {
    get: (t, p) => (p === Symbol.toPrimitive ? () => "" : p === "forEach" ? () => {} : p === "length" ? 0 : fake()),
    apply: () => fake(),
    construct: () => fake(),
    set: () => true,
  });
}

function context(extra) {
  // EEI finds its experiments with querySelectorAll, so those selectors must return one element each.
  const document = new Proxy(fake(), { get: (t, p) => (p === "querySelectorAll" ? (sel) => (sel.includes("data-experiment=") ? [fake()] : []) : t[p]) });
  const w = { document, getComputedStyle: fake(), matchMedia: fake(), requestAnimationFrame: () => {}, cancelAnimationFrame: () => {}, addEventListener: () => {}, ResizeObserver: fake(), console, ...extra };
  w.window = w;
  return vm.createContext(w);
}

// page is relative to the repository root or absolute; its scripts are found from the folder above the page's folder.
function loadExperiments(page, extra = {}) {
  const file = path.resolve(ROOT, page);
  const site = path.dirname(path.dirname(file));
  const html = fs.readFileSync(file, "utf8");
  const scripts = [...html.matchAll(/<script src="\.\.\/(js\/[^"]+)"/g)].map((m) => m[1]).filter((s) => s !== "js/lab.js" && s !== "js/tooltip.js");
  const defs = [];
  const ctx = context({ Lab: { experiment: (d) => (defs.push(d), {}), tween: () => Promise.resolve(), reduce: true }, ...extra });
  for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(site, s), "utf8"), ctx);
  return defs;
}

module.exports = { fake, context, loadExperiments };

if (require.main === module) {
  console.log(JSON.stringify(Object.fromEntries(loadExperiments(process.argv[2]).map((d) => [d.id, d.challenges.length]))));
}

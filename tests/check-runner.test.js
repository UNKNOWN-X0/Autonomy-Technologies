const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "check-out");

test("check runner lists and validates presets, and plans changed pages", (t) => {
  fs.mkdirSync(output, { recursive: true });
  const dir = fs.mkdtempSync(path.join(output, "runner-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  const run = (...args) => execFileSync("python3", ["tools/check", ...args], { cwd: dir, encoding: "utf8" });
  git("init", "--quiet");
  for (const folder of ["tools", "eei", "js/eei", "assets"]) {
    fs.mkdirSync(path.join(dir, folder), { recursive: true });
  }
  for (const name of ["check", "check.json"]) {
    fs.copyFileSync(path.join(root, "tools", name), path.join(dir, "tools", name));
  }
  const write = (file, content) => fs.writeFileSync(path.join(dir, file), content);
  const config = JSON.parse(fs.readFileSync(path.join(dir, "tools/check.json"), "utf8"));
  config.standard.shared_browser_sample = ["index.html", "eei/ch2-currents-lab.html"];
  write("tools/check.json", JSON.stringify(config));
  write("index.html", "<main>Hub</main>");
  write("eei/ch1-field.html", "<main>Field</main>");
  write("eei/ch1-field-lab.html", '<script src="../js/eei/ch1-physics.js"></script>');
  write("eei/ch2-currents-lab.html", "<main>Currents lab</main>");
  write("js/eei/ch1-physics.js", "const field = 1;");
  write("sw.js", 'const SHELL = ["./assets/offline.svg"];');
  write("assets/offline.svg", "<svg></svg>");
  git("add", ".");
  const base = git("write-tree");

  const registry = run("--list");
  assert.match(registry, /^markup\s+quick/m);
  assert.match(registry, /^lab-full\s+full/m);
  assert.match(registry, /^full\s+markup, fractions, unit, .*lab-quick.*reload.*1288/m);

  write("js/eei/ch1-physics.js", "const field = 2;");
  const selected = run("--changed", "--base", base, "--dry-run");
  assert.match(selected, /^  unit: repository$/m);
  assert.match(selected, /^  lab-quick: eei\/ch1-field-lab.html$/m);
  assert.match(selected, /^  probe: eei\/ch1-field-lab.html$/m);
  assert.doesNotMatch(selected, /^  (?:tex|pdf): .*\.html/m);
  assert.doesNotMatch(selected, /ch2-currents/);

  write("eei/ch1-field.html", "<main>Edited field</main>");
  const filtered = run("--changed", "--base", base, "--only", "tex,pdf,probe", "--skip", "pdf",
    "--pages", "eei/ch1-field.html", "--dry-run");
  assert.match(filtered, /^  tex: eei\/ch1-field.html$/m);
  assert.match(filtered, /^  probe: eei\/ch1-field.html$/m);
  assert.doesNotMatch(filtered, /^  (?:pdf|unit):/m);

  fs.unlinkSync(path.join(dir, "assets/offline.svg"));
  assert.match(run("--changed", "--base", base, "--only", "offline", "--dry-run"), /^  offline: repository$/m);

  const browserPlan = ["--changed", "--base", base, "--only", "probe,lab-quick", "--dry-run"];
  const assetChange = run(...browserPlan);
  assert.match(assetChange, /^  probe: eei\/ch1-field-lab.html, eei\/ch1-field.html, eei\/ch2-currents-lab.html, index.html$/m);
  assert.match(assetChange, /^  lab-quick: eei\/ch1-field-lab.html, eei\/ch2-currents-lab.html$/m);

  write("js/nav.js", "const nav = 1;");
  const shared = run(...browserPlan);
  assert.match(shared, /^  probe: eei\/ch2-currents-lab.html, index.html$/m);
  assert.match(shared, /^  lab-quick: eei\/ch2-currents-lab.html$/m);
  assert.match(shared, /lab workers: 4/);
  const full = run(...browserPlan, "--level", "full", "--workers", "2");
  assert.match(full, /^  probe: eei\/ch1-field-lab.html, eei\/ch1-field.html, eei\/ch2-currents-lab.html, index.html$/m);
  assert.match(full, /^  lab-quick: eei\/ch1-field-lab.html, eei\/ch2-currents-lab.html$/m);
  assert.match(full, /lab workers: 2/);

  const skipped = run("--only", "lab-quick,lab-full");
  assert.match(skipped, /^SKIP lab-quick .*Developer-Workspace#30\)$/m);
  assert.match(skipped, /^SKIP lab-full .*Developer-Workspace#30\)$/m);

  config.standard.shared_browser_sample = ["missing.html"];
  write("tools/check.json", JSON.stringify(config));
  const invalidSample = spawnSync("python3", ["tools/check", ...browserPlan], { cwd: dir, encoding: "utf8" });
  assert.equal(invalidSample.status, 2);
  assert.match(invalidSample.stderr, /invalid shared_browser_sample: missing.html/);

  config.standard.widths = [400, 1200];
  write("tools/check.json", JSON.stringify(config));
  assert.match(run("--list"), /^standard\s+.*widths 400,1200/m);
  config.quick.checks.push("unknown-check");
  write("tools/check.json", JSON.stringify(config));
  const invalid = spawnSync("python3", ["tools/check", "--list"], { cwd: dir, encoding: "utf8" });
  assert.equal(invalid.status, 2);
  assert.match(invalid.stderr, /invalid or duplicate check IDs/);
});

test("stack-fractions --check reports a slash quotient without writing the page", (t) => {
  fs.mkdirSync(output, { recursive: true });
  const dir = fs.mkdtempSync(path.join(output, "fractions-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const page = path.join(dir, "page.html");
  const check = () => spawnSync("python3", ["-I", "tools/stack-fractions.py", "--check", page],
    { cwd: root, encoding: "utf8" });
  const html = "<p>Use 1/2 here.</p>";
  fs.writeFileSync(page, html);
  const result = check();
  assert.equal(result.status, 1);
  assert.match(result.stdout, /quotient written with "\/": 1\/2/);
  assert.equal(fs.readFileSync(page, "utf8"), html);
  fs.writeFileSync(page, '<p>Use <span class="frac"><span>1</span><span>2</span></span> here.</p>');
  assert.equal(check().status, 0);
});

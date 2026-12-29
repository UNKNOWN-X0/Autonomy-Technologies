const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("service-worker version, shell assets and manifest links match the site", () => {
  const root = path.resolve(__dirname, "..");
  const result = spawnSync("python3", ["-I", "tools/check-offline.py"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test("scripts come from the network first and from the saved copy offline", async () => {
  const saved = new Map(), handlers = {}, page = "https://site.test/hub/";
  const cache = { match: async (r) => saved.get(r.url), put: async (r, response) => void saved.set(r.url, response) };
  let online = true;
  vm.runInNewContext(readFileSync(path.resolve(__dirname, "../sw.js"), "utf8"), {
    URL, Request, Response, AbortController, setTimeout, clearTimeout,
    self: { addEventListener: (name, handler) => { handlers[name] = handler; }, registration: { scope: page } },
    caches: { open: async () => cache },
    fetch: async () => { if (!online) throw new Error("offline"); return new Response("new"); },
  });
  const load = async (file) => {
    let answer;
    handlers.fetch({ request: new Request(page + file), respondWith: (response) => { answer = response; }, waitUntil: () => {} });
    return (await (await answer).clone()).text();
  };
  saved.set(page + "js/index.js", new Response("old"));
  assert.equal(await load("js/index.js"), "new");
  online = false;
  saved.set(page + "js/index.js", new Response("saved"));
  assert.equal(await load("js/index.js"), "saved");
});

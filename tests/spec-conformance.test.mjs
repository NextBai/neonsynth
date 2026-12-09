// Enforces the promise made in SPECIFICATION.md: one self-contained HTML file,
// no external dependencies, so it can be opened offline or dropped on Pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HTML_PATH = join(ROOT, "index.html");
const html = readFileSync(HTML_PATH, "utf8");

test("index.html is the only page shipped at the repo root", () => {
  const pages = readdirSync(ROOT).filter((name) => name.endsWith(".html"));
  assert.deepEqual(pages, ["index.html"]);
});

test("no external script or stylesheet is loaded", () => {
  assert.equal(/<script[^>]*\bsrc=/i.test(html), false, "found an external <script src>");
  assert.equal(/<link[^>]*rel=["']?stylesheet/i.test(html), false, "found a stylesheet <link>");
});

test("no absolute URL remains anywhere in the document", () => {
  const urls = [...new Set(html.match(/https?:\/\/[^"'\s)]+/g) ?? [])];
  assert.deepEqual(urls, [], "the page must work with no network access");
});

test("the three display fonts are embedded as data URIs", () => {
  for (const family of ["Orbitron", "Rajdhani", "JetBrains Mono"]) {
    const face = new RegExp(`@font-face\\s*\\{[^}]*font-family:\\s*'${family}'`, "s");
    assert.match(html, face, `missing @font-face for ${family}`);
  }
  assert.ok(html.includes("data:font/woff2;base64,"), "expected inlined woff2 payloads");
  assert.equal(html.includes("fonts.googleapis.com"), false);
  assert.equal(html.includes("fonts.gstatic.com"), false);
});

test("the documented controls still exist", () => {
  const ids = [
    "btnInitAudio",
    "pianoKeyboard",
    "sequencerMatrix",
    "btnPlaySeq",
    "btnRecord",
    "btnDemoSong",
    "btnDownloadRec",
    "paramBpm",
    "paramVolume",
    "paramCutoff",
    "paramDelay",
    "paramRelease",
    "bpmVal",
    "octaveDisplay",
    "visualizerCanvas",
    "vizHudText",
    "audioGateOverlay",
  ];
  const missing = ids.filter((id) => !html.includes(`id="${id}"`));
  assert.deepEqual(missing, []);
});

test("the <style> block stays inline and scoped to this file", () => {
  assert.equal((html.match(/<style>/g) ?? []).length, 1);
  assert.equal((html.match(/<link[^>]*\bhref=/g) ?? []).length, 0, "preconnect/stylesheet links should be gone");
});

test("the specification still claims no external dependencies", () => {
  const spec = readFileSync(join(ROOT, "SPECIFICATION.md"), "utf8");
  assert.match(spec, /無外部依賴/);
});

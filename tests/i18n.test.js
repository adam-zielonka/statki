import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  detectLanguage,
  setLanguage,
  t,
  translations,
} from "../src/i18n.js";
import { cellLabels, staticText } from "../src/static-translations.js";
import { OPPONENTS } from "../src/engine/ai.js";

const root = new URL("../", import.meta.url);
const normalize = (text) => text.replace(/\s+/g, " ").trim();

function sourceFiles(directory) {
  return readdirSync(new URL(directory, root), { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(`${path}/`);
    return path.endsWith(".js") ? [readFileSync(new URL(path, root), "utf8")] : [];
  });
}

// Every Polish source the interface can pass to t().
function sources() {
  const literals = sourceFiles("src/").flatMap((code) =>
    [...code.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)*)"/g)].map(([, text]) => JSON.parse(`"${text}"`)),
  );
  const html = readFileSync(new URL("index.html", root), "utf8");
  const ariaLabels = [...html.matchAll(/aria-label="([^"]+)"/g)].map(([, label]) => label);
  return new Set([
    ...literals,
    ...ariaLabels,
    ...Object.values(staticText),
    ...Object.values(cellLabels),
    ...OPPONENTS.flatMap(({ role, description }) => [role, description]),
    PAGE_TITLE,
    PAGE_DESCRIPTION,
  ].map(normalize));
}

test("every interface text has an English translation", () => {
  setLanguage("en");
  try {
    const missing = [...sources()].filter((source) => !(source in translations));
    assert.deepEqual(missing, []);
    for (const source of sources()) assert.notEqual(t(source), source, source);
  } finally {
    setLanguage("pl");
  }
});

test("the dictionary has no entries the interface never shows", () => {
  const used = sources();
  assert.deepEqual(Object.keys(translations).filter((key) => !used.has(key)), []);
});

test("translations keep their placeholders", () => {
  for (const [source, english] of Object.entries(translations)) {
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
    assert.deepEqual(names(english), names(source), source);
  }
});

test("Polish source text is returned unchanged and placeholders are filled", () => {
  setLanguage("pl");
  assert.equal(t("Twój ruch."), "Twój ruch.");
  assert.equal(t("{name} strzela w {coordinate}: {result}.", {
    name: "Lena", coordinate: "B3", result: "pudło",
  }), "Lena strzela w B3: pudło.");
});

test("the browser language falls back to English", () => {
  assert.equal(detectLanguage("pl", ["en-US"]), "pl");
  assert.equal(detectLanguage("de", ["PL_pl"]), "pl");
  assert.equal(detectLanguage(null, ["fr", "en-GB"]), "en");
  assert.equal(detectLanguage(null, ["de-DE"]), "en");
  assert.equal(detectLanguage(null, []), "en");
});

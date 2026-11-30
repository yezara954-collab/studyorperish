/** Regenerate the Words frontend against the frozen GitHub Pages build.
 * The published bundle supplies React, navigation, and the existing scheduler.
 * Run from this checkout with npm dependencies installed. Pass the untouched
 * baseline entry as an argument when regenerating after applying the package.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { transform } from "esbuild";

const base = process.argv[2] || "docs/assets/index-BnAciVz7.js";
const target = "docs/assets/index-BnAciVz7.js";
const raw = readFileSync(base, "utf8");
if (raw.includes("words-presentation-20261130")) {
  throw new Error("Pass the original 731dd19 entry bundle as the baseline.");
}
let entry = (await transform(raw, { legalComments: "none" })).code;
function replaceOnce(before, after) {
  if (entry.split(before).length !== 2) throw new Error("Unexpected baseline: " + before);
  entry = entry.replace(before, () => after);
}
async function component(file) {
  const source = readFileSync("src/components/" + file + ".tsx", "utf8")
    .replace(/^import .*$/gm, "")
    .replace(/^export (?=(function|const|type))/gm, "")
    .replace('import.meta.env.BASE_URL+"assets/words/icon-speaker.svg"', '"./assets/words/icon-speaker.svg"');
  const { code } = await transform(source, { loader: "tsx", jsx: "automatic" });
  return code.replace(/^import .*$/gm, "");
}
const words = (await Promise.all(["BrowseWords", "Review", "TrashBin", "WordSpecimens"].map(component))).join("\n");
const start = entry.indexOf("function Ja(");
const end = entry.indexOf("function ti(", start);
if (start < 0 || end < 0) throw new Error("Could not locate Words components");
entry = entry.slice(0, start) + `
const { jsx, jsxs, Fragment } = t;
const { useEffect, useLayoutEffect, useRef, useState } = u;
const reviewRules = Be, rate = ro, firstReview = Ln, localDateKey = kt;
const PageControls = Gr, useConfirm = Mn;
` + words + entry.slice(end);
const guideStart = entry.indexOf("function ", entry.lastIndexOf("\nfunction ", entry.lastIndexOf('className: "word-specimens"')));
const guideEnd = entry.indexOf("\nfunction ", entry.lastIndexOf('className: "word-specimens"'));
const oldGuide = entry.slice(guideStart, guideEnd);
const guideName = oldGuide.match(/^function (\w+)\(/)?.[1];
if (!guideName) throw new Error("Could not locate Words style guide");
entry = entry.slice(0, guideStart) + `const ${guideName} = WordSpecimens;` + entry.slice(guideEnd);
replaceOnce('=> "./assets/shelf/" + e, lo =', '=> new URL("./assets/shelf/" + e, document.baseURI).href, lo =');
replaceOnce('}, [e]), t.jsxs("div", { ref: r, className: "night-scene"', '}, [e]), t.jsxs(t.Fragment, { children: [t.jsxs("div", { ref: r, className: "night-scene"');
replaceOnce('t.jsx("div", { className: "desk-scene" }), e && t.jsx("output", { ref: o, className: "shelf-meter" })] });',
  't.jsx("div", { className: "desk-scene" })] }), e && t.jsx("output", { ref: o, className: "shelf-meter", "aria-hidden": true })] });');
replaceOnce("bin: g.length, cards:", "bin: dueWordCount(g, wordsNow), cards:");
replaceOnce("  const I = e.importProgress, Q =", "  const wordsNow = useWordsClock(g, y === \"bin\" && !f);\n  const I = e.importProgress, Q =");
replaceOnce("    ei,\n    { ...e }", "    TrashBin,\n    { ...e, now: wordsNow }");
replaceOnce("{count} saved words", "{count} due words");
replaceOnce("{count} \\u4E2A\\u5DF2\\u5B58\\u5355\\u8BCD", "{count} \\u4E2A\\u5230\\u671F\\u5355\\u8BCD");
writeFileSync(target, "// words-presentation-20261130\n" + (await transform(entry, { minify: true })).code);
writeFileSync("docs/assets/words-presentation.css", readFileSync("src/words-presentation.css", "utf8")
  .replaceAll("url('/assets/", "url('./"));

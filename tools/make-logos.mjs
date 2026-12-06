// Writes assets/logos/<key>.svg from open icon packages, using tools/logo-map.json.
// Only needed when you add a new logo. One-time setup in any folder:
//   npm i --no-save simple-icons lucide-static @iconify-json/logos @iconify-json/devicon @iconify-json/fa6-brands
// then from the repo root:  NODE_PATH=<that folder>/node_modules node tools/make-logos.mjs
// Sources: Simple Icons (CC0), Lucide (ISC, generic icons), SVG Logos by Gil Barbara (CC0), Devicon (MIT), Font Awesome Brands (CC BY 4.0).
// Brand marks belong to their owners and are used here only to name the companies and tools.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(process.env.NODE_PATH || join(root, "node_modules"), "x.js"));
const map = JSON.parse(readFileSync(join(root, "tools/logo-map.json"), "utf8"));
const sets = {
  lg: require("@iconify-json/logos/icons.json"),
  dv: require("@iconify-json/devicon/icons.json"),
  fa: require("@iconify-json/fa6-brands/icons.json"),
};
const si = require("simple-icons");
const lucideDir = dirname(require.resolve("lucide-static/package.json"));
const out = join(root, "assets/logos");
mkdirSync(out, { recursive: true });

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`;

let ok = 0;
const missing = [];
for (const [key, src] of Object.entries(map.sources)) {
  const [kind, rest] = [src.slice(0, 2), src.slice(3)];
  let file = null;
  if (kind === "lc") {
    const [name, color = "13202e"] = rest.split("#");
    try {
      const raw = readFileSync(join(lucideDir, "icons", `${name}.svg`), "utf8");
      const body = raw.replace(/[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*/, "").trim();
      file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
    } catch { /* not found */ }
  } else if (kind === "si") {
    const icon = si[`si${rest}`];
    if (icon) file = svg(24, 24, `<path fill="#${icon.hex}" d="${icon.path}"/>`);
  } else {
    const [nameColor, bg] = rest.split("@");
    const [name, color] = nameColor.split("#");
    const set = sets[kind];
    const icon = set && set.icons[name];
    if (icon) {
      const w = icon.width || set.width || 16, h = icon.height || set.height || 16;
      let body = icon.body;
      if (color) body = body.replace(/currentColor/g, `#${color}`);
      if (bg) body = `<rect width="${w}" height="${h}" rx="${Math.round(Math.min(w, h) * 0.22)}" fill="#${bg}"/>` + body;
      file = svg(w, h, body);
    }
  }
  if (file) { writeFileSync(join(out, `${key}.svg`), file); ok++; }
  else missing.push(`${key} (${src})`);
}
console.log(`${ok} logos written to assets/logos`);
if (missing.length) { console.log("Not found:", missing.join(", ")); process.exitCode = 1; }

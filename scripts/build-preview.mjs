/* Builds a browser-only copy of the app into preview/dist. Same screens and engine; three files are swapped. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
const out = "preview/dist", at = (p) => resolve(p); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const swap = { name: "swap", setup(b) { b.onResolve({ filter: /^next\/(link|navigation)$/ }, () => ({ path: at("preview/router.tsx") })); b.onResolve({ filter: /(^@\/lib|^\.)\/backend$/ }, (a) => (a.kind === "import-statement" ? { path: at("preview/backend.ts") } : undefined)); b.onResolve({ filter: /^@\/lib\/voice$/ }, () => ({ path: at("preview/voice.ts") })); } };
await build({ entryPoints: { app: "preview/main.tsx" }, outdir: out, bundle: true, splitting: true, format: "esm", target: "es2022", minify: true, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, tsconfig: "tsconfig.json", chunkNames: "chunk-[hash]", plugins: [swap], logLevel: "warning" });
writeFileSync("preview/fonts.css", '@import "../node_modules/@fontsource-variable/sora/index.css";\n@import "../node_modules/@fontsource-variable/manrope/index.css";\n');
await build({ entryPoints: { fonts: "preview/fonts.css" }, outdir: out, bundle: true, minify: true, loader: { ".woff2": "file" }, assetNames: "[name]", logLevel: "warning" }); rmSync("preview/fonts.css");
execFileSync("npx", ["@tailwindcss/cli", "-i", "src/app/globals.css", "-o", `${out}/main.css`, "--minify"], { stdio: ["ignore", "ignore", "inherit"] });
const { readFileSync } = await import("node:fs"); writeFileSync(`${out}/app.css`, readFileSync(`${out}/fonts.css`, "utf8") + readFileSync(`${out}/main.css`, "utf8")); rmSync(`${out}/fonts.css`); rmSync(`${out}/main.css`); 
/* Each build gets new addresses for its main files, so a browser never mixes an update with an old saved copy. */
const stamp = (f) => `${f}?v=${createHash("sha256").update(readFileSync(`${out}/${f}`)).digest("hex").slice(0, 10)}`;
writeFileSync(`${out}/index.html`, readFileSync("preview/index.html", "utf8").replace('"app.css"', `"${stamp("app.css")}"`).replace('"app.js"', `"${stamp("app.js")}"`)); console.log(`Preview built in ${out}`);

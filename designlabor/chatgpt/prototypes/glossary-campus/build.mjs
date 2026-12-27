import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import { build } from "vite";
import tailwind from "@tailwindcss/vite";

const here = dirname(fileURLToPath(import.meta.url)),
  repo = resolve(here, "../../../..");
const read = (path, encoding = "utf8") => readFileSync(resolve(here, path), encoding);
const result = await build({
  root: repo,
  configFile: false,
  publicDir: false,
  plugins: [tailwind()],
  build: {
    write: false,
    lib: { entry: resolve(here, "Glossary.jsx"), formats: ["iife"], name: "GlossaryLab" },
    rollupOptions: { output: { codeSplitting: false } },
  },
  define: { "process.env.NODE_ENV": '"production"' },
});
const output = (Array.isArray(result) ? result[0] : result).output;
const js = output.find((x) => x.type === "chunk" && x.isEntry).code;
const css = output.find((x) => x.fileName.endsWith(".css")).source;
const fonts = read("../../../../site/public/fonts/fonts.css").replace(
  /url\(\.\/([\w.-]+\.woff2)\)/g,
  (_, name) =>
    "url(data:font/woff2;base64," + read("../../../../site/public/fonts/" + name, "base64") + ")",
);
const titleFont = read("../../assets/space.css").replace(
  "font-family:Space;",
  'font-family:"Space Grotesk";',
);
const html =
  '<!doctype html><html lang="de-CH" data-stil="campus" data-symbole="campus-3d" data-theme="violett"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>EduKSX-Glossary · Designlabor</title>' +
  "<style>" +
  fonts +
  titleFont +
  css +
  '</style></head><body><div id="root"></div>' +
  "<script>" +
  js.replace(/<\\?\/script/gi, "<\\/script") +
  "</script></body></html>";
writeFileSync(resolve(process.argv[2] || resolve(here, "Glossary.html")), html);

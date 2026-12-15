// The share cards in docs/public/img/og, 1200x630: the page's grove scene under its headline,
// the same card avohq.io renders for its own pages (lib/og/card.html there).
//
//   node scripts/og-cards.mjs [path to the avohq.io checkout, default ../avohq.io-v3]
//
// It borrows that checkout's fonts, logo, grove scenes and Playwright. A scene is looked up in
// docs/public/img/grove first. `file` is the page's path under docs/ without .md; the config
// picks a card up by that path and falls back to default.jpg. <b> is the blue phrase.
// ponytail: borrows avohq.io's Playwright instead of adding it here; add it as a devDependency if this runs in CI.
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.resolve(process.argv[2] ?? path.join(docs, "../avohq.io-v3"));
const { chromium } = await import(path.join(site, "node_modules/playwright/index.mjs"));

const cards = [
  { file: "default", scene: "nursery", headline: "Build your company's command center <b>on Rails</b>",
    description: "Guides and reference for Avo: resources, fields, actions, authorization, and every add-on." },
  { file: "4.0/index", scene: "orchard-day", headline: "Getting started <b>with Avo</b>",
    description: "Describe your data in small Ruby files, and your team gets the screens and tools to run the business." },
  { file: "4.0/installation", scene: "new-shed", headline: "Install Avo <b>from one prompt</b>",
    description: "Hand your coding agent one prompt, or follow the manual steps. Avo, its add-ons and your resources, set up." },
  { file: "4.0/resources", scene: "crate-store", headline: "Describe your data <b>in small Ruby files</b>",
    description: "A resource turns a model into screens your team can browse, search, and edit." },
  { file: "4.0/fields", scene: "specimen-board", headline: "Show every column <b>the way your team reads it</b>",
    description: "Text, badges, files, maps, associations, and more, each configured in one line of Ruby." },
  { file: "4.0/actions", scene: "tool-shed", headline: "Run your business logic <b>from a button</b>",
    description: "Refund the order, resend the email, approve the account, on one record or a thousand." },
  { file: "4.0/authorization", scene: "packing-house", headline: "Give every role <b>exactly the access it needs</b>",
    description: "Policies decide who sees and changes what, down to the field, across the app, the API, and MCP." },
  { file: "4.0/ai", scene: "service-window", headline: "Let your team ask the app <b>in plain words</b>",
    description: "A chat that runs your own actions, asks before it writes, and stays inside your policies." },
  { file: "4.0/mcp", scene: "terraces-plate", position: "center 18%", headline: "Connect your agents <b>inside your policies</b>",
    description: "Claude, ChatGPT or any MCP client sees only what the signed-in user may see." },
  { file: "4.0/api", scene: "dispatch-yard", headline: "Your resources <b>as a JSON API</b>",
    description: "Scoped tokens, an OpenAPI 3.1 document, and avo-cli to use it from the terminal." },
  { file: "4.0/themes", scene: "greenhouse", headline: "Give your app <b>a look of its own</b>",
    description: "Pick a theme, make your own, or ship one as a gem." },
  { file: "4.0/audit-logging", scene: "record-room", headline: "Who did what, <b>on the record</b>",
    description: "Every change with its before and after, including the ones made from a console or a job." },
  { file: "4.0/agentic-engineering", scene: "field-notes", headline: "Let your coding agent <b>read the right docs</b>",
    description: "Skills that ship inside the gem, pinned to the Avo version you run." },
  { file: "4.0/dashboards", scene: "lookout", headline: "The numbers your team runs on, <b>in one place</b>",
    description: "Metric, chart, and table cards on dashboards you build in Ruby." },
  { file: "4.0/upgrade", scene: "new-rows", headline: "Upgrade Avo, <b>step by step</b>",
    description: "What changed in each release, and what to check in your app before you update." },
];

const html = ({ scene, position = "center bottom", headline, description }) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url("file://${site}/public/fonts/bricolage-grotesque-variable-latin.woff2") format("woff2"); }
  @font-face { font-family: "Inter"; font-weight: 500; src: url("file://${site}/public/fonts/inter-500-latin.woff2") format("woff2"); }
  html, body { margin: 0; }
  .card { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #DCEAF5; font-family: "Bricolage Grotesque", sans-serif; }
  .scene { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: ${position}; }
  .halo { position: absolute; inset: 0; background: radial-gradient(ellipse 46% 34% at 50% 24%, rgba(246,249,252,.94), rgba(246,249,252,.7) 45%, rgba(246,249,252,0) 100%),
    radial-gradient(ellipse 16% 16% at 11% 11%, rgba(246,249,252,.9), rgba(246,249,252,0)); }
  .brand { position: absolute; left: 56px; top: 44px; display: flex; align-items: center; gap: 12px; }
  .brand img { height: 48px; }
  .brand span { font-weight: 600; font-size: 22px; color: #066BB2; background: rgba(255,255,255,.85); border-radius: 999px; padding: 2px 12px; }
  .copy { position: absolute; left: 0; right: 0; top: 64px; padding: 0 90px; text-align: center; z-index: 0; }
  .copy::before { content: ""; position: absolute; inset: -24px 40px -28px; z-index: -1; backdrop-filter: blur(6px); mask-image: radial-gradient(closest-side, #000 60%, transparent); }
  h1 { margin: 0 auto; max-width: 860px; font-weight: 700; font-size: 50px; line-height: 1.04; letter-spacing: -.03em; color: #16181B; text-wrap: balance; }
  h1 b { font-weight: inherit; color: #066BB2; }
  p { margin: 12px auto 0; max-width: 66ch; font-family: "Inter", sans-serif; font-weight: 500; font-size: 20px; line-height: 1.35; color: #2E333A; text-wrap: pretty; }
</style></head><body><div class="card">
  <img class="scene" src="file://${[path.join(docs, "docs/public/img/grove", scene + ".webp"), path.join(site, "public/img/grove", scene + ".webp")].find(existsSync)}" alt="">
  <div class="halo"></div>
  <div class="brand"><img src="file://${site}/public/logo.png" alt="Avo"><span>Docs</span></div>
  <div class="copy"><h1>${headline}</h1><p>${description}</p></div>
</div></body></html>`;

const tmp = path.join(mkdtempSync(path.join(tmpdir(), "og-")), "card.html");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const card of cards) {
  writeFileSync(tmp, html(card));
  await page.goto(`file://${tmp}`);
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(docs, "docs/public/img/og", `${card.file}.jpg`);
  mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, type: "jpeg", quality: 90 });
  console.log(card.file);
}
await browser.close();

// The share cards in docs/public/img/og, 1200x630, built like avohq.io's add-on cards
// (lib/og/addon.html there): the dotted ledger paper, a mono kicker, the page's name and lead at
// the left, and a cut-out of Avo at the right.
//
//   node scripts/og-cards.mjs [path to the avohq.io checkout, default ../avohq.io-v3]
//
// It borrows that checkout's fonts, logo, cut-outs (public/img/spot-paper) and Playwright.
// `file` is the page's path under docs/ without .md; the config picks a card up by that path and
// falls back to default.jpg. `spot` is a cut-out under spot-paper, add-on ones under addons/.
// ponytail: borrows avohq.io's Playwright instead of adding it here; add it as a devDependency if this runs in CI.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.resolve(process.argv[2] ?? path.join(docs, "../avohq.io-v3"));
const { chromium } = await import(path.join(site, "node_modules/playwright/index.mjs"));

const cards = [
  { file: "default", kicker: "Avo docs", headline: "Avo documentation", spot: "wave",
    description: "Guides and reference for building your company's command center on Rails." },
  { file: "4.0/index", headline: "Getting started", spot: "wave",
    description: "Describe your data in small Ruby files, and your team gets the screens to run the business." },
  { file: "4.0/installation", headline: "Installation", spot: "amazed",
    description: "Hand your coding agent one prompt, or follow the manual steps." },
  { file: "4.0/resources", headline: "Resources", spot: "addons/dynamic-collections",
    description: "Turn a model into screens your team can browse, search, and edit." },
  { file: "4.0/fields", headline: "Fields", spot: "addons/forms",
    description: "Show every column the way your team reads it, each in one line of Ruby." },
  { file: "4.0/actions", headline: "Actions", spot: "addons/custom-controls",
    description: "Run your business logic from a button, on one record or a thousand." },
  { file: "4.0/authorization", headline: "Authorization", spot: "addons/authorization",
    description: "Give every role exactly the access it needs, down to the field." },
  { file: "4.0/ai", headline: "AI chat", spot: "addons/ai",
    description: "Your team asks the app in plain words. It runs your actions and stays inside your policies." },
  { file: "4.0/mcp", headline: "MCP server", spot: "addons/mcp",
    description: "Connect Claude, ChatGPT or any MCP client. It sees only what the signed-in user may see." },
  { file: "4.0/api", headline: "API", spot: "addons/api",
    description: "Your resources as a JSON API, with scoped tokens and an OpenAPI 3.1 document." },
  { file: "4.0/cli", headline: "CLI", spot: "addons/cli",
    description: "Read and change your records from the terminal, through the API." },
  { file: "4.0/themes", headline: "Themes", spot: "addons/meta",
    description: "Pick a theme, make your own, or ship one as a gem." },
  { file: "4.0/audit-logging", headline: "Audit logging", spot: "think",
    description: "Who did what, with the before and after of every change." },
  { file: "4.0/agentic-engineering", headline: "Agentic engineering", spot: "sit",
    description: "Skills that ship inside the gem, so your coding agent reads the docs for the Avo you run." },
  { file: "4.0/dashboards", headline: "Dashboards", spot: "addons/dashboards",
    description: "The numbers your team runs on, in one place, built in Ruby." },
  { file: "4.0/dynamic-filters", headline: "Dynamic filters", spot: "addons/dynamic-filters",
    description: "Your team combines filters to find the exact records they need." },
  { file: "4.0/kanban-boards", headline: "Kanban boards", spot: "addons/kanban",
    description: "Move records through your workflow on drag-and-drop boards." },
  { file: "4.0/search", headline: "Search", spot: "addons/global-search",
    description: "Find any record from anywhere in the app, across all your resources." },
  { file: "4.0/scopes", headline: "Scopes", spot: "addons/scopes",
    description: "Segment your data by team, status, or any rule, reusing your model scopes." },
  { file: "4.0/notifications", headline: "Notifications", spot: "addons/notifications",
    description: "Keep your team in the loop on the events that matter, right in the app." },
  { file: "4.0/collaboration", headline: "Collaboration", spot: "addons/collaboration",
    description: "Comments and status updates on the record itself, not across five tools." },
  { file: "4.0/forms-and-pages", headline: "Forms and pages", spot: "addons/forms",
    description: "Standalone forms for settings, surveys, and bespoke workflows, in plain Ruby." },
  { file: "4.0/menu-editor", headline: "Menu editor", spot: "addons/menu-editor",
    description: "Organize a large app into clear sections your team can find their way around." },
  { file: "4.0/http-resource", headline: "HTTP resource", spot: "addons/http-resource",
    description: "Manage data from any HTTP API as if it lived in your own database." },
  { file: "4.0/record-reordering", headline: "Record reordering", spot: "addons/record-reordering",
    description: "Put records in the order you want with drag and drop." },
  { file: "4.0/upgrade", headline: "Upgrade guide", spot: "addons/record-reordering",
    description: "What changed in each release, and what to check before you update." },
];

const html = ({ kicker = "Avo 4 docs", headline, description, spot }) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; src: url("file://${site}/public/fonts/bricolage-grotesque-variable-latin.woff2") format("woff2"); }
  @font-face { font-family: "Inter"; font-weight: 500; src: url("file://${site}/public/fonts/inter-500-latin.woff2") format("woff2"); }
  html, body { margin: 0; }
  .card { position: relative; width: 1200px; height: 630px; overflow: hidden; font-family: "Bricolage Grotesque", sans-serif;
    background: radial-gradient(#CEE7F8 1.5px, transparent 1.5px) 0 0 / 26px 26px, #F6F9FC; }
  .logo { position: absolute; left: 72px; top: 60px; height: 48px; }
  .copy { position: absolute; left: 72px; top: 0; bottom: 0; width: 640px; display: flex; flex-direction: column; justify-content: center; padding-top: 40px; }
  .kicker { margin: 0; font: 600 18px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .18em; text-transform: uppercase; color: #066BB2; }
  h1 { margin: 18px 0 0; font-weight: 700; font-size: 80px; line-height: 1; letter-spacing: -.035em; color: #16181B; text-wrap: balance; }
  p { margin: 24px 0 0; font-family: "Inter", sans-serif; font-weight: 500; font-size: 26px; line-height: 1.35; color: #2E333A; text-wrap: pretty; }
  .spot { position: absolute; right: 64px; bottom: 0; height: 520px; width: 440px; object-fit: contain; object-position: center bottom; }
</style></head><body><div class="card">
  <img class="logo" src="file://${site}/public/logo.png" alt="Avo">
  <div class="copy"><p class="kicker">${kicker}</p><h1>${headline}</h1><p>${description}</p></div>
  <img class="spot" src="file://${site}/public/img/spot-paper/${spot}.webp" alt="">
</div></body></html>`;

const out = path.join(docs, "docs/public/img/og");
rmSync(out, { recursive: true, force: true });
const tmp = path.join(mkdtempSync(path.join(tmpdir(), "og-")), "card.html");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const card of cards) {
  writeFileSync(tmp, html(card));
  await page.goto(`file://${tmp}`);
  await page.evaluate(() => document.fonts.ready);
  const file = path.join(out, `${card.file}.jpg`);
  mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, type: "jpeg", quality: 90 });
  console.log(card.file);
}
await browser.close();

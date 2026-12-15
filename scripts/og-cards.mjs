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
    description: "Run your business from your Rails app, securely, with an AI assistant that stays inside your policies." },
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
  { file: "4.0/field-options", headline: "Field options", spot: "think",
    description: "The options every field shares: visibility, sorting, help text, defaults, and more." },
  { file: "4.0/custom-fields", headline: "Custom fields", spot: "addons/forms",
    description: "Build a field of your own when the built-in ones don't fit." },
  { file: "4.0/associations", headline: "Associations", spot: "addons/nested-forms",
    description: "Show, attach, and create related records from the parent's page." },
  { file: "4.0/views", headline: "Views", spot: "wave",
    description: "Index, Show, Edit and New: what each view does and how to shape it." },
  { file: "4.0/table-view", headline: "Table view", spot: "addons/dynamic-collections",
    description: "The Index as a table: columns, sorting, density, and row controls." },
  { file: "4.0/grid-view", headline: "Grid view", spot: "addons/dynamic-collections",
    description: "Show records as cards, with a cover, a title, and a body." },
  { file: "4.0/map-view", headline: "Map view", spot: "addons/menu-editor",
    description: "Put records with coordinates on a map, no API key needed." },
  { file: "4.0/calendar-view", headline: "Calendar view", spot: "think",
    description: "See your records on a month or week calendar, right on the Index." },
  { file: "4.0/cards", headline: "Cards", spot: "addons/dashboards",
    description: "Metrics, charts, and lists you put on dashboards and resources." },
  { file: "4.0/filters", headline: "Filters", spot: "addons/dynamic-filters",
    description: "Help your team narrow a list down to the records they need." },
  { file: "4.0/basic-filters", headline: "Basic filters", spot: "addons/dynamic-filters",
    description: "Boolean, select, text, and date filters, written as small Ruby classes." },
  { file: "4.0/customization", headline: "Customization", spot: "addons/custom-controls",
    description: "Make Avo fit your app: paths, layouts, pagination, and more." },
  { file: "4.0/i18n", headline: "Localization", spot: "wave",
    description: "Translate Avo into your team's languages, down to each field and action." },
  { file: "4.0/multitenancy", headline: "Multitenancy", spot: "addons/scopes",
    description: "Keep each tenant's data to itself, inside one Rails app." },
  { file: "4.0/testing", headline: "Testing", spot: "think",
    description: "Test your resources, actions, and policies like the rest of your app." },
  { file: "4.0/security", headline: "Security overview", spot: "addons/authorization",
    description: "How Avo keeps your data safe, and what to check in your app." },
  { file: "4.0/licensing", headline: "Licensing", spot: "addons/meta",
    description: "How licenses work, which plan includes what, and where your key goes." },
  { file: "4.0/authentication", headline: "Authentication", spot: "addons/authorization",
    description: "Tell Avo who the current user is, with Devise or your own sign-in." },
  { file: "4.0/record-chips", headline: "Record chips", spot: "addons/meta",
    description: "Show a record's status beside its title, wherever it's mentioned." },
  { file: "4.0/callouts", headline: "Callouts", spot: "addons/notifications",
    description: "Put a message above a resource's records, for everyone who opens it." },
  { file: "4.0/tooltips", headline: "Tooltips", spot: "addons/ai",
    description: "Explain a field or a label right where your team needs it." },
  { file: "4.0/keyboard-shortcuts", headline: "Keyboard shortcuts", spot: "addons/custom-controls",
    description: "Move around Avo without leaving the keyboard." },
  { file: "4.0/media-library", headline: "Media library", spot: "addons/dynamic-collections",
    description: "Browse every file your app stores, in one place." },
  { file: "4.0/custom-tools", headline: "Custom tools", spot: "sit",
    description: "Add pages of your own to Avo, with its layout and navigation." },
  { file: "4.0/resource-tools", headline: "Resource tools", spot: "addons/custom-controls",
    description: "Put your own partials on a resource's Show and Edit pages." },
  { file: "4.0/appearance", headline: "Appearance", spot: "addons/meta",
    description: "Colors, logo, and layout, so Avo looks like part of your product." },
  { file: "4.0/faq", headline: "FAQ", spot: "think",
    description: "Answers to the questions we hear most about Avo." },
  { file: "4.0/guides", headline: "Guides", spot: "addons/menu-editor",
    description: "Step-by-step recipes for the things teams build with Avo." },
  { file: "4.0/performance", headline: "Performance", spot: "amazed",
    description: "Keep big tables and busy pages fast." },
  { file: "4.0/eject-views", headline: "Eject views", spot: "sit",
    description: "Copy an Avo view into your app and change what you need." },
  { file: "4.0/routing", headline: "Routing", spot: "addons/menu-editor",
    description: "Mount Avo where you want it, and link to its pages from your app." },
  { file: "4.0/avo-3-avo-4-upgrade", headline: "Avo 3 to Avo 4", spot: "addons/record-reordering",
    description: "Everything to change when you move an app from Avo 3 to Avo 4." },
  { file: "4.0/manual-installation", headline: "Manual installation", spot: "amazed",
    description: "Install Avo by hand, step by step, or with a starter kit." },
  { file: "4.0/gem-server-authentication", headline: "Gem server authentication", spot: "addons/authorization",
    description: "Set up the token Bundler uses to install Avo's add-ons." },
  { file: "4.0/ai-overview", headline: "AI in your Avo app", spot: "addons/ai",
    description: "The chat, the MCP server, and the API, and how they share your policies." },
  { file: "4.0/concepts", headline: "Concepts", spot: "think",
    description: "Resources, fields, actions, and policies: the ideas Avo is built on." },
  { file: "4.0/encryption-service", headline: "Encryption service", spot: "addons/authorization",
    description: "Encrypt and decrypt values with the key your app already has." },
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

---
prev: /4.0/
prompt: |
  Install Avo in this Rails app. Use ${link} and the pages it links to as the source of truth, and follow the skills that ship inside the installed Avo gems over what you remember about Avo. You may run shell commands (bundle, the generators, migrations, the test suite, git) without asking each time. Ask before anything destructive.

  Never read, print, load, source, copy or pass a key or token, and never write one into a file. Only check whether each one is set, with a test that prints nothing but yes or no, such as `grep -qs AVO_LICENSE_KEY .env`. Never ask me to paste a key into the chat. If a command needs a key your shell doesn't have, give me the command to run myself.

  1. Look for a license
  - In this app: `config.license_key` in config/initializers/avo.rb, AVO_LICENSE_KEY in the app's .env files, the app's Rails credentials (check with a runner that prints only true or false, never `credentials:show`), and AVO_LICENSE_KEY in the environment the app runs in, unless my shell rc files are what set it. The gem server token: `grep -qsi packager__dev .bundle/config`, or `[ -n "$BUNDLE_PACKAGER__DEV" ]` when my shell rc files are not what set it.
  - On this machine only: AVO_LICENSE_KEY or BUNDLE_PACKAGER__DEV in my shell rc files (~/.zshrc, ~/.zprofile, ~/.bashrc, ~/.bash_profile, ~/.profile, ~/.config/fish/config.fish), and `grep -qsi packager__dev ~/.bundle/config`.
  - A key in this app: use it. Leave it where it is and have `config.license_key` read it from there (ENV["AVO_LICENSE_KEY"] for an environment variable). If the initializer has the key written into it, don't repeat it anywhere, and say in the report that it should move to an environment variable. A gem server token found machine-wide counts for it. If there is none anywhere, point me to https://avohq.io/licenses.
  - No key in this app, and a key or token found only machine-wide: it likely belongs to another app, and a license is per site. Ask me once whether to use it or start a new trial.
  - Nothing found: start a trial in step 3, without asking.

  2. Before you change anything
  - Check the app against the Requirements on https://docs.avohq.io/4.0/manual-installation.html#requirements. The AI chat needs PostgreSQL.
  - Create a branch and run the test suite for a baseline. If it's red, stop and tell me. Commit after each step.

  3. Add Avo
  - Avo 3 in Gemfile.lock: stop and point me to https://docs.avohq.io/4.0/avo-3-avo-4-upgrade.html.
  - If I said "community only": add `gem "avo", ">= 4.0.0"`, run `bundle install` and `bin/rails generate avo:install`, then stop and tell me what you did. If Avo 4 is already set up, change nothing and tell me.
  - Avo 4 already set up (it is in Gemfile.lock and config/initializers/avo.rb exists): with no usable license, change nothing and don't run the installer template over an existing setup: stop and point me to https://avohq.io/licenses to start a trial for this app, then continue once the key is in place. With a usable license, run `bin/rails avo:update` (not `bundle update avo`), then continue with the "A usable license" item and add only what is missing.
  - No usable license and no Avo yet: run `bin/rails app:template LOCATION=https://avohq.io/install/agent.rb`. It prints a URL and a code, then waits while I sign in on Avo HQ and approve a 14-day trial of every add-on, with no card. Run it so you can read its output while it waits (in the background if your shell times out), and show me the URL and code as soon as they appear. The URL works once and the session lasts 15 minutes: if it expires, run it again. If it refuses with a trial limit, stop and tell me to write to hi@avohq.io. The template adds the gems, the key and the gem server token, and runs the add-on generators, the migrations and `avo:skills`. Don't run those again.
  - A usable license: add `avo` and every add-on below, all at ">= 4.0.0", with the add-ons inside `source "https://packager.dev/avo-hq/" do ... end`. Add `avo-cli` to the development group. Run `bundle install`, then `bin/rails generate avo:install` and `bin/rails generate avo:skills` unless the app already has what they create, and set `config.license_key` as in step 1. If Bundler answers 403 for an add-on, my license doesn't include it: leave it out, list it in the report, and point me to https://avohq.io/licenses to add it.
    avo-advanced_search, avo-ai, avo-api, avo-authorization, avo-calendar_view, avo-collaboration, avo-custom_controls, avo-dashboards, avo-dynamic_filters, avo-forms, avo-http_resource, avo-kanban, avo-mcp_server, avo-menu, avo-nested, avo-notifications, avo-reactive_fields, avo-record_reordering, avo-scopes

  4. Set it up for this app
  Once the avo gem is bundled, read "$(bundle show avo)/lib/avo/skills/avo-setup/SKILL.md" by its path and follow its "After install" section. If the file or that section is missing, run `bin/rails avo:update` and look again. If it is still missing, follow the "After install" section of ${link}.

  5. Report
  Write `avo-setup.md` in the repo root and show it to me: what the app had, which license you used and where you found it, what you installed, add-ons you left out and why, the files you changed, the decisions you made for me, what only I can do, how to try each piece, and every check with its result.

  Don't invent APIs. If the docs and the skills don't cover a case, stop and ask.
---

# Installation

Copy the prompt under the title and give it to your coding agent (Claude Code, Codex, Cursor, Amp, or any agent that can run shell commands in your repo). It installs Avo and sets it up for your app, AI included, and tells you what it did.

:::tip Rather install by hand?
Follow [Manual installation](./manual-installation.html): the requirements, the one-command install, the step-by-step install, starter kits, and updating Avo.
:::

## What the agent does

- Looks for a license key and a gem server token. It uses a key that belongs to this app. If it finds one only elsewhere on your machine, it asks whether to use it. If it finds none, it starts a trial.
- Starts the trial with the Avo installer: you sign in on Avo HQ and approve a 14-day trial of every add-on, with no card. You can add a card from that page or from your license page at any time.
- Installs Avo and every add-on when the Gemfile has none, or adds the missing ones to an app that already runs Avo 4. An app on Avo 3 goes to the [Avo 3 to 4 upgrade](./avo-3-avo-4-upgrade.html) first.
- Then follows the `avo-setup` skill that ships in the `avo` gem, or the [After install](#after-install) steps below on an older gem: the add-on installers, resources, actions and filters, policies, and the [AI assistant](./ai.html).
- Ends with `avo-setup.md`, a report of what it did, what it left out and what is left for you.

It works on a branch and commits after each step, so you can review the result like any other change.

## Have these ready

- Nothing to buy first. With no license, the agent starts a trial and gives you a link to approve it. Already have a license for this app? The agent finds it in the app's initializer, `.env` files or Rails credentials and uses it.
- An API key for an LLM provider [RubyLLM](https://rubyllm.com) supports (OpenAI, Anthropic, Gemini and others).
- PostgreSQL. The AI chat stores its conversations there.

The agent only checks whether each key is set: it never reads, shows or loads a key. If something is missing, it tells you once where to set it.

## After install

The agent runs these steps once the `avo` gem is in the bundle. They live in the `avo-setup` skill, and this section is the copy for an `avo` gem too old to carry them. Skip a step that is already done. When the Avo installer started the trial, it already ran `avo:install`, `avo:skills`, the notifications, audit logging, AI and MCP server installers and the migrations. It also generated an `Overview` dashboard, a `Settings` form and page, and a first draft of the AI assistant's app context.

### Run the add-on installers

For each add-on in the Gemfile, follow the installation section on its docs page. Check whether an installer already ran before you run it.

- `avo-authorization`: add `pundit`, run `bin/rails g pundit:install` if there's no `ApplicationPolicy`, and set `config.authorization_client = :pundit`.
- `avo-api`: `bin/rails generate avo_api:install`, then `mount_avo_api` in the routes.
- `avo-kanban`: `bin/rails generate avo:kanban install`.
- `avo-collaboration`: `bin/rails avo_collaboration:install:migrations`.
- `avo-ai`: `bin/rails generate avo:ai install` if it hasn't run. Find the LLM provider key (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY`) with the same yes-or-no checks, and have `config/initializers/ruby_llm.rb` read it from that environment variable. If more than one is set, use the one set last: `grep -no '[A-Z_]*_API_KEY=' <file>` prints line numbers and names but no values. Then run `bin/rails ruby_llm:load_models` and add the AI section to the menu.
- `avo-mcp_server`: `bin/rails generate avo:mcp_server install` if it hasn't run. Keep `mount_avo_mcp_server` outside the authentication block and before `mount_avo`, set `config.mcp_server.enabled = true`, and add `Avo::McpServer::ConnectionPolicy` from the [MCP page](./mcp.html)'s Full example.
- `avo-notifications` and `avo-audit_logging`: `bin/rails generate avo:notifications install` and `bin/rails generate avo:audit_logging install` if they haven't run.

Then run `bin/rails db:migrate`.

### Generate resources, actions and filters

- If the app has no Avo resources, generate one for every model with `bin/rails generate avo:all_resources`. If it has no models yet, ask what the app is for.
- Add a few [actions](./actions.html) where the app has an obvious job to do on a record, such as approving an order or resending an invite: `bin/rails generate avo:action approve_order`.
- Add [filters](./filters.html) for the columns people narrow lists by, such as a status or a date: `bin/rails generate avo:filter status --type select`.
- If the installer generated the `Overview` dashboard and the `Settings` form and page, fill them in for this app.

### Write policies

Write a policy for each resource that has none, giving the access people have today and no more. Before authorization, anyone who can sign in to Avo can do everything. List each policy in the report so it can be tightened.

### Onboard the AI assistant

Out of the box the assistant knows Avo, not your app. The `avo-ai-onboarding` skill that ships inside `avo-ai` teaches it.

- Check the skill is in the gem: `ls "$(bundle show avo-ai)/lib/avo/ai/skills/avo-ai-onboarding/SKILL.md"`. If it isn't, run `bin/rails avo:update` and check again.
- Check `bin/rails generate avo:skills` wrote the Avo skills loader under `.claude/skills`, `.agents/skills` or `.cursor/skills`. If it's missing, run it again.
- Run the skill ("Onboard the Avo AI assistant onto this app."). If it can't be loaded, follow [Teach the assistant your app](./ai.html#teach-the-assistant-your-app) by hand.

Either way: audit the app with `bin/rails avo:ai:inventory`, confirm what the app is, interview the developer in short rounds, write `app/prompts/avo/ai/chat_agent/app_context.txt.erb`, and add `def chip` to the resources people look up. If the installer already wrote a first draft of that file, rewrite it rather than ejecting a new one. Keep the file to structure only, never a record's values or a secret.

### Check and report

- Boot the app and load Avo. Confirm `bin/rails routes` lists `/avo/mcp` and the API under `/api`. Run the test suite again and compare it with the baseline.
- Write `avo-setup.md` in the repo root: what the app had, what was installed, add-ons left out and why, the files changed, the decisions made (each policy), what only the developer can do (set the keys, restart, HTTPS for MCP, create an API token, connect an MCP client), how to try each piece, and every check with its result.

## Community only

Tell the agent "community only" to install the free `avo` gem without a trial or add-ons. To do it yourself, follow [Manual installation](./manual-installation.html).

## Install by hand instead

[Manual installation](./manual-installation.html) covers Avo itself. Each add-on's page has its own installation section.

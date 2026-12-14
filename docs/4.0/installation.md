---
prev: /4.0/
prompt: |
  Install Avo in this Rails app and set it up with every add-on, AI included. Use ${link} and the pages it links to as the source of truth, and follow the skills that ship inside the installed Avo gems over what you remember about Avo. You may run shell commands (bundle, the generators, migrations, the test suite, git) without asking each time. Ask before anything destructive.

  1. Before you change anything
  - Find the keys yourself, and tell me only what you can't find. Only check whether each one is set, with a test that prints nothing but yes or no, such as `[ -n "$AVO_LICENSE_KEY" ]` or `grep -q AVO_LICENSE_KEY ~/.zshrc`. Never read, print, load, source, copy or pass a key's value, and never write one into a file. If a command needs a key your shell doesn't have, give me the command to run myself.
    - Gem server token: `grep -qs packager.dev ~/.bundle/config .bundle/config`, `[ -n "$BUNDLE_PACKAGER__DEV" ]`, then BUNDLE_PACKAGER__DEV in my shell rc files (~/.zshrc, ~/.zprofile, ~/.bashrc, ~/.bash_profile, ~/.profile, ~/.config/fish/config.fish).
    - License key: `config.license_key` in config/initializers/avo.rb, AVO_LICENSE_KEY in the environment, the app's .env files, my shell rc files, and the app's Rails credentials (check with a runner that prints only true or false, never `credentials:show`). Leave it where you found it, and have `config.license_key` read it from there (ENV["AVO_LICENSE_KEY"] for an environment variable). If the initializer has the key written into it, don't repeat it anywhere, and say in the report that it should move to an environment variable.
    - LLM provider key: ANTHROPIC_API_KEY, OPENAI_API_KEY or GEMINI_API_KEY in the same places. Use the provider whose key you find. If you find more than one, use the one set last, because a later line overrides an earlier one and that is the one I use now: compare where each is set with `grep -no '[A-Z_]*_API_KEY=' <file>`, which prints line numbers and names but no values. Say in the report which one you picked.
  - Then tell me once, in one message, what is still missing and where to set it. Never ask me to paste a key into the chat. For a missing license key or gem server token, point me to https://avohq.io/licenses.
  - Check the app against the Requirements on https://docs.avohq.io/4.0/manual-installation.html#requirements. The AI chat needs PostgreSQL.
  - Create a branch and run the test suite for a baseline. If it's red, stop and tell me. Commit after each step.

  2. Install Avo and the add-ons
  - If the Gemfile has no Avo gems, add `avo` and every add-on below, all at ">= 4.0.0", with the add-ons inside `source "https://packager.dev/avo-hq/" do ... end`. Add `avo-cli` to the development group. Run `bundle install`, then `bin/rails generate avo:install`.
    avo-advanced_search, avo-ai, avo-api, avo-authorization, avo-calendar_view, avo-collaboration, avo-custom_controls, avo-dashboards, avo-dynamic_filters, avo-forms, avo-http_resource, avo-kanban, avo-mcp_server, avo-menu, avo-nested, avo-notifications, avo-reactive_fields, avo-record_reordering, avo-scopes
  - If Avo is already there: on Avo 3, stop and point me to https://docs.avohq.io/4.0/avo-3-avo-4-upgrade.html. On Avo 4, update with `bin/rails avo:update` (not `bundle update avo`) and add only the add-ons that are missing.
  - If Bundler answers 403 for an add-on, my license doesn't include it. Leave it out, list it in the report, and point me to https://avohq.io/licenses to add it.
  - Set `config.license_key` to read the key from where you found it, and install the Avo skills with `bin/rails generate avo:skills`.

  3. Run each add-on's installer
  For each add-on you added, follow the installation section on its docs page. The ones with an install command:
  - avo-authorization: add `pundit`, run `bin/rails g pundit:install` if there's no `ApplicationPolicy`, and set `config.authorization_client = :pundit`.
  - avo-ai: `bin/rails generate avo:ai install`. Read the provider key in `config/initializers/ruby_llm.rb` from the environment variable you found, run `bin/rails ruby_llm:load_models`, and add the AI section to the menu.
  - avo-mcp_server: `bin/rails generate avo:mcp_server install`. Put `mount_avo_mcp_server` outside the authentication block and before `mount_avo`, set `config.mcp_server.enabled = true`, and add `Avo::McpServer::ConnectionPolicy` from the MCP page's Full example.
  - avo-api: `bin/rails generate avo_api:install`, then `mount_avo_api` in the routes.
  - avo-notifications: `bin/rails generate avo:notifications install`.
  - avo-kanban: `bin/rails generate avo:kanban install`.
  - avo-collaboration: `bin/rails avo_collaboration:install:migrations`.
  Then run `bin/rails db:migrate`.

  4. Resources and policies
  - If the app has no Avo resources, generate one for every model with `bin/rails generate avo:all_resources`. If it has no models yet, ask me what the app is for.
  - Write a policy for each resource that has none, giving the access people have today and no more. Before authorization, anyone who can sign in to Avo can do everything. List each policy in the report so I can tighten it.

  5. Onboard the AI assistant
  Out of the box it knows Avo, not this app. Onboard it with the `avo-ai-onboarding` skill that ships inside `avo-ai`. First make sure you can load it:
  - The skill is in the gem: `ls "$(bundle show avo-ai)/lib/avo/ai/skills/avo-ai-onboarding/SKILL.md"`. If it isn't, run `bin/rails avo:update` and check again.
  - The Avo skills loader is installed for your agent: `bin/rails generate avo:skills` from step 2 wrote it under .claude/skills, .agents/skills or .cursor/skills. If it's missing, run that again.
  Then run the skill ("Onboard the Avo AI assistant onto this app."). If you still can't load it, do the same flow yourself from "Teach the assistant your app" on https://docs.avohq.io/4.0/ai.html#teach-the-assistant-your-app: start from `bin/rails generate avo:ai:eject app_context` as "Writing it by hand" there says, and run the interview yourself. Either way: audit the app with `bin/rails avo:ai:inventory`, check what you think the app is with me, interview me in short rounds, write `app/prompts/avo/ai/chat_agent/app_context.txt.erb`, and add `def chip` to the resources people look up. Ask, don't guess, and keep the file to structure only, never a record's values or a secret. Say in the report whether you used the skill or the docs page.

  6. Check and report
  - Boot the app and load Avo. Confirm `bin/rails routes` lists `/avo/mcp` and the API under `/api`. Run the test suite again and compare it with the baseline.
  - Write `avo-setup.md` in the repo root and show it to me: what the app had, what you installed, add-ons you left out and why, the files you changed, the decisions you made for me (each policy), what only I can do (set the keys, restart, HTTPS for MCP, create an API token, connect an MCP client), how to try each piece, and every check with its result.

  Don't invent APIs. If the docs and the skills don't cover a case, stop and ask.
---

# Installation

Copy the prompt under the title and give it to your coding agent (Claude Code, Codex, Cursor, Amp, or any agent that can run shell commands in your repo). It installs Avo and sets it up for your app, AI included, and tells you what it did.

:::tip Rather install by hand?
Follow [Manual installation](./manual-installation.html): the requirements, the one-command install, the step-by-step install, starter kits, and updating Avo.
:::

## What the agent does

- Installs Avo and every add-on when the Gemfile has none, or adds the missing ones to an app that already runs Avo 4. An app on Avo 3 goes to the [Avo 3 to 4 upgrade](./avo-3-avo-4-upgrade.html) first.
- Runs each add-on's installer and the migrations.
- Generates a resource for every model when the app has none, with policies that keep the access people have today.
- Sets up the AI chat, the [MCP server](./mcp.html) and the [REST API](./api.html).
- Teaches the [AI assistant](./ai.html) your app. It runs the `avo-ai-onboarding` skill that ships in `avo-ai`, after checking the skill is installed, or else follows [Teach the assistant your app](./ai.html#teach-the-assistant-your-app) by hand. Either way it interviews you, then writes the assistant's app context.
- Ends with `avo-setup.md`, a report of what it did, what it left out and what is left for you.

It works on a branch and commits after each step, so you can review the result like any other change.

## Have these ready

- Your license key, from [avohq.io/licenses](https://avohq.io/licenses). No license yet? Start one there.
- Your [gem server token](./gem-server-authentication.html), set up for Bundler on the machine the agent runs on.
- An API key for an LLM provider [RubyLLM](https://rubyllm.com) supports (OpenAI, Anthropic, Gemini and others).
- PostgreSQL. The AI chat stores its conversations there.

The agent looks for each key itself, in your Bundler config, your environment, your shell rc files, the app's `.env` files and its Rails credentials. It only checks whether each one is set: it never reads, shows or loads a key. If something is missing, it tells you once where to set it.

## Install by hand instead

[Manual installation](./manual-installation.html) covers Avo itself. Each add-on's page has its own installation section.

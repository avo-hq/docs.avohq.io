---
outline: [2, 3]
prompt: |
  Install and set up Avo in this Rails app, AI included, using ${link} as the source of truth. The app may be new, may run Avo already, or may have no Avo at all: work out which first, install only what is missing, then configure it, onboard the AI assistant onto this app, and finish with the report the page describes.

  You may run shell commands (bundle, the generators, migrations, the test suite, git) without asking each time. Ask before anything destructive. Ask me for secrets and keys instead of inventing them, and never write one into a file the repo tracks.

  Follow the skills that ship inside the installed Avo gems over what you remember about Avo. If the page and a skill don't cover a case, stop and ask.
---

# Set up Avo with one prompt

Copy the prompt under the title and give it to your coding agent (Claude Code, Codex, Cursor, Amp, or any agent that can run shell commands in your repo). It installs Avo if the app doesn't have it, adds the AI add-ons, configures them for your app, teaches the assistant your domain, and ends with a report of what it did and what is left for you.

It works on a new Rails app, on an app without Avo, and on one that already runs Avo. On an existing app it keeps the access your team has today and changes nothing it doesn't need to.

The rest of this page is what the agent follows. You can read it to see what will happen, or follow it by hand.

## What you get

| Add-on | What it adds | Guide |
| --- | --- | --- |
| `avo-ai` | A chat bar on every Avo page. It answers questions about your data and runs your actions, and changes wait for **Confirm**. | [Chat](./ai.html) |
| `avo-mcp_server` | Your Avo app as a remote MCP server, so Claude, ChatGPT or Cursor can connect as the person who signed in. | [MCP server](./mcp.html) |
| `avo-authorization` | Your Pundit policies applied everywhere, including the chat and MCP. The MCP server refuses to serve without it. | [Authorization](./authorization.html) |
| `avo-api` | A JSON REST API over your resources, with tokens you can limit per resource or to read-only. | [REST API](./api.html) |
| `avo-cli` | The `avo` command, a terminal client for that API. | [CLI](./cli.html) |
| `avo-audit_logging` | A record of every change, marked with the person it acted for and where it came from. | [Audit logging](./audit-logging.html) |

## Before you start

- **No Avo license yet?** Nothing to prepare. The agent runs Avo's installer, and you approve a 14-day trial of every add-on in your browser. No card needed.
- **Already have a license?** It needs to include the add-ons above, and Bundler needs your [gem server token](./gem-server-authentication.html) wherever you run `bundle install`.
- **An API key** for an LLM provider [RubyLLM](https://rubyllm.com) supports (OpenAI, Anthropic, Gemini and others).
- **PostgreSQL.** The chat stores its conversations there.
- For MCP in production, **the app on a public HTTPS URL**. Locally it can wait.

## What the agent does

### 1. Ask everything up front

Ask the person once, in one message, then work without stopping until the onboarding interview:

- Which LLM provider to use, and the environment variable or credential that holds its key. Don't ask for the key itself.
- Whether to skip any add-on in [What you get](#what-you-get). Install all of them unless told otherwise.

### 2. Start clean

- Create a branch.
- Run the test suite for a baseline. If it's already red, stop and say so.
- Commit after each step below, with the step's name in the message.

### 3. Find out what the app has

Read the app before changing it, and keep what you find for the report:

- Ruby, Rails and database versions. The chat needs PostgreSQL. If the app runs another database, stop and ask.
- Whether `avo` is in the Gemfile, which version, and which `avo-*` gems are already installed. If it's Avo 3, stop and point the person to the [Avo 3 to 4 upgrade](./avo-3-avo-4-upgrade.html).
- Whether the app has a license key: `config.license_key` in `config/initializers/avo.rb`, and where its value comes from.
- How people sign in, and what `config.current_user_method` returns.
- How the app authorizes: Pundit, Action Policy, CanCanCan or nothing. Which models have a policy.
- Which models have an Avo resource, and which don't.

### 4. Install Avo and the add-ons

Take the path that matches what you found.

**The app has no Avo license.** That covers a new app, an app without Avo, and one on Avo Community. Run Avo's installer:

```bash
bin/rails app:template LOCATION=https://avohq.io/install/agent.rb
```

It prints an activation URL and a code. Give both to the person and wait while they approve. The installer then picks up on its own: it writes the license key to `.env`, configures the gem server, adds Avo and every add-on the license includes, and runs their installers and migrations. It also adds starter configuration: the chat with a first version of its app context, the MCP server mounted and turned on, audit logging, notifications, an Overview dashboard, a Settings form and page, and the Avo skills. On an app that already runs Avo it adds only what's missing, and leaves the files it finds alone.

In the steps below, skip what the installer already did, but still finish each step and run its checks.

**The app already has a license.** Don't run the installer: it starts a new trial license and replaces the key the app uses. Instead:

- Update Avo and every add-on to the latest 4.x with `bin/rails avo:update`, not `bundle update avo`, so each add-on's skills come along.
- Add the missing add-ons inside the `packager.dev` source block and run `bundle install`. If Bundler answers `403` for one, the license doesn't include it: stop, and tell the person which add-ons to add to their license.

**Either way, the app needs resources.** Generate one for each model that has none with `bin/rails generate avo:all_resources`. If the app has no models yet, ask what it is for before going on, because the onboarding needs something to describe.

### 5. Install the Avo skills

```bash
bin/rails generate avo:skills
```

The installer path has run it already. Run without a terminal attached, it takes the defaults. From here on, load the matching skill before each step: `avo-setup`, `avo-ai-tools`, `avo-ai-onboarding`, `avo-mcp-server`, `avo-rest-api`, `avo-cli`. They ship inside the installed gems and match the versions this app runs.

### 6. Turn on authorization

Follow [Set up authorization](./authorization.html#set-up-authorization). If the app already has policies, keep them.

For each resource without a policy, write one that gives the access people have today, and no more. With no authorization client, anyone who can sign in to Avo can reach everything, so an existing app's new policies may need to allow everything. List each policy you wrote in the report so the person can tighten it.

### 7. Set up the chat

Follow [Installation](./ai.html#installation) on the chat page: the gem, the installer, the migration, `config/initializers/ruby_llm.rb` reading the key from the environment variable the person named, `bin/rails ruby_llm:load_models`, and the **AI** section in the menu. Run its verify step.

### 8. Set up the MCP server

Follow [Install](./mcp.html#install) on the MCP page: the gem, the installer, the migration, `mount_avo_mcp_server` outside the authentication block and before `mount_avo`, and `config.mcp_server.enabled = true`. Add `Avo::McpServer::ConnectionPolicy` from the page's [Full example](./mcp.html#full-example) so admins can connect and manage their connections.

Leave a connection's access to the person who approves it. New connections start read-only.

### 9. Set up the REST API and the CLI

Follow [Installation](./api.html#installation) and [Mount the API](./api.html#mount-the-api) on the API page. Run `rails generate avo_api:install`, because without its controllers no route is drawn, then migrate and mount.

Add `avo-cli` to the Gemfile's development group. Don't create an API token: a token belongs to the person who makes it, in the Avo app.

### 10. Set up audit logging

Follow [Installation](./audit-logging.html#installation) and turn it on for the resources the chat and MCP can change.

### 11. Onboard the assistant

Out of the box the assistant knows Avo, not this app. Run the `avo-ai-onboarding` skill, the same flow as [Teach the assistant your app](./ai.html#teach-the-assistant-your-app). It audits the app, checks what it thinks the app is with the person, interviews them in short rounds, writes `app/prompts/avo/ai/chat_agent/app_context.txt.erb`, and adds `def chip` to the resources people look up. If the installer wrote a first version of that file, replace it.

This is the one step that needs the person. Ask, don't guess.

### 12. Check it works

- Boot the app and load the Avo app.
- Run the verify step from each guide you followed.
- Check `bin/rails routes` lists `/avo/mcp` and the API under `/api`.
- Run the test suite again and compare it with the baseline.

## The report

Write it as `avo-setup.md` in the repo root, and show it in the chat. Use these sections, in this order:

1. **Summary.** Two or three sentences: what the app had, what is installed now, and whether everything passed.
2. **What the app had.** The versions and findings from step 3, and which path step 4 took.
3. **Steps.** One line per step: applied, skipped or needs you, and what changed.
4. **Files changed.** Grouped by step, migrations included.
5. **Decisions I made.** Each policy written in step 6, and anything else you chose on the person's behalf, with why.
6. **What only you can do.** Set the provider key, restart the server, put the app on HTTPS for MCP, create an API token, and connect a client. If the installer started a trial, say when it ends. Link the guide for each.
7. **Try it.** Where the chat bar is, the MCP server URL, a `curl` against the API, and an `avo` command once a token exists.
8. **Checks.** Each check from step 12, with its result. If the test suite changed from the baseline, say which tests.

## Do it by hand

[Installation](./installation.html) covers Avo itself. Each add-on's guide has its full installation, in the same order as above:

- [Authorization](./authorization.html#set-up-authorization)
- [Chat](./ai.html#installation), then [Teach the assistant your app](./ai.html#teach-the-assistant-your-app)
- [MCP server](./mcp.html#install)
- [REST API](./api.html#installation) and [CLI](./cli.html#installation)
- [Audit logging](./audit-logging.html#installation)

For coding agents that write Avo code with you, rather than AI your team uses, see [Agentic engineering](./agentic-engineering.html).

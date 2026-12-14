---
prev: /4.0/
prompt: |
  Install and set up Avo in this Rails app, AI included. Follow "Steps for coding agents" on ${link} as the source of truth. The app may be new, have no Avo, or run Avo already: work out which first, install only what is missing, then configure it, onboard the AI assistant onto this app, and finish with the report that section describes.

  You may run shell commands (bundle, the generators, migrations, the test suite, git) without asking each time. Ask before anything destructive. Ask me for secrets and keys instead of inventing them, and never write one into a file the repo tracks.

  Follow the skills that ship inside the installed Avo gems over what you remember about Avo. If the page and a skill don't cover a case, stop and ask.
---

# Installation

## Requirements

- Ruby on Rails >= 6.1
- Ruby >= 3.2
- `api_only` set to `false`. More [here](./guides/api-only-app).
- `propshaft` or `sprockets` gem
- Have the `secret_key_base` defined in any of the following `ENV["SECRET_KEY_BASE"]`, `Rails.application.credentials.secret_key_base`, or `Rails.application.secrets.secret_key_base`

:::warning Rails 7.1 breaks dashboards, reordering and dynamic filters
Rails 7.1 has a [bug](https://github.com/rails/rails/issues/51910) ([explanation](https://github.com/avo-hq/avo/issues/2844)) that breaks path helpers for nested mounted engines. Avo mounts each of its gems as one, so on Rails 7.1 [dashboards](./dashboards), [record reordering](./record-reordering) and [dynamic filters](./dynamic-filters) don't work. Avo shows a banner in the admin when it detects that version.

Upgrade to Rails 7.2 or later:

```ruby
# Gemfile
gem "rails", ">= 7.2"
```
:::

:::warning Zeitwerk autoloading is required.
When adding Avo to a Rails app that was previously a Rails 5 app you must ensure that it uses zeitwerk for autoloading and Rails 6.1 or higher defaults.

```ruby
# config/application.rb
config.autoloader = :zeitwerk
config.load_defaults 6.1 # 6.1 or higher, depending on your rails version
```

:::

## Installing Avo

### 1. Install with your coding agent

Copy the prompt under the title and give it to your coding agent (Claude Code, Codex, Cursor, Amp, or any agent that can run shell commands in your repo). It follows [Steps for coding agents](#steps-for-coding-agents) below: it installs Avo if the app doesn't have it, adds the AI add-ons, configures them for your app, teaches the assistant your domain, and ends with a report of what it did and what is left for you.

It works on a new app, on an app without Avo, and on one that already runs Avo. On an existing app it keeps the access your team has today and changes nothing it doesn't need to.

Have these ready:

- An API key for an LLM provider [RubyLLM](https://rubyllm.com) supports (OpenAI, Anthropic, Gemini and others), and PostgreSQL, where the chat stores its conversations.
- If the app already runs Avo, a license that includes the add-ons, and your [gem server token](./gem-server-authentication.html) wherever Bundler runs.

If the app doesn't have Avo yet, the agent runs Avo's installer, which opens a short-lived activation flow on Avo HQ. Sign in or create an account, review the
app name and included add-ons, and approve the installation as an admin of the selected Avo account.
Your agent resumes automatically, so you do not need to paste a license key or gem server credential
into the chat.

This starts a 14-day trial of the all-add-ons bundle with no card required. If the account has a card
on file, the trial converts to a paid subscription when it ends. Without a card, the trial stops.

The installer adds the gems your license includes, along with starter configuration. Highlights include:

- Avo, authorization, menu, advanced search, dynamic filters, and scopes
- dashboards and audit logging
- notifications
- forms, plus starter Settings form and page
- Avo AI and an application context prompt
- the MCP server and Avo agent skills

The generated dashboard, Settings form, and Settings page are starting points. Ask your agent to
adapt them to your application's models and workflows after installation.

### 2. Install Avo core with one command

Use [this](https://railsbytes.com/public/templates/zyvsME) app template for a one-liner install process.

Run this command which will run all the required steps to install Avo in your app.

```
bin/rails app:template LOCATION='https://avohq.io/app-template'
```

### 3. Manual, step by step

1. Add the appropriate Avo gem to the `Gemfile`

<!-- @include: ./common/avo_in_gemfile.md-->

:::info
Please use [this guide](./gem-server-authentication.html) to find the best authentication strategy for your use-case.
:::

2. Run `bundle install`.
3. Run `bin/rails generate avo:install` to generate the initializer and add Avo to the `routes.rb` file.
4. [Generate an Avo Resource](resources)

:::info
This will mount the app under `/avo` path. Visit the link to see the result.
:::

### 4. In popular Rails starter kits

We have integrations with the most popular starter kits.

#### Bullet Train

Avo comes pre-installed in all new Bullet Train applications.

If you have a Bullet Train app and you'd like to add Avo, please use [this template](https://avohq.io/templates/bullet-train).

```ruby
bin/rails app:template LOCATION=https://v3.avohq.io/templates/bullet-train.template
```

#### Jumpstart Pro

To install Avo in a Jumpstart Pro app use [this template](https://avohq.io/templates/jumpstart-pro).

```ruby
bin/rails app:template LOCATION=https://v3.avohq.io/templates/jumpstart-pro.template
```

## Steps for coding agents

The prompt under the title sends your agent here. These are the steps it follows, in order. A person can follow them too.

### 1. Ask everything up front

Ask the person once, in one message, then work without stopping until the onboarding interview:

- Which LLM provider to use, and the environment variable or credential that holds its key. Don't ask for the key itself.
- Whether to skip any of the AI add-ons: the chat (`avo-ai`), the MCP server (`avo-mcp_server`, which needs `avo-authorization`), the REST API (`avo-api`) and its CLI (`avo-cli`), and audit logging (`avo-audit_logging`). Install all of them unless told otherwise.

### 2. Start clean

- Create a branch.
- Run the test suite for a baseline. If it's already red, stop and say so.
- Commit after each step below, with the step's name in the message.

### 3. Find out what the app has

Read the app before changing it, and keep what you find for the report:

- Ruby, Rails and database versions, against [Requirements](#requirements) above. The chat needs PostgreSQL. If the app runs another database, stop and ask.
- Whether `avo` is in the Gemfile, which version, and which `avo-*` gems are already installed. If it's Avo 3, stop and point the person to the [Avo 3 to 4 upgrade](./avo-3-avo-4-upgrade.html).
- Whether the app has a license key: `config.license_key` in `config/initializers/avo.rb`, and where its value comes from.
- How people sign in, and what `config.current_user_method` returns.
- How the app authorizes: Pundit, Action Policy, CanCanCan or nothing. Which models have a policy.
- Which models have an Avo resource, and which don't.

### 4. Install Avo and the add-ons

Take the path that matches what you found.

**The app doesn't have Avo yet.** That covers a new app and an existing app without Avo. Run Avo's installer:

```bash
bin/rails app:template LOCATION=https://avohq.io/install/agent.rb
```

It prints an activation URL and a code. Give both to the person and wait while they approve. The installer then picks up on its own: it writes the license key to `.env`, configures the gem server, adds Avo and every add-on the license includes, and runs their installers and migrations. It also adds starter configuration: the chat with a first version of its app context, the MCP server mounted and turned on, audit logging, notifications, an Overview dashboard, a Settings form and page, and the Avo skills.

In the steps below, skip what the installer already did, but still finish each step and run its checks.

**The app already runs Avo.** Don't run the installer: it is written for an app without Avo, and it starts a new trial license and replaces any key the app has. Instead:

- Update Avo and every add-on to the latest 4.x with `bin/rails avo:update`, not `bundle update avo`, so each add-on's skills come along.
- Add the missing add-ons inside the `packager.dev` source block and run `bundle install`. If the app has no license, or Bundler answers `403` for an add-on because the license doesn't include it, stop. Tell the person which add-ons they need, and that a trial or a license starts at [avohq.io/pricing](https://avohq.io/pricing).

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

### The report

Write it as `avo-setup.md` in the repo root, and show it in the chat. Use these sections, in this order:

1. **Summary.** Two or three sentences: what the app had, what is installed now, and whether everything passed.
2. **What the app had.** The versions and findings from step 3, and which path step 4 took.
3. **Steps.** One line per step: applied, skipped or needs you, and what changed.
4. **Files changed.** Grouped by step, migrations included.
5. **Decisions I made.** Each policy written in step 6, and anything else you chose on the person's behalf, with why.
6. **What only you can do.** Set the provider key, restart the server, put the app on HTTPS for MCP, create an API token, and connect a client. If the installer started a trial, say when it ends. Link the guide for each.
7. **Try it.** Where the chat bar is, the MCP server URL, a `curl` against the API, and an `avo` command once a token exists.
8. **Checks.** Each check from step 12, with its result. If the test suite changed from the baseline, say which tests.

## Update Avo

`avo:update` resolves every Avo gem in your bundle, core plus any add-on, and updates them together with `bundle update --conservative`, so the other gems in your lockfile stay where they are.

```bash
bin/rails avo:update
```

Use it rather than `bundle update avo`, which moves core alone and leaves each add-on pinned where it was.

### Commit and push the update

<VersionReq package="avo" version="4.3.10" />

With `AVO_UPDATE_PUSH=1` the task also commits the updated `Gemfile.lock` and pushes it to the current branch's upstream, so a scheduled job or an agent can keep the gems current on its own.

```bash
AVO_UPDATE_PUSH=1 bin/rails avo:update
```

Before it touches any gem, the task checks that it runs inside a Git repository, that no tracked file has uncommitted changes (untracked files are fine), and that the current branch has an upstream. If one of them fails, it stops and your bundle stays as it was.

The commit carries `Gemfile.lock` and nothing else, with the message `Update Avo gems`. When the update leaves the lockfile unchanged, nothing is committed or pushed. Any failing step stops the task and says what it left behind, for example that the commit is available locally when the push fails.

:::warning
`AVO_UPDATE_PUSH=1` pushes to the current branch's upstream. Run it on a branch you are happy to push to, not on the one you deploy from.
:::

## Install from GitHub

You may also install Avo from GitHub but when you do that you must compile the assets yourself. You do that using the `rake avo:build-assets` command.
When pushing to production, make sure you build the assets on deploy time using this task.

```ruby
# Rakefile
Rake::Task["assets:precompile"].enhance do
  Rake::Task["avo:build-assets"].execute
end
```

:::info
If you don't have the `assets:precompile` step in your deployment process, please adjust that with a different step you might have like `db:migrate`.
:::

## Mount Avo to a subdomain

You can use the regular `host` constraint in the `routes.rb` file.

```ruby
constraint host: 'avo' do
  mount_avo at: '/'
end
```

## Next steps

Please follow the next steps to ensure your app is secured and you have access to all the features you need.

1. Set up [authentication](authentication.html#customize-the-current-user-method) and tell Avo who is your `current_user`. This step is required for the authorization feature to work.
1. Set up [authorization](authorization). Don't let your data be exposed. Give users access to the data they need to see.
1. Set up [licensing](licensing).

---
prev: /4.0/installation.html
prompt: Use this page (${link}) to install Avo in my Ruby on Rails app by hand.
---

# Manual installation

To have a coding agent install Avo and every add-on for you instead, use the prompt on [Installation](./installation.html).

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

### 1. Install Avo core with one command

Use [this](https://railsbytes.com/public/templates/zyvsME) app template for a one-liner install process.

Run this command which will run all the required steps to install Avo in your app.

```
bin/rails app:template LOCATION='https://avohq.io/app-template'
```

### 2. Manual, step by step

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

5. Run `bin/rails generate avo:skills` to install the [Avo skills](./agentic-engineering.html#skills), so your coding agent follows the docs for the Avo version you run. Add-ons with skills of their own, such as `avo-ai`, need it too.

### 3. In popular Rails starter kits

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
1. Set up the [AI chat](./ai.html#installation), then [teach the assistant your app](./ai.html#teach-the-assistant-your-app). With the Avo skills installed, tell your coding agent "Onboard the Avo AI assistant onto this app."

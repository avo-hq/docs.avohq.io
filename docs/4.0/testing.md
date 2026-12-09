---
feedbackId: 1168
---

# Testing

:::info
We know the testing guides aren't very detailed, and some testing helpers are needed. So please send your feedback [here](https://github.com/avo-hq/avo/discussions/1168).
:::

Testing is an essential aspect of your app. Most Avo DSLs are Ruby classes, so regular testing methods should apply.

## Allow the license check host in your test suite

Avo 4 verifies your license by making an outbound request to `clerk-1.avohq.io` (falling back to `clerk-2.avohq.io`). This request runs in every environment, including `test`. When both fail, Avo sends an error report to `reports.avohq.io`, with the license key redacted, so we can see the failed check.

If your test suite blocks outbound network connections — for example with [WebMock](https://github.com/bblimke/webmock) or [VCR](https://github.com/vcr/vcr) `disable_net_connect!` — the license check is blocked and otherwise-unrelated tests fail with an error like:

```
WebMock::NetConnectNotAllowedError:
  Real HTTP connections are disabled. Unregistered request:
  POST https://clerk-1.avohq.io/api/v4/licenses/check with body '...'
```

:::info New in Avo 4
Avo 3 validated licenses through the legacy HQ endpoint and didn't trip this. Avo 4 validates through `clerk-*.avohq.io`, so an app that never had this problem on Avo 3 can start failing tests right after upgrading.
:::

:::warning
Since `avo-licensing` 4.4.0 a blocked license check no longer passes silently. With no valid answer held, every Avo admin page in your suite renders "Temporarily unavailable" (and non-HTML requests get a `503`), so request, system and feature specs fail until the clerk hosts below are allowed. This applies in every Rails environment, `test` included.
:::

The fix is to add Avo's license check and report hosts to your allow list. Add them to your **existing** `disable_net_connect!` call so you keep whatever options you already have:

```ruby
# spec/rails_helper.rb, spec/spec_helper.rb, or test/test_helper.rb
WebMock.disable_net_connect!(
  allow_localhost: true,
  allow: ["clerk-1.avohq.io", "clerk-2.avohq.io", "reports.avohq.io"] # [!code ++]
)
```

If you use **VCR**, ignore the same hosts:

```ruby
VCR.configure do |config|
  config.ignore_hosts "clerk-1.avohq.io", "clerk-2.avohq.io", "reports.avohq.io"
end
```

Your suite also needs a real `config.license_key`, for example from `ENV["AVO_LICENSE_KEY"]` in CI. An invalid key pauses access the same way. This only applies when you explicitly disable outbound connections in the test environment. If your tests already permit real HTTP requests, no change is needed.

## Testing helpers

We prepared a few testing helpers for you to use in your apps. They help with opening/closing datepickers, choosing the date, saving records, adding/removing tags, and selecting a lot of elements throughout the UI.

You can find them all [here](https://github.com/avo-hq/avo/blob/main/lib/avo/test_helpers.rb).

To use them, include `Avo::TestHelpers` in your test suite. For RSpec, add it in `spec/rails_helper.rb`:

```ruby
# spec/rails_helper.rb
RSpec.configure do |config|
  config.include Avo::TestHelpers # [!code ++]
end
```

The helpers are then available in your specs:

```ruby
add_tag(field: :tags, tag: "one")
set_picker_day("June 12, 2024")
save
```

If a bare helper name would clash with something in your suite, include `Avo::PrefixedTestHelpers` instead — it exposes the same helpers with an `avo_` prefix (`avo_save`, `avo_add_tag`, …):

```ruby
# spec/rails_helper.rb
RSpec.configure do |config|
  config.include Avo::PrefixedTestHelpers # [!code ++]
end
```

## Testing Actions

Given this `Avo::Actions::ReleaseFish`, this is the `spec` that tests it.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.name = "Release fish"
  self.message = "Are you sure you want to release this fish?"

  def fields
    field :message, as: :textarea, help: "Tell the fish something before releasing."
  end

  def handle(query:, fields:, **_)
    query.each(&:release)

    succeed "#{query.count} fish released with message '#{fields[:message]}'."
  end
end
```

```ruby
require 'rails_helper'

RSpec.describe Avo::Actions::ReleaseFish do
  let(:fish) { create :fish }
  let(:current_user) { create :user }
  let(:resource) { Avo::Resources::User.new.hydrate model: fish }

  it "tests the dummy action" do
    args = {
      fields: {
        message: "Bye fishy!"
      },
      current_user: current_user,
      resource: resource,
      query: [fish]
    }

    action = described_class.new(resource: resource, user: current_user, view: :edit)

    expect(action).to receive(:succeed).with "1 fish released with message 'Bye fishy!'."
    expect(fish).to receive(:release)

    action.handle **args
  end
end
```

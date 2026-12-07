---
license: community
feedbackId: 837
outline: [2, 3]
guide: ./actions.html
prev:
  text: "Actions"
  link: "./actions.html"
next: false
---

# Actions API

Per-option reference for actions. For task-oriented documentation and worked examples, see the [Actions guide](./actions.html).

Options live in two places: registration options are passed when declaring the action in a resource's `actions` method, and class attributes are set on the action class itself.

```ruby
# app/avo/resources/user.rb — registration options
class Avo::Resources::User < Avo::BaseResource
  def actions
    action Avo::Actions::ToggleInactive, icon: "heroicons/outline/globe"
  end
end

# app/avo/actions/toggle_inactive.rb — class attributes
class Avo::Actions::ToggleInactive < Avo::BaseAction
  self.name = "Toggle Inactive"
  self.standalone = false
end
```

Options that accept a block are executed using [`Avo::ExecutionContext`](./execution-context), with access to `resource`, `record`, `view`, `arguments`, `query`, and `index_query` (plus the extras listed on each option).

## Registration

Declared inside the resource's `actions` method.

<Option name="`action`" headingSize="3">

Registers an action class on the resource. The action appears in the **Actions** dropdown in the order of declaration.

```ruby
def actions
  action Avo::Actions::ToggleInactive
end
```

- **Type:** action class, plus optional `arguments` and `icon` keyword arguments

</Option>

<Option name="`arguments`" headingSize="3">

Custom data passed to the action. Accessible as `arguments` throughout the action class, including the `handle` and `fields` methods.

```ruby
def actions
  action Avo::Actions::ToggleInactive,
    arguments: {
      special_message: true
    }

  # Or as a proc to make it dynamic
  action Avo::Actions::ToggleInactive,
    arguments: -> do
      {special_message: resource.view.index? && current_user.is_admin?}
    end
end
```

- **Type:** Hash or Proc returning a Hash
- **Default:** `{}`

Block extras beyond the [`Avo::ExecutionContext`](./execution-context) defaults: `resource` and `record`, with `record` `nil` on an <Index /> view or an [association panel](./actions.html#run-actions-from-an-association-panel).

:::info
Arguments are encrypted and Base64-encoded when embedded in action URLs, so sensitive values don't leak into the query string.
:::

</Option>

<Option name="`icon`" headingSize="3">

The icon displayed next to the action in the dropdown. Accepts [Heroicons](https://heroicons.com) and [Tabler](https://tabler.io/icons) icon paths.

```ruby
def actions
  action Avo::Actions::ToggleInactive, icon: "heroicons/outline/globe"
end
```

- **Type:** String
- **Default:** `"tabler/outline/player-play"`

</Option>

<Option name="`divider`" headingSize="3">

Renders a visual separator in the actions dropdown, grouping related actions. Pass `label` to title the group.

```ruby
def actions
  action Avo::Actions::ActivateUser
  action Avo::Actions::DeactivateUser

  divider label: "Communication"

  action Avo::Actions::SendWelcomeEmail
end
```

- **Options:** `label` (String, optional)

</Option>

## Modal and appearance

Class attributes controlling the action's display and confirmation modal. Each accepts a static value or a block.

<Option name="`name`" headingSize="3">

The action's display name, shown in the dropdown and as the modal title.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.name = "Release fish"

  # Or as a block
  self.name = -> {
    record.present? ? "Release #{record.name}?" : "Release fish"
  }
end
```

- **Type:** String or Proc
- **Default:** `nil` — the class name is humanized (`ToggleInactive` → "Toggle inactive")

Block extras beyond the [`Avo::ExecutionContext`](./execution-context) defaults: `resource`, `record`, `view`, `arguments`, `query`, `index_query`. `record` is `nil` while the dropdown renders on an <Index /> view or an [association panel](./actions.html#run-actions-from-an-association-panel); it holds a record only when the action was hydrated with one, from <Show /> or a row control.

The dropdown shows the name as text, so markup stored in a record can't run as script there. A safe string renders as HTML: `safe_join(["Release ", tag.strong(record.name)])`, or `.html_safe` on markup written in the action itself. <VersionReq package="avo" version="4.5.2" />

:::warning
Never call `.html_safe` on a string that interpolates record data. `"Release #{record.name}".html_safe` prints whatever is stored in `name` as HTML, scripts included.
:::

</Option>

<Option name="`description`" headingSize="3">

A short description displayed below the action's name in the modal header, helping users understand what the action does before confirming.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.description = "Release the fish back into the ocean"

  # Or as a block
  self.description = -> {
    record.present? ? "Release #{record.name} back into the ocean" : "Release fish back into the ocean"
  }
end
```

- **Type:** String or Proc
- **Default:** `nil`

</Option>

<Option name="`message`" headingSize="3">

The confirmation message shown in the modal body.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.message = "Are you sure you want to release the fish?"

  # Or as a block
  self.message = -> {
    if record.present?
      "Are you sure you want to release #{record.name}?"
    else
      "Are you sure you want to release the fish?"
    end
  }
end
```

- **Type:** String or Proc
- **Default:** `"Are you sure you want to run this action?"`
- **i18n key:** `avo.are_you_sure_you_want_to_run_this_option` ("Are you sure you want to run this action?")

</Option>

<Option name="`confirm_button_label`" headingSize="3">

The label of the modal's confirmation button.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.confirm_button_label = "Release fish"

  # Or as a block
  self.confirm_button_label = -> {
    record.present? ? "Release #{record.name}" : "Release fish"
  }
end
```

- **Type:** String or Proc
- **Default:** `"Run"`
- **i18n key:** `avo.run` ("Run")

</Option>

<Option name="`cancel_button_label`" headingSize="3">

The label of the modal's cancel button.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.cancel_button_label = "Cancel release"

  # Or as a block
  self.cancel_button_label = -> {
    record.present? ? "Cancel release on #{record.name}" : "Cancel release"
  }
end
```

- **Type:** String or Proc
- **Default:** `"Cancel"`
- **i18n key:** `avo.cancel` ("Cancel")

</Option>

<Option name="`confirmation`" headingSize="3">

Whether the confirmation modal is displayed before execution. When `false`, the action executes immediately upon triggering — useful for actions that are safe to run without confirmation or that are part of a multi-step workflow where confirmation is handled elsewhere.

```ruby
class Avo::Actions::ReleaseFish < Avo::BaseAction
  self.confirmation = false
end
```

- **Type:** Boolean or Proc
- **Default:** `true`

</Option>

<Option name="`close_modal_on_backdrop_click`" headingSize="3">

Whether clicking the backdrop closes the modal. Set to `false` to force the user to use the buttons — for example when the modal holds a form you don't want dismissed accidentally.

```ruby
class Avo::Actions::ToggleInactive < Avo::BaseAction
  self.close_modal_on_backdrop_click = false
end
```

- **Type:** Boolean
- **Default:** `true`

</Option>

<Option name="`modal_width`" headingSize="3">

How wide the action's modal opens. Widen it when the form holds something that needs room, like a large textarea or a code field. The modal carries no size control of its own, so this is the width the user sees.

```ruby
class Avo::Actions::ImportRecords < Avo::BaseAction
  self.modal_width = :"4xl"
end
```

- **Type:** Symbol
- **Default:** `:xl`
- **Possible values:** `:sm`, `:md`, `:lg`, `:xl`, `:"2xl"`, `:"3xl"`, `:"4xl"`, `:"5xl"`, `:full`

</Option>

<Option name="`hide_confirm_button`" headingSize="3">

Whether the modal leaves out its confirm (**Run**) button. Hiding it also disables the <kbd>Mod</kbd>+<kbd>Enter</kbd> hotkey, so the action runs only from a control you render yourself. A form with a single text-like field still submits on <kbd>Enter</kbd> (the browser's implicit submission), so hiding the button does not make a one-field modal read-only.

```ruby
class Avo::Actions::ExportReport < Avo::BaseAction
  self.hide_confirm_button = -> { view.index? }
end
```

- **Type:** Boolean or Proc
- **Default:** `false`

</Option>

<Option name="`hide_cancel_button`" headingSize="3">

Whether the modal leaves out its cancel button. Only the button goes: <kbd>Escape</kbd> still closes the modal unless [`close_modal_on_backdrop_click`](#close_modal_on_backdrop_click) is `false`, and the X in the header always closes it. When both buttons are hidden the modal renders without a footer.

```ruby
class Avo::Actions::ExportReport < Avo::BaseAction
  self.hide_cancel_button = true
end
```

- **Type:** Boolean or Proc
- **Default:** `false`

:::warning
Hiding the cancel button while `close_modal_on_backdrop_click` is `false` leaves keyboard users with only the Run button, because the header X needs a mouse.
:::

</Option>

## Behavior

<Option name="`standalone`" headingSize="3">

Whether the action can run without selected records. Standalone actions stay enabled in the **Actions** dropdown when nothing is selected, and `handle` receives an empty `query`.

```ruby
class Avo::Actions::GlobalReport < Avo::BaseAction
  self.standalone = true
end
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`visible`" headingSize="3">

Controls the views on which the action is displayed.

```ruby
class Avo::Actions::GlobalReport < Avo::BaseAction
  self.visible = -> { view.index? }
end
```

- **Type:** Boolean or Proc
- **Default:** visible on every view except <New />

Block extras beyond the [`Avo::ExecutionContext`](./execution-context) defaults:

- `view` — the view the action was started from (`index`, `show`, or `edit`); `authorize`, the modal blocks, `fields`, and `handle` read the same value
- `resource` — the current resource instance
- `parent_resource` — the parent resource, if any (access the parent record via `parent_resource.record`)
- `parent_record` — the parent record, if any <VersionReq package="avo" version="4.4.4" />
- `params`

</Option>

<Option name="`authorize`" headingSize="3">

Restricts access to the action based on custom logic. Unauthorized actions are hidden; if a bad actor attempts to run one anyway, the controller re-evaluates the authorization and blocks the request.

```ruby
class Avo::Actions::GlobalReport < Avo::BaseAction
  self.authorize = -> { current_user.is_admin? }
end
```

- **Type:** Boolean or Proc
- **Default:** `true`

Block extras beyond the [`Avo::ExecutionContext`](./execution-context) defaults: `action`, `resource`, `view`, plus `parent_record` and `parent_resource` <VersionReq package="avo" version="4.4.4" />.

`view` is the view the action was started from, checked against the request's route (`show` and `edit` need a record in the URL). It is never `new`. Do not make it the only condition: gate who may run the action on `current_user`, and single-versus-bulk on `query.size` or `record`.

</Option>

<Option name="`turbo`" headingSize="3">

Controls the Turbo behavior of the action's form submission. Set to `false` when the action shouldn't be performed with Turbo — for example when it triggers a full file download response.

```ruby
class Avo::Actions::ToggleInactive < Avo::BaseAction
  self.turbo = false
end
```

- **Type:** Boolean
- **Default:** unset (Turbo enabled)

</Option>

## The `handle` method

The method every action implements. Receives keyword arguments:

| Argument | Description |
| --- | --- |
| `query` | The selected record(s). A single record is wrapped in an array for consistency. |
| `records` | Alias of `query`. |
| `fields` | The values submitted through the action's form fields. |
| `current_user` | The currently authenticated user. |
| `resource` | The Avo resource instance that triggered the action. |
| `request` | The current `ActionDispatch::Request` object. |

Besides these, the action can read `index_query`, the <Index /> query with filters, scopes, search, and sort applied, before pagination. It can be `nil`; see [Work with every record on the Index](./actions.html#work-with-every-record-on-the-index).

When the action was started from an association panel, it can also read `parent_record` and `parent_resource`, the record that holds the panel and its resource. Both are `nil` when the action wasn't started from an association; see [Use the panel's parent record](./actions.html#use-the-panel-s-parent-record). <VersionReq package="avo" version="4.4.4" />

```ruby
def handle(query:, fields:, current_user:, resource:, request:, **args)
  # your business logic
end
```

## Feedback methods

Called inside `handle` to queue notifications shown after the action completes. Call several to stack multiple notifications. With no explicit feedback, Avo shows a translated "Action ran successfully" info notification.

Each method accepts an optional `timeout` keyword — milliseconds the notification stays visible, or `:forever` to keep it open until dismissed.

```ruby
succeed "Task completed successfully", timeout: 5000
warn "Important warning - requires attention", timeout: :forever
```

- **Default timeout:** `config.alert_dismiss_time` (5000 ms)

:::info
Notification bodies are truncated to 320 characters.
:::

<Option name="`succeed`" headingSize="3">

Displays a **green** success alert to indicate successful completion.

</Option>

<Option name="`inform`" headingSize="3">

Displays a **blue** info alert for general information.

</Option>

<Option name="`warn`" headingSize="3">

Displays an **orange** warning alert for cautionary messages.

</Option>

<Option name="`error`" headingSize="3">

Displays a **red** error alert to indicate failure or errors.

</Option>

<Option name="`silent`" headingSize="3">

Suppresses the default notification. Useful for redirect scenarios where a flash message would be noise.

```ruby
def handle(**args)
  redirect_to "/admin/some-tool"
  silent
end
```

</Option>

## Response methods

Called inside `handle` to control how the UI responds after execution. The last response method called wins; feedback notifications are flashed alongside whichever response runs.

<Option name="`reload`" headingSize="3">

Triggers a full-page reload. This is the default behavior when no other response is specified.

```ruby
def handle(query:, **args)
  query.each { |project| project.update! active: false }

  succeed "Done!"
  reload # optional — reload is the default
end
```

</Option>

<Option name="`redirect_to`" headingSize="3">

Redirects to another path of your app. Accepts a path or a block returning one, plus `allow_other_host`, `status`, and any other redirect arguments.

```ruby
def handle(query:, **args)
  succeed "Done!"
  redirect_to avo.resources_users_path
  # or with options
  # redirect_to path, allow_other_host: true, status: 303
end
```

</Option>

<Option name="`download`" headingSize="3">

Starts a file download with the given content and filename.

```ruby
def handle(query:, **args)
  report_data = query.map(&:generate_report_data).join("\n")

  succeed "Done!"
  download report_data, "projects.csv"
end
```

On its own, `download` leaves the page as it is. If the action also creates or changes records, pair it with [`reload`](#reload) (or [`redirect_to`](#redirect_to)) so the page picks them up — unlike the other response methods, `download` composes instead of overriding.

```ruby
def handle(**args)
  statement = Statements::GenerateMonthlyStatement.call(statement_data:)

  download statement.file.download, statement.file.filename
  reload # [!code focus]
end
```

</Option>

<Option name="`keep_modal_open`" headingSize="3">

Keeps the modal open with the user's input intact — typically to show an error and let them retry.

```ruby
def handle(fields:, **args)
  User.create fields
  succeed "All good ✌️"
rescue => error
  error "Something happened: #{error.message}"
  keep_modal_open
end
```

</Option>

<Option name="`close_modal`" headingSize="3">

Closes the modal via Turbo Streams and flashes the queued [feedback notifications](#feedback-methods), keeping the page as it is — useful when the page holds a filled-in form you don't want reloaded.

```ruby
def handle(**args)
  succeed "Modal closed!!"
  close_modal
end
```

</Option>

<Option name="`do_nothing`" headingSize="3">

Alias for [`close_modal`](#close_modal).

</Option>

<Option name="`navigate_to_action`" headingSize="3">

Redirects to another action's modal, optionally passing `arguments` along — the building block for multi-step flows. See [Build a multi-step flow](./actions.html#build-a-multi-step-flow) for a worked example.

```ruby
def handle(query:, fields:, **args)
  navigate_to_action Avo::Actions::City::Update,
    arguments: {
      cities: query.map(&:id)
    }
end
```

</Option>

<Option name="`append_to_response`" headingSize="3">

Appends additional turbo stream responses to the default `turbo_stream` response. Accepts a Proc executed in the context of the action's controller response; it should return a single `turbo_stream` response or an array of them.

```ruby
def handle(**args)
  succeed "Done!"
  close_modal

  append_to_response -> {
    [
      turbo_stream.set_title("Cool title"),
      turbo_stream.set_title("Cool title 2")
    ]
  }
end
```

</Option>

<Option name="`reload_records`" headingSize="3">

Refreshes only the affected table rows or grid cards via Turbo Streams instead of reloading the whole page. Accepts an array of records or a single record, and defaults to the records the action is running on when called with no argument (Avo 4.1.2 and later); `reload_record` is an alias.

<div style="position: relative; padding-bottom: 56.25%; height: 0;"><iframe src="https://www.loom.com/embed/6b9ae6a3968c447f98ac4f9a161fe781?sid=17f08010-6a56-4e8c-8b80-692424327b55" frameborder="0" webkitallowfullscreen mozallowfullscreen allowfullscreen style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"></iframe></div>

```ruby
def handle(query:, fields:, **args)
  query.each do |record|
    record.update! active: !record.active
  end

  reload_records(query)
end
```

:::warning
This response **only** works on <Index /> pages, **not** on associations. Inside `handle`, `view.index?` tells you whether the action was started from the <Index /> page.
:::

</Option>

## Class methods

<Option name="`link_arguments`" headingSize="3">

Returns the `[path, data]` pair needed to build a link that opens the action's modal. Called on the action class with a resource instance (with or without a hydrated record) and optional `arguments`.

```ruby
path, data = Avo::Actions::City::Update.link_arguments(
  resource: Avo::Resources::City.new(record: city),
  arguments: {
    cities: [city.id]
  }
)

link_to "Update city", path, data: data
```

- **Returns:** `[path, data]` — pass both to `link_to`
- `arguments` are encrypted and Base64-encoded into the URL

See [Trigger an action from a link](./actions.html#trigger-an-action-from-a-link) for worked examples.

</Option>

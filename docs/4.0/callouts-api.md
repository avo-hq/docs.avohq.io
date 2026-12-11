---
license: community
outline: [2, 3]
guide: ./callouts.html
prev:
  text: "Callouts"
  link: "./callouts.html"
next: false
---

# Callouts API

Per-option reference for `callouts`. For task-oriented documentation and worked examples, see the [Callouts guide](./callouts.html).

The option is set on the resource class and accepts one `Hash` or an array of them. Each `Hash` describes one callout with the options below:

```ruby
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      # callout options listed below
    }
  ]
end
```

- **Type:** Hash or Array of Hashes
- **Default:** `nil`, nothing is rendered
- **Validation:** raises `ArgumentError` when the page renders if an item is not a `Hash`

Every option except [`component`](#component) accepts a static value or a block. Blocks are evaluated in an [`ExecutionContext`](./execution-context) with access to `record`, `resource`, `view`, and the rest of the [common objects](./execution-context#common-objects). `record` is `nil` on the <Index /> view.

Option keys are Symbols. A key that is not on this page is ignored.

Callouts render on the resource's <Index />, <Show />, <New /> and <Edit /> views. They are skipped in association and array panels on another record's page, and in forms opened in a modal. A callout with neither a `title` nor a `body` is skipped.

## Content

<Option name="`type`" headingSize="3">

The kind of notice. It sets the callout's colors and its default icon.

```ruby
self.callouts = {
  type: :warning,
  title: "This event has no location"
}
```

| Value      | Default icon                        |
| ---------- | ----------------------------------- |
| `:info`    | `tabler/outline/info-circle`        |
| `:success` | `tabler/outline/circle-check`       |
| `:warning` | `tabler/outline/exclamation-circle` |
| `:error`   | `tabler/outline/circle-x`           |

- **Type:** Symbol, String, or block
- **Default:** `:info`
- **Values:** `:info`, `:success`, `:warning`, `:error`
- **Validation:** raises `ArgumentError` when the page renders if the value is not one of the four

</Option>

<Option name="`title`" headingSize="3">

The first line of the callout, in medium weight.

```ruby
self.callouts = {
  title: -> { "#{record.name} has no location" }
}
```

Renders as text unless the value is a safe string, such as the result of `tag`, `link_to` or `safe_join`.

- **Type:** String or block
- **Default:** `nil`

</Option>

<Option name="`body`" headingSize="3">

The text under the title.

```ruby
self.callouts = {
  title: "The calendar feed is up to date",
  body: -> { safe_join(["Synced with ", tag.code("calendar.ics"), " a minute ago."]) }
}
```

Renders as text unless the value is a safe string. A block can return the result of `tag`, `link_to`, `safe_join`, or `render` with a partial or a component.

- **Type:** String or block
- **Default:** `nil`

:::warning
Never call `.html_safe` on a string that interpolates record data. See [Add markup to the title or body](./callouts.html#add-markup-to-the-title-or-body).
:::

</Option>

<Option name="`icon`" headingSize="3">

The icon before the text, as a path the `svg` helper takes. `false` renders the callout without an icon.

```ruby
self.callouts = {
  title: "Events are listed on the public calendar",
  icon: "tabler/outline/calendar-event"
}
```

- **Type:** String, `false`, or block
- **Default:** `nil`, the icon of the callout's [`type`](#type)

</Option>

## Link

<Option name="`url`" headingSize="3">

Where the callout links to. With a `url` the whole callout renders as one `<a>` element.

```ruby
self.callouts = {
  title: "This event has no location",
  url: -> { avo.edit_resources_event_path(record) }
}
```

- **Type:** String or block
- **Default:** `nil`, the callout is not a link
- **Values:** a path, or an `http`, `https`, `mailto` or `tel` URL. A string with any other scheme, such as `javascript:`, is dropped and the callout renders as it does without a `url`.

</Option>

<Option name="`target`" headingSize="3">

The link's `target` attribute. It has no effect on a callout without a [`url`](#url).

```ruby
self.callouts = {
  title: "Events are listed on the public calendar",
  url: "https://example.com/calendar",
  target: :_blank
}
```

- **Type:** Symbol, String, or block
- **Default:** `nil`

</Option>

## Visibility

<Option name="`visible`" headingSize="3">

Whether the callout renders. It is evaluated before every other option, and the other blocks of a hidden callout don't run.

```ruby
self.callouts = {
  type: :warning,
  title: "This event has no location",
  visible: -> { view.show? && record.location.blank? }
}
```

- **Type:** Boolean or block
- **Default:** `nil`, the callout renders

</Option>

## Custom component

<Option name="`component`" headingSize="3">

The component that renders the callout, in place of `Avo::CalloutComponent`. It is the one option that doesn't take a block.

```ruby
self.callouts = {
  title: "Trial",
  component: "Avo::TrialCalloutComponent"
}
```

Avo initializes the component with these keywords, each already resolved for the current view:

| Keyword     | Value                                                                        |
| ----------- | ---------------------------------------------------------------------------- |
| `type:`     | The type as a Symbol.                                                        |
| `title:`    | The title.                                                                   |
| `body:`     | The body.                                                                    |
| `icon:`     | The `icon` option as given. `nil` when the callout doesn't set one.          |
| `url:`      | The url. `nil` when the callout sets none or [its scheme is refused](#url).  |
| `target:`   | The target.                                                                  |
| `resource:` | The resource instance. Read the record from `resource.record`.               |

- **Type:** Class or String
- **Default:** `Avo::CalloutComponent`

:::warning
A later version can pass more keywords. Inherit from `Avo::CalloutComponent`, or end the initializer's parameters with `**options`, so the component keeps working when that happens.
:::

</Option>

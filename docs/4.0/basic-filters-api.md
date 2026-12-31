---
feedbackId: 838
license: community
outline: [2, 3]
guide: ./basic-filters.html
prev:
  text: "Basic filters"
  link: "./basic-filters.html"
next: false
---

# Basic filters API

Per-option reference for basic filter classes. For task-oriented documentation and worked examples, see the [Basic filters guide](./basic-filters.html).

A basic filter is a class living in `app/avo/filters/` that inherits from one of five base classes, which determine the input the user sees and the shape of the value passed to `apply`:

| Base class | Input | Value shape in `apply` |
| --- | --- | --- |
| `Avo::Filters::BooleanFilter` | Checkboxes | `Hash` of `"option_id" => true/false` |
| `Avo::Filters::SelectFilter` | Dropdown | `String` (the selected option id) |
| `Avo::Filters::MultipleSelectFilter` | Multi-select | `Array` of `String`s |
| `Avo::Filters::TextFilter` | Text input | `String` |
| `Avo::Filters::DateTimeFilter` | flatpickr date/time picker | `String` (formatted date/time, or `"<start> to <end>"` in range mode) |

:::info
Filter values are serialized through the URL, so `apply` always receives strings — hashes arrive with stringified keys, regardless of how `options` declared them.
:::

## Class options

<Option name="`self.name`" headingSize="3">

The label displayed for the filter in the filters panel.

```ruby
self.name = "User names filter"
```

- **Type:** String or Proc
- **Default:** `"Filter"`

When given a block, it's evaluated through [`Avo::ExecutionContext`](./execution-context) and also has access to the registration [`arguments`](#arguments):

```ruby
self.name = -> { I18n.t("avo.filter.name") }
```

</Option>

<Option name="`self.button_label`" headingSize="3">

The label on the button that applies the filter.

```ruby
self.button_label = "Filter by user names"
```

- **Type:** String or Proc
- **Default:** `nil` — renders "Filter by \<name\>"

When given a block, it's evaluated through [`Avo::ExecutionContext`](./execution-context) and also has access to the registration [`arguments`](#arguments).

</Option>

<Option name="`self.visible`" headingSize="3">

Controls whether the filter shows up in the filters panel.

```ruby
self.visible = -> do
  current_user.admin?
end
```

- **Type:** Proc returning a boolean
- **Default:** `nil` — the filter is always visible

The block is evaluated through [`Avo::ExecutionContext`](./execution-context) with `resource`, `parent_resource`, `params`, and [`arguments`](#arguments) passed in, on top of the context's own `current_user`, `context`, `request`, and `view_context`.

</Option>

<Option name="`self.empty_message`" headingSize="3">

A string each filter type puts to its own use: an empty-state message on boolean filters, the blank option's label on select filters, and the input placeholder on text and date/time filters.

```ruby
self.empty_message = "Please select a country to view options."
```

| Base class | Where `empty_message` renders |
| --- | --- |
| `Avo::Filters::BooleanFilter` | The message shown in the panel when [`options`](#options) returns an empty collection |
| `Avo::Filters::SelectFilter` | The label of the blank option at the top of the dropdown |
| `Avo::Filters::MultipleSelectFilter` | Not used |
| `Avo::Filters::TextFilter` | The text input's placeholder |
| `Avo::Filters::DateTimeFilter` | The picker input's placeholder |

- **Type:** String
- **Default:** `nil` — the boolean filter's empty state falls back to the translated default, the select filter's blank option to `"—"`; text and date/time inputs render no placeholder
- **i18n key:** `avo.no_options_available` ("No options available") — the boolean filter's empty-state fallback

:::warning
The select filter's blank option is always rendered — `empty_message` only labels it. A falsy value doesn't remove the option; its label falls back to `"—"`.
:::

On a [searchable](#self.searchable) select or multiple select filter, it is the field's placeholder, and the default is the translated "Type to search." (`avo.type_to_search`).

</Option>

<Option name="`self.searchable`" headingSize="3">

<VersionReq package="avo" version="4.5.28" />

Turns a select or multiple select filter into a field the user types into to narrow the options.

```ruby
self.searchable = true
```

- **Type:** Boolean
- **Default:** `false`
- **Available on:** `Avo::Filters::SelectFilter` and `Avo::Filters::MultipleSelectFilter`

See [Search a long list of options](./basic-filters.html#search-a-long-list-of-options).

</Option>

<Option name="`self.to_param`" headingSize="3">

Names the filter in the URL of a [searchable](#self.searchable) filter's options request. A class method, overridden with `def self.to_param`.

```ruby
# app/avo/filters/author.rb
class Avo::Filters::Author < Avo::Filters::SelectFilter
  def self.to_param
    "author"
  end
end
```

- **Type:** String
- **Default:** the class name, underscored, without the `avo/filters/` prefix and with `/` as `-` — `Avo::Filters::Shop::Author` gives `"shop-author"`
- **Validation:** the <Index /> raises and names both filters when two [searchable](#self.searchable) filters with [`search_options`](#search_options) on the same resource share one, since the first would answer the other's searches. Filters hidden by [`self.visible`](#self.visible) count, so the error doesn't wait for the user who sees both. <VersionReq package="avo" version="4.5.28" />

Class names are unique, so the default never collides. A filter that narrows its options in the browser doesn't use this name, and neither does a filter on another resource.

</Option>

## Instance methods

<Option name="`apply`" headingSize="3">

The only required method. Called when Avo fetches records for the <Index /> view; must return the (modified) query.

```ruby
def apply(request, query, value)
  query.where("LOWER(name) LIKE ?", "%#{value}%")
end
```

- **`request`** — the current request object, from which you can read `params`
- **`query`** — the Active Record relation Avo built to fetch the records; chain conditions onto it
- **`value`** / **`values`** — the user's choice(s), shaped per the [base class table](#basic-filters-api) above

</Option>

<Option name="`options`" headingSize="3">

Defines the choices offered to the user (checkbox filters, select filters, and multiple select filters). Returns a `Hash` of option id to label.

```ruby
def options
  {
    published: "Published",
    unpublished: "Unpublished"
  }
end
```

- **Default:** none — checkbox and select filters render empty (showing the [`empty_message`](#self.empty_message)) without it

On `Avo::Filters::SelectFilter` and `Avo::Filters::MultipleSelectFilter`, a `Hash` in place of a label is a group: its key labels an `<optgroup>`, and the `Hash` holds the group's own option id to label pairs. `apply` receives the option ids, never the group labels. This is not the format of a select field's `grouped_options`, see [Reuse a select field's list](./basic-filters.html#reuse-a-select-field-s-list). <VersionReq package="avo" version="4.4.4" />

```ruby
def options
  {
    "Europe" => {fr: "France", de: "Germany"},
    "Asia" => {jp: "Japan"}
  }
end
```

The method body can run any Ruby — database queries, API calls. Inside it you have access to the [runtime objects](#runtime-objects) below, including [`applied_filters`](#applied_filters) for building filters that depend on each other.

</Option>

<Option name="`search_options`" headingSize="3">

<VersionReq package="avo" version="4.5.28" />

Looks up the options of a [searchable](#self.searchable) filter on the server, as the user types. When it is defined, `options` is not called.

```ruby
def search_options(query)
  Author.where("name ILIKE ?", "%#{Author.sanitize_sql_like(query)}%").limit(20).pluck(:id, :name).to_h
end
```

- **`query`**: the text the user typed, cut at 200 characters. It is an empty string when the user opens the field.
- **Returns:** the same `Hash` as [`options`](#options), groups included
- **Default:** not defined, so typing narrows `options` in the browser

The same [runtime objects](#runtime-objects) are available as in `options`.

</Option>

<Option name="`selected_options`" headingSize="3">

<VersionReq package="avo" version="4.5.28" />

Gives the applied values of a filter with [`search_options`](#search_options) their labels when the page loads.

```ruby
def selected_options(values)
  Author.where(id: values).pluck(:id, :name).to_h
end
```

- **`values`**: an array of the applied values, as strings. A select filter passes an array of one.
- **Returns:** a `Hash` of option id to label
- **Default:** not defined, so the field shows the raw values

</Option>

<Option name="`default`" headingSize="3">

The filter's pre-applied state on page load. Return the same shape `apply` expects for the filter type.

```ruby
def default
  {is_featured: true}
end
```

- **Default:** `nil` — no pre-applied state

Also settable as a class attribute (`self.default = {is_featured: true}`). Symbols are fine — the value is stringified before reaching `apply`. The same [runtime objects](#runtime-objects) are available as in `options`.

</Option>

<Option name="`react`" headingSize="3">

A hook for changing this filter's value in response to other filters. It runs after all filters are applied; return the new value for this filter (same shape `apply` expects), or `nil` to leave it unchanged.

```ruby
def react
  if applied_filters["Avo::Filters::CourseCountry"].present? && applied_filters["Avo::Filters::CourseCity"].blank?
    {"New York" => true}
  end
end
```

- **Default:** not defined — no reaction

See [React to other filters](./basic-filters.html#react-to-other-filters) for a worked example.

</Option>

## Runtime objects

These are available inside `apply`, `options`, `default`, and `react`.

<Option name="`applied_filters`" headingSize="3">

A `Hash` of the currently applied basic filters, keyed by filter class name (as a string), holding each filter's current value.

```ruby
applied_filters
# => {
#   "Avo::Filters::CourseCountry" => {
#     "USA" => true,
#     "Japan" => false
#   }
# }
```

</Option>

<Option name="`arguments`" headingSize="3">

The `arguments` hash passed when [registering the filter](#filter). Defaults to `{}`.

</Option>

<Option name="`params` / `request` / `view_context` / `current_user`" headingSize="3">

The current request's params, the request object, the Rails view context, and the current user, as configured by [`current_user_method`](./authentication.html#customize-the-current-user-method).

</Option>

## Date time filter options

Options specific to `Avo::Filters::DateTimeFilter`.

<Option name="`self.type`" headingSize="3">

The kind of input the picker renders.

```ruby
self.type = :date
```

- **Type:** Symbol
- **Default:** `:date_time`

| Value | Behavior |
| --- | --- |
| `:date_time` | Date and time selection |
| `:date` | Date selection only |
| `:time` | Time selection only (no calendar) |

<Image src="/assets/img/4_0/filters/datetime-date.webp" dark-src="/assets/img/4_0/filters/datetime-date-dark.webp" class="mt-2" width="1618" height="1207" alt="Avo date time filter with type date showing the Birthday filter and flatpickr calendar with a date selected, over the Users index table." />

</Option>

<Option name="`self.mode`" headingSize="3">

Whether the user picks a single value or a range.

```ruby
self.mode = :single
```

- **Type:** Symbol
- **Default:** `:range`

| Value | Behavior |
| --- | --- |
| `:range` | Start and end selection; `value` arrives as `"2024-08-13 to 2024-08-16"` — split with `value.split(" to ")` |
| `:single` | One date/time; `value` arrives as a single formatted string |

<Image src="/assets/img/4_0/filters/datetime-range.webp" dark-src="/assets/img/4_0/filters/datetime-range-dark.webp" class="mt-2" width="1618" height="1207" alt="Avo date time filter in range mode showing the Birthday filter and a selected date range in flatpickr, over the Users index table." />

</Option>

<Option name="`picker_format`" headingSize="3">

The [flatpickr format string](https://flatpickr.js.org/formatting/) used to serialize the picked value — which determines the format of `value` in `apply`.

- **Default:** derived from [`self.type`](#self.type)

| `self.type` | Default format |
| --- | --- |
| `:date` | `"Y-m-d"` |
| `:date_time` | `"Y-m-d H:i:S"` |
| `:time` | `"H:i:S"` |

Override the method to change it:

```ruby
def picker_format
  "Y-m-d"
end
```

</Option>

<Option name="`picker_options`" headingSize="3">

The full option hash handed to [flatpickr](https://flatpickr.js.org/options/). Override and merge onto `super` to customize the picker:

```ruby
def picker_options(value)
  super.merge({minuteIncrement: 3})
end
```

Avo fills `locale.weekdays` and `locale.months` from the app locale and merges a `locale` you pass here over them, so starting the week on Monday keeps the localized names:

```ruby
def picker_options(value)
  super.merge(locale: { firstDayOfWeek: 1 })
end
```

- **Default:** computed from [`self.type`](#self.type) and [`self.mode`](#self.mode) — sets `defaultDate`, `enableTime`, `enableSeconds`, `time_24hr`, `noCalendar`, `mode`, `dateFormat`, and `minuteIncrement`

:::warning
The returned hash is forwarded verbatim to flatpickr in the browser. Overriding keys like `mode` or `dateFormat` changes the value your `apply` method receives.
:::

</Option>

## Registration

<Option name="`filter`" headingSize="3">

Registers a filter class on a resource, inside the resource's `filters` method.

```ruby
def filters
  filter Avo::Filters::Published
  filter Avo::Filters::Name, arguments: {case_insensitive: true}
end
```

- **`arguments`** — optional `Hash` made available in the filter's `apply` and `options` methods and in the `self.name`, `self.button_label`, and `self.visible` blocks. Default: `{}`

</Option>

## URL encoding helpers

Basic filter state travels in the `encoded_filters` URL param as Base64-encoded JSON. These helpers convert between the two representations — useful for [linking to pre-filtered views](./basic-filters.html#link-to-a-pre-filtered-view).

<Option name="`encode_filter_params`" headingSize="3">

Rails view helper that encodes a filters hash into the serialized state Avo understands. Available in views and off `view_context`.

```ruby
encode_filter_params({"Avo::Filters::Name" => "Apple"})
# => "eyJBdm86OkZpbHRlcnM6Ok5hbWUiOiJBcHBsZSJ9\n"
```

</Option>

<Option name="`decode_filter_params`" headingSize="3">

Rails view helper that decodes the `encoded_filters` param back into a hash. Available in views and off `view_context`.

```ruby
decode_filter_params(params[:encoded_filters])
# => {"Avo::Filters::Name" => "Apple"}
```

A value that doesn't decode to a filters hash — a truncated or hand-edited param, a repeated one, JSON that isn't an object — returns `{}` instead of raising, so the index renders without those filters. <VersionReq package="avo" version="4.4.0" />

</Option>

<Option name="`Avo::Filters::BaseFilter.encode_filters`" headingSize="3">

Standalone class method with the same behavior as `encode_filter_params`, usable anywhere.

```ruby
redirect_to avo.resources_users_path(
  encoded_filters: Avo::Filters::BaseFilter.encode_filters({"Avo::Filters::Name" => "Apple"})
)
```

</Option>

<Option name="`Avo::Filters::BaseFilter.decode_filters`" headingSize="3">

Standalone class method with the same behavior as `decode_filter_params`, usable anywhere.

```ruby
Avo::Filters::BaseFilter.decode_filters(params[:encoded_filters])
# => {"Avo::Filters::Name" => "Apple"}
```

It discards an undecodable value the same way, returning `{}`. <VersionReq package="avo" version="4.4.0" />

</Option>

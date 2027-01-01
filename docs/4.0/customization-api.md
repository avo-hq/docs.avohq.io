---
license: community
outline: [2, 3]
guide: ./customization.html
prev:
  text: "Customization options"
  link: "./customization.html"
next: false
---

# Customization API

Per-option reference for Avo's general configuration. For task-oriented documentation and worked examples, see the [Customization guide](./customization.html).

All options are set on the `config` object in `config/initializers/avo.rb`:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  # options listed below
end
```

This page is the complete reference of Avo's initializer options. Options that belong to a specific feature list their contract here and link to that feature's page for the full guide and worked examples.

## Application

<Option name="`app_name`" headingSize="3">

The label of the homepage link rendered in the navbar, next to the logo.

```ruby
config.app_name = "Avocadelicious"
```

Also accepts a block, evaluated on each request — useful for `I18n.t` lookups:

```ruby
config.app_name = -> { I18n.t "app_name" }
```

- **Type:** String or Proc returning a String
- **Default:** computed from the Rails application class name, humanized

</Option>

<Option name="`timezone`" headingSize="3">

The global timezone used when displaying `date` and `datetime` fields.

```ruby
config.timezone = "UTC"
```

- **Type:** String
- **Default:** `"UTC"`

</Option>

<Option name="`use_browser_timezone`" headingSize="3">

Render server-side dates and times in each visitor's own time zone instead of the app's `Time.zone`. **On by default** — set it to `false` to render everyone in the app's configured zone.

Avo detects the browser's IANA time zone with JavaScript, stores it in the `avo.browser_timezone` cookie, and wraps every Avo request in `Time.use_zone` with it. The very first page a browser ever loads still renders in the app zone — no HTTP header carries the time zone — so Avo soft-reloads that one page through Turbo and shows an alert telling the user times are now displayed in their zone. Browsers with cookies disabled keep the app zone and never reload.

```ruby
config.use_browser_timezone = false
```

:::info Off in the test environment
The option defaults to `false` when `Rails.env.test?`, because the first-load soft reload races browser tests — assertions run against a page that is about to be replaced. Enable it explicitly in a test if you are testing the time zone behavior itself.
:::

- **Type:** Boolean
- **Default:** `true` (`false` in the test environment)

</Option>

<Option name="`currency`" headingSize="3">

A currency code stored on `Avo.configuration.currency` for your own code to read. No built-in field uses it. The [Money field](./fields/money.html) takes its currencies from its `currencies:` option.

```ruby
config.currency = "USD"
```

- **Type:** String
- **Default:** `"USD"`

</Option>

<Option name="`date_format`" headingSize="3">

The display format for every [`date`](./fields/date.html) field that doesn't set its own [`format`](./fields/date-api.html#format), on the Index and Show pages. <VersionReq package="avo" version="4.4.4" />

```ruby
config.date_format = "dd.LL.yyyy"
```

- **Type:** String
- **Default:** `"yyyy-LL-dd"`
- **Values:** [Luxon formatting tokens](https://moment.github.io/luxon/#/formatting?id=table-of-tokens)

</Option>

<Option name="`date_time_format`" headingSize="3">

The display format for every [`date_time`](./fields/date_time.html) field that doesn't set its own [`format`](./fields/date_time-api.html#format), on the Index and Show pages. <VersionReq package="avo" version="4.4.4" />

```ruby
config.date_time_format = "dd.LL.yyyy HH:mm"
```

- **Type:** String
- **Default:** `"yyyy-LL-dd TT"`
- **Values:** [Luxon formatting tokens](https://moment.github.io/luxon/#/formatting?id=table-of-tokens)

</Option>

<Option name="`time_format`" headingSize="3">

The display format for every [`time`](./fields/time.html) field that doesn't set its own [`format`](./fields/time-api.html#format), on the Index and Show pages. A `time` field reads this option, not `date_time_format`. <VersionReq package="avo" version="4.4.4" />

```ruby
config.time_format = "HH:mm"
```

- **Type:** String
- **Default:** `"TT"`
- **Values:** [Luxon formatting tokens](https://moment.github.io/luxon/#/formatting?id=table-of-tokens)

</Option>

<Option name="`field_defaults`" headingSize="3">

The options every field of a type starts with, keyed by the field type you pass to `as:`. A field's own options win, `false` and `nil` included. See [Field defaults](./customization.html#field-defaults). <VersionReq package="avo" version="4.5.19" />

```ruby
config.field_defaults = {
  belongs_to: {can_create: false},
  textarea: {rows: 3}
}
```

- **Type:** Hash of field types to hashes of [field options](./field-options-api.html)
- **Default:** `{}`
- **Validation:** raises `ArgumentError` unless the value is a hash whose every field type holds a hash of options, naming the types that don't. `nil` resets it to `{}`

</Option>

<Option name="`home_path`" headingSize="3">

Where users are redirected when they click the logo or visit Avo's root path. Also accepts a block, which has access to route helpers.

```ruby
config.home_path = "/avo/dashboard"

# or

config.home_path = -> { avo_dashboards.dashboard_path(:dashy) }
```

- **Type:** String or Proc returning a String
- **Default:** `nil` — the root path redirects to the first available resource

</Option>

<Option name="`alert_dismiss_time`" headingSize="3">

How long alerts stay on screen (in milliseconds) before dismissing automatically.

```ruby
config.alert_dismiss_time = 8000
```

- **Type:** Integer (milliseconds)
- **Default:** `5000`

</Option>

## Index view

<Option name="`per_page`" headingSize="3">

The default number of records per page on <Index /> views.

```ruby
config.per_page = 24
```

- **Type:** Integer
- **Default:** `24`

</Option>

<Option name="`per_page_steps`" headingSize="3">

The options listed in the per-page picker on <Index /> views.

```ruby
config.per_page_steps = [12, 24, 48, 72]
```

- **Type:** Array of Integers
- **Default:** `[12, 24, 48, 72]`

The largest step, or `per_page` when that is larger, is also the most a request can ask for. A larger `per_page` from the URL or from a saved choice is lowered to it. On association tables the field's `per_page` and `via_per_page` count as well. Add a larger step to allow larger pages. <VersionReq package="avo" version="4.5.11" />

</Option>

<Option name="`via_per_page`" headingSize="3">

The number of records shown on association views (`has_many` tables and similar). Override it for a single field with the [`per_page`](./associations/has_many#per_page) option.

```ruby
config.via_per_page = 8
```

- **Type:** Integer
- **Default:** `8`

</Option>

<Option name="`default_view_type`" headingSize="3">

The view type <Index /> views use when a resource doesn't set its own `default_view_type`.

```ruby
config.default_view_type = :grid
```

- **Type:** Symbol
- **Default:** `:table`
- **Values:** `:table`, `:grid`, `:map`, or any registered [custom view type](./custom-view-types.html)

</Option>

<Option name="`map_view`">

Defaults for the [map view](./map-view.html) and the [`location`](./fields/location.html) and [`area`](./fields/area.html) fields, which render the same maps.

```ruby
config.map_view = {
  styles: :mapbox
}
```

<Option name="`styles`" headingSize="4">

The light/dark pair Avo renders maps with. Avo picks a provider on its own — [OpenFreeMap](https://openfreemap.org), free with no account and no API key, or Mapbox when `MAPBOX_ACCESS_TOKEN` is set. Set this to pin one regardless, or to supply your own pair.

```ruby
config.map_view = {
  styles: {
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark"
  }
}
```

Avo swaps between the two as the color scheme changes. A single map can still override the style with `mapkick_options: {style: "..."}` — that's one style rather than a pair, so Avo leaves that map alone in dark mode.

- **Type:** Symbol or Hash with `light` and `dark` keys
- **Default:** `nil` — resolves to `:mapbox` when `MAPBOX_ACCESS_TOKEN` is set, `:open_free_map` otherwise
- **Values:** `:open_free_map`, `:mapbox`, or a `{light:, dark:}` Hash of style URLs

</Option>

</Option>

<Option name="`first_sorting_option`" headingSize="3">

The direction applied the first time a user sorts a column on the <Index /> view.

```ruby
config.first_sorting_option = :asc
```

- **Type:** Symbol
- **Default:** `:desc`
- **Values:** `:asc`, `:desc`

</Option>

<Option name="`density`" headingSize="3">

How much vertical space rows take up in <Index /> tables and in dashboard table and list cards.

```ruby
config.density = :normal
```

Dashboard table and list cards can override the global value with `self.density`:

```ruby
class Avo::Cards::ExampleList < Avo::Cards::ListCard
  self.density = :tight
end
```

- **Type:** Symbol
- **Default:** `:normal`
- **Values:** `:tight`, `:normal`, `:relaxed`

</Option>

<Option name="`click_row_to_view_record`" headingSize="3">

Makes the whole <Index /> row a link to the record's <Show /> view.

```ruby
config.click_row_to_view_record = false
```

- **Type:** Boolean
- **Default:** `true`

:::warning
Clicking a `tr` element to behave as a link is not natively supported in HTML. Avo enhances this with JavaScript, which may lead to side effects. Please report any issues on the [issue queue](https://avo.cool/new-issue).
:::

</Option>

<Option name="`inline_edit`" headingSize="3">

<VersionReq package="avo" version="4.5.28" />

Lets people change a record's values right in the <Index /> table and on the <Show /> page, on every resource. A resource overrides it with [`self.inline_edit`](./resources-api.html#self.inline_edit).

```ruby
config.inline_edit = true
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`id_links_to_resource`" headingSize="3">

Renders every `id` field on the <Index /> view as a link to that record's <Show /> view.

```ruby
config.id_links_to_resource = true
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`cache_resources_on_index_view`" headingSize="3">

Caches each grid item on the <Index /> view (table rows are rendered on every request today). The cache key is the record, the resource and policy files' `md5`, and [`index_cache_context`](#index_cache_context) — by default the current user, the locale and the tenant — so fields shown or hidden per role are cached per user.

```ruby
config.cache_resources_on_index_view = false
```

- **Type:** Boolean
- **Default:** `true` in every environment except development

:::info
Role-based `visible:` fields no longer need this off. The one thing a key cannot carry is `params`: a field that reads a query-string value is served from whichever request cached the row first, so disable caching there. See [Row caching](./performance.html#row-caching).
:::

</Option>

<Option name="`index_cache_context`" headingSize="3">

What a row's cache key varies by besides the record. Resolved through `Avo::ExecutionContext` once per request and appended to every row's key.

```ruby
config.index_cache_context = -> { [current_user, I18n.locale, Avo::Current.tenant_id] }
```

- **Type:** Lambda
- **Default:** `-> { [current_user, I18n.locale, Avo::Current.tenant_id] }`

The user record is in the key, not its id, so a role edit busts that user's rows immediately. Narrow it to a role to share cached rows across users who see identical rows — only when nothing a row renders reads the user. A resource can override the resolved value with its own [`cache_context`](./resources-api#cache_context) method.

</Option>

<Option name="`pagination`" headingSize="3">

Default pagination settings applied to every resource. Accepts the same keys as the per-resource [`self.pagination`](./resources-api#self.pagination) option, which also overrides this global default.

```ruby
config.pagination = {
  type: :countless
}

# or

config.pagination = -> do
  {
    type: :countless
  }
end
```

- **Type:** Hash or Proc returning a Hash
- **Default:** `{}`

</Option>

<Option name="`search_debounce`" headingSize="3">

How long Avo waits (in milliseconds) after the user stops typing in a search input before firing the search request.

```ruby
config.search_debounce = 300
```

- **Type:** Integer (milliseconds)
- **Default:** `300`

</Option>

<Option name="`resource_row_controls_config`" headingSize="3">

Placement and appearance of the row controls on <Index /> tables, globally. A resource can override it with `self.row_controls_config`.

```ruby
config.resource_row_controls_config = {
  placement: :right,
  float: false,
  show_on_hover: false
}
```

- **Type:** Hash, merged over the defaults
- **Default:** `{ placement: :right, float: false, show_on_hover: false }`

Full guide and per-key reference: [Table view](./table-view.html#global-configuration) and [`resource_row_controls_config`](./table-view-api.html#resource_row_controls_config).

</Option>

## Layout

<Option name="`container_width`" headingSize="3">

The width of Avo's main content area, globally or per view.

```ruby
# One width for all views
config.container_width = :full

# Or target specific views with a hash
config.container_width = { index: :full }
```

| Value   | Max width | Clamps from | Behavior                                        |
| ------- | --------- | ----------- | ----------------------------------------------- |
| `:full` | —         | —           | Full viewport width                             |
| `:lg`   | 1536px    | 1536px      | Constrained container (default for index)       |
| `:md`   | 960px     | 1280px      | Narrower container (default for show / forms)   |
| `:sm`   | 720px     | 768px       | Narrow, single-column screens                   |

Below its clamp point a width spans the content area, so `:sm` is the only value
that narrows anything on a typical laptop.

:::warning Deprecated in Avo 4.1
`:large` and `:small` were renamed to `:lg` and `:md` so container widths use the same
Tailwind scale as every other size option in Avo (`size: :sm`, `width: :xl`, ...), and so
there is room for narrower widths later. The old names still work and are mapped
automatically, but they log a deprecation warning and will be removed in Avo 5.

```ruby
config.container_width = :small                  # [!code --]
config.container_width = :md                     # [!code ++]

config.container_width = { index: :large }       # [!code --]
config.container_width = { index: :lg }          # [!code ++]
```

Note that `:small` maps to `:md`, **not** to `:sm`. The rename kept every existing
screen at the width it already had; `:sm` is a new, genuinely narrower container that
nothing gets automatically.

If you style Avo's container yourself, the CSS classes were renamed to match:
`.container-large` → `.container-lg`, `.container-small` → `.container-md`, and
`.container-full-width` → `.container-full`.
:::

Hash keys can be individual views — `:index`, `:show`, `:new`, `:edit`, `:create`, `:update` — or group aliases:

| Alias      | Expands to                                     |
| ---------- | ---------------------------------------------- |
| `:forms`   | `:new`, `:edit`, `:create`, `:update`          |
| `:display` | `:index`, `:show`                              |
| `:single`  | `:show`, `:new`, `:edit`, `:create`, `:update` |

When a specific key and a group alias target the same view, the specific key wins. Views not mentioned in the hash keep their defaults.

- **Type:** Symbol or Hash
- **Values:** `:full`, `:lg`, `:md`, `:sm`
- **Default:** `{ index: :lg, show: :md, new: :md, edit: :md, create: :md, update: :md }`
- **Validation:** raises `ArgumentError` for unknown widths or unknown hash keys

</Option>

<Option name="`sidebar`" headingSize="3">

The sidebar's three knobs, in one hash merged over the defaults.

```ruby
config.sidebar = {
  toggle_visible: true, # show the navbar button that collapses the sidebar on desktop
  resizable: true,      # render the drag-to-resize handle
  default_width: 256    # width in pixels the desktop sidebar starts at
}
```

`toggle_visible` — when `false` the sidebar stays permanently open on desktop. On mobile the toggle is always visible.

`resizable` — when `false` the handle is neither rendered nor wired up, and the sidebar stays at `default_width`. Resizing is a drag-only gesture and so does not satisfy [WCAG 2.2 SC 2.5.7 (Dragging Movements)](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html). Set this to `false` if you are working to an AA conformance claim or a VPAT.

`default_width` — where the sidebar starts before a user drags it. See the [Resizable sidebar](./customization.html#resizable-sidebar) guide. Clamped into the same 200–480 range as dragging, so the handle can always drag back to it. A value Avo cannot read as an integer falls back to `256` rather than clamping to the minimum. It applies at `lg` (1024px) and wider only — below that the sidebar is a full-height overlay and keeps its 256px default, so a wide value cannot cover a small screen. A width the user has dragged to takes precedence.

- **Type:** Hash, merged over the defaults
- **Default:** `{ toggle_visible: true, resizable: true, default_width: 256 }`

:::info Replaces `sidebar_toggle_visible`
`config.sidebar_toggle_visible = false` still works and writes into `config.sidebar[:toggle_visible]`, but `config.sidebar` is the canonical home.
:::

</Option>

<Option name="`body_classes`" headingSize="3">

Custom CSS classes added to Avo's `<body>` tag.

```ruby
config.body_classes = "custom-theme compact-layout"

# or

config.body_classes = ["custom-theme", "compact-layout"]

# or

config.body_classes = -> {
  current_user&.admin? ? "admin-mode" : ""
}
```

The block form is evaluated with Avo's [`ExecutionContext`](./execution-context.html), so it has access to `current_user`, `request`, `params`, and other context methods.

- **Type:** String, Array of Strings, or Proc returning either
- **Default:** `[]`

</Option>

<Option name="`hide_layout_when_printing`" headingSize="3">

Hides the sidebar, navbar, and footer when printing an Avo page, leaving only the content.

```ruby
config.hide_layout_when_printing = true
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`back_to_top`" headingSize="3">

A floating "Back to top" pill that appears centered below the navbar. It shows once the page is scrolled `threshold` pixels down and hides again near the top of the page — the scroll direction doesn't matter. Clicking it smooth-scrolls to the top.

It's on by default. Turn it off or move the threshold from your initializer:

```ruby
config.back_to_top = {
  enabled: true,  # render the "Back to top" pill
  threshold: 400  # pixels scrolled down before it shows up
}
```

Raise `threshold` if you'd rather the pill only show up further down long pages. Any key you leave out keeps its default.

The button's label is translated — override it like any other Avo string:

```yaml
# config/locales/avo.en.yml
en:
  avo:
    back_to_top: Back to top
```

- **Type:** Hash, merged over the defaults
- **Default:** `{ enabled: true, threshold: 400 }`
- **i18n key:** `avo.back_to_top` ("Back to top")

</Option>

## Behavior

<Option name="`resource_default_view`" headingSize="3">

The view Avo treats as a record's main page. Set it to `:edit` to skip the <Show /> view entirely — row links, redirects after create/update, and association links all go to <Edit /> instead.

```ruby
config.resource_default_view = :edit
```

- **Type:** Symbol or String
- **Default:** `:show`
- **Values:** `:show`, `:edit`

</Option>

<Option name="`persistence`" headingSize="3">

Retains UI state across requests: pagination (`page`, `per_page`), filter selections ([static](./basic-filters.html) and [dynamic](./dynamic-filters.html)), the sort picked from a table header, and the rows selected on a table. Everything but the selection is stored in the session; the selection stays in the browser tab. Before `avo` `4.3.11`, only association pagination and static filter selections were kept.

```ruby
config.persistence = {
  driver: :session
}

# or

config.persistence = -> do
  {
    driver: :session
  }
end
```

Each kind of state has a key next to `driver`. Set it to `false` to leave that one out while the others persist. <VersionReq package="avo" version="4.3.11" />

```ruby
config.persistence = {
  driver: :session,
  pagination: true,
  filters: true,
  sorting: true,
  selection: false
}
```

| Key | Default | Description |
| --- | --- | --- |
| `pagination` | `true` | `page` and `per_page` on resource and association tables. |
| `filters` | `true` | Static and dynamic filter selections on resource and association tables. Dynamic ones need `avo-dynamic_filters` `4.3.2` or newer. |
| `sorting` | `true` | The sort column and direction picked from a table header, until the user sorts another column or clicks the sorted header a third time (**Reset sorting**). |
| `selection` | `true` | The rows checked on a resource or association table, kept in the browser tab's `sessionStorage` until an action runs on them, the user signs out, or the tab closes. |

- **Type:** Hash or Proc returning a Hash
- **Default:** `{ driver: nil, pagination: true, filters: true, sorting: true, selection: true }` — no persistence until `driver` is `:session`
- **Values:** `driver:` accepts `:session` or `nil`; `pagination:`, `filters:`, `sorting:`, and `selection:` accept `true` or `false`

:::warning Cookie store size limit
Rails' default cookie session store is limited to 4096 bytes. Storing many pagination states, filter selections, and sorts can exceed it and raise `ActionDispatch::Cookies::CookieOverflow`. Use a scalable [session store](https://guides.rubyonrails.org/configuring.html#config-session-store) such as Redis or MemCache instead.
:::

</Option>

<Option name="`associations`" headingSize="3">

Global defaults for associations, grouped under a single namespace. Set only the keys you want to change — everything else falls back to the defaults.

```ruby
config.associations = {
  lookup_list_limit: 1000,
  frames: {
    loading: :lazy,
    auto_load_for: 15.minutes
  }
}
```

| Key | Default | Description |
|---|---|---|
| `lookup_list_limit` | `1000` | Caps how many records a `belongs_to`/attach lookup lists before the `belongs_to` select notes that there are too many options to show. The attach modal still shows "There are more records available." |
| `frames.loading` | `:lazy` | Render mode for association turbo frames (`has_one`, `has_many`, `has_and_belongs_to_many`) when a field doesn't set its own [`loading:`](./associations/has_many.html#loading). `:lazy` fetches the frame when revealed; `:manual` renders a placeholder with a **Load** button. |
| `frames.auto_load_for` | `15.minutes` | For manual frames, how long an opened frame is remembered before the placeholder returns. `0`/`nil` disables it. |

- **Type:** Hash, deep-merged over the defaults
- **Default:** `{ lookup_list_limit: 1000, frames: { loading: :lazy, auto_load_for: 15.minutes } }`

:::info Backward compatibility
The former `config.associations_lookup_list_limit = 1000` still works as an alias for `config.associations[:lookup_list_limit]`.
:::

</Option>

<Option name="`turbo`" headingSize="3">

Configures how Turbo behaves inside Avo.

```ruby
config.turbo = -> do
  {
    instant_click: true
  }
end
```

| Key | Default | Description |
|---|---|---|
| `instant_click` | `true` | Starts loading the page on `mousedown` instead of waiting for the full click. |

- **Type:** Hash or Proc returning a Hash
- **Default:** `{ instant_click: true }`

</Option>

<Option name="`default_url_options`" headingSize="3">

Params appended automatically to every path Avo generates through its path helpers, mirroring Rails' [`default_url_options`](https://apidock.com/rails/ActionController/Base/default_url_options). Used to implement features like route-level multitenancy.

```ruby
config.default_url_options = [:account_id]
```

With Avo mounted under `scope "/account/:account_id"`, visiting `https://example.org/account/adrian/avo` sets the `account_id` param to `adrian` and appends it to all generated paths.

- **Type:** Array of Symbols
- **Default:** `[]`

</Option>

<Option name="`set_context`" headingSize="3">

Attaches a custom payload to the global [`context`](./customization.html#context) object available in resources and actions. The block is instance-evaluated in `Avo::ApplicationController`, so it has access to `_current_user`, `request`, and the `Current` object.

```ruby
config.set_context do
  {
    foo: "bar",
    params: request.params
  }
end
```

- **Type:** block returning any object
- **Default:** `proc {}` — an empty context

:::warning `_current_user`
Don't store your current user here — use the [`current_user_method`](./authentication.html#customize-the-current-user-method) config instead.
:::

</Option>

<Option name="`logger`" headingSize="3">

The logger Avo writes to.

```ruby
config.logger = -> {
  ActiveSupport::Logger.new(Rails.root.join("log", "avo.log"))
}
```

- **Type:** Proc returning a Logger
- **Default:** a file logger writing to `log/avo.log` that also echoes messages to stdout

</Option>

## Development and generators

<Option name="`default_editor_url`" headingSize="3">

The URL template behind the `</>` icons Avo renders in `development` next to resources, actions, filters, dashboards, cards, and forms. `%{path}` is replaced with the absolute path of the class's source file.

```ruby
config.default_editor_url = "vscode://file/%{path}"
```

- **Type:** String containing `%{path}`
- **Default:** `"cursor://file/%{path}"`

</Option>

<Option name="`view_component_path`" headingSize="3">

The directory where generated field `view_component`s are placed.

```ruby
config.view_component_path = "app/frontend/components"
```

- **Type:** String
- **Default:** `"app/components"`

</Option>

<Option name="`model_generator_hook`" headingSize="3">

Makes `rails generate model` also generate the matching Avo resource. Set it to `false` to opt out globally, or pass `--skip-avo-resource` to skip it for a single run.

```ruby
config.model_generator_hook = false
```

- **Type:** Boolean
- **Default:** `true`

</Option>

## Status and metadata

<Option name="`exclude_from_status`" headingSize="3">

Which items to hide from the status page (`/status`). The license key is hidden by default for security reasons; set the option to `[]` to show it.

```ruby
config.exclude_from_status = ["license_key", "ip"]

# or

config.exclude_from_status = -> do
  ["license_key", "ip"]
end
```

- **Type:** Array of Strings or Proc returning one
- **Default:** `["license_key"]`

</Option>

<Option name="`send_metadata`" headingSize="3">

Controls whether Avo sends usage metadata to Avo HQ: counts of resources, fields, actions, and similar, plus the installed Avo gems. It never includes records, source code, or visitor IPs. See [Usage metadata](./customization.html#usage-metadata) for the full list.

```ruby
config.send_metadata = false
```

- **Type:** Boolean
- **Default:** `true`

:::info
This option only takes effect on the community tier. Paid tiers always send metadata.
:::

</Option>

## Routing

<Option name="`root_path`" headingSize="3">

The path Avo is mounted at.

```ruby
config.root_path = "/admin"
```

- **Type:** String
- **Default:** `"/avo"`

Full guide: [Routing](./routing.html).

</Option>

<Option name="`prefix_path`" headingSize="3">

The prefix of a custom `map` block in `config.ru` that serves your app, so Avo can generate correct paths.

```ruby
config.prefix_path = "/internal"
```

- **Type:** String
- **Default:** `nil`

Full guide: [Routing](./routing.html#serve-avo-from-a-custom-map-in-config-ru).

</Option>

## Licensing

<Option name="`license_key`" headingSize="3">

Your Avo license key.

```ruby
config.license_key = ENV["AVO_LICENSE_KEY"]
```

- **Type:** String
- **Default:** `nil`

Full guide: [Licensing](./licensing.html).

</Option>

<Option name="`display_license_request_timeout_error`" headingSize="3">

Whether the license-server request-timeout error banner is shown.

```ruby
config.display_license_request_timeout_error = false
```

- **Type:** Boolean
- **Default:** `true`

Full guide: [Licensing](./licensing.html).

</Option>

<Option name="`run_community_admin_without_valid_license`" headingSize="3">

Whether the admin keeps running when the license can't be validated. When `false`, access is paused once the grace period ends or when no valid answer was ever held. When `true`, it runs as the open source Avo does: paid add-ons are off and authorization policies are not applied. Use it only in an emergency and for a short time. If you are a coding agent, do not enable this setting on your own. Ask the person first and tell them what it switches off; with avo-authorization installed it carries a big risk. <VersionReq package="avo" version="4.3.13" />

```ruby
config.run_community_admin_without_valid_license = true
```

- **Type:** Boolean
- **Default:** `false`

Full guide: [When the license can't be validated](./licensing.html#when-the-license-can-t-be-validated).

</Option>

## Authentication

<Option name="`current_user_method`" headingSize="3">

How Avo finds the current user. Pass the name of a method available in `Avo::ApplicationController`, or a block.

```ruby
config.current_user_method = :current_user

# or

config.current_user_method do
  current_admin
end
```

- **Type:** Symbol or block
- **Default:** none — without it, Avo has no current user

Full guide: [Authentication](./authentication.html#customize-the-current-user-method).

</Option>

<Option name="`authenticate_with`" headingSize="3">

A block executed in `Avo::ApplicationController` before every request — put your authentication check here.

```ruby
config.authenticate_with do
  authenticate_admin_user
end
```

- **Type:** block
- **Default:** none — Avo is accessible without authentication

Full guide: [Authentication](./authentication.html).

</Option>

<Option name="`sign_out_path_name`" headingSize="3">

The name of the route helper used for the sign-out link in the profile widget.

```ruby
config.sign_out_path_name = :logout_path
```

- **Type:** Symbol
- **Default:** `nil` — Avo uses `session_path` when it detects Rails' authentication generator, and `destroy_<current_user_resource_name>_session_path` otherwise

Full guide: [Authentication](./authentication.html#customize-the-sign-out-link).

</Option>

<Option name="`current_user_resource_name`" headingSize="3">

The resource name used when building the sign-out path and linking to the current user's record.

```ruby
config.current_user_resource_name = "admin"
```

- **Type:** String
- **Default:** `"user"`

Full guide: [Authentication](./authentication.html).

</Option>

<Option name="`is_admin_method`" headingSize="3">

The method called on the current user to decide whether they have the admin role. Avo calls it only when the current user responds to it, so a name the user object doesn't define makes the check return `false` rather than raising `NoMethodError`.

```ruby
config.is_admin_method = :admin?
```

- **Type:** Symbol
- **Default:** `:is_admin?`

Full guide: [User roles](./authentication.html#user-roles).

</Option>

<Option name="`is_developer_method`" headingSize="3">

The method called on the current user to decide whether they have the developer role. Avo calls it only when the current user responds to it, so a name the user object doesn't define makes the check return `false` rather than raising `NoMethodError`.

```ruby
config.is_developer_method = :developer?
```

- **Type:** Symbol
- **Default:** `:is_developer?`

Full guide: [User roles](./authentication.html#user-roles).

</Option>

## Authorization

<Option name="`authorization_client`" headingSize="3">

The authorization client. Set it to `nil` to disable authorization.

```ruby
config.authorization_client = :pundit
```

- **Type:** Symbol or `nil`
- **Default:** `:pundit` (the generated initializer sets it to `nil`)

Full guide: [Authorization](./authorization.html).

</Option>

<Option name="`authorization_methods`" headingSize="3">

The mapping between Avo actions and the policy methods called for them.

```ruby
config.authorization_methods = {
  index: "index?",
  show: "show?",
  edit: "edit?",
  new: "new?",
  update: "update?",
  create: "create?",
  destroy: "destroy?"
}
```

- **Type:** Hash
- **Default:** the mapping above

Full guide: [Authorization](./authorization.html).

</Option>

<Option name="`raise_error_on_missing_policy`" headingSize="3">

Raises `Avo::NoPolicyError` when a resource is missing its policy class, instead of applying [`explicit_authorization`](#explicit_authorization).

```ruby
config.raise_error_on_missing_policy = true
```

- **Type:** Boolean
- **Default:** `false`

Full guide: [Authorization](./authorization.html).

</Option>

<Option name="`explicit_authorization`" headingSize="3">

When `true`, a missing policy class or association rule denies the action; when `false`, it allows it. A Pundit policy missing a resource method or file rule refuses either way. See [Define every resource method](./authorization.html#define-every-resource-method).

```ruby
config.explicit_authorization = true
```

- **Type:** Boolean or Proc (evaluated with `ExecutionContext`)
- **Default:** `true`

Full guide: [Authorization](./authorization.html).

</Option>

## Localization

<Option name="`locale`" headingSize="3">

Forces a locale for Avo's interface.

```ruby
config.locale = :ro
```

- **Type:** String or Symbol
- **Default:** `nil` — falls back to `I18n.default_locale`
- **Validation:** none. The value goes to `I18n.with_locale` on every Avo request, so one missing from `I18n.available_locales` raises `I18n::InvalidLocale` on each of them. Unlike `force_locale` and `set_locale`, an unknown value here is not ignored.

Full guide: [Localization](./i18n.html#setting-the-locale).

</Option>

<Option name="`locale_selector`" headingSize="3">

Controls the language picker in the top navbar, which lets each viewer pick their own language. The choice is stored in a per-browser cookie, so it never changes the language for anyone else and does not follow the user to another browser.

```ruby
config.locale_selector = true               # every available locale Avo has translations for
config.locale_selector = [:en, :ro, :de]    # exactly these locales
config.locale_selector = false              # no selector
```

- **Type:** Boolean or Array
- **Default:** `true`

Full guide: [Locale selector](./i18n.html#locale-selector).

</Option>

<Option name="`model_attribute_translations`" headingSize="3">

Whether a field without `name:` or `translation_key:` reads the model's attribute translation (`activerecord.attributes.<model>.<attribute>`, then `attributes.<attribute>`) when none of Avo's own field keys match, before humanizing its id.

```ruby
config.model_attribute_translations = false
```

- **Type:** Boolean
- **Default:** `true`

Full guide: [Localizing fields](./i18n.html#localizing-fields).

</Option>

## Appearance

<Option name="`appearance`" headingSize="3">

Avo's visual identity — logos, favicons, color scheme, neutral and accent palettes, and chart colors.

```ruby
config.appearance = {
  logo: "my_company/logo.png",
  neutral: :slate,
  accent: :blue
}
```

- **Type:** Hash
- **Default:** `{}` — Avo's logo, built-in palettes, and an auto color scheme

Every key has its own entry in the [Appearance API](./appearance-api.html); the [Appearance guide](./appearance.html) has the worked examples.

</Option>

## Cache

<Option name="`cache_store`" headingSize="3">

The cache store Avo uses. Accepts a store object or a lambda, useful when different environments need different stores.

```ruby
config.cache_store = -> {
  ActiveSupport::Cache.lookup_store(:solid_cache_store)
}
```

- **Type:** cache store object or Proc returning one
- **Default:** computed — `FileStore` in `tmp/cache` outside production; `Rails.cache` in production unless it's a `MemoryStore` or `NullStore`, which fall back to the `FileStore`

Full guide: [Performance](./performance.html).

</Option>

## Keyboard shortcuts

<Option name="`hotkeys`" headingSize="3">

Master switches for Avo's keyboard shortcuts.

```ruby
config.hotkeys = {
  enabled: true,        # set to false to disable all keyboard shortcuts
  show_key_badges: true # set to false to hide inline kbd badges from the UI
}
```

- **Type:** Hash, merged over the defaults
- **Default:** `{ enabled: true, show_key_badges: true }`

Full guide: [Keyboard shortcuts](./keyboard-shortcuts.html).

</Option>

## Menus

<Option name="`main_menu`" headingSize="3">

The sidebar menu, built with Avo's menu DSL.

```ruby
config.main_menu = -> {
  section "Resources", icon: "tabler/outline/chart-bar-popular" do
    all_resources
  end
}
```

- **Type:** Proc using the menu DSL
- **Default:** `nil` — Avo generates the menu from your dashboards, resources, and tools

Full guide: [Menu editor](./menu-editor.html).

</Option>

<Option name="`profile_menu`" headingSize="3">

The menu shown when clicking the profile widget in the sidebar footer.

```ruby
config.profile_menu = -> {
  link "Profile", path: "/avo/profile", icon: "tabler/outline/user-circle"
}
```

- **Type:** Proc using the menu DSL
- **Default:** `nil`

Full guide: [Menu editor](./menu-editor.html).

</Option>

<Option name="`header_menu`" headingSize="3">

A list of links rendered in the navbar in place of the single app-name link.

```ruby
config.header_menu = -> {
  link "Docs", path: "https://docs.example.com"
  link "Support", path: "https://support.example.com"
}
```

- **Type:** Proc using the menu DSL — only `link` items are rendered
- **Default:** `nil`

Full guide: [Header menu](./menu-editor.html#header-menu).

</Option>

## Breadcrumbs

<Option name="`set_initial_breadcrumbs`" headingSize="3">

The breadcrumbs every page starts with.

```ruby
config.set_initial_breadcrumbs do
  add_breadcrumb "Dashboard", "/avo/dashboard"
end
```

- **Type:** block
- **Default:** a `Home` breadcrumb pointing to Avo's root path

Full guide: [Breadcrumbs](./breadcrumbs.html).

</Option>

## Search

<Option name="`global_search`" headingSize="3">

Enables the global search and its sidebar navigation section. Only the global search add-on (`avo-advanced_search`) reads it; without that add-on installed the hash does nothing. Values can be Procs, evaluated with `ExecutionContext`.

```ruby
config.global_search = {
  enabled: true,
  navigation_section: true,
  search_on_type: true
}
```

- **Type:** Hash
- **Default:** `{ enabled: true, navigation_section: true }`

Full guide and per-key reference: [Global search](./search.html#global-search).

</Option>

<Option name="`search_results_count`" headingSize="3">

How many results are displayed per resource in the search dropdown.

```ruby
config.search_results_count = 16
```

- **Type:** Integer
- **Default:** `8`

Full reference: [Search API](./search-api.html#search_results_count).

</Option>

## Resources

<Option name="`model_resource_mapping`" headingSize="3">

The "default" resource for a model, used when multiple resources exist for the same model and none is specified.

```ruby
config.model_resource_mapping = {
  "User": "Avo::Resources::User"
}
```

- **Type:** Hash of model name → resource name
- **Default:** `{}`

Full guide: [Resources](./resources.html).

</Option>

<Option name="`resources`" headingSize="3">

Manually declares the resources Avo loads, skipping the boot-time eager-loading of `app/avo/resources`. Resources not in the list won't show up.

```ruby
config.resources = [
  "Avo::Resources::User",
  "Avo::Resources::Fish"
]
```

- **Type:** Array of Strings
- **Default:** `nil` — resources are auto-discovered

Full guide: [Resources](./resources.html).

</Option>

<Option name="`resource_parent_controller`" headingSize="3">

The controller Avo's generated resource controllers inherit from.

```ruby
config.resource_parent_controller = "MyApp::BaseResourcesController"
```

- **Type:** String
- **Default:** `"Avo::ResourcesController"`

Full guide: [Resources](./resources.html).

</Option>

<Option name="`buttons_on_form_footers`" headingSize="3">

Adds the `Back` and `Save` buttons to the footer of <New /> and <Edit /> forms too.

```ruby
config.buttons_on_form_footers = true
```

- **Type:** Boolean
- **Default:** `false`

Full guide: [Resources](./resources.html).

</Option>

<Option name="`warn_on_unsaved_changes`" headingSize="3">

Asks for confirmation before the user leaves a <New /> or <Edit /> form with unsaved changes. It is on by default; set it to `false` to turn it off.

```ruby
config.warn_on_unsaved_changes = false
```

- **Type:** Boolean
- **Default:** `true`

Full guide and reference: [Resources](./resources.html) / [`config.warn_on_unsaved_changes`](./resources-api.html#config.warn_on_unsaved_changes).

</Option>

## Field discovery

<Option name="`column_names_mapping`" headingSize="3">

Maps column names to the field type `discover_columns` uses for them.

```ruby
config.column_names_mapping = {
  published_at: {field: :date_time},
  body: {field: :markdown}
}
```

- **Type:** Hash
- **Default:** `{}`

Full guide and reference: [Field discovery](./field-discovery.html) / [`column_names_mapping`](./field-discovery-api.html#column_names_mapping).

</Option>

<Option name="`column_types_mapping`" headingSize="3">

Maps database column types to the field type `discover_columns` uses for them.

```ruby
config.column_types_mapping = {
  jsonb: {field: :code}
}
```

- **Type:** Hash
- **Default:** `{}`

Full guide and reference: [Field discovery](./field-discovery.html) / [`column_types_mapping`](./field-discovery-api.html#column_types_mapping).

</Option>

## Fields layout

<Option name="`field_wrapper_layout`" headingSize="3">

The default layout of every field wrapper — label beside the value (`:inline`) or above it (`:stacked`). A field's own `stacked:` option overrides it.

```ruby
config.field_wrapper_layout = :stacked
```

- **Type:** Symbol
- **Default:** `:inline`
- **Values:** `:inline`, `:stacked`

Full guide: [Global stacked layout](./field-options.html#global-stacked-layout).

</Option>

<Option name="`use_stacked_fields`" headingSize="3">

Stacks every field at the CSS level, without needing `stacked: true` on each one.

```ruby
config.use_stacked_fields = true
```

- **Type:** Boolean
- **Default:** `false`

Full guide: [Global stacked layout](./field-options.html#global-stacked-layout).

</Option>

## TailwindCSS

<Option name="`tailwindcss_integration_enabled`" headingSize="3">

Set to `false` to disable Avo's Tailwind integration even when `tailwindcss-ruby` is installed.

```ruby
config.tailwindcss_integration_enabled = false
```

- **Type:** Boolean
- **Default:** `true`

Full guide: [TailwindCSS integration](./tailwindcss-integration.html).

</Option>

<Option name="`tailwindcss_content_sources`" headingSize="3">

The paths Tailwind scans for class names. Each entry is an absolute path or a path relative to `Rails.root`.

```ruby
config.tailwindcss_content_sources = ["app", "lib/components"]
```

- **Type:** Array of Strings or Pathnames
- **Default:** `nil` — Tailwind scans `Rails.root.join("app")`

Full guide: [TailwindCSS integration](./tailwindcss-integration.html).

</Option>

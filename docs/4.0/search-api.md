---
license: mixed
outline: [2, 3]
guide: ./search.html
search_item_path: true
prev:
  text: "Search"
  link: "./search.html"
next: false
---

# Search API

Per-option reference for search. For task-oriented documentation and worked examples, see the [Search guide](./search.html).

Resource-level options live in the `self.search` hash on the resource class; global search options live in `config/initializers/avo.rb`:

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.search = {
    query: -> { query.ransack(name_i_cont: q, m: "or").result(distinct: false) },
    item: -> { {title: record.name} },
    hide_on_global: false,
    display_count: true
  }
end

Avo.configure do |config|
  config.global_search = {enabled: true, navigation_section: true, search_on_type: true}
  config.search_results_count = 8
end
```

## Resource configuration

<Option name="`query`" headingSize="3">

The search query, executed with [`Avo::ExecutionContext`](./execution-context) whenever any search surface runs against this resource. Without it, the resource has no <Index /> search bar and is skipped by the global search.

```ruby
self.search = {
  query: -> { query.ransack(name_i_cont: q, m: "or").result(distinct: false) }
}
```

- **Type:** Proc
- **Default:** `nil` — search disabled for the resource
- **Locals:** `q` (stripped search string), `query` (base scope with [authorization scopes](./authorization.html#limit-which-records-a-user-sees) applied), `params`, [`search_type`](#search_type), plus all `Avo::ExecutionContext` attributes
- **Return:** an `ActiveRecord::Relation`, or an Array of hashes for [custom search providers](#custom-search-providers)

</Option>

<Option name="`item`" headingSize="3">

Configures how each result row renders in the global search palette, the direct-match section, and [searchable association pickers](./associations/searchable-api.html#item). The resource-index search bar is unaffected — it re-renders the regular index views. The proc has access to `record` and `resource` and returns a hash with the following keys:

<!-- @include: ./common/search_item_keys_common.md-->

```ruby
self.search = {
  query: -> { query.ransack(name_i_cont: q, m: "or").result(distinct: false) },
  item: -> do
    {
      title: "[#{record.id}] #{record.name}",
      description: record.truncated_body,
      image_url: main_app.url_for(record.cover_photo),
      image_format: :rounded,
      path: avo.resources_post_path(record, custom: "search")
    }
  end
}
```

- **Type:** Proc returning a Hash
- **Default:** `nil` — rows render the record's title with no description or image

</Option>

<Option name="`hide_on_global`" headingSize="3">

Excludes the resource from the global search — the palette results, the direct-match lookup, and the dedicated results page. The search bar on the resource's own <Index /> view keeps working.

```ruby
self.search = {
  query: -> { query.ransack(id_eq: q, m: "or").result(distinct: false) },
  hide_on_global: true
}
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`display_count`" headingSize="3">

Whether the global search shows result counts in each resource's header. The shown count is the number of rows the palette loaded, so a resource with fewer matches than the [`search_results_count`](#search_results_count) limit shows a single number — "Users (5)" — and costs no extra query. A resource whose results fill the limit shows how many of the total matched — "Users (8 of 21)" — and pays for one `COUNT` query to get that total. Disable it on large datasets or when a [custom search provider](#custom-search-providers) can't count.

```ruby
self.search = {
  query: -> { query.ransack(name_i_cont: q, m: "or").result(distinct: false) },
  display_count: false
}
```

A lambda works too, evaluated with access to all attributes of [`Avo::ExecutionContext`](./execution-context):

```ruby
self.search = {
  display_count: -> { current_user.admin? }
}
```

- **Type:** Boolean or Proc
- **Default:** `true`

</Option>

## `search_type`

A local injected into the [`query`](#query) proc identifying which surface triggered the search, so one proc can serve different queries per surface.

| Value | Surface |
|---|---|
| `:resource` | resource-index search bar |
| `:global` | navbar ⌘K palette and its dedicated results page |
| `:association` | [searchable association picker](./associations/searchable) on edit forms and the attach modal, and the [belongs to filter](./dynamic-filters-api.html#belongs-to) |
| `:kanban` | [kanban board](./kanban-boards) card picker |

:::info
`search_type` is injected by add-ons: the [global search add-on](./search.html#global-search) sets it for the index, global, and association surfaces, the belongs to [dynamic filter](./dynamic-filters.html) sets `:association`, and the kanban board sets `:kanban`. Other callers run the proc without it: Avo's own search without the global search add-on, the [AI assistant](./ai.html), and the [MCP server](./mcp.html). Referencing it there raises an error, so guard with `defined?(search_type)`.
:::

## Global search configuration

<LicenseReq license="addon" addon_link="https://avohq.io/addons/global-search" />

Keys of the `config.global_search` hash in `config/initializers/avo.rb`. Also listed in the [customization API](./customization-api.html#global_search).

<Option name="`enabled`" headingSize="3">

Whether the global search renders at all — the navbar trigger, the <kbd>Cmd</kbd> + <kbd>K</kbd> shortcut, and the dedicated results page.

```ruby
config.global_search = {
  enabled: -> { current_user.is_admin? }
}
```

- **Type:** Boolean or Proc (evaluated with [`Avo::ExecutionContext`](./execution-context))
- **Default:** `true`

</Option>

<Option name="`navigation_section`" headingSize="3">

Whether the palette shows the "Go to" section — links to the <Index /> page of every resource the current user can access, filtered as the user types.

```ruby
config.global_search = {
  navigation_section: false
}
```

- **Type:** Boolean or Proc (evaluated with [`Avo::ExecutionContext`](./execution-context))
- **Default:** `true`

</Option>

<Option name="`search_on_type`" headingSize="3">

Whether typing in the palette triggers the search automatically. When `false`, the dropdown still opens on focus or <kbd>Cmd</kbd> + <kbd>K</kbd>, but the user must press <kbd>Enter</kbd> to run the search and navigate to the dedicated results page.

For a non-empty query, "Show all results for..." is highlighted by default. Arrow keys select a matching resource in the "Go to" section; <kbd>Enter</kbd> then opens that resource instead.

The palette tells users about it. It shows "Press Enter to search" under its opening hint and beside "Show all results for...", translated in every locale Avo ships.

```ruby
config.global_search = {
  search_on_type: false
}
```

- **Type:** Boolean
- **Default:** `true`

:::warning
Unlike `enabled` and `navigation_section`, this key does **not** accept a lambda — any Proc is truthy, so it would behave as `true`.
:::

</Option>

## Limiting results {#limiting-results}

<Option name="`search_results_count`" headingSize="3">

How many results Avo shows per resource on search surfaces. Applied only to queries that return an `ActiveRecord::Relation` **without** a `.limit()` of their own — a `.limit()` in the [`query`](#query) proc always wins. Arrays from [custom search providers](#custom-search-providers) are never auto-capped. The dedicated global search results page ignores the limit and lists every match.

```ruby
config.search_results_count = 16
```

- **Type:** Integer
- **Default:** `8`

</Option>

The delay before a keystroke fires the search request is controlled by [`config.search_debounce`](./customization-api.html#search_debounce).

## Custom search providers

Only [global search](#global-search-configuration), [searchable associations](./associations/searchable) and the [belongs to filter](./dynamic-filters-api.html#belongs-to) accept an Array. The first two render the hashes directly as a result list, and the filter reads `_id` and `_label` from them. The resource index search bar and the [kanban board](./kanban-boards) card picker do not — they build a table from database records, sorting, filtering, scoping, and paginating the result, so they require an `ActiveRecord::Relation`.

| Surface | Array | Relation |
|---|---|---|
| Global search (⌘K palette and its results page) | Yes | Yes |
| [Searchable associations](./associations/searchable) | Yes | Yes |
| [Belongs to filter](./dynamic-filters-api.html#belongs-to) | Yes | Yes |
| Resource index search bar | No | Yes |
| [Kanban board](./kanban-boards) card picker | No | Yes |

:::warning
Returning an Array to the resource index raises `NoMethodError: undefined method 'order' for an instance of Array`. Typing in the index search box hides that error — the request fails and the list silently keeps showing the previous, unfiltered rows.
:::

Branch on [`search_type`](#search_type) so the Array is only returned where it is rendered, and every other surface gets a relation:

```ruby
# app/avo/resources/comment.rb
self.search = {
  query: -> do
    case (search_type if defined?(search_type))
    when :global, :association
      [
        {_id: 1, _label: "Record One", _url: "https://example.com/1"},
        {_id: 2, _label: "Record Two", _url: "https://example.com/2"},
        {_id: 3, _label: "Record Three", _url: "https://example.com/3"}
      ]
    else # the resource index and kanban card picker — these require a relation
      query.ransack(id_eq: params[:q], m: "or").result(distinct: false)
    end
  end
}
```

Branching this way round matters: the relation is the fallback, so a surface that doesn't inject `search_type` still gets a query it can use.

When the [`query`](#query) proc returns an Array, each element must be a hash with this structure:

```ruby
{
  _id: 1,
  _label: "The label",
  _url: "https://example.com/records/1",
  _description: "Some description about the record",
  _avatar: "https://example.com/avatar.jpg",
  _avatar_type: :rounded
}
```

| Key | Description |
|---|---|
| `_id` | The record's identifier |
| `_label` | Row title; the search term is highlighted inside it |
| `_url` | Where clicking the row navigates |
| `_description` | Optional row description |
| `_avatar` | Optional image URL |
| `_avatar_type` | `:square`, `:rounded`, or `:circle` |

:::warning
With array results the result count is not available, and [`search_results_count`](#search_results_count) is not applied — cap the array in the proc with `.first(N)` if needed.
:::

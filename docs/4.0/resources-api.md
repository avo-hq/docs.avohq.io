---
license: community
outline: [2, 3]
guide: ./resources.html
prev:
  text: "Resources"
  link: "./resources.html"
next: false
---

# Resources API

Per-option reference for resource configuration. For task-oriented documentation and worked examples, see the [Resources guide](./resources.html).

Configuration is declared inside the resource class, using class attributes or DSL methods such as `index_slot`:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.title = :name
  self.includes = [:user]

  def fields
    field :id, as: :id
  end
end
```

## Identity

<Option name="`self.title`" headingSize="3">

The attribute or block Avo uses as the record's display name — in link labels, breadcrumbs, association pickers, and the `Show` view header. When not set, Avo tries the `name`, `title`, and `label` attributes in order and falls back to `id`.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.title = :slug # it will now reference @post.slug to show the title
end
```

A block receives access to `resource` and `record`, so the title can be computed without touching the model:

```ruby
class Avo::Resources::Comment < Avo::BaseResource
  self.title = -> {
    ActionView::Base.full_sanitizer.sanitize(record.body).truncate 30
  }
end
```

The Symbol may also point to a plain getter method defined on the model:

```ruby
# app/models/comment.rb
class Comment < ApplicationRecord
  def tiny_name
    ActionView::Base.full_sanitizer.sanitize(body).truncate 30
  end
end
```

- **Type:** Symbol or Proc
- **Default:** the first of `name`, `title`, `label` present on the model, otherwise `id`

</Option>

<Option name="`self.description`" headingSize="3">

A piece of text displayed to users on the `Index`, `Show`, `Edit`, and `New` views, under the resource name.

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.description = "These are the users of the app."
end
```

<Image src="/assets/img/4_0/resources/description.webp" dark-src="/assets/img/4_0/resources/description-dark.webp" width="2352" height="456" alt="Avo message" />

A String is displayed on all views. A block can vary the message per context — it has access to `record`, `resource`, `view`, `current_user`, and `params`:

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.description = -> do
    if view == :index
      "These are the users of the app"
    else
      if current_user.is_admin?
        "You can update all properties for this user: #{record.id}"
      else
        "You can update some properties for this user: #{record.id}"
      end
    end
  end
end
```

- **Type:** String or Proc
- **Default:** `nil`

:::warning
`self.description` is rendered as HTML (`<%==`). Do not use direct user input or any value that users can edit — that can allow stored XSS attacks.
:::

:::info
`self.description` is not displayed when the resource is rendered as an association (for example, in a `has_many` table on another resource's page). To show a description there, use the [`description` option on the association field](./associations/has_many#description).
:::

:::info
You can skip this attribute entirely and supply the text from a locale file instead, under `avo.resource_translations.<resource>.description`. When that key resolves it wins over `self.description`, so an app can keep an English default here and translate over it. See [Localizing resources](./i18n.html#localizing-resources).
:::

</Option>

<Option name="`self.avatar`" headingSize="3">

The photo displayed next to the record on the <Show /> and <Edit /> views and in the breadcrumbs.

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.avatar = {
    source: :profile_photo
  }
end
```

- **Type:** Hash with keys `source` (Symbol or Proc) and `visible_on`
- **Default:** `nil`

More information on the [cover and avatar page](./cover-and-avatar.html).

</Option>

<Option name="`self.cover`" headingSize="3">

The large banner image displayed at the top of the record.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.cover = {
    source: :cover_photo
  }
end
```

- **Type:** Hash with keys `source` (Symbol or Proc), `visible_on`, and `size`
- **Default:** `nil`

More information on the [cover and avatar page](./cover-and-avatar.html).

</Option>

<Option name="`self.icon`" headingSize="3">

The icon displayed next to the resource on the sidebar.

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.icon = "tabler/outline/user"
end
```

- **Type:** String — an [icon path](./icons.html)
- **Default:** Avo's default resource icon

</Option>

<Option name="`self.color`" headingSize="3">

Tints the resource's sidebar icon with a color from Avo's palette. Only the icon stroke is colored — the label and the hover and active backgrounds stay neutral. Use it to make a resource recognizable at a glance, or give related resources the same color to visually group them.

The color follows the resource beyond the sidebar: the [initials chip in the breadcrumbs](./breadcrumbs.html#color) is tinted too, and with [Advanced Search](./search.html) installed, so are the resource group headers in global search results (which also show the resource's `self.icon`).

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.icon = "tabler/outline/user"
  self.color = :purple
end
```

- **Type:** Symbol or String — one of `red`, `orange`, `amber`, `yellow`, `lime`, `green`, `emerald`, `teal`, `cyan`, `sky`, `blue`, `indigo`, `violet`, `purple`, `fuchsia`, `pink`, `rose`
- **Default:** `nil` — the neutral icon color

Colors adapt automatically to the light and dark themes. An unknown color name renders the default neutral icon. A [`color:`](./menu-editor-api.html#color) set on the menu entry overrides this value.

</Option>

<Option name="`self.model_class`" headingSize="3">

The model this resource references. Set it when the model is namespaced, when the class can't be inferred from the resource name, or when the resource is a [secondary resource for a model](./resources.html#use-multiple-resources-for-the-same-model).

```ruby
class Avo::Resources::DelayedJob < Avo::BaseResource
  self.model_class = "Delayed::Job"
end
```

- **Type:** String or Class
- **Default:** `nil` — the model class is inferred from the resource name (namespace included)

</Option>

## Index view

<Option name="`self.default_view_type`" headingSize="3">

The view type the `Index` view renders when the user hasn't picked one — the classic `:table`, or `:grid`/`:map` for more visual data.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.default_view_type = :grid
end
```

<Image src="/assets/img/4_0/resources/grid-view.webp" dark-src="/assets/img/4_0/resources/grid-view-dark.webp" width="2330" height="1290" alt="Avo grid view" />

A Proc can pick the view type per request. Within the block you have access to all attributes of [`Avo::ExecutionContext`](execution-context) along with `resource` and `view`:

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.default_view_type = -> {
    mobile_user = request.user_agent =~ /Mobile/

    mobile_user ? :table : :grid
  }
end
```

- **Type:** Symbol or Proc
- **Default:** `:table`
- **Values:** `:table`, [`:grid`](./grid-view.html), [`:map`](./map-view.html), or a [custom view type](./custom-view-types.html)

</Option>

<Option name="`self.view_types`" headingSize="3">

The view types available on the `Index` view switcher. Icons on the switcher follow the order in which the values are declared. When only one view type is available, the switcher is not rendered.

```ruby
class Avo::Resources::City < Avo::BaseResource
  self.view_types = [:table, :grid]
end
```

A Proc can decide per request. Within the block you have access to all attributes of [`Avo::ExecutionContext`](execution-context) along with `resource` and `record`:

```ruby
class Avo::Resources::City < Avo::BaseResource
  self.view_types = -> { current_user.is_admin? ? [:table, :grid] : :table }
end
```

- **Type:** Symbol, Array of Symbols, or Proc
- **Default:** `nil` — `:table`, plus `:grid`/`:map` when the resource has [`grid_view`](./grid-view.html)/[`map_view`](./map-view.html) configured
- **Values:** `:table`, [`:grid`](./grid-view.html), [`:map`](./map-view.html), or a [custom view type](./custom-view-types.html)
- **Validation:** requesting the `Index` view with a `view_type` outside this list raises an error

</Option>

<Option name="`self.default_sort_column`" headingSize="3">

The column records are sorted by on the `Index` view. The resource doesn't need a field for it. <VersionReq package="avo" version="4.5.11" />

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.default_sort_column = :last_name
end
```

- **Type:** Symbol — any column on the model, whether or not a field renders it
- **Default:** `:created_at`
- **Validation:** if the column doesn't exist on the model, Avo falls back to `created_at`
- **Not the same as the `sort_by` param:** a column a visitor sorts by from the `Index` header must have a [`sortable`](./field-options-api.html#sortable) field, or be `created_at`. This option is the resource's own default and isn't held to that.

:::info
When changing the default sort column, it's recommended to add an index to that column in your database for better query performance.

```ruby
class AddIndexOnUsersLastName < ActiveRecord::Migration[7.1]
  def change
    add_index :users, :last_name
  end
end
```

:::

<RelatedList>
  <RelatedItem href="./guides/best-practices.html#add-an-index-on-the-created-at-column">Add an index on the `created_at` column</RelatedItem>
</RelatedList>

</Option>

<Option name="`self.default_sort_direction`" headingSize="3">

The direction records are sorted in on the `Index` view, applied to the [default sort column](#self.default_sort_column).

```ruby
class Avo::Resources::Task < Avo::BaseResource
  self.default_sort_column = :position
  self.default_sort_direction = :asc
end
```

- **Type:** Symbol
- **Default:** `:desc`
- **Values:** `:asc` or `:desc`

</Option>

<Option name="`self.pagination`" headingSize="3">

Pagination settings for the `Index` view. On large tables the record count can be inefficient — the `:countless` type skips it entirely.

```ruby
# As block:
self.pagination = -> do
  {
    type: :default,
    slots: 9,
  }
end

# Or as hash:
self.pagination = {
  type: :default,
  slots: 9,
}
```

- **Type:** Hash, or Proc returning a Hash
- **Default:** `{ type: :default, slots: 9 }`

| Key     | Values                                                                                                       | Default    | Behavior                                |
| ------- | ------------------------------------------------------------------------------------------------------------ | ---------- | --------------------------------------- |
| `type`  | `:default`, `:countless`                                                                                      | `:default` | `:countless` skips the record count     |
| `slots` | see [Pagy docs — control the page links](https://ddnexus.github.io/pagy/toolbox/helpers/series_nav/#options) | `9`        | Number of page links rendered           |

#### Examples

##### Default

```ruby
self.pagination = -> do
  {
    type: :default,
    slots: 9,
  }
end
```

<Image src="/assets/img/4_0/resources/pagination/default.webp" dark-src="/assets/img/4_0/resources/pagination/default-dark.webp" width="2250" height="60" alt="Default pagination" />

##### Countless

```ruby
self.pagination = -> do
  {
    type: :countless
  }
end
```

<Image src="/assets/img/4_0/resources/pagination/countless.webp" dark-src="/assets/img/4_0/resources/pagination/countless-dark.webp" width="2250" height="60" alt="Countless pagination" />

##### Countless and "pageless"

```ruby
self.pagination = -> do
  {
    type: :countless,
    slots: 0
  }
end
```

<Image src="/assets/img/4_0/resources/pagination/countless_empty_size.webp" dark-src="/assets/img/4_0/resources/pagination/countless_empty_size-dark.webp" width="2250" height="60" alt="Countless pagination size empty" />

</Option>

<Option name="`self.index_query`" headingSize="3">

The base query for the `Index` view. Useful for dropping a model's `default_scope` when rendering the index:

```ruby
class Project < ApplicationRecord
  default_scope { order(name: :asc) }
end
```

```ruby
class Avo::Resources::Project < Avo::BaseResource
  self.index_query = -> { query.unscoped }
end
```

- **Type:** Proc — receives `query` and returns the modified query

</Option>

<Option name="`self.find_record_method`" headingSize="3">

How Avo fetches one record for the `Show` and `Edit` views and any other context where a record is loaded from the database. Used with custom `to_param` methods, slugs, and similar non-standard identifiers.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.find_record_method = -> {
    id.to_i == 0 ? query.find_by!(slug: id) : query.find(id)
  }
end
```

The block is evaluated with `query`, `id`, `params`, and `model_class` available. In batch contexts (bulk actions, for example) `id` is an Array — return a collection with `query.where(...)` in that case. Avo asks the block once per id for any id that collection leaves out, so a block that takes one id at a time still works. When Avo finds several records at once (bulk actions, `find_records`), it keeps only the records `query` also holds, so a block that ignores `query` can't reach past the user's [policy scope](./authorization.html#limit-which-records-a-user-sees) there. A single lookup (`Show`, `Edit`, a `belongs_to`) uses the block's answer as-is, so keep reading through `query`.

To find several records in your own code, call the resource's `find_records`. It goes through the same block and returns one entry per id, in order, with `nil` for an id that matches no record. `query:` defaults to the current user's policy scope.

```ruby
Avo::Resources::Post.find_records(["hello-world", "missing"], query: Post.published)
# => [#<Post slug: "hello-world">, nil]
```

- **Type:** Proc — receives `query`, `id`, `params`, and `model_class`; returns the record (or collection when `id` is an Array)
- **Default:** `query.find(id)`. Models using [FriendlyId](https://github.com/norman/friendly_id) (without a scope) are detected automatically and found by slug.

</Option>

<Option name="`self.record_selector`" headingSize="3">

Whether the selection checkbox is rendered on each row of the `Index` view. Disable it for resources that will never be selected to reclaim the horizontal space.

```ruby
class Avo::Resources::Comment < Avo::BaseResource
  self.record_selector = false
end
```

<Image src="/assets/img/4_0/resources/record_selector.webp" dark-src="/assets/img/4_0/resources/record_selector-dark.webp" width="2330" height="1090" alt="Hide the record selector." />

- **Type:** Boolean
- **Default:** `true`

</Option>

<Option name="`self.keep_filters_panel_open`" headingSize="3">

<DemoVideo demo-video="https://youtu.be/M2RsNPPFOio?t=374" />

Whether the filters panel stays open after the user changes a filter value.

```ruby
class Avo::Resources::Course < Avo::BaseResource
  self.keep_filters_panel_open = true

  def filters
    filter Avo::Filters::CourseCountryFilter
    filter Avo::Filters::CourseCityFilter
  end
end
```

<Image src="/assets/img/4_0/filters/keep-filters-panel-open.webm" dark-src="/assets/img/4_0/filters/keep-filters-panel-open-dark.webm" width="900" height="408" alt="Avo filters" />

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`self.link_to_child_resource`" headingSize="3">

For Single Table Inheritance (STI) models. When declared on the parent resource, clicking a record on the `Index` view redirects to the child resource's record instead of the parent's.

For example, with `Sibling` and `Spouse` models inheriting from `Person`, a user clicking a person on the `Person` index is redirected to the `Sibling` or `Spouse` record.

```ruby
class Avo::Resources::Person < Avo::BaseResource
  self.link_to_child_resource = true
end
```

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`self.index_view_loading`" headingSize="3">

Controls when the `Index` view queries and renders its records. With `:lazy`, Avo renders the header and controls immediately, then defers the records query to a Turbo Frame request, showing the loading component while the table, grid, or other view type loads.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.index_view_loading = :lazy
end
```

| Value | Behavior |
| --- | --- |
| `:eager` | The records are queried and rendered with the initial page load. |
| `:lazy` | The shell renders first; the records are fetched in a deferred Turbo Frame. Search, filters, sorting, pagination, and view switches then update inside that frame while the browser URL stays in sync. |

- **Type:** Symbol
- **Default:** `:eager`
- **Values:** `:eager`, `:lazy`
- **Scope:** applies only to a resource's own `Index` view rendered by the default `Avo::Views::ResourceIndexComponent`. Association indexes, and resources with a custom index component, keep eager loading regardless of this setting.

</Option>

<Option name="`self.index_refresh_every`" headingSize="3">

<VersionReq package="avo" version="4.5.6" />

How often the records on the `Index` view reload, without reloading the page. Only the list (the table or grid and its pagination) is replaced, so the search, filters, scope, sorting, page, and a wide table's sideways scroll stay as the user left them. Association panels that list the resource reload the same way. Other view types, such as the map, don't reload, because a reload would lose what the user did with them, like the map's zoom.

```ruby
class Avo::Resources::Order < Avo::BaseResource
  self.index_refresh_every = 30.seconds
end
```

The block form runs each time the list renders. It has access to `parent_record` and `parent_resource`, which are `nil` on the resource's own `Index`, so a resource can refresh in some places only:

```ruby
class Avo::Resources::Order < Avo::BaseResource
  self.index_refresh_every = -> { 30.seconds if parent_record.nil? }
end
```

A reload is skipped, and tried again after the next interval, while the browser tab is in the background or the list sits in an inactive tab of the page, while records are selected (so the selection isn't lost) or a menu in the list is open, while a row is picked with the arrow keys or being dragged, and while text in the list is selected. A reload that comes back after the user started one of these is dropped.

A custom control in a row can hold reloads the same way. Set `aria-busy="true"` on it while it works, and remove the attribute when it's done.

Each reload is a request, so it keeps the user's session active while the list is on screen. With Devise's `timeoutable`, a visible `Index` that refreshes never times out.

- **Type:** Integer (seconds), `ActiveSupport::Duration`, or Proc returning one of them
- **Default:** `nil`, which doesn't refresh. `false` and `0` don't refresh either.

</Option>

<Option name="`self.inline_edit`" headingSize="3">

<VersionReq package="avo" version="4.5.28" />

Whether people can change a record's values right in the <Index /> table and on the <Show /> page. See [Edit values inline](./resources.html#edit-values-inline).

```ruby
class Avo::Resources::Order < Avo::BaseResource
  self.inline_edit = true
end
```

- **Type:** Boolean
- **Default:** the value of [`config.inline_edit`](./customization-api.html#inline_edit), which is `false`

Each row, and each <Show /> page, builds the resource's <Edit /> fields to find the ones the user can change, so the page takes longer to render.

</Option>

## Forms and saving

<Option name="`self.confirm_on_save`" headingSize="3">

Whether Avo asks for confirmation before saving a record. Adds friction to the saving process, helping avoid human error.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.confirm_on_save = true
end
```

<Image src="/assets/img/4_0/customization/confirm-on-save.webp" dark-src="/assets/img/4_0/customization/confirm-on-save-dark.webp" width="2880" height="1800" alt="Confirm on save" />

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`self.after_create_path`" headingSize="3">

Where the user is redirected after creating a record.

```ruby
class Avo::Resources::Comment < Avo::BaseResource
  self.after_create_path = :index
end
```

- **Type:** Symbol
- **Default:** `:show`
- **Values:** `:show`, `:edit`, or `:index`

For more granular control over the redirect or response, use the [`after_create_path` controller method](./controllers-api.html#after_create_path).

</Option>

<Option name="`self.after_update_path`" headingSize="3">

Where the user is redirected after updating a record.

```ruby
class Avo::Resources::Comment < Avo::BaseResource
  self.after_update_path = :edit
end
```

- **Type:** Symbol
- **Default:** `:show`
- **Values:** `:show`, `:edit`, or `:index`

For more granular control over the redirect or response, use the [`after_update_path`](./controllers-api.html#after_update_path) and [`after_destroy_path`](./controllers-api.html#after_destroy_path) controller methods.

</Option>

<Option name="`self.devise_password_optional`" headingSize="3">

If you use `devise` and update your user models (usually `User`) without passing a password, you will get a validation error. `devise_password_optional` stops that error by [stripping out](https://stackoverflow.com/questions/5113248/devise-update-user-without-password/11676957#11676957) the `password` key from `params`.

```ruby
class Avo::Resources::User < Avo::BaseResource
  self.devise_password_optional = true
end
```

- **Type:** Boolean
- **Default:** `false`

<RelatedList>
  <RelatedItem href="./fields/password.html">Password field</RelatedItem>
</RelatedList>

</Option>

<Option name="`save_record`" headingSize="3">

<VersionReq package="avo" version="4.3.0" />

The method that persists a record on create and update. Avo calls it from the controller's [`save_record_action`](./controllers-api.html#save_record_action), so one definition covers the admin panel, the [API](./api.html), any controller of your own and [every other surface](./resources.html#change-how-records-are-saved-or-destroyed) that saves the record.

```ruby
class Avo::Resources::Course < Avo::BaseResource
  def save_record(record)
    record.save!
    SyncCourseJob.perform_later(record)

    true
  end
end
```

- **Type:** Instance method taking the record
- **Default:** `record.save!`
- **Returns:** something truthy on success. Raise to fail: the exception is caught, logged and added to the record's errors, which triggers the controller's fail action and message.

A record that is not an Active Record model has no `save!`, so a resource not backed by one defines this method to be writable at all: see [array resources](./array-resource.html#create-edit-and-delete) and [HTTP resources](./http-resource.html#customize-create-update-and-destroy).

</Option>

<Option name="`destroy_record`" headingSize="3">

<VersionReq package="avo" version="4.3.0" />

The method that removes a record on destroy. Avo calls it from the controller's [`destroy_record_action`](./controllers-api.html#destroy_record_action), so one definition covers [every surface](./resources.html#change-how-records-are-saved-or-destroyed) that deletes the record, MCP and the AI assistant included.

```ruby
class Avo::Resources::Course < Avo::BaseResource
  def destroy_record(record)
    record.archive!
  end
end
```

- **Type:** Instance method taking the record
- **Default:** `record.destroy!`
- **Returns:** something truthy on success. Raise to fail, the same way `save_record` does.

</Option>

<Option name="`new_record`" headingSize="3">

<VersionReq package="avo" version="4.3.0" />

The blank record a `New` form is filled into, and the one MCP's `create_record` and the AI assistant's creates and imports start from. Override it on a resource whose records need more than `model_class.new`, such as a constructor argument or a record that is not an Active Record model.

```ruby
class Avo::Resources::Invoice < Avo::BaseResource
  def new_record
    model_class.new(currency: Current.account.currency)
  end
end
```

- **Type:** Instance method taking no arguments
- **Default:** `model_class.new`

:::info
[Array resources](./array-resource.html#create-edit-and-delete) already override this to load their record class before the form is filled, so they need nothing here.
:::

</Option>

<Option name="`config.buttons_on_form_footers`" headingSize="3">

Whether the `Back` and `Save` buttons are also rendered in the footer of `New` and `Edit` forms — useful when forms grow tall. Unlike the other options on this page, this one is set in the initializer and applies to all resources.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.buttons_on_form_footers = true
end
```

<Image src="/assets/img/4_0/resources/buttons_on_footer.webp" dark-src="/assets/img/4_0/resources/buttons_on_footer-dark.webp" width="2310" height="1000" alt="Buttons on footer" />

- **Type:** Boolean
- **Default:** `false`

</Option>

<Option name="`config.warn_on_unsaved_changes`" headingSize="3">

Whether Avo asks for confirmation before the user leaves a `New` or `Edit` form with unsaved changes. Like `config.buttons_on_form_footers`, this one is set in the initializer and applies to all resources.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.warn_on_unsaved_changes = false
end
```

- **Type:** Boolean
- **Default:** `true`
- **i18n key:** `avo.unsaved_changes_warning` ("You have unsaved changes. Are you sure you want to leave this page?")

#### What counts as a change

The form's current values are compared with the values it had before the user's first interaction with it.

- Typing something and deleting it again is not a change. Neither is only clicking into a field.
- Rich editors (Trix, Tiptap, markdown, code, tags, key value) are covered, because they keep a form input in sync.
- Custom fields are covered as long as they write their value to a form input. A field that keeps its value only in JavaScript state until submit is invisible to the check.
- Saving never asks. When the save fails validation, the form that re-renders with the errors counts as changed from the start.

#### How the user is asked

| Leaving through              | The user sees                             |
| ---------------------------- | ----------------------------------------- |
| A link or button inside Avo  | Avo's confirmation dialog                 |
| Browser back and forward     | Avo's confirmation dialog                 |
| Reloading or closing the tab | The browser's native "leave site?" prompt |

The back and forward guard uses the [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API). Browsers without it skip that guard and keep the other two. Browsers let a page cancel back or forward only once per user interaction, so pressing back twice in a row without touching the page always leaves.

#### Not covered

- Forms shown in a modal, such as the `belongs_to` "create new" modal.
- The search and scope inputs of associations shown on the `Edit` page. They are not values of the record, so typing in them is not a change.
- A value that changes before the user clicks or types in the form, such as one filled in by a browser extension.

:::warning System specs
A system spec that changes a form and then navigates away without saving meets the confirmation dialog. Accept it with `accept_custom_alert` from the [testing helpers](./testing.html#testing-helpers), or turn the option off in the test environment only.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  # Off in the test environment, on everywhere else.
  config.warn_on_unsaved_changes = !Rails.env.test?
end
```
:::

</Option>

## Navigation

<Option name="`self.visible_on_sidebar`" headingSize="3">

Whether the resource appears in the auto-generated sidebar menu.

```ruby
class Avo::Resources::TeamMembership < Avo::BaseResource
  self.visible_on_sidebar = false
end
```

- **Type:** Boolean
- **Default:** `true`

:::warning
This option is used in the **auto-generated menu**, not in the [menu editor](./menu-editor).

You'll have to use your own logic in the [`visible`](./menu-editor#item-visibility) block for that.
:::

</Option>

<Option name="`self.hotkey`" headingSize="3">

A keyboard shortcut that jumps to the resource's `Index` view from anywhere in the admin panel. The binding is used automatically when the resource appears in the sidebar via the auto-generated menu or the [menu editor](./menu-editor).

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.hotkey = "g p"
end
```

- **Type:** String — [@github/hotkey](https://github.com/github/hotkey) syntax; space-separate keys for sequences (`"g p"` = press <kbd>g</kbd> then <kbd>p</kbd>)
- **Default:** `nil`

<RelatedList>
  <RelatedItem href="./keyboard-shortcuts.html">Keyboard shortcuts — full reference for built-in shortcuts and patterns</RelatedItem>
</RelatedList>

</Option>

<Option name="`self.external_link`" headingSize="3">

A link to the record's public page outside the Avo interface. When configured, Avo displays an external link button on the record — clicking it takes the user to the returned URL.

The block should return a String URL. It has access to all attributes of [`Avo::ExecutionContext`](execution-context) along with `record`, so you can use your application's path helpers (e.g. `main_app.post_path`) or any external URL generator.

<VersionReq package="avo" version="4.5.12" /> The button shows only when the URL is a path or an `http`, `https`, `mailto` or `tel` URL. Any other scheme, such as a `javascript:` value stored in a record's column, hides it.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.external_link = -> {
    main_app.post_path(record)
  }
end
```

<Image src="/assets/img/4_0/resources/external-link.webp" dark-src="/assets/img/4_0/resources/external-link-dark.webp" width="2264" height="264" alt="External link demonstration" />

- **Type:** Proc returning a String
- **Default:** `nil`

</Option>

## Performance

<Option name="`self.includes`" headingSize="3">

Associations to eager load on the `Index` view — the cure for those nasty `n+1` performance issues.

```ruby
class Avo::Resources::Post < Avo::BaseResource
  self.includes = [:user, :tags]

  # or a very nested scenario
  self.includes = [files_attachments: :blob, users: [:comments, :teams, post: [comments: :user]]]
end
```

We know, the array notation looks weird, but it works.

It also applies to the tables `has_many` and `has_and_belongs_to_many` fields render on another resource's page, since those tables are this resource's `Index` view.

A `tags` field's association is preloaded on the `Index` table without this option <VersionReq package="avo" version="4.5.27" />, for the records on the page. See [What Avo eager loads on its own](./resources.html#what-avo-eager-loads-on-its-own).

- **Type:** Array — anything ActiveRecord's `includes` accepts
- **Default:** `[]`

</Option>

<Option name="`self.single_includes`" headingSize="3">

Works the same as [`self.includes`](#self.includes), but eager loads the associations on the <Show /> and <Edit /> views only, when Avo loads the record those views display.

```ruby
class Avo::Resources::Order < Avo::BaseResource
  self.single_includes = [line_items: :product]

  def fields
    field :total_price, as: :number, only_on: :show do
      record.line_items.sum { |line_item| line_item.product.price }
    end
  end
end
```

`has_many` and `has_and_belongs_to_many` fields load their tables in a separate request, so their associations don't belong here. Those tables use the associated resource's [`self.includes`](#self.includes). The exception is a field with [`nested`](./associations/has_many-api.html#nested) on <Edit />, which renders the associated records inside the parent's form, so `single_includes` applies there. See [Avoid n+1 queries](./resources.html#avoid-n-1-queries).

- **Type:** Array
- **Default:** `[]`

</Option>

<Option name="`self.attachments`" headingSize="3">

Attachments to eager load on the `Index` view, similar to how [`self.includes`](#self.includes) works for associations.

The attachments a visible `file` or `files` field shows are preloaded on the `Index` table without this option <VersionReq package="avo" version="4.5.28" />, for the records on the page. Use it for the other view types, and for attachments something else reads — `self.avatar`, a computed field, a custom component. See [What Avo eager loads on its own](./resources.html#what-avo-eager-loads-on-its-own).

:::code-group

```ruby{2-4} [app/models/post.rb]
class Post < ApplicationRecord
  has_one_attached :cover_photo
  has_one_attached :audio
  has_many_attached :attachments
end
```

```ruby{2} [app/avo/resources/post.rb]
class Avo::Resources::Post < Avo::BaseResource
  self.attachments = [:cover_photo, :audio, :attachments]
end
```

:::

- **Type:** Array of Symbols — attachment names
- **Default:** `[]`

</Option>

<Option name="`self.single_attachments`" headingSize="3">

Works the same as [`self.attachments`](#self.attachments), but eager loads the attachments on the <Show /> and <Edit /> views only.

- **Type:** Array of Symbols
- **Default:** `[]`

</Option>

<Option name="`cache_hash`" headingSize="3">

The part of a row's cache key that comes from the record. The default implementation looks like this:

```ruby
def cache_hash(parent_record)
  result = [record, file_hash]

  if parent_record.present?
    result << parent_record
  end

  result
end
```

`file_hash` is an md5 of the resource file, the policy file and `Avo.cache_version` (a digest of the installed Avo version and every registered plugin's version), so the cache gets busted when the rules change and when you upgrade Avo or a plugin. The `parent_record` is added when the resource is displayed as an association, so there's a separate cache record for each association.

Override the method in your resource file when a row displays data the record itself doesn't carry, such as an association:

```ruby
class Avo::Resources::User < Avo::BaseResource
  def cache_hash(parent_record)
    result = [record, file_hash, record.post]

    if parent_record.present?
      result << parent_record
    end

    result
  end
end
```

Anything that varies by who is looking, rather than by the record, belongs in [`cache_context`](#cache_context) instead. The two are composed into the actual key, so overriding `cache_hash` can't drop the viewer out of it.

:::info
Only the <Grid /> view caches per row today. Table rows are rendered on every request; caching them under the same key is a follow-up.
:::

<RelatedList>
  <RelatedItem href="./performance.html">Caching</RelatedItem>
</RelatedList>

</Option>

<Option name="`cache_context`" headingSize="3">

The part of a row's cache key that comes from the request. By default it resolves `config.index_cache_context`, which is:

```ruby
# config/initializers/avo.rb
config.index_cache_context = -> { [current_user, I18n.locale, Avo::Current.tenant_id] }
```

That puts the current user record, the locale and the tenant in every row's key, so a `visible:` lambda, a computed field or a grid card that reads `current_user` is cached per user and can never serve one user's row to another. The user *record* is in the key, not its id: a role edit touches `updated_at`, which busts that user's rows on the spot.

Both the global option and the per-resource method run through `Avo::ExecutionContext`, so `current_user`, `params`, `request` and `context` are available. It is resolved once per request and reused for every row, so it must not read `record`.

Narrow it when many users see exactly the same rows and you'd rather they share the cache. Only do this when nothing a row renders reads the user:

```ruby
# config/initializers/avo.rb
config.index_cache_context = -> { [current_user.role, I18n.locale] }
```

Or widen it on one resource whose lambdas read some other per-request dimension:

```ruby
class Avo::Resources::Order < Avo::BaseResource
  def cache_context
    [*super, Avo::Current.context[:currency]]
  end
end
```

The final key is `index_cache_key(parent_record)`, which is `[*cache_hash(parent_record), *cache_context]`.

:::warning
A key can only vary by what it contains. A `visible:` or computed field that reads `params` (say, a query-string flag) is served from whichever request cached the row first, whatever the key. Put the value in `cache_context` if it is a small, bounded set, or turn `cache_resources_on_index_view` off for that app.
:::

<RelatedList>
  <RelatedItem href="./performance.html">Caching</RelatedItem>
</RelatedList>

</Option>

## Customization

<Option name="`index_slot`" headingSize="3">

Adds a block at a named position on the resource's index, including association index panels. Slots are additive unless `replace: true` is supplied for a named region. They do not change authorization or render per row. For other views, see [`show_slot`](#show_slot), [`edit_slot`](#edit_slot), [`new_slot`](#new_slot), and [`form_slot`](#form_slot). For examples and caveats, see the [Slots guide](./slots.html).

```ruby
class Avo::Resources::Project < Avo::BaseResource
  index_slot :after_header do
    render partial: "avo/projects/summary", locals: {resource: resource}
  end
end
```

| Position | Placement |
| --- | --- |
| `:before_cards` | Before the cards area in the page shell. |
| `:after_cards` | After the cards area in the page shell. |
| `:before_header` | Before the header containing the title, description, and controls. |
| `:after_header` | After the entire header. |
| `:before_title` | Inline immediately before the title, inside the header. |
| `:after_title` | Inline immediately after the title, inside the header. |
| `:before_controls` | Before the header controls, inside the header. |
| `:after_controls` | After the header controls, inside the header. |
| `:before_toolbar` | Before the toolbar location, even when the toolbar is absent. |
| `:after_toolbar` | After the toolbar location, even when the toolbar is absent. |
| `:before_collection` | Outside and before the complete table or grid and its paginator, or the empty state. |
| `:after_collection` | Outside and after the complete table or grid and its paginator, or the empty state. |
| `:before_records` | Immediately before the records, inside the card for tables; also before the empty state. |
| `:after_records` | Immediately after the records, inside the card for tables and before pagination; also after the empty state. |
| `:before_pagination` | Immediately before the table or grid paginator; absent for empty results. |
| `:after_pagination` | Immediately after the table or grid paginator; absent for empty results. |

- **Type:** DSL method taking a position `Symbol`, optional `replace: true`, and a block.
- **Default:** No registered blocks; the built-in index is unchanged.
- **Values:** The sixteen additive positions above, or the replacement regions below when `replace: true`.
- **Validation:** An unknown position, missing block, or duplicate replacement on the same resource raises `ArgumentError` at declaration time. Region names require `replace: true`; before/after positions reject it.
- **Order:** Additive declarations accumulate in registration order, including inherited registrations. Replacements have one owner per region, with explicit child overrides. Neither form mutates parent or sibling resources.
- **Inheritance:** Shared declarations belong in the application's base resource, before child declarations. Addition and replacement registrations use separate per-view copy-on-write sets. Late parent registrations may not reach children that have customized the corresponding set for that view. There is no public removal or priority API. Repeating an additive declaration appends again.
- **Output:** A rendered partial or component, tag-helper HTML, escaped plain text, or `nil` (no output). No wrapper or spacing is added. Partial locals are not supplied automatically.
- **Execution:** The block's return value is used, not an implicit concatenation of every expression. Exceptions propagate normally; blocks are application code, not sandboxed code. There is no once-per-request guarantee across multiple rendered panels.
- **Context:** Blocks run in `Avo::ExecutionContext`, with standard helpers, `render`, `current_user`, `params`, `request`, and `context`, plus the following index values:

| Value | Meaning |
| --- | --- |
| `resource` | The current index resource instance, not an individual row. |
| `resources` | The current page of hydrated Avo resources, not raw model records. Each entry exposes its model through `.record`. |
| `query` | The authorized index query, retaining the current index constraints; not necessarily an ActiveRecord relation. |
| `pagy` | The index pagination object. |
| `parent_record` | The parent record when rendered in an association index panel; otherwise `nil`. |
| `parent_resource` | The parent resource when rendered in an association index panel; otherwise `nil`. |
| `view_type` | The current index view type. |
| `record` | `resource.record`; Index has no individual current row. |
| `view` | The normalized `Avo::ViewInquirer` for Index. |
| `form` | `nil` on Index. |
| `default_content` | Replacement blocks only: a callable returning the built-in region's rendered HTML. |

**Replacement regions:**

| Region | Default content |
| --- | --- |
| `:cards` | Resource dashboard cards, not individual grid cards. |
| `:header` | The header with title, description, and controls, including nested title hooks. |
| `:title` | The title text inside its existing text-value wrapper; surrounding badges and controls are not replaced. |
| `:controls` | The header controls from `self.index_controls` or Avo's defaults, such as Create and Actions. |
| `:toolbar` | Scopes, search, filters, view toggles, and dynamic filters at the toolbar location. |
| `:collection` | The complete table card or grid and its paginator, or the empty-state branch; surrounding Turbo targets remain. |
| `:records` | The table records area or grid records, excluding pagination; the empty state for empty results. |
| `:pagination` | The paginator inside its existing footer; absent for empty results. |

```ruby
index_slot :title, replace: true do
  tag.span(default_content.call, class: "custom-title")
end
```

`default_content.call` renders lazily and memoizes only for the current region render. The block's return value controls output: return the default to preserve it, include it in custom markup to wrap it, return different content to replace it, or return `nil` to hide the region. Calling the default does not insert it automatically. Do not insert the same default more than once, because this duplicates HTML IDs and controls.

The callable is available only in replacement context, is not passed as a positional block argument, and is not automatically a partial local. Its memoization is not a fragment cache or a cache across requests. Returning `nil` also suppresses rendering of the default when the callable was never invoked.

Only one replacement may be declared on a resource per region. Children may override inherited replacements without mutating parents or siblings. Their default is always Avo's built-in content, not the parent's replacement. Surrounding before/after hooks remain, but nested hooks render only when the replacement calls its default. Replacing a whole header or collection without its default therefore removes its nested hooks and controls. Avo keeps outer Turbo targets and loading boundaries; replacements own the behavior of controls whose markup they replace. Authorization and data loading still run. See [Wrap or replace default content](./slots.html#wrap-or-replace-default-content).

:::warning Lazy loading
Cards and header slots, including title slots, belong to the page shell. On an initial lazy render, `resources`, `query`, and `pagy` are not loaded there. Toolbar, collection, records, and pagination slots render in the deferred content and support data-dependent work. See [`self.index_view_loading`](#self.index_view_loading).
:::

**Refresh boundaries:** Live search replaces only `ResourceListingComponent`, not the toolbar. Toolbar slots defer with the lazy body but do not refresh on live search. In the built-in table and grid, collection, records, and pagination slots refresh with live search; the listing's empty branch renders collection and record slots too. Summaries that must track the search and page belong in collection, records, or pagination slots, not toolbar slots. Cards and header slots remain in the page shell.

Collection, records, and pagination slots are supported by the built-in table and grid and the updated [Notifications add-on](./notifications.html#customize-the-notification-index). The updated [Calendar add-on](./calendar-view.html#customize-the-calendar-index) supports collection and records slots, not pagination. These positions stay inside each view type's list Turbo Frame; date navigation and live-search visits re-render the slots in that frame. Calendar's `resources`, `query`, and `pagy` retain the index context, not its separate visible-date-range query.

Other view types must opt in by calling `render_index_slot :before_records` (and the other supported positions) from a component inheriting from `Avo::ViewTypes::BaseViewTypeComponent`. Existing custom index components must adopt slots themselves; resource declarations alone do not update their templates. Shell hooks must not be duplicated inside the view type. See [Keep slots when customizing the index](./slots.html#keep-slots-when-customizing-the-index).

**Other surfaces:** Map only exposes listing hooks through its optional embedded table; these do not wrap the map. Kanban boards are not resource index views. Bell updates and single-notification broadcasts do not render notification index slots. With an empty index page, core renders collection and records hooks around the shared empty state without instantiating the view-type component; pagination hooks are absent. The guide's [support matrix](./slots.html#keep-slots-when-customizing-the-index) summarizes coverage.

**Performance:** Registrations are stored in memory. Missing positions return without rendering or partial lookup. Dispatch does not spawn processes or discover slots through filesystem scans. Registered blocks execute on each relevant render, using normal Rails template lookup and caching for partials. Output is not automatically cached, and queries or other IO inside a block remain the application's responsibility. A replacement avoids the default's rendering work only when it does not invoke `default_content`; it does not avoid controller authorization, querying, pagination, or hydration.

</Option>

<Option name="`show_slot`" headingSize="3">

Adds or replaces content on Show. Equivalent to `view_slot :show, position, replace: false` with the same block.

```ruby
show_slot :after_title do
  tag.span(record.status)
end
```

- **Type:** DSL method taking a position `Symbol`, optional `replace: Boolean`, and a block.
- **Default:** `replace: false`; no registrations; built-in Show is unchanged.
- **Values:** `before_REGION` / `after_REGION` additions for each region below; bare region names require `replace: true`.
- **Validation:** Unknown positions, missing blocks, bare regions without replacement, before/after positions with replacement, and duplicate same-view, same-region replacements declared by the same resource class raise `ArgumentError`.
- **Inheritance:** Per-view copy-on-write. Additions accumulate; children can override inherited replacements without mutating parents or siblings.
- **Context:** `Avo::ExecutionContext` with helpers and request context as for Index. `resource` is the current resource, `record` is `resource.record`, `view` is a normalized `Avo::ViewInquirer` for Show, and `form` is `nil`. Index collection values are not a single-record query API.
- **Output:** Rendered HTML, escaped plain text, or `nil`; the block's return value is used. No wrapper, spacing, or implicit partial locals are added.

| Region | Placement / default content |
| --- | --- |
| `:cards` | Resource dashboard cards, outside the body. |
| `:body` | All resource items, including the primary header on full pages, fields, panels, tabs, tools, and associations. |
| `:header` | The primary header, including title and controls. |
| `:title` | Title content; before/after additions are inline. |
| `:controls` | Built-in record controls. |

Each region has symmetric before/after additions. Surrounding additions remain when a region is replaced. Replacing the body without its default removes nested header, title, and controls hooks; replacing the header without its default removes its nested title and controls hooks.

Replacement blocks receive `default_content`, a lazy callable memoized once per region render. It always renders Avo's built-in content, not an inherited replacement. It does not insert itself automatically or cache across requests. Returning `nil` hides the region. No replacement chaining occurs. See [Wrap or replace default content](./slots.html#wrap-or-replace-default-content).

</Option>

<Option name="`edit_slot`" headingSize="3">

Adds or replaces content on Edit, including rerenders after update validation failures. Equivalent to `view_slot :edit, position, replace: false` with the same block.

```ruby
edit_slot :after_controls do
  tag.span("Review your changes before saving.")
end
```

- **Type:** DSL method taking a position `Symbol`, optional `replace: Boolean`, and a block.
- **Default:** `replace: false`; no registrations; built-in Edit is unchanged.
- **Values:** All Show regions (`cards`, `header`, `title`, `controls`, `body`), plus `form`. Every region supports symmetric before/after additions or replacement of the bare region with `replace: true`.
- **Validation / output / inheritance:** Same contract as [`show_slot`](#show_slot), scoped to Edit.
- **Context:** `record` is `resource.record`; `view` is normalized to Edit, including update validation rerenders. Inside the form region and nested body, header, title, and controls, `form` is the current Rails form builder. It is `nil` outside the form.
- **Order:** Shared [`form_slot`](#form_slot) additions precede Edit additions at every position; declaration order is preserved within each group.
- **Replacement precedence:** An Edit replacement wins over a shared form replacement, even if the Edit replacement is inherited and the shared form replacement belongs to a child. Its `default_content` is always Avo's built-in content, never the shared or inherited replacement.

The `form` region contains the original form's contents after protected hidden referrer parameters. Replacing it retains the outer form tag, CSRF protection, HTTP method handling, and Stimulus wiring. `before_form` and `after_form` are outside the form, with no builder; cards are also outside the form. In belongs-to creation modals they render inside the dialog, around the form region, and so inside the form with the current builder. The full-page body includes the primary header and all resource items. Replacing that body without its default suppresses its nested header, title, and controls hooks.

Controls hooks also render at the optional footer when [`config.buttons_on_form_footers`](#config.buttons_on_form_footers) is enabled. Fixed IDs in those hooks can therefore be duplicated. See [Share additions across Edit and New](./slots.html#share-additions-across-edit-and-new).

</Option>

<Option name="`new_slot`" headingSize="3">

Adds or replaces content on New, including rerenders after create validation failures and belongs-to creation modals. Equivalent to `view_slot :new, position, replace: false` with the same block.

```ruby
new_slot :before_body do
  tag.p("Choose an owner before saving.")
end
```

- **Type:** DSL method taking a position `Symbol`, optional `replace: Boolean`, and a block.
- **Default:** `replace: false`; no registrations; built-in New is unchanged.
- **Values:** `cards`, `header`, `title`, `controls`, `body`, `form`, each supporting symmetric before/after additions or bare-region replacement with `replace: true`.
- **Validation / output / inheritance:** Same contract as [`show_slot`](#show_slot), scoped to New.
- **Context:** Same builder and form boundaries as [`edit_slot`](#edit_slot). `record` is `resource.record`, including the unsaved New record; `view` is normalized to New, including create validation rerenders.
- **Order:** Shared form additions precede New additions, preserving registration order within each group.
- **Replacement precedence:** A New replacement wins over the shared form fallback, including an inherited New replacement versus a child form replacement. Defaults never chain through other replacements.

In belongs-to creation modals, title, body, controls, and form hooks are available. Main header hooks are deliberately unavailable to preserve native modal chrome, close behavior, and ARIA structure. Title hooks are inline in the modal heading; controls hooks are in the footer. The modal body default excludes the header; title and controls are outside that body. Builder availability follows the actual form boundary, not the slot's name. See [Creation modals and repeated controls](./slots.html#support-creation-modals-and-repeated-controls).

</Option>

<Option name="`form_slot`" headingSize="3">

Registers shared content for both Edit and New, including create/update validation rerenders and belongs-to creation modals. Equivalent to `view_slot :form, position, replace: false` with the same block. This method targets both form views; it is distinct from the `:form` region inside those views.

```ruby
form_slot :form, replace: true do
  tag.div(default_content.call, class: "project-form-content")
end
```

- **Type:** DSL method taking a position `Symbol`, optional `replace: Boolean`, and a block.
- **Default:** `replace: false`; no registrations; built-in forms are unchanged.
- **Values:** `cards`, `header`, `title`, `controls`, `body`, `form`, each supporting symmetric before/after additions or bare-region replacement with `replace: true`.
- **Validation / output / inheritance:** Same contract as [`show_slot`](#show_slot), scoped to the shared `:form` registrations. An Edit or New replacement and a shared form replacement are not duplicates.
- **Context:** The active [`edit_slot`](#edit_slot) or [`new_slot`](#new_slot) context. `view` identifies Edit or New, not Form. `form` is the current Rails builder only inside the form; it is `nil` for cards and any other outside-form rendering, including `before_form` and `after_form` outside belongs-to creation modals.
- **Order:** Shared additions always precede view-specific additions at each position, preserving registration order within each group.
- **Replacement precedence:** Shared replacements are fallbacks. View-specific replacements win regardless of inheritance depth. `default_content.call` always means the built-in region, rendered lazily at most once per region render, not another replacement.

The form region begins after the protected hidden referrer parameters; the original form, CSRF/method handling, and Stimulus wiring remain. Modal header hooks are unavailable; modal title, body, controls, and form hooks follow the boundaries documented under [`new_slot`](#new_slot). Controls may render again in optional full-page footers. See the [shared form guide](./slots.html#share-additions-across-edit-and-new).

</Option>

<Option name="`view_slot`" headingSize="3">

Generic registration method for the named slot DSLs.

```ruby
view_slot :show, :title, replace: true do
  tag.span(default_content.call, class: "custom-title")
end
```

- **Type:** DSL method `view_slot(view, position, replace: false, &block)`.
- **Default:** `replace: false`; no registered blocks.
- **Values:** View `Symbol`: `:index`, `:show`, `:edit`, `:new`, or `:form`. Positions are those supported by the corresponding named method.
- **Validation:** Unsupported views raise `ArgumentError` at declaration time; position, block, and duplicate-replacement validation matches the named method.
- **Equivalence:** `view_slot :index, position` is `index_slot position`; likewise for `show_slot`, `edit_slot`, `new_slot`, and `form_slot`. Generic and named methods share registrations, ordering, inheritance, context, and replacement semantics and can be mixed.
- **Rendering:** No additional IO or partial discovery is performed by slot dispatch. Registered blocks may explicitly render partials using Rails' normal lookup; unregistered hooks do not look up partials. Output is not automatically cached.

See [Choose the view and region](./slots.html#choose-the-view-and-region) for the complete support matrix. Custom or ejected components must retain the appropriate rendering hooks; a resource registration does not insert hooks into an overridden template.

</Option>

<Option name="`self.components`" headingSize="3">

For additions and region-level replacements on Index, Show, Edit, and New, [slots](./slots.html) preserve the rest of the default component without an override. Shared form slots apply to Edit and New. Component replacement remains available when those boundaries are insufficient.

The ViewComponent classes rendered for each view. By default, each view renders:

| View                                                   | Component                          |
| ------------------------------------------------------ | ---------------------------------- |
| [Index](views.html#index)                              | `Avo::Views::ResourceIndexComponent` |
| [Show](views.html#show)                                | `Avo::Views::ResourceShowComponent`  |
| [New](views.html#new), [Edit](views.html#edit)         | `Avo::Views::ResourceEditComponent`  |

Swap any of them for your own classes. Keys must be strings that match the original component class name; values may be classes or strings.

```ruby
self.components = {
  "Avo::Views::ResourceIndexComponent": Avo::Views::Users::ResourceIndexComponent,
  "Avo::Views::ResourceShowComponent": "Avo::Views::Users::ResourceShowComponent",
  "Avo::Views::ResourceEditComponent": "Avo::Views::Users::ResourceEditComponent",
  "Avo::Index::GridItemComponent": "Avo::Custom::GridItemComponent",
  "Avo::ViewTypes::MapComponent": "Avo::Custom::MapComponent",
  "Avo::ViewTypes::TableComponent": "Avo::Custom::TableComponent",
  "Avo::ViewTypes::GridComponent": "Avo::Custom::GridComponent",
  "Avo::Index::TableRowComponent": "Avo::Custom::TableRowComponent"
}
```

- **Type:** Hash — original component class name (String key) to replacement component (Class or String)
- **Default:** `{}`

:::warning
The custom view components must ensure that their initializers are configured to receive all the arguments passed during the rendering of a component. You can verify this in our codebase through the following files:

[Index](views.html#index) -> `app/views/avo/base/index.html.erb`<br>
[Show](views.html#show) -> `app/views/avo/base/show.html.erb`<br>
[New](views.html#new) -> `app/views/avo/base/new.html.erb`<br>
[Edit](views.html#edit) -> `app/views/avo/base/edit.html.erb`
:::

The easiest way to create a compatible component is to eject an existing one with the [`--scope` parameter](./eject-views.html#scope-ejected-components). For a full walkthrough, see the [safely override resource components guide](./guides/safely-override-resource-components.html).

</Option>

<Option name="`self.discreet_information`" headingSize="3">

Shows information about records without adding another field.

More information on the [discreet information page](./discreet-information).

</Option>

<Option name="`self.callouts`" headingSize="3">

Shows notices above the records on the resource's <Index />, <Show />, <New /> and <Edit /> views. <VersionReq package="avo" version="4.5.11" />

More information on the [callouts page](./callouts.html).

</Option>

## Options documented on their own pages

Some resource options have enough surface to warrant a dedicated page:

| Option                | Documented on                                             |
| --------------------- | --------------------------------------------------------- |
| `self.search`         | [Search](./search.html)                                   |
| `self.translation_key`| [I18n](./i18n.html)                                       |
| `self.ordering`       | [Record reordering](./record-reordering.html)           |
| `self.grid_view`      | [Grid view](./grid-view.html)                             |
| `self.map_view`       | [Map view](./map-view.html)                               |
| `self.avatar`         | [Cover and avatar](./cover-and-avatar.html#add-an-avatar) |
| `self.cover`          | [Cover and avatar](./cover-and-avatar.html#add-a-cover-photo) |
| `self.row_controls_config` | [Table view API](./table-view-api.html#row_controls_config) |
| `self.table_view`     | [Table view API](./table-view-api.html#table_view)        |
| `def chip`            | [Record chips](./record-chips.html)                       |

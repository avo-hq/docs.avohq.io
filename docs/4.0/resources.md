---
license: community
outline: [2, 3]
api_docs: ./resources-api.html
---

# Resources

Avo effortlessly empowers you to build an entire customer-facing interface for your Ruby on Rails application. One of the most powerful features is how easy you can administer your database records using the CRUD UI.

## Overview

Similar to how you configure your database layer using the Rails models and their DSL, Avo's CRUD UI is configured using `Resource` files.

Each `Resource` maps out one of your models. There can be multiple `Resource`s associated to the same model if you need that.

All resources are located in the `app/avo/resources` directory.

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  def fields
    field :id, as: :id
    field :name, as: :text
  end
end
```

From this file alone, Avo infers the model (`Post`), the resource name, the routes, and adds the resource to the sidebar. Everything inferred can be overridden through the [resource options](./resources-api.html).

## Generate resources

### Alongside a model

```bash
bin/rails generate model car make:string mileage:integer
```

Running this command will generate the standard Rails files (model, controller, etc.) and `Avo::Resources::Car` & `Avo::CarsController` for Avo.

The auto-generated resource file will look like this:

```ruby
# app/avo/resources/car.rb
class Avo::Resources::Car < Avo::BaseResource
  self.includes = []
  # self.search = {
  #   query: -> { query.ransack(id_eq: q, m: "or").result(distinct: false) }
  # }

  def fields
    field :id, as: :id
    field :make, as: :text
    field :mileage, as: :number
  end
end
```

The auto-generated controller will look like this:

```ruby
# app/controllers/avo/cars_controller.rb
class Avo::CarsController < Avo::ResourcesController
end
```

The Avo Resource should always be accompanied by a controller.

If you don't want the Avo counterpart, pass `--skip-avo-resource`:

```bash
bin/rails generate model car make:string kms:integer --skip-avo-resource
```

#### Which field each attribute gets

The migration hasn't run yet, so Avo reads the attributes you typed instead of the schema. An attribute whose name Avo knows gets the field for that name:

| Attribute name                      | Field      |
| ----------------------------------- | ---------- |
| `id`                                | `id`       |
| `description`                       | `textarea` |
| `email`                             | `text`     |
| `password`, `password_confirmation` | `password` |
| `country`                           | `country`  |
| `gravatar`                          | `gravatar` |
| `stage`                             | `select`   |

Every other attribute gets the field for its type:

| Attribute type                          | Field        |
| --------------------------------------- | ------------ |
| `string`                                | `text`       |
| `text`                                  | `textarea`   |
| `integer`, `float`, `decimal`, `binary` | `number`     |
| `boolean`                               | `boolean`    |
| `date`                                  | `date`       |
| `datetime`, `timestamp`, `time`         | `date_time`  |
| `json`, `jsonb`                         | `code`       |
| `references`, `belongs_to`              | `belongs_to` |
| `attachment`                            | `file`       |
| `attachments`                           | `files`      |
| `rich_text`                             | `trix`       |
| anything else                           | `text`       |

`attachment`, `attachments` and `rich_text` add no column of their own, so they get the field that edits what Rails attaches instead. A size or precision in braces is read without it: <VersionReq package="avo" version="4.5.28" />

```bash
bin/rails generate model post title:string body:rich_text cover:attachment scans:attachments price:decimal{10,2}
```

```ruby
# app/avo/resources/post.rb
def fields
  field :id, as: :id
  # field :avatar, as: :avatar
  field :title, as: :text
  field :body, as: :trix
  field :cover, as: :file
  field :scans, as: :files
  field :price, as: :number
end
```

Those three types win over the name table, so `description:rich_text` is a `trix` field. On older versions `body`, `cover`, `scans` and `price` each generated an `as: :text` field.

:::info
This applies only when the resource comes from `rails generate model`. Running the [resource generator](#with-the-resource-generator) on an existing model reads the real schema instead, so it also picks up enums, associations, attachments, rich texts and tags.
:::

### With the resource generator

For an existing model, generate the resource directly:

```bash
bin/rails generate avo:resource post
```

This command will generate the `Post` resource file in `app/avo/resources/post.rb` with the following code:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.includes = []
  # self.search = {
  #   query: -> { query.ransack(id_eq: q, m: "or").result(distinct: false) }
  # }

  def fields
    field :id, as: :id
  end
end
```

If the `Post` model is already well defined with attributes and associations, the resource will be generated with the matching fields:

::: code-group

```ruby [app/models/post.rb]
# == Schema Information
#
# Table name: posts
#
#  id           :bigint           not null, primary key
#  name         :string
#  body         :text
#  is_featured  :boolean
#  published_at :datetime
#  user_id      :bigint
#  created_at   :datetime         not null
#  updated_at   :datetime         not null
#  status       :integer          default("draft")
#
class Post < ApplicationRecord
 enum status: [:draft, :published, :archived]

 validates :name, presence: true

 has_one_attached :cover_photo
 has_one_attached :audio
 has_many_attached :attachments

 belongs_to :user, optional: true
 has_many :comments, as: :commentable
 has_many :reviews, as: :reviewable

 acts_as_taggable_on :tags
end
```

```ruby [app/avo/resources/post.rb]
class Avo::Resources::Post < Avo::BaseResource
  self.includes = []
  # self.search = {
  #   query: -> { query.ransack(id_eq: q, m: "or").result(distinct: false) }
  # }

  def fields
    field :id, as: :id
    field :name, as: :text
    field :body, as: :textarea
    field :is_featured, as: :boolean
    field :published_at, as: :date_time
    field :user_id, as: :number
    field :status, as: :select, enum: ::Post.statuses
    field :cover_photo, as: :file
    field :audio, as: :file
    field :attachments, as: :files
    field :user, as: :belongs_to
    field :comments, as: :has_many
    field :reviews, as: :has_many
    field :tags, as: :tags
  end
end
```

:::

If you want the resource to use a different model, pass `--model-class`. For example, to create a `MiniPost` resource backed by the `Post` model:

```bash
bin/rails generate avo:resource mini-post --model-class post
```

That command will create a new resource with the same attributes as the post resource above, specifying [`model_class`](./resources-api.html#self.model_class):

```ruby
class Avo::Resources::MiniPost < Avo::BaseResource
  self.model_class = "Post"
end
```

:::info
You can see the result in the admin panel using this URL `/avo`. The `Post` resource will be visible on the left sidebar.
:::

### For all your models

To generate Avo resources for all models in your application, run:

```bash
bin/rails generate avo:all_resources
```

The generator scans your `app/models` directory, includes only classes that inherit from `ActiveRecord::Base`, excludes abstract classes (e.g. `ApplicationRecord`) and non-model files (concerns, POROs, `Current`, form objects), and runs the `avo:resource` generator for each match — printing an error message if generation fails for any model.

This is particularly useful when setting up Avo in an existing Rails application or ensuring all your models have corresponding Avo resources.

## Fields

`Resource` files tell Avo what records should be displayed in the UI, but not what kinds of data they hold. You do that using the `fields` method.

Read more about the fields [here](./fields).

```ruby{5-17}
class Avo::Resources::Post < Avo::BaseResource
  self.title = :id
  self.includes = []

  def fields
    field :id, as: :id
    field :name, as: :text, required: true
    field :body, as: :trix, placeholder: "Add the post body here", always_show: false
    field :cover_photo, as: :file, link_to_record: true
    field :is_featured, as: :boolean

    field :is_published, as: :boolean do
      record.published_at.present?
    end

    field :user, as: :belongs_to, placeholder: "—"
  end
end
```

## Routing

Avo will automatically generate routes based on the resource name when generating a resource.

```
Avo::Resources::Post         -> /avo/resources/posts
Avo::Resources::PhotoComment -> /avo/resources/photo_comments
```

If you change the resource name, you should change the generated controller name too.

## Name and describe records

Avo figures out a record's display name by trying the `name`, `title`, and `label` attributes in order, falling back to `id`. If that guess is wrong for your model, point [`self.title`](./resources-api.html#self.title) to another attribute:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.title = :slug
end
```

If no single attribute works as a title, assign a block instead — you have access to `record` and `resource`, so you can compose whatever reads best:

```ruby
# app/avo/resources/comment.rb
class Avo::Resources::Comment < Avo::BaseResource
  self.title = -> {
    ActionView::Base.full_sanitizer.sanitize(record.body).truncate 30
  }
end
```

To show a message to your users on the resource's pages, set [`self.description`](./resources-api.html#self.description) — a string for all views, or a block when the message depends on the `view`, `record`, or `current_user`:

```ruby
# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.description = "These are the users of the app."
end
```

You can also set the record's avatar with [`self.avatar`](./resources-api.html#self.avatar) and the sidebar icon with [`self.icon`](./resources-api.html#self.icon). To make the resource easier to spot — or to visually group related resources — tint the sidebar icon with [`self.color`](./resources-api.html#self.color):

```ruby
# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.avatar = :avatar
  self.icon = "tabler/outline/user"
  self.color = :purple
end
```

## Avoid n+1 queries

If a resource displays associations or attachments, eager load them with [`self.includes`](./resources-api.html#self.includes) and [`self.attachments`](./resources-api.html#self.attachments) to dodge `n+1` performance issues on the `Index` view:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.includes = [:user, :tags]
  self.attachments = [:cover_photo]
end
```

### What Avo eager loads on its own

On the <Index /> table Avo preloads what its own cells read, for the records on that page: the tags a [`tags`](./fields/tags.html) field lists <VersionReq package="avo" version="4.5.27" />, and the attachments a [`file`](./fields/file.html) or [`files`](./fields/files.html) field shows <VersionReq package="avo" version="4.5.28" />. You get that without configuring anything, and listing the same names in the options above is still harmless.

Declare the rest, because Avo can't see what your code reads:

- the [grid view](./grid-view.html), the [map view](./map-view.html) and any other view type — the automatic preload is the table's;
- a [computed field](./field-options.html#compute-the-value-with-a-block), whose block Avo can't look into, and a tag association ordered on the join table (`acts_as_ordered_taggable_on`), which a preload would reorder;
- an association or attachment read by something other than its own cell, such as [`self.avatar`](./resources-api.html#self.avatar), [`row_options`](./table-view.html#performance) or a custom component;
- associations the <Show /> and <Edit /> views need, through the options below.

### Eager load on the Show and Edit views

Use [`self.single_includes`](./resources-api.html#self.single_includes) and [`self.single_attachments`](./resources-api.html#self.single_attachments) when you need the same eager loading on the <Show /> and <Edit /> views. They apply when Avo loads the one record those views display, so list the associations your fields read from that record.

A computed field that walks an association is the typical case. This one loads each line item's product, so it runs one query per line item unless you include them:

```ruby
# app/avo/resources/order.rb
class Avo::Resources::Order < Avo::BaseResource
  self.single_includes = [line_items: :product]

  def fields
    field :total_price, as: :number, only_on: :show do
      record.line_items.sum { |line_item| line_item.product.price }
    end
  end
end
```

`only_on: :show` keeps the field off the `Index` table, where `single_includes` doesn't apply and every row would run those queries again. `single_includes` still runs on <Edit />, where computed fields don't render, so Bullet may report the include as unused there.

### Eager load inside `has_many` tables

A [`has_many`](./associations/has_many.html) or [`has_and_belongs_to_many`](./associations/has_and_belongs_to_many.html) field loads its table later, in a request of its own. Eager loading the association on the parent's <Show /> view doesn't speed that table up, and tools like Bullet report it as an unused eager load.

To avoid `n+1` queries inside that table, add the associations it displays to the **associated** resource's `self.includes`. That table is an `Index` view of the associated resource, so it uses the same setting:

```ruby
# app/avo/resources/line_item.rb
class Avo::Resources::LineItem < Avo::BaseResource
  # Applies to the line items table on the Order page too
  self.includes = [:product]
end
```

Add an association to the parent's `single_includes` only when one of the parent's own fields reads it, as in the computed field above. A `has_many` or `has_and_belongs_to_many` field with [`nested`](./associations/has_many.html#nested-in-forms) on <Edit /> is one of those: it renders the associated records inside the parent's form, from the record `single_includes` loaded.

## Control sorting

Records on the `Index` view are sorted by `created_at`, descending. Change the column with [`self.default_sort_column`](./resources-api.html#self.default_sort_column) and the direction with [`self.default_sort_direction`](./resources-api.html#self.default_sort_direction):

```ruby
# app/avo/resources/task.rb
class Avo::Resources::Task < Avo::BaseResource
  self.default_sort_column = :position
  self.default_sort_direction = :asc
end
```

The column needs no field on the resource, so a `position` column you never render still orders the list. <VersionReq package="avo" version="4.5.11" />

If your model has a `default_scope` you don't want applied on the index, unscope it with [`self.index_query`](./resources-api.html#self.index_query):

```ruby
# app/avo/resources/project.rb
class Avo::Resources::Project < Avo::BaseResource
  self.index_query = -> { query.unscoped }
end
```

## Customize how records are fetched

If your records are identified by something other than the numeric `id` — a slug from a custom `to_param` method, for example — tell Avo how to find them with [`self.find_record_method`](./resources-api.html#self.find_record_method):

::: code-group

```ruby [app/avo/resources/post.rb]
class Avo::Resources::Post < Avo::BaseResource
  self.find_record_method = -> {
    # `id` is an Array in batch contexts (bulk actions), so return a collection there.
    if id.is_a?(Array)
      id.first.to_i == 0 ? query.where(slug: id) : query.where(id: id)
    else
      id.to_i == 0 ? query.find_by!(slug: id) : query.find(id)
    end
  }
end
```

```ruby [app/models/post.rb]
class Post < ApplicationRecord
  before_save :update_slug

  def to_param
    slug || id
  end

  def update_slug
    self.slug = name.parameterize
  end
end
```

:::

If you use a gem for custom IDs you likely don't need this at all — Avo detects [FriendlyId](https://github.com/norman/friendly_id) automatically, and [prefixed_ids](https://github.com/excid3/prefixed_ids) and [hashid-rails](https://github.com/jcypret/hashid-rails) work out of the box. See the [custom IDs guide](./guides/custom-ids.html) for the setup for each gem.

## Customize pagination

On large tables, counting all records to render the pagination can get expensive. Switch [`self.pagination`](./resources-api.html#self.pagination) to the `:countless` type to skip the count entirely:

```ruby
# app/avo/resources/log_entry.rb
class Avo::Resources::LogEntry < Avo::BaseResource
  self.pagination = {
    type: :countless
  }
end
```

The `slots` key controls how many page links are rendered — see the [pagination reference](./resources-api.html#self.pagination) for all the combinations.

## Control the saving flow

If saving deserves a second thought, set [`self.confirm_on_save`](./resources-api.html#self.confirm_on_save) to ask users for confirmation before persisting:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.confirm_on_save = true
end
```

After creating or updating a record, Avo redirects to the <Show /> view. Redirect somewhere else with [`self.after_create_path`](./resources-api.html#self.after_create_path) and [`self.after_update_path`](./resources-api.html#self.after_update_path):

```ruby
# app/avo/resources/comment.rb
class Avo::Resources::Comment < Avo::BaseResource
  self.after_create_path = :index
  self.after_update_path = :edit
end
```

For more granular control (custom paths, different responses), use the [controller methods](./controllers-api.html#after_create_path) instead.

If your forms grow tall, add the `Back` and `Save` buttons to the footer too with [`config.buttons_on_form_footers`](./resources-api.html#config.buttons_on_form_footers):

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.buttons_on_form_footers = true
end
```

Avo asks for confirmation before a user leaves a `New` or `Edit` form with unsaved changes. If you don't want that, turn it off with [`config.warn_on_unsaved_changes`](./resources-api.html#config.warn_on_unsaved_changes):

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.warn_on_unsaved_changes = false
end
```

If you use `devise` and update users without passing a password, stop the validation error with [`self.devise_password_optional`](./resources-api.html#self.devise_password_optional).

## Change how records are saved or destroyed

Avo saves a record with `save!` and removes it with `destroy!`. To use something else, such as a service object, a soft delete or extra bookkeeping, define [`save_record`](./resources-api.html#save_record) or [`destroy_record`](./resources-api.html#destroy_record) on the resource. <VersionReq package="avo" version="4.3.0" />

```ruby
# app/avo/resources/course.rb
class Avo::Resources::Course < Avo::BaseResource
  def destroy_record(record)
    record.archive!
  end
end
```

Both report success through their return value, so return something truthy, or raise to fail: the exception is caught and added to the record's errors, which surfaces in the fail flash.

Every surface that writes the record goes through them, so one definition covers them all:

- the admin panel, the [API](./api.html) and your own controllers
- the [MCP server](./mcp-api.html)'s `create_record`, `update_record` and `delete_record` <VersionReq package="avo-mcp_server" version="4.5.4" />
- the [AI assistant](./ai.html)'s creates, updates, deletes, imports and undos <VersionReq package="avo-ai" version="4.5.4" />
- a card moved to another column on a [Kanban board](./kanban-boards.html#move-items-between-columns) <VersionReq package="avo-kanban" version="4.5.1" />
- **Undo change** in the [audit log](./audit-logging.html#enable-change-logs-and-revert-changes) <VersionReq package="avo-audit_logging" version="4.5.2" />

So a soft delete or an archive belongs in `destroy_record`, where an AI client deleting the record runs it too. It is also what makes an [array resource](./array-resource.html#create-edit-and-delete) writable or changes the requests an [HTTP resource](./http-resource.html#customize-create-update-and-destroy) sends. For a change that belongs to a single controller, override [`save_record_action`](./controllers-api.html#save_record_action) or [`destroy_record_action`](./controllers-api.html#destroy_record_action) there instead. That override runs for its controller only, never for MCP, the assistant, a Kanban move or an undo.

## Warn before deleting dependent records

<VersionReq package="avo" version="4.3.8" />

When a model removes other records on destroy, the delete confirmation says so. Avo reads the model's `dependent:` associations and adds a line under "Are you sure?":

```ruby
# app/models/author.rb
class Author < ApplicationRecord
  has_many :books, dependent: :destroy
end

# app/models/book.rb
class Book < ApplicationRecord
  has_many :reviews, dependent: :destroy
end
```

Deleting an author then asks "Are you sure?" and adds "This will also delete 3 books and 12 reviews."

There's nothing to configure. A few things to know:

- The counts load when the user clicks Delete, so Index pages run no extra queries. The dialog shows "Checking related records..." until they arrive.
- The count follows `dependent: :destroy` and `:destroy_async` down every level and counts each record once. `:delete` and `:delete_all` are counted too, but the cascade stops there because they skip callbacks. `:nullify` and `:restrict_with_*` leave records in place, so they aren't counted.
- Records removed by a database `ON DELETE CASCADE` foreign key aren't counted, since Rails doesn't know about them. Nor are `through` associations, polymorphic `belongs_to`, composite keys, or nested associations whose scope takes the parent record.
- The line only shows to users who are allowed to delete the record.
- Models with no `dependent:` associations keep the plain confirmation.
- A custom [`confirmation_message`](./custom-controls-api.html#confirmation_message) on `delete_button` is kept, with the dependents line below it.

Association names come from the model's attribute translations when you have them. See [Localizing the delete confirmation](./i18n.html#localizing-the-delete-confirmation).

## Tweak the Index view

Display records as a grid or on a map instead of a table with [`self.default_view_type`](./resources-api.html#self.default_view_type):

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.default_view_type = :grid
end
```

It also takes a block when the choice depends on the request — see the [grid view](./grid-view.html) and [map view](./map-view.html) pages for what each type needs.

A few more knobs for the `Index` view:

- Hide the selection checkboxes with [`self.record_selector`](./resources-api.html#self.record_selector) for resources that will never be selected.
- Keep the filters panel open while users change filter values with [`self.keep_filters_panel_open`](./resources-api.html#self.keep_filters_panel_open).
- For STI models, send users who click a parent record to the child record instead with [`self.link_to_child_resource`](./resources-api.html#self.link_to_child_resource).

```ruby
# app/avo/resources/comment.rb
class Avo::Resources::Comment < Avo::BaseResource
  self.record_selector = false
  self.keep_filters_panel_open = true
end
```

For resources whose records are slow to load, switch to [`self.index_view_loading = :lazy`](./resources-api.html#self.index_view_loading) so the page shell and controls paint immediately and the records stream in through a Turbo Frame:

```ruby
# app/avo/resources/order.rb
class Avo::Resources::Order < Avo::BaseResource
  self.index_view_loading = :lazy
end
```

Search, filters, sorting, pagination, and view switches then stay asynchronous inside that frame while the URL keeps in sync. Loading stays eager on association indexes and on resources with a custom index component.

To add a summary or notice around the existing index UI, declare [`index_slot`](./resources-api.html#index_slot) on the resource. See [Slots](./slots.html) for partial rendering, loaded-record summaries, and custom component support.

## Edit values inline {#edit-values-inline}

<VersionReq package="avo" version="4.5.28" />

When people change one value at a time, such as a status or a price, let them do it right where they read it, in the <Index /> table or on the <Show /> page. Turn on [`self.inline_edit`](./resources-api.html#self.inline_edit):

```ruby
# app/avo/resources/order.rb
class Avo::Resources::Order < Avo::BaseResource
  self.inline_edit = true
end
```

Hovering a value shows a pencil. It opens the input the field has on the <Edit /> view. The check or <kbd>Enter</kbd> saves and the x or <kbd>Esc</kbd> cancels. In an input where <kbd>Enter</kbd> adds a line or a tag, <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd> saves.

To turn it on for every resource, set [`config.inline_edit`](./customization-api.html#inline_edit). To keep one field out, set [`inline_edit: false`](./field-options-api.html#inline_edit) on its field.

**Which values get the pencil**

A value gets the pencil when the current user could change that field on that record's <Edit /> view. Computed, `readonly` and `disabled` fields don't get one. With authorization on, the record needs both `edit?` and `update?`.

**How a save behaves**

- It runs the same policies, validations, `update_using` blocks, [`confirm_on_save`](./resources-api.html#self.confirm_on_save) and [`save_record`](./resources-api.html#save_record) as the <Edit /> view.
- When the record is invalid, the input stays open and shows every error, including one about another field.
- On the <Index />, the row refreshes in place. It stays there until the next page load, even when it no longer matches the filters or the sorting.
- On the <Show /> page, the input takes the place of the field's row, and a save puts the row back with the new value and updates the page's heading and breadcrumb. Other fields that are computed from it update on the next page load. When the save changes the record's slug, the page moves to its new address.
- It never leaves the page, so `after_update_path` and the `update_success_action` and `update_fail_action` controller methods don't run.

:::info
Inline editing works on the table of a resource's own <Index /> view and on its <Show /> page, sidebars and tabs included. Association tables, `has_one` panels and the grid and map views don't have it. A field's `react_on` does not run, because the other fields are not on the form.
:::

## Keep the Index up to date

<VersionReq package="avo" version="4.5.6" />

If people keep an `Index` open while its records change, such as orders coming in or jobs changing status, reload the records on a timer with [`self.index_refresh_every`](./resources-api.html#self.index_refresh_every):

```ruby
# app/avo/resources/order.rb
class Avo::Resources::Order < Avo::BaseResource
  self.index_refresh_every = 30.seconds
end
```

Only the records of the table and grid views reload. The search, filters, scope, sorting, and page the user picked stay as they are, and association panels that list the resource refresh too. To refresh only the resource's own `Index`, return the interval from a block that checks `parent_record`:

```ruby
self.index_refresh_every = -> { 30.seconds if parent_record.nil? }
```

A reload waits for the next turn while the list isn't visible, while rows are selected or a menu in the list is open, while a row is picked with the arrow keys or being dragged, and while text in the list is selected.

## Record previews

Let users peek at a record from the `Index` view without opening it. Add a [`preview` field](./fields/preview.html) to the resource and mark the fields you want in the popover with `show_on: :preview`.

## Manage sidebar presence and shortcuts

The auto-generated sidebar lists every resource. Hide the ones users shouldn't navigate to directly with [`self.visible_on_sidebar`](./resources-api.html#self.visible_on_sidebar), and give frequently visited resources a keyboard shortcut with [`self.hotkey`](./resources-api.html#self.hotkey):

```ruby
# app/avo/resources/team_membership.rb
class Avo::Resources::TeamMembership < Avo::BaseResource
  self.visible_on_sidebar = false
end

# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.hotkey = "g p"
end
```

:::info
`visible_on_sidebar` only affects the auto-generated menu. If you use the [menu editor](./menu-editor), control visibility with its [`visible`](./menu-editor#item-visibility) block instead.
:::

## Link to the record's public page

It's often desirable to give users a link to a record's public path outside the Avo interface. Configure [`self.external_link`](./resources-api.html#self.external_link) with a block returning the URL — your app's path helpers are available:

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  self.external_link = -> {
    main_app.post_path(record)
  }
end
```

Avo will display an external link button on the record that takes the user to that URL. The button shows only for a path or an `http`, `https`, `mailto` or `tel` URL.

Resources made with `bin/rails generate avo:resource` already carry this line, commented out, with the path helper guessed from the model's name (`Galaxy::Planet` gets `main_app.galaxy_planet_path(record)`). Uncomment it, and change the helper if your route is named differently. <VersionReq package="avo" version="4.5.25" />

## Swap the view components

For Index, Show, Edit, and New customizations, try [slots](./slots.html) first. They let you add notices, summaries, or badges, and wrap, replace, or hide individual regions while keeping the rest of Avo's default view. Use `index_slot`, `show_slot`, `edit_slot`, or `new_slot` for one view, or [`form_slot`](./resources-api.html#form_slot) for both Edit and New, including validation rerenders. A full component override is only needed when the available slot boundaries do not fit your change.

The [Slots guide](./slots.html#choose-the-view-and-region) covers region placement, shared form ordering, replacement precedence, builder availability, and creation-modal boundaries. Index slots retain their collection, records, pagination, and refresh behavior.

Each view is rendered by a ViewComponent (`Avo::Views::ResourceIndexComponent`, `ResourceShowComponent`, `ResourceEditComponent`). Replace any of them per resource with [`self.components`](./resources-api.html#self.components):

```ruby
# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.components = {
    "Avo::Views::ResourceIndexComponent": Avo::Views::Users::ResourceIndexComponent
  }
end
```

The easiest way to create a compatible component is to [eject an existing one](./eject-views.html#scope-ejected-components). The [safely override resource components guide](./guides/safely-override-resource-components.html) walks through the whole process.

## Use multiple resources for the same model

Usually, an Avo Resource maps to one Rails model. So there will be a one-to-one relationship between them. But there will be scenarios where you'd like to create another resource for the same model.

Let's take as an example the `User` model. You'll have an `User` resource associated with it.

```ruby
# app/models/user.rb
class User < ApplicationRecord
end

# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.title = :name

  def fields
    field :id, as: :id, link_to_record: true
    field :email, as: :gravatar, link_to_record: true, as_avatar: :circle
    field :first_name, as: :text, required: true, placeholder: "John"
    field :last_name, as: :text, required: true, placeholder: "Doe"
  end
end
```

<Image src="/assets/img/4_0/resources/model-resource-mapping-1.webp" dark-src="/assets/img/4_0/resources/model-resource-mapping-1-dark.webp" width="2330" height="980" alt="" />

So when you click on the Users sidebar menu item, you get to the `Index` page where all the users will be displayed. The information displayed will be the gravatar image, the first and the last name.

Let's say we have a `Team` model with many `User`s. You'll have a `Team` resource like so:

```ruby{12}
# app/models/team.rb
class Team < ApplicationRecord
end

# app/avo/resources/team.rb
class Avo::Resources::Team < Avo::BaseResource
  self.title = :name

  def fields
    field :id, as: :id, link_to_record: true
    field :name, as: :text
    field :users, as: :has_many
  end
end
```

From that configuration, Avo will figure out that the `users` field points to the `User` resource and will use that one to display the users.

But, let's imagine that we don't want to display the gravatar on the `has_many` association, and we want to show the name on one column and the number of projects the user has on another column.
We can create a different resource named `TeamUser` resource and add those fields.

```ruby
# app/avo/resources/team_user.rb
class Avo::Resources::TeamUser < Avo::BaseResource
  self.title = :name

  def fields
    field :id, as: :id, link_to_record: true
    field :name, as: :text
    field :projects_count, as: :number
  end
end
```

We also need to update the `Team` resource to use the new `TeamUser` resource for reference.

```ruby
# app/avo/resources/team.rb
class Avo::Resources::Team < Avo::BaseResource
  self.title = :name

  def fields
    field :id, as: :id, link_to_record: true
    field :name, as: :text
    field :users, as: :has_many, use_resource: Avo::Resources::TeamUser
  end
end
```

<Image src="/assets/img/4_0/resources/model-resource-mapping-2.webp" dark-src="/assets/img/4_0/resources/model-resource-mapping-2-dark.webp" width="2330" height="980" alt="" />

But now, if we visit the `Users` page, we will see the fields for the `TeamUser` resource instead of `User` resource, and that's because Avo fetches the resources in an alphabetical order, and `TeamUser` resource is before `User` resource. That's definitely not what we want.
The same might happen if you reference the `User` in other associations throughout your resource files.

To mitigate that, we are going to use the `model_resource_mapping` option to set the "default" resource for a model.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.model_resource_mapping = {
    'User': 'Avo::Resources::User'
  }
end
```

That will "shortcircuit" the regular alphabetical search and use the `User` resource every time we don't specify otherwise.

We can still tell Avo which resource to use in other `has_many` or `has_and_belongs_to_many` associations with the [`use_resource`](./associations/has_many#default-4) option.

## Namespaced resources

Resources can be namespaced by nesting them in subdirectories of `app/avo/resources`, mirroring the namespace with `::` in the class name. This is handy for grouping resources that belong to a namespaced model (`Galaxy::Planet`) or that you just want organized under a common prefix (`Billing::Invoice`).

```ruby
# app/avo/resources/galaxy/planet.rb
class Avo::Resources::Galaxy::Planet < Avo::BaseResource
  self.title = :name

  def fields
    field :id, as: :id
    field :name, as: :text
    field :satellites, as: :has_many
  end
end
```

If the resource's namespace matches its model's namespace (`Avo::Resources::Galaxy::Planet` → `Galaxy::Planet`), Avo infers the model class automatically — no `self.model_class` needed. If it doesn't, set [`model_class`](./resources-api.html#self.model_class) explicitly, same as with a flat resource:

```ruby
class Avo::Resources::SuperDooperTrooperModel < Avo::BaseResource
  self.model_class = "Super::Dooper::Trooper::Model"
end
```

Generate a namespaced resource (and its matching namespaced controller) the same way you'd generate a flat one, just with the namespace in the name:

```bash
bin/rails generate avo:resource Galaxy::Planet
```

That creates `app/avo/resources/galaxy/planet.rb` (`Avo::Resources::Galaxy::Planet`) and `app/controllers/avo/galaxy/planets_controller.rb` (`Avo::Galaxy::PlanetsController`). Namespaces can go as deep as you need — `Universe::Cluster::Star::Comet` generates `app/avo/resources/universe/cluster/star/comet.rb`, and so on.

Namespacing also affects the resource's routes and translation key: `Avo::Resources::Galaxy::Planet` gets the route path `galaxy/planets` and the translation key `avo.resource_translations.galaxy/planet`, following the same underscored, slash-joined convention as the class name.

## Views

Please read the detailed [views](./views.html) page.

## Extending `Avo::ResourcesController`

You may need to execute additional actions on the `ResourcesController` before loading the Avo pages. You can create an `Avo::BaseResourcesController` and extend your resource controller from it.

```ruby
# app/controllers/avo/base_resources_controller.rb
class Avo::BaseResourcesController < Avo::ResourcesController
  include AuthenticationController::Authentication

  before_action :is_logged_in?
end

# app/controllers/avo/posts_controller.rb
class Avo::PostsController < Avo::BaseResourcesController
end
```

:::warning
You can't use `Avo::BaseController` and `Avo::ResourcesController` as **your base controller**. They are defined inside Avo.
:::

When you generate a new resource or controller in Avo, it won't automatically inherit from the `Avo::BaseResourcesController`. However, you have two approaches to ensure that the new generated controllers inherit from a custom controller:

### `--parent-controller` option on the generators

Both the `avo:controller` and `avo:resource` generators accept the `--parent-controller` option, which allows you to specify the controller from which the new controller should inherit. Here are examples of how to use it:

```bash
rails g avo:controller city --parent-controller Avo::BaseResourcesController
rails g avo:resource city --parent-controller Avo::BaseResourcesController
```

### `resource_parent_controller` configuration option

You can configure the `resource_parent_controller` option in the `avo.rb` initializer. This option will be used to establish the inherited controller if the `--parent-controller` argument is not passed on the generators. Here's how you can do it:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.resource_parent_controller = "Avo::BaseResourcesController" # "Avo::ResourcesController" is default value
end
```

### Attach concerns to `Avo::BaseController`

Alternatively you can use [this guide](https://avohq.io/blog/safely-extend-a-ruby-on-rails-controller) to attach methods, actions, and hooks to the main `Avo::BaseController` or `Avo::ApplicationController`.

## Manually registering resources

In order to have a more straightforward experience when getting started with Avo, we are eager-loading the `app/avo/resources` directory.
That makes all those resources available to your app without you doing anything else.

If you want to manually load them use the `config.resources` option.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.resources = [
    "Avo::Resources::User",
    "Avo::Resources::Fish",
  ]
end
```

This tells Avo which resources you use and stops the eager-loading process on boot-time.
This means that other resources that are not declared in this array will not show up in your app.

## Extending `Avo::BaseResource`

You can customize `Avo::BaseResource` by creating your own version in your application. This custom resource can include methods and logic that you want all your resources to inherit. Here's an example to illustrate how you can do this:

```ruby
# app/avo/base_resource.rb
module Avo
  class BaseResource < Avo::Resources::Base
    # Example custom method: make all number fields cast their values to float
    def field(id, **args, &block)
      if args[:as] == :number
        args[:format_using] = -> { value.to_f }
      end

      super(id, **args, &block)
    end
  end
end
```

All your resources will now inherit from your custom `Avo::BaseResource`, allowing you to add common functionality across your admin interface. For instance, the above example ensures that all number fields in your resources will have their values cast to floats.

Your resource files will still look the same as they did before.

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  # Your existing configuration for the Post resource
end
```

## Modify controls placement and appearance

<!-- @include: ./common/row_controls_config_common.md-->

See [row controls configuration on table view](table-view.html#resource-configuration).

## Cards

Use the `def cards` method to add some cards to your resource.

Check [cards documentation](./cards) for more details.

```ruby{9-19}
class Avo::Resources::User < Avo::BaseResource
  def fields
    field :id, as: :id
    field :name, as: :text
    field :email, as: :text
    field :roles, as: :boolean_group, options: {admin: "Administrator", manager: "Manager", writer: "Writer"}
  end

  def cards
    card Avo::Cards::ExampleAreaChart, cols: 3
    card Avo::Cards::ExampleMetric, cols: 2
    card Avo::Cards::ExampleMetric,
      label: "Active users metric",
      description: "Count of the active users.",
      arguments: { active_users: true },
      visible: -> { !resource.view.form? }
  end
end
```

<Image src="/assets/img/4_0/resources/cards_on_resource.webp" dark-src="/assets/img/4_0/resources/cards_on_resource-dark.webp" width="2880" height="2070" alt="Cards on resources - Avo for Rails" />

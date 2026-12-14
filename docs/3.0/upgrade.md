# Upgrade guide

We'll update this page when we release new Avo 3 versions.

If you're looking for the Avo 2 to Avo 3 upgrade guide, please visit [the dedicated page](./avo-2-avo-3-upgrade).

## Upgrade to 3.35.13

<Option name="A file upload or delete needs a field the page shows">

### Breaking Change

The requests behind a [Trix](./fields/trix.html) upload and a [file](./fields/file.html) or [files](./fields/files.html) field's delete button now follow the fields the page shows. An upload is refused unless a field on the <Edit /> form writes that attachment. A delete is refused unless the <Show /> page or the <Edit /> form draws the delete button for that file. Before, a hand-built request could attach a file to a field hidden with `hide_on`, `only_on` or a hidden panel or tab, or delete its file. A field the <Edit /> form disables keeps its files, even when the <Show /> page declares it again.

Fields in a `tabs` block placed inside a panel are now saved, as the form shows them.

A nested form in `avo-advanced` `3.35.13` saves from each row only the fields the row draws, which is the child's main panel. A row's `id` only names the child it edits and is never written, and a row naming a child of another record edits nothing.

### Action Required

None for Trix and file fields declared on the resource and shown on the <Edit /> form. A Trix field with `attachment_key` that a resource tool or an action draws, over an attachment no field on the <Edit /> form writes, has its uploads refused in this release. `avo` `3.35.14` accepts them again from an editor a resource tool draws with `avo_edit_field` and from an action's Trix field, so upgrade instead of changing the field. An editor you write by hand stays refused.

</Option>

## Upgrade to 3.35.12

<Option name="A save writes a field through the declaration the form shows">

### Breaking Change

A field declared twice in a resource, once for the forms and once in a panel shown only on <Show />, is now saved through the declaration the form shows, with that declaration's options such as `update_using`. Before, the last declaration in the resource was used.

A license without the [resource sidebar](./resource-sidebar.html) renders no sidebar, so a save on that license no longer writes the fields declared in a sidebar.

A nested form in `avo-advanced` `3.35.12` saves from each row only the child fields that the child's own form shows. A row never sets the `belongs_to` pointing back at the parent, and a nested field in a panel or tab the parent's form hides takes no rows.

### Action Required

None for anything the forms show. A script or a request spec that posts a field the form does not show now has that field left out.

</Option>

## Upgrade to 3.35.11

<Option name="A file field's upload policy also refuses a save and an action">

### Breaking Change

A create, an update and an action now ask the file field's [`upload_{FIELD_ID}?`](./authorization.html#attachments) policy method before they take a file for that field, and leave the file out when it refuses. Before, the method only hid the upload input, and a request that carried a file still attached it.

### Action Required

None. A user the policy refuses already saw no upload input for that field.

</Option>

## Upgrade to 3.35.10

<Option name="A save writes only the fields its form shows">

### Breaking Change

Creating or updating a record now writes a field only when the <New /> or <Edit /> form being saved shows it. A field hidden from that form with `hide_on`, `only_on` or `except_on`, or placed in a panel, tab or tab group that the form hides, is no longer written. Before, a hand-built request could set it. That included the record's primary key, through the `id` field.

The `visible` block of a panel, tab or tab group is now asked when the form is saved, as a field's own `visible` already was. An update asks it with the record as it was loaded. A create asks it as the <New /> form does, on the `new` view with a new record that has the form's default values, so `default` blocks now also run when that form is saved. Blocks that read `params` see the save request's params, not the ones the page was opened with.

`readonly` does not change. It is a display option, and the value a `readonly` field posts is still saved. `disabled` is the option that refuses a value.

### Action Required

Look for fields that are hidden from the forms and still filled in on them.

- An input that a [resource tool](./native-field-components.html#save-a-field-the-form-hides) draws with `avo_edit_field` keeps saving. There is nothing to change.
- An input you write yourself for such a field, like `form.number_field :population`, is dropped. Draw it with `avo_edit_field`, or list its param in [`extra_params`](./resource-tools.html#add-custom-fields-on-forms).
- A script or a request spec that posts to Avo's create and update URLs without loading the form can only set what the form shows.

```erb
<%# app/views/avo/resource_tools/_city_editor.html.erb %>
<%= avo_edit_field :population, as: :number, form: form %>
```

```ruby
# app/avo/resources/city.rb, for an input you keep writing yourself
class Avo::Resources::City < Avo::BaseResource
  self.extra_params = [:population] # [!code ++]
end
```

A dropped value raises no error. The form still saves, and a create fails validation instead when the value is required. Rails logs `Unpermitted parameter: :population` in development and test and nothing in production, unless your app sets `config.action_controller.action_on_unpermitted_parameters = :raise`.

</Option>

## Upgrade to 3.35.9

<Option name="A save reads `view` as the form that was submitted">

### Breaking Change

While a record is created or updated, `view` now reads as the form that was submitted. It is `new` on a create and `edit` on an update, in the resource's `fields` method and in a field's [`disabled`](./field-options.html#disabled) block.

Before, `fields` ran with `create` or `update` on a save, and a `disabled` block ran with `create` on a create. A field that only one form disabled, such as `disabled: -> { view == :new }` or `disabled: view.edit?`, was greyed out in that form and still written when the form was saved.

The other way around changes too. A field that only the <New /> form leaves enabled, such as `disabled: -> { !view.new? }`, now saves the value typed into that form. Before, the value was dropped on create.

A create or an update also stops reading the `view` param of the request, and attaching a record reads it only when it is `show` or `edit`. Before, a hand-built request could name another view, and the resource's `fields` and field options were read for that view while the record was saved.

### Action Required

None, unless `fields` or a `disabled:` block checks for the save itself with `view.create?`, `view.update?`, `view == :create` or `view == :update`. Those checks never match there now, so check for the form instead:

```ruby
# app/avo/resources/post.rb
field :slug, as: :text, disabled: -> { view.create? } # [!code --]
field :slug, as: :text, disabled: -> { view.new? } # [!code ++]
```

Checks for `view.new?`, `view.edit?` or `view.form?` need no change.

</Option>

<Option name="A disabled file field keeps its files">

### Breaking Change

A [`disabled`](./field-options.html#disabled) [file](./fields/file.html) or [files](./fields/files.html) field no longer shows the delete button next to a file, on the <Show /> and <Edit /> views. Before, the upload input was disabled and the file could still be deleted.

The button and the requests behind it follow the <Edit /> form, so a field only that form disables, such as `disabled: -> { view.edit? }`, shows no delete button on <Show /> either. A request that uploads to the field or deletes one of its files is refused when that form disables the field, and so is an upload through a disabled [Trix](./fields/trix.html) field. A disabled field inside [`attach_fields`](./associations/has_many.html#attach_fields) is also no longer written when a record is attached.

### Action Required

None, unless a disabled file field should still let someone delete its files. Remove `disabled` from that field and refuse the upload in the [policy](./authorization.html#attachments) instead:

```ruby
# app/policies/post_policy.rb
def upload_cover_photo?
  false
end

def delete_cover_photo?
  true
end
```

</Option>

## Upgrade to 3.35.8

<Option name="`external_link` and discreet information links take only known URL schemes">

### Breaking Change

`self.external_link` and the `url` of a discreet information item now link only to a path or to an `http`, `https`, `mailto` or `tel` URL. With any other scheme, the external link button is hidden and the item shows without its link.

This stops a `javascript:` value stored in a record's column from running when an admin clicks the link. The advisory is [GHSA-pqx3-g637-qgq7](https://github.com/avo-hq/avo/security/advisories/GHSA-pqx3-g637-qgq7).

### Action Required

Links to your own pages and to websites need nothing. If a resource links to another scheme on purpose, such as `sms:` or an app's own scheme, show that link in a text field with `as_html` and `link_to` instead.

</Option>

## Upgrade to 3.35.7

<Option name="`per_page` stops at the largest option of the picker">

### Breaking Change

A `per_page` from the URL, the cookie or the session is now lowered to the largest page size the per-page picker offers. That is the largest of `config.per_page_steps` and `config.per_page`, and on an association table also `config.via_per_page`. With the defaults it is `72`. Before, any number was accepted, so `?per_page=10000000` loaded a whole table in one request.

A `per_page` that is not a positive number now uses the default page size.

### Action Required

If you link to an index with a larger `per_page`, add that size to `config.per_page_steps`. It then shows in the picker as well.

```ruby
# config/initializers/avo.rb
config.per_page_steps = [12, 24, 48, 72, 200]
```

</Option>

## Upgrade to 3.35.4

<Option name="The Media Library follows your record policies">

### Breaking Change

With an [authorization](./authorization) client set, the Media Library now asks the policies of the records a file is attached to. It lists and opens a file only when one of those records is inside the user's policy scope and allows `show?` and `download_<field>?`. It renames a file only when `update?` allows all of them, and deletes it only when `delete_<field>?` does. Before, everyone the library was `visible` to could list, open, rename and delete every uploaded file. See [Which files a user sees](./media-library.html#which-files-a-user-sees).

Files with no policy to ask are hidden: files on a model with no Avo resource, and files whose record was removed with `delete` or `delete_all`. Files attached to no record stay shared with everyone the library is `visible` to.

Nothing changes in an app with no authorization client.

### Action Required

If you use the Media Library with an authorization client, add a [`download_<field>?`](./authorization.html#attachments) method to the policy of every resource whose files should show there. A policy without it refuses, as it does for the field's Download button, whether [`explicit_authorization`](./authorization.html#explicit-authorization) is on or off, and those files leave the Media Library.

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def download_cover_photo? # [!code ++]
    show? # [!code ++]
  end # [!code ++]
end
```

Then sign in as a user with a narrow policy and check that the files they need are still listed. A file missing from the list is attached to a record that is outside that user's policy scope or refuses one of the two methods, or to a model with no resource.

There is no switch that brings the old behavior back. To give a group of users every file again, widen their policy scope, `show?` and `download_<field>?` on the records those files are attached to.

</Option>

## Upgrade to 3.35.3

<Option name="A record created through a parent is attached only from that parent's panel">

### Breaking Change

A record created from an association panel's **Create new** button is attached to the parent its form names in the `via_*` params only when the parent's resource has a panel for it over that association and the user may create from that panel, as [`create_{association}?`](./authorization.html#create_association) decides. A `has_one` panel counts only while it is visible and empty. `create?` is then asked again with the parent set. Before, the `via_*` params could name any parent over any `belongs_to`, and the parent was written after the form's fields, past a `disabled` field or one the resource doesn't declare. The advisory is [GHSA-588g-rm6g-9xrw](https://github.com/avo-hq/avo/security/advisories/GHSA-588g-rm6g-9xrw).

### Action Required

None for the panels' own **Create new** buttons. A link you build yourself with `via_record_id` to a parent whose resource has no such panel now creates the record without that parent, unless the record's own `belongs_to` field is editable on the form, which then posts it. Over a join table (`has_many :through`, `has_and_belongs_to_many`) the link has to carry the same `via_relation` as the panel's own.

</Option>

## Upgrade to 3.35.2

<Option name="An action's name renders as text unless it is a safe string">

### Breaking Change

The Actions dropdown now shows an action's [`name`](./actions/customization.html#name) as text. Before, it printed the string as HTML, so a `name` block that built the text from record data let markup stored in a record run as script for whoever opened the page. The label of a `link_to` inside a custom controls [`list`](./customizable-controls.html#list) follows the same rule. HTML still works when the value is a safe string. The advisory is [GHSA-763x-5938-qwp2](https://github.com/avo-hq/avo/security/advisories/GHSA-763x-5938-qwp2).

### Action Required

Search your actions for a `self.name` that contains HTML, and your control blocks for a `link_to` label inside a `list` that does. Each one now shows its tags in the dropdown. Mark the markup you wrote yourself with `.html_safe`:

```ruby
# app/avo/actions/release_fish.rb
self.name = "Release <strong>now</strong>" # [!code --]
self.name = "Release <strong>now</strong>".html_safe # [!code ++]
```

Never call `.html_safe` on a string that interpolates record data. Build that one with Rails helpers, which escape the record text:

```ruby
# app/avo/actions/release_fish.rb
self.name = -> { "Release <strong>#{record.name}</strong>" } # [!code --]
self.name = -> { safe_join(["Release ", tag.strong(record.name)]) } # [!code ++]
```

A name with no HTML in it needs no change.

</Option>

## Upgrade to 3.34.0

<Option name="Avo 3 works with pagy `43`">

### What changed

Avo 3 used to require pagy below `43`. From 3.34.0 it works with pagy `7` to `9` and with pagy `43`, and it sets no upper bound on pagy. Avo's index pages, associations and Media Library paginate the same way on every version.

This means `bundle update avo` can now move your app from pagy `9` to pagy `43`. Most apps need nothing else. The cases below need a line in your `Gemfile` first.

### Action Required

**If your app runs on Rails 8.0, 7.1, 7.0 or 6.1, or on Rails 7.2 below 7.2.4**, keep json below `3`. Pagy `43` depends on json, so Bundler can install json `3`, and the JSON encoder of those Rails versions raises `ArgumentError` with json `3`. Rails 7.2.4 and later, and Rails 8.1, work with json `3`.

```ruby
# Gemfile
gem "json", "< 3"
```

**If your own code uses pagy** (`Pagy::Backend`, `Pagy::Frontend`, `pagy_nav` and the other pagy `9` helpers), keep pagy `9` until you move that code to the pagy `43` API. Pagy `43` removed those modules and helpers.

```ruby
# Gemfile
gem "pagy", "~> 9.4"
```

Pin pagy `9` the same way in two more cases.

- You followed the [REST API integration guide](./guides/rest-api-integration) and override `pagy_get_items` or `pagy_get_vars`. Pagy `43` no longer calls them.
- Your app runs on Ruby `3.2`. Ruby `3.2` can install pagy up to `43.4.4`, which is affected by the pagy advisory [GHSA-2xmw-f8j8-wfxc](https://github.com/advisories/GHSA-2xmw-f8j8-wfxc). Avo's own use of pagy isn't exposed to it, but your own code might be.

**If you ejected `Avo::PaginatorComponent`** and move to pagy `43`, replace `helpers.pagy_info` with `helpers.avo_pagy_info` and `helpers.pagy_nav` with `helpers.avo_pagy_nav` in your copy. They take the same arguments and work with every pagy version Avo supports.

**If you set the pagination `size` as an Array**, like `[1, 2, 2, 1]`, consider a number instead. Pagy `43` only takes a number of page links, so Avo converts the Array (`[1, 2, 2, 1]` becomes `9`) and the links can differ slightly from pagy `9`.

Apps on Ruby `3.1` stay on pagy `9.4`, because pagy `43` needs Ruby `3.2` or later.

</Option>

## Upgrade to 3.32.4

<Option name="`config.visible` now controls Media Library access, not just the menu item">

### Breaking Change

`Avo::MediaLibrary.configuration.visible` used to hide the sidebar item and the rich text editor button while leaving every Media Library route reachable by URL. It is now enforced on the routes as well: a user the block returns `false` for gets a 404 from `/media-library` and `/attach-media`.

This closes [GHSA-cff8-4h3c-9r4q](https://github.com/avo-hq/avo/security/advisories/GHSA-cff8-4h3c-9r4q), where any authenticated Avo user could browse, rename and permanently delete every Active Storage blob in the application.

### Action Required

**If you set `config.visible`**, check that it returns `true` for everyone who is meant to use the Media Library, including through the rich text editors. Anyone it rejects now loses access entirely rather than only losing the menu item.

**If you don't set it**, nothing changes on upgrade — `visible` defaults to `true`. That also means the Media Library stays available to every user who can sign in to Avo, so set it if that isn't what you want:

```ruby
# config/initializers/avo.rb
if defined?(Avo::MediaLibrary)
  Avo::MediaLibrary.configure do |config|
    config.visible = -> { Avo::Current.user.is_developer? }
  end
end
```

</Option>


## Upgrade to 3.22.0

<Option name="External image field options now apply to all views">

### Breaking Change

Previously, the external image field options (`width`, `height`, `radius`) were only applied on the Index view. Starting with version 3.22, these options now apply to **all views**.

### Action Required

**Review all external image fields** in your application to verify if this change affects your app's behavior or styling.

### Maintaining Previous Behavior

If you want to maintain the previous behavior where options only applied to the Index view, you need to update your external image fields to use conditional logic with procs:

```ruby
# Before (3.21 and earlier) - options only applied to Index view
field :logo, as: :external_image, width: 40, height: 40, radius: 4

# After (3.22+) - to maintain the same behavior, use conditional procs
field :logo, as: :external_image,
  width: -> { view.index? ? 40 : nil },
  height: -> { view.index? ? 40 : nil },
  radius: -> { view.index? ? 4 : nil }
```

Alternatively, if you want different styling for different views, you can now specify them conditionally:

```ruby
field :logo, as: :external_image,
  width: -> { view.index? ? 40 : 150 },
  height: -> { view.index? ? 40 : 150 },
  radius: -> { view.index? ? 4 : 12 }
```

For more details on using execution context with external image fields, refer to the [external image field documentation](./fields/external_image.html).

</Option>

<Option name="decorate option deprecated in favor of format_display_using">

### Breaking Change

The `decorate` option has been deprecated in favor of `format_display_using`. This change was made to maintain consistency with the new [`format_{view}_using`](./field-options.html#format_view_using) enhancement that provides specific formatting options for different views.

### Action Required

Replace all instances of `decorate` with `format_display_using` throughout your application.

### Steps to Update

Perform a global search and replace in your codebase:

```ruby
# Before
field :is_writer, as: :text, decorate: -> { value.present? ? '👍' : '👎' }

field :company_url,
  as: :text,
  decorate: -> {
    link_to(value, value, target: "_blank")
  } do
  main_app.companies_url(record)
end

# After
field :is_writer, as: :text, format_display_using: -> { value.present? ? '👍' : '👎' }

field :company_url,
  as: :text,
  format_display_using: -> {
    link_to(value, value, target: "_blank")
  } do
  main_app.companies_url(record)
end
```

The functionality remains exactly the same - both options format field values only for display views (index and show), leaving form views unaffected.

</Option>

## Upgrade to `avo-kanban` `0.1.18`

### TL;DR

`resource.title` is now used consistently across the Kanban board for all display purposes.

**Action required:**
Remove `to_combobox_display` from all models and transfer its logic to `resource.title`.

---

### Changes

**1. Removed `to_combobox_display` usage**
- This method can now be removed from the model.
- Instead, the `resource.title` is being used for display purposes.
- **Action required:** Remove `to_combobox_display` from all models, *but only* if it's used exclusively for Avo Kanban. If it's used elsewhere, keep it.
- Ensure that `resource.title` is configured consistently using the same logic previously implemented in `to_combobox_display`.

For example:

```ruby
# app/models/car.rb
class Car < ApplicationRecord
  # Remove this and configure the resource.title instead
  def to_combobox_display # [!code --]
    "#{make} #{model}" # [!code --]
  end # [!code --]
end

# app/avo/resources/car.rb
class Avo::Resources::Car < Avo::BaseResource
  self.search = {
    query: -> {
      query.ransack(id_eq: params[:q], make_i_cont: params[:q], model_i_cont: params[:q], m: "or").result(distinct: false)
    }
  }

  # Same logic as in the model, but accessed through the record.make and record.model
  self.title = -> { "#{record.make} #{record.model}" } # [!code ++]

  def fields = discover_columns
end
```

**2. Added validation for item and column IDs before sending requests**
- Previously, a request to add items was being triggered when the combobox input lost focus, even when no column ID was present.
- This led to incomplete data being sent to the server, resulting in a 500 error.
- **Action required:** None, this is an internal fix to prevent malformed requests.

**3. Using `resource.title` instead of `record.name` for display** each item title on the columns.
- Rendering was breaking in some cases because certain models did not implement the `name` method.
- Switching to `resource.title` resolves this issue.
- **Action required:** None, this was a fix. Just ensure `resource.title` is properly configured, as it will now be the display value.

## Upgrade to 3.18.0

<Option name="read_only and disabled options on has_one fields">

The `read_only` and `disabled` options were interfering with the rendering of attach/create buttons on `has_one` fields, while leaving other association fields like `has_many` unaffected. To preserve consistency, these options have been excised from the attach/create functionality. The attach/create operations are now controlled exclusively by authorization.

### Breaking Changes

- The `read_only` and `disabled` options no longer influence the behavior of `has_one` fields.
- Attach/create actions are now controlled solely via authorization. For further details, refer to:
  - [attach_{association}?](https://docs.avohq.io/3.0/authorization.html#attach_association)
  - [create_{association}?](https://docs.avohq.io/3.0/authorization.html#create_association)

### Steps to Update

Please **search for all `has_one` fields** that still utilize the `read_only` or `disabled` options and update them with the appropriate authorization methods as outlined above.

</Option>

<Option name="Avo's mounting point update">

We have refactored how Avo and its engines are mounted, eliminating the need for options like `mount_avo_engines` and custom engine mounting via `Avo.mount_engines`.

As a result, both `mount_avo_engines` and `Avo.mount_engines` are now obsolete. The new mounting approach simplifies integration and removes the need for custom logic.

### Breaking Change
- `mount_avo_engines` and `Avo.mount_engines` are obsolete and should no longer be used.
- Replace Avo mounting point with the new `mount_avo` approach.

### Steps to Update
1. **Remove all references** to `mount_avo_engines` and `Avo.mount_engines` from your application.
2. **Update your `routes.rb` file** by replacing:
   - `mount Avo::Engine, at: Avo.configuration.root_path` → with → `mount_avo`
   - If using a custom path (`mount Avo::Engine, at: "custom/path"`), replace it with `mount_avo at: "custom/path"`

By following these steps, your application will be fully compatible with the new mounting strategy.


```ruby
# config/routes.rb
Rails.application.routes.draw do
  mount Avo::Engine, at: Avo.configuration.root_path # [!code --]
  mount_avo # [!code ++]
end
```


```ruby
# config/routes.rb
Rails.application.routes.draw do
  mount Avo::Engine, at: "custom/path" # [!code --]
  mount_avo at: "custom/path" # [!code ++]
end
```

</Option>

<Option name="Preview Policy">

As of <Version version="3.18.0" />, a new policy method is available: `preview?`.

This method determines whether a preview request is authorized.

**Breaking Change:** Previously, the preview endpoint was always authorized.
Now, access is denied unless the `preview?` policy method explicitly returns `true`.

### Steps to Update

To maintain the previous behavior of preview fields, add the `preview?`
method returning `true` in your base policy class:

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy
  def preview? = true
end
```

You can now refine this method to restrict access for specific users or even default it to `false`. The example above simply ensures that behavior remains unchanged after upgrading.

</Option>

<Option name="Deprecation of row">

The `row` DSL has been available but undocumented for some time. As of <Version version="3.18.0" />, it has been officially deprecated in favor of `cluster`, which is now properly documented [here](./resource-clusters.html).

### Steps to Update

Replace all `row do` with `cluster do`.

```ruby
# app/avo/resources/user.rb
class Avo::Resources::Person < Avo::BaseResource
  def fields
    panel "Address" do
      row do # [!code --]
      cluster do # [!code ++]
        field :street_address, stacked: true do
          "1234 Elm Street"
        end

        field :city, stacked: true do
          "Los Angeles"
        end

        field :zip_code, stacked: true do
          "15234"
        end
      end
    end
  end
end
```

</Option>


## Upgrade from 3.16.2 to 3.16.3

<Option name="Row controls configuration">

This release introduces a breaking change to the way resource row controls configuration is handled. If you previously customized row controls placement, you'll need to update your configurations to match the new API.

### What changed?

The previous configuration methods have been replaced with a new structure to provide better flexibility and consistency.

#### Previous configuration (obsolete)

Global configuration:
```ruby{3}
# config/initializers/avo.rb
Avo.configure do |config|
  config.resource_controls_placement = :left
end
```

Resource configuration:
```ruby{3}
# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.controls_placement = :left
end
```

#### New configuration
Global configuration:
```ruby{3-5}
# config/initializers/avo.rb
Avo.configure do |config|
  config.resource_row_controls_config = {
    placement: :left,
  }
end
```

Resource configuration:
```ruby{3-5}
# app/avo/resources/user.rb
class Avo::Resources::User < Avo::BaseResource
  self.row_controls_config = {
    placement: :left,
  }
end
```

</Option>

<Option name="Associations Fields Structural Updates">

We've introduced enhancements and adjustments to the association fields (`has_many`, `has_and_belongs_to_many`, etc.) to improve functionality, maintainability, and consistency. While these changes are not breaking, it's important to be aware of the following:

- **Customizations & Monkey Patches**: If you've implemented any monkey patches or custom overrides for association fields or their related classes, ensure these customizations still function as intended.
- **Impact Areas**: These adjustments might affect areas where the internal structure or behavior of association fields was previously relied upon. Although core functionality remains intact, custom modifications may require a review.

**Recommended Actions**:
- Audit any custom patches or overrides tied to association fields.
- Test the relevant functionality in your project after upgrading.

For additional context and technical details, refer to the related pull request: [#3469](https://github.com/avo-hq/avo/pull/3469).

</Option>

## Upgrade from 3.16.1 to 3.16.2

<Option name="markdown renamed to easy_mde">

We added a new GitHub-inspired `markdown` field which supports ActiveStorage and gives us better control over the whole experience.

This lead to us renaming the old `markdown` field to `easy_mde` and naming this new one `markdown`.
If you'd like your app to work the same as before, rename all your `:markdown` field to `:easy_mde`.
Otherwise leave them like that and enjoy the new field.

</Option>

## Upgrade from 3.15.3 to 3.15.4

The `config.cache_resource_filters` option is now **obsolete** and has been replaced with `config.persistence`. If you previously had:

```ruby
config.cache_resource_filters = true
```

You should update your configuration to:

```ruby
config.persistence = { driver: :session }
```

This updated setting preserves the same behavior, ensuring resource filters and association pagination states persist across requests for a consistent user experience. For additional details, refer to the [`persistence` documentation](./customization.html#persistence).

---

### Persistent Pagination Behavior

By default, pagination settings for associations are no longer stored in the session. If your application requires persistent pagination, you must explicitly enable the `persistence` configuration:

```ruby
Avo.configure do |config|
  config.persistence = { driver: :session }
end
```

---

:::warning
**Important**:
When enabling this feature, it is strongly recommended to **update the session store** to avoid potential cookie overflow errors. The default Rails **cookie store** has a size limit of 4096 bytes, and persisting multiple pagination states or filters can exceed this limit. For more information, refer to the [`persistence` configuration documentation](./customization.html#persistence).
:::

## Upgrade from 3.14.0 to 3.14.1

We’ve introduced the [`associations_lookup_list_limit`](customization.html#associations_lookup_list_limit) configuration option to prevent crashing when listing associations on large collections. The new default limit is set to a `1000` records.

```ruby
config.associations_lookup_list_limit = 1000
```

## Upgrade from 3.13.6 to 3.13.7

The `implicit_authorization` option has been renamed to `explicit_authorization` to better align with the feature's functionality. The underlying logic remains unchanged, so you only need to perform a rename if you're already using it.

```ruby
config.implicit_authorization = true # [!code --]
config.explicit_authorization = true # [!code ++]
```


## Upgrade from 3.13.3 to 3.13.4

<Option name="`implicit_authorization`">

:::warning Option Renamed
<VersionReq version="3.13.7" /> this option was renamed to `explicit_authorization`.
:::

We’ve introduced the [`implicit_authorization`](authorization.html#explicit_authorization) configuration option to enhance the security of your applications. This option allows you to define how missing policy classes or methods are handled. When set to `true`, any action without an explicitly defined policy will automatically be denied, ensuring that unprotected actions are not unintentionally accessible. This new behavior offers a more secure approach for authorization.

For new applications, [`implicit_authorization`](authorization.html#explicit_authorization) is enabled by default, but existing applications will retain the legacy behavior (`false`), allowing missing policies or methods to authorize actions. We encourage you to adopt this new setting by enabling [`implicit_authorization`](authorization.html#explicit_authorization), as it provides greater control over your authorization flow and reduces the risk of unauthorized access due to missing policies. Before enabling it, be sure to review your policy classes to ensure all necessary methods are defined, preventing any unintended access restrictions.

We highly recommend taking a moment to read through the entire [`implicit_authorization`](authorization.html#explicit_authorization) documentation section before making any changes. Understanding this feature is crucial to ensuring your application's security and functionality, so don’t skip it!
</Option>


## Upgrade from 3.11.7 to 3.11.8
<Option name="Dynamic filters query">

<VersionReq version="3.11.8" /> the default filtering system is no longer applied when a `query` is specified on a dynamic filter.

</Option>

## Upgrade from 3.10.10 to 3.11.3
<Option name="Unexpected behavior">

Between versions <Version version="3.10.10" /> and <Version version="3.11.2" /> you might encounter some unexpected behavior, such as issues with applying dynamic filters or duplicated flash messages. This occurs specifically when the cookie that stores the sidebar status (open/close) is missing.

However, if the browser already has this cookie from a previous interaction, the issue does not occur.This issue is resolved <VersionReq version="3.11.3" />, so we recommend updating directly to that version.
</Option>

## Upgrade from 3.10.9 to 3.10.10
<Option name="Array filter">

Custom dynamic filter type `array` was duplicated and is now obsolete in favor of `tags`.

```ruby
def filters
  dynamic_filter :the_filter,
    type: :array # [!code --]
    type: :tags # [!code ++]
```
</Option>

## Upgrade from 3.10.6 to 3.10.7
<Option name="Boolean field">

In versions lower than <Version version="3.10.6" />, boolean fields with a `nil` value were represented by a red X, which could be misleading. <VersionReq version="3.10.7" /> when a boolean field has a `nil` value, it is displayed with a dash (`—`) instead of a red X.
</Option>

<!-- ## Rails 8 support -->

## Upgrade from 3.10 to 3.11

### Actions no longer need to be registered inside actions method

Actions inside customizable blocks no longer need to be declared in the `actions` method.

```ruby
# Before

class Avo::Resources::Fish < Avo::BaseResource
  self.title = :name

  self.show_controls = -> do
    # In order to use it here
    action Avo::Actions::ReleaseFish, style: :primary, color: :fuchsia, arguments: {
      action_on_show_controls: "Will use this arguments"
    }
  end

  # 👇 Also declare it here 👇
  def actions
    action Avo::Actions::ReleaseFish, style: :primary, color: :fuchsia, arguments: {
      action_on_show_controls: "Will use this arguments"
    }
  end
end

# After

class Avo::Resources::Fish < Avo::BaseResource
  self.title = :name

  self.show_controls = -> do
    # In order to use it here
    action Avo::Actions::ReleaseFish, style: :primary, color: :fuchsia, arguments: {
      action_on_show_controls: "Will use this arguments"
    }
  end

  # 👇 No need to declare it here 👇
  def actions
  end
end
```

## Upgrade from 3.9.2 to 3.10
Deprecated [`fetch_labels`](fields/tags#fetch_labels) option in favor of [`format_using`](fields/tags#format_using) on tags field.

## Upgrade from 3.9.1 to 3.9.2

We tweaked the way `locales` and i18n work with Avo.
In theory nothing should change in your setup, but please read [the guide](./i18n) once more to see how it works.

## Upgrade from 3.7.4 to 3.9.1

:::warning Update to Rails 7.2 or greater
Rails 7.1 has a [bug](https://github.com/rails/rails/issues/51910) ([explanation](https://github.com/avo-hq/avo/issues/2844)) which would break path helpers for nested mounted engines.
:::

### Steps to update

1. Update `avo`, `avo-pro`, or `avo-advanced` to version `3.9.1`
2. Update `rails` to at least `7.2.0.beta2` (or greater when available)
3. Run `bundle update rails avo-advanced`

```ruby
# Gemfile

# Use Rails 7.2 or greater
gem "rails", ">= 7.2.0.beta2"

# or

# You can also run off `main`
gem "rails", github: "rails/rails", branch: "main"

# Update Avo
gem "avo-advanced", ">= 3.9.1"

# Use `ransack` version `4.2.0` for searching
gem "ransack", ">= 4.2.0"

# This version of acts-as-taggable-on is compatible with
# Follow this PR to get the fix in the library
# https://github.com/mbleigh/acts-as-taggable-on/pull/1126
gem "acts-as-taggable-on", github: "avo-hq/acts-as-taggable-on"
```

```bash
bundle update rails avo-advanced
```

## Skip versions 3.8.x and 3.9.0

From Avo 3.7.4 you should update straight to `3.9.1`.
The other intermediary versions introduced a bug when we tried to improve support for Rails 7.1+

More on that on this [issue](https://github.com/avo-hq/avo/issues/2844).

## Upgrade from 3.6.1 to 3.6.2

<Option name="Cache">

From version `3.6.1` to version `3.6.2` table cache logic suffered some changes. Old cached table may break with this change, we recommend to clear cache on production after upgrade (`Rails.cache.clear`).

Versions `3.6.2` / `3.6.3` have some issues around cache, we recommend to upgrade directly to `3.6.4`.
</Option>

## Upgrade from 3.5.4 to 3.5.5
<Option name="Record errors">

With version `3.5.5` we introduced a stricter error check. Now when the record has any error attached the save action will fail automatically. This allow you to do things like:

```ruby
before_update do
  if validation_fail?
    errors.add(:field_id, "Error message")
  end
end
```

</Option>

## Upgrade from 3.4.2 to 3.4.3
<Option name="`turbo` configuration">

In version `3.4.2` we introduced turbo configuration with `instantclick` option. We decided that `instant_click` is a more appropriate name.

```ruby
config.turbo = {
  instantclick: true  # [!code --]
  instant_click: true # [!code ++]
}
```
</Option>

## Upgrade from 3.4.1 to 3.4.2
<Option name="Basic Filters URL param changed to `encoded_filters`">

When we added the [Dynamic Filters](./dynamic-filters) feature, by mistake we introduced a bug where you couldn't use the [Basic](./basic-filters) and [Dynamic Filters](./dynamic-filters) together because they are both using the `filters` URL param.

This is not what we intended.

To fix this we are changing the URL param of the Basic Filters from `filters` to `encoded_filters` so now you can have a URL with both filters.

```md
# Before
https://example.com/avo/resources/users?filters[first_name][contains][]=Jason&page=1&filters=eyJBdm86OkZpbHRlcnM6OklzQWRtaW4iOlsiYWRtaW5zIl19

# After
https://example.com/avo/resources/users?filters[first_name][contains][]=Jason&page=1&encoded_filters=eyJBdm86OkZpbHRlcnM6OklzQWRtaW4iOlsiYWRtaW5zIl19
```
### What to do?

If you have hardcoded links where you reference the `filters` param, change that to `encoded_filters`.
These links might be in Tools, Resource Tools, Menu Items, or regular view partials (yes, basically anywhere you might have added them 🫤).

A quick search through your codebase should reveal them.
</Option>

<Option name="Add `active_record_extended` gem to your `Gemfile`">

In order to extend Avo's filtering capabilities for arrays and tags fields, we use the [`active_record_extended`](https://github.com/GeorgeKaraszi/ActiveRecordExtended) gem.

This gem uses postgres and was breaking for those who use any other database like `sqlite`.

If you want to keep `Contained in` option on arrays and tags filters you should include the `active_record_extended` gem to your `Gemfile`.
</Option>

<Option name="Multiple action flux">

First iteration of multiple action flux was using `redirect_to` with `turbo_frame: "actions_show"`. With the update to turbo 8 the redirect was giving some troubles and we decided that is time to improve this experience with a proper response type, [`navigate_to_action`](actions/execution.html#navigate_to_action).

If you have a multiple action flux implemented with `redirect_to` you should change it to [`navigate_to_action`](actions/execution.html#navigate_to_action).

</Option>

<Option name="Action `link_arguments` method">

Action `link_arguments` method handles the `arguments` encoding and encryption internally now so you only need to pass the `arguments` as a hash and the returned `path` will already include the encoded arguments.

```ruby{20,21,22,23,25}
field :name,
  as: :text,
  filterable: true,
  name: "name (click to edit)",
  only_on: :index do

  arguments = Base64.encode64 Avo::Services::EncryptionService.encrypt( # [!code --]
    message: {                                                          # [!code --]
      cities: Array[resource.record.id],                                # [!code --]
      render_name: true                                                 # [!code --]
    },                                                                  # [!code --]
    purpose: :action_arguments                                          # [!code --]
  )                                                                     # [!code --]

  arguments = {                                                         # [!code ++]
    cities: Array[resource.record.id],                                  # [!code ++]
    render_name: true                                                   # [!code ++]
  }                                                                     # [!code ++]

  path, data = Avo::Actions::City::Update.link_arguments(
    resource: resource,
    arguments: arguments
  )

  link_to resource.record.name, path, data: data
end
```

</Option>

<Option name="`resource.record` or `record` as `nil` on visibility blocks">

You may notice that `resource.record == nil` on some visibility blocks. That happens when evaluating the field visibility to render header columns. On index, there is no record.

This is a consequence of a bug fix where `resource.record` was wrongly storing the last record of the index table.

Check [this discussion](https://github.com/avo-hq/avo/issues/2544) for more details
</Option>

## Upgrade from 3.3.0 to 3.4.0

Ruby 3.0 is end-of-life and we pushed some code that only works with Ruby 3.1.

## Upgrade from 3.2.2 to 3.3.0
<Option name="`may_download_file` deprecated">

Actions now fully operate with turbo leading to the deprecation of `may_download_file` option. It can be safely removed from all actions.
</Option>

<Option name="Status field `failed_when` and `loading_when` default to and empty array">

We found [some issues](https://github.com/avo-hq/avo/pull/2316) with declaring defaults to `failed_when` and `loading_when` field options so we are now defaulting them to empty arrays.

If you need that behavior back, add it to your fields.

```ruby{3,4}
field :status,
  as: :status,
  failed_when: [:failed],
  loading_when: [:waiting, :running]
```
</Option>

<Option name="Scopes namespace change">

Scopes changed namespace from `Avo::Pro::Scopes` to `Avo::Advanced::Scopes`.
</Option>

<Option name="TailwindCSS integration">

The symlink generated by `avo:sym_link` task was renamed from `tmp/avo/base.css` to `tmp/avo/avo.base.css`. If your application has the TailwindCSS integration generated before Avo `3.3.0` you should replace `@import '../../../../tmp/avo/base.css';` with `'../../../../tmp/avo/avo.base.css';` in `app/assets/stylesheets/avo/avo.tailwind.css`.

```css
/* app/assets/stylesheets/avo/avo.tailwind.css */

@import '../../../../tmp/avo/base.css'; // [!code --]
@import '../../../../tmp/avo/avo.base.css'; // [!code ++]
```
</Option>

## Upgrade from 3.1.3 to 3.1.4

<Option name="`Avo::Filters::BaseFilter.decode_filters`">

We removed the rescue that would return `{}` on parsing error. This rescue block was occasionally concealing pertinent errors. Ensure that when invoking `Avo::Filters::BaseFilter.decode_filters` the argument is not `nil` and has been encoded using the `Avo::Filters::BaseFilter.encode_filters` method.
</Option>

## Upgrade from 3.0.1.beta24 to 3.0.2

<Option name="Sidebar should be declared inside a panel">

We introduced the `main_panel` option and also refactored the way that fields are fetched from the resource, now we allow multiple sidebars per panel but each sidebar should be defined inside a `panel` or `main_panel` block.

We suggest to read [panels](resource-panels) and [sidebars](resource-sidebar) sections for more information and to be aware of the new possibilities.
</Option>

<Option name="Dashboards visibility and authorization">

Previously, if the `visible` attribute was set to `false` on dashboards, visiting them was impossible because the controller would trigger a "Not found" error. In cases where `authorize` returned `false`, the controller would block access but still keep the dashboard visible.

This behavior has been enhanced. Now, even if `visible` is set to `false`, the dashboard remains accessible but won't appear in the menu. Additionally, if `authorize` returns `false`, the dashboards are now hidden.
</Option>

<Option name="Actions">

We've internally implemented some changes around actions to resolve certain bugs. No action is needed from your end, but if you happen to notice any anomalies in the actions flow, please get in touch with us so we can address them promptly. Thank you.
</Option>

<Option name="Attachments eager load">

Attachments are no longer automatically eager loading. If you want to eager load attachments there are at least two ways:

### Use [`self.includes`](resources.html#self_includes) option

```ruby
class Avo::Resources::PhotoComment < Avo::BaseResource
  self.includes = [:user, [photo_attachment: :blob]]

  def fields
    field :user, as: :belongs_to
    field :photo, as: :file, is_image: true
  end
```

### Use [`self.index_query`](customization.html#custom-scope-for-index-page) option
```ruby
class Avo::Resources::Product < Avo::BaseResource
   self.index_query = -> {
    query.includes image_attachment: :blob
  }

  def fields
    field :image, as: :file, is_image: true
  end
```

</Option>

## Upgrade from 3.0.1.beta23 to 3.0.1.beta24

<Option name="Cards">

With the new feature that allow [cards on resources](resources.html#cards)  we've realized that it's no longer logical to retain cards within the `Dashboard` namespace scope. Consequently, each card is now located within the `Avo::Cards` namespace.

```ruby
# Before
class Avo::Cards::AmountRaised < Avo::Dashboards::MetricCard
class Avo::Cards::ExampleAreaChart < Avo::Dashboards::ChartkickCard
class Avo::Cards::ExampleBarChart < Avo::Dashboards::ChartkickCard
# ...

# After
class Avo::Cards::AmountRaised < Avo::Cards::MetricCard
class Avo::Cards::ExampleAreaChart < Avo::Cards::ChartkickCard
class Avo::Cards::ExampleBarChart < Avo::Cards::ChartkickCard
# ...

```

</Option>

## Upgrade from 3.0.1.beta22 to 3.0.1.beta23

<Option name="Caching">

Since there are many available cache stores and we were allowing only few we changed the way of computing the cache store to be used by Avo.

One of our concerns was to maintain the status quo, but if you notice any caching issues there is a new configurable option [`config.cache_store`](cache#custom-selection) that allows you to tell Avo what `cache_store` to use.

Check [cache page](cache) for more details.

</Option>

## Upgrade from 3.0.1.beta8 to 3.0.1.beta9

<Option name="Heading as field">

Heading option changed declaration mode, one of the main reasons for this change is to be able to generate a clear `data-field-id` on the DOM

For more information about `heading` field syntax check [`heading` field's documentation](./fields/heading).
:::code-group
```ruby [Before]
heading "personal information"
heading "contact"
heading '<div class="underline uppercase font-bold">DEV</div>', as_html: true
```

```ruby [After]
field :personal_information, as: :heading       # data-field-id == "personal_information"
field :heading, as: :heading, label: "Contact"  # data-field-id == "heading"
field :dev, as: :heading, as_html: true, label: '<div class="underline uppercase font-bold">DEV</div>'
```
:::

</Option>

<Option name="Badge field `secondary` option renamed to `neutral`">

We believe that the term `neutral` better reflects the intended use.

:::code-group
```ruby {8} [Before]
field :stage,
  as: :badge,
  options: {
    info: [:discovery, :idea],
    success: :done,
    warning: "on hold",
    danger: :cancelled,
    secondary: :drafting
  }
```

```ruby {8} [After]
field :stage,
  as: :badge,
  options: {
    info: [:discovery, :idea],
    success: :done,
    warning: "on hold",
    danger: :cancelled,
    neutral: :drafting
  }
```
:::
</Option>

<Option name="Rename `link_to_resource` to `link_to_record`">

`link_to_resource` was renamed to `link_to_record`.
:::code-group
```ruby {3-4} [Before]
class Avo::Resources::User < Avo::BaseResource
  def fields
    field :id, as: :id, link_to_resource: true
    field :email, as: :gravatar, link_to_resource: true
  end
end
```

```ruby {3-4} [After]
class Avo::Resources::User < Avo::BaseResource
  def fields
    field :id, as: :id, link_to_record: true
    field :email, as: :gravatar, link_to_record: true
  end
end
```
:::
</Option>

## Upgrade from 3.0.1.beta5 to 3.0.1.beta6

<Option name="The status field changed behavior">

Before, for the status you'd set the `failed` and `loading` states and everything else fell under `success`. That felt unnatural. We needed a `neutral` state.
Now we changed the field so you'll set the `failed`, `loading`, and `success` values and the rest fall under `neutral`.

```ruby
# Before
field :status,
  as: :status,
  failed_when: :failed,
  loading_when: :loading

# After
field :status,
  as: :status,
  failed_when: :failed,
  loading_when: :loading
  success_when: :deployed # specify the success state
```
</Option>

---
feedbackId: 838
license: addon
addon_link: https://avohq.io/addons/dynamic-filters
outline: [2, 3]
api_docs: ./dynamic-filters-api.html
---

# Dynamic filters

Dynamic filters let users compose their own filtering on the <Index /> view. You declare which fields are filterable; Avo renders a filters bar where the user picks an attribute, a condition (`Contains`, `Is`, `>=`, `Is null`, …), and a value — and can stack as many conditions as they need. Queries are built with [Ransack](https://github.com/activerecord-hackery/ransack) behind the scenes, except the [belongs to filter](./dynamic-filters-api.html#belongs-to), which builds its own.

```ruby{4-6}
# app/avo/resources/project.rb
class Avo::Resources::Project < Avo::BaseResource
  def fields
    field :name, as: :text
    field :status, as: :status, filterable: true
    field :stage, as: :badge, filterable: true
    field :country, as: :country, filterable: true
  end
end
```

With no further configuration, each filterable field gets a [filter type inferred from its field type](./dynamic-filters-api#field-to-filter-mapping), a humanized label, a default icon, and that type's [default conditions](./dynamic-filters-api#filter-types-and-their-conditions). The filters bar is always visible on the resources where at least one field is filterable.

With more than two filters to pick from, the "Add filter" menu opens on a search box. Type part of a name and press Enter to add the first match. Letters can be skipped, so "cratd" still finds "Created at". <VersionReq package="avo-dynamic_filters" version="4.5.3" />

## Authorize the attributes for Ransack

Since Ransack builds the queries, every filterable attribute must be present in the model's `ransackable_attributes` list. A [belongs to filter](./dynamic-filters-api.html#belongs-to) is the exception, because it builds its own query.

```ruby{3,11}
# app/models/project.rb
class Project < ApplicationRecord
  def self.ransackable_attributes(auth_object = nil)
    ["status", "stage", "country"] # the array items should be strings not symbols
  end
end

# Or authorize ALL attributes at once

class Project < ApplicationRecord
  def self.ransackable_attributes(auth_object = nil)
    authorizable_ransackable_attributes
  end
end
```

:::warning
Ensure the array items are strings, not symbols.
:::

## How conditions combine

When multiple filters are applied:

- Filters on the **same attribute** are combined with `OR`
- Filters on **different attributes** are combined with `AND`

For example, two filters on `name` (one for "John", one for "Jane") find records where the name is either "John" `OR` "Jane". A filter on `name` for "John" plus a filter on `status` for "active" finds records where the name is "John" `AND` the status is "active".

Negative conditions read the other way: several `Is not` or `Does not contain` values on one attribute are combined with `AND`, so the records match none of them.

## Filter types

The filter type determines the input the user sees and the conditions they can choose from. A [text](./dynamic-filters-api#text) filter renders a text input with conditions like `Contains` or `Starts with`; a [number](./dynamic-filters-api#number) filter renders a number input with `=`, `>`, `<=`, and so on.

There are nine types: [`:boolean`](./dynamic-filters-api#boolean), [`:date`](./dynamic-filters-api#date), [`:date_time`](./dynamic-filters-api#date), [`:time`](./dynamic-filters-api#date), [`:number`](./dynamic-filters-api#number), [`:select`](./dynamic-filters-api#select), [`:text`](./dynamic-filters-api#text), [`:tags`](./dynamic-filters-api#tags), and [`:belongs_to`](./dynamic-filters-api#belongs-to). Each type's conditions, icons, and quirks are cataloged in the [API reference](./dynamic-filters-api.html#filter-types-and-their-conditions).

Avo picks the type automatically from the field type — a `boolean` field gets a boolean filter, a `badge` field gets a select filter, and so on, falling back to text. The full mapping is in the [API reference](./dynamic-filters-api#field-to-filter-mapping), and you can always override it with the [`type`](./dynamic-filters-api#type) option.

## Customize a filter

The automatic filters are deliberately strict — one filter per field, targeting that field's column with default conditions. When you need more control, or a filter that isn't bound to a field at all, define a custom dynamic filter. There are two equivalent ways:

**1. Turn the field's `filterable` option into a hash:**

```ruby
field :first_name,
  as: :text,
  filterable: true # [!code --]
  filterable: {label: "Name", icon: "avo/font"} # [!code ++]
```

**2. Call `dynamic_filter` inside the resource's `filters` method** — no field required:

```ruby
def filters
  dynamic_filter :first_name, label: "Name", icon: "avo/font"
end
```

Every option — [`label`](./dynamic-filters-api#label), [`icon`](./dynamic-filters-api#icon), [`type`](./dynamic-filters-api#type), [`conditions`](./dynamic-filters-api#conditions), [`query`](./dynamic-filters-api#query), [`query_attributes`](./dynamic-filters-api#query_attributes), [`options`](./dynamic-filters-api#options), [`suggestions`](./dynamic-filters-api#suggestions), and the rest — works as a key in the `filterable` hash and as a keyword argument to `dynamic_filter` alike. The [API reference](./dynamic-filters-api.html) documents them all.

:::info Filters order
Filters defined with `dynamic_filter` respect their definition order and render first in the list. Filters declared through the field's `filterable` option follow, sorted by label.
:::

:::warning Custom filter IDs
When a `dynamic_filter`'s ID doesn't match a database column, point it at the real column(s) with [`query_attributes`](./dynamic-filters-api#query_attributes):

```ruby
# The filter ID is custom_population, but it should query the population column.
dynamic_filter :custom_population, query_attributes: :population
```
:::

### Restrict or rename the conditions

Pass a [`conditions`](./dynamic-filters-api#conditions) hash to replace the type's default conditions, or an empty hash (`{}`) to hide the conditions dropdown entirely and always use the type's first default condition:

```ruby{3}
dynamic_filter :last_name,
  type: :select,
  conditions: {},
  options: User.pluck(:last_name).compact
```

<VersionReq package="avo-dynamic_filters" version="4.2.1" /> A [boolean](./dynamic-filters-api#boolean) filter never renders a value input, so its conditions carry the whole query. Name them however you like and read the user's pick back in [`query`](./dynamic-filters-api#query):

```ruby
dynamic_filter label: "Capital",
  type: :boolean,
  conditions: {
    capital: "Capital",
    not_capital: "Not capital"
  }.invert,
  query: -> { query.where(is_capital: filter_param.condition == "capital") }
```

### Write a custom query

By default, the chosen condition is applied to the filter's attribute via Ransack. Take over with the [`query`](./dynamic-filters-api#query) option:

```ruby{6-13}
dynamic_filter :first_name,
  conditions: {
    case_sensitive: "Is (case sensitive)",
    not_case_sensitive: "Is (case insensitive)"
  }.invert,
  query: -> {
    case filter_param.condition.to_sym
    when :case_sensitive
      query.where("name = ?", filter_param.value)
    when :not_case_sensitive
      query.where("LOWER(name) = ?", filter_param.value.downcase)
    end
  }
```

Inside the block you get `query`, `filter_param` (the filter's id, condition, and value), and everything on [`Avo::ExecutionContext`](./execution-context).

### Filter across multiple columns or associations

[`query_attributes`](./dynamic-filters-api#query_attributes) accepts several columns — the condition applies to any of them (`OR`):

```ruby
dynamic_filter :name,
  type: :text,
  query_attributes: [:first_name, :last_name]
```

Prefix an attribute with the association name to filter through a `belongs_to` (a Ransack feature):

```ruby
dynamic_filter label: "User (email & first_name)",
  icon: "heroicons/solid/users",
  query_attributes: [:user_email, :user_first_name]
```

### Pick related records {#pick-related-records}

<VersionReq package="avo-dynamic_filters" version="4.5.3" />

`filterable: true` on a `belongs_to` field gives a filter that searches the related records by name, so nobody has to know an id:

```ruby
# app/avo/resources/ticket.rb
field :user, as: :belongs_to, filterable: true
```

It uses the related resource's own search and policy scope. See [the belongs to filter](./dynamic-filters-api.html#belongs-to).

### Search a long list of options {#search-options}

<VersionReq package="avo-dynamic_filters" version="4.5.3" />

[`searchable: true`](./dynamic-filters-api.html#searchable) on a select filter lets the user type to narrow the options and pick several:

```ruby
field :country, as: :country, filterable: {searchable: true}
```

### Offer suggestions or fetch values from an API

Text and tags filters can suggest values as the user types — a static array, a proc, or, for tags filters, a [`fetch_values_from`](./dynamic-filters-api#fetch_values_from) URL that queries your own endpoint:

```ruby
dynamic_filter :first_name, suggestions: ["Avo", "Cado"]
```

See [`suggestions`](./dynamic-filters-api#suggestions) and [`fetch_values_from`](./dynamic-filters-api#fetch_values_from) for the accepted shapes, and the endpoint contract for API-backed suggestions.

### Apply instantly, without the Apply button

For select filters, combine [`apply_on_select`](./dynamic-filters-api#apply_on_select) and [`render_apply_button`](./dynamic-filters-api#render_apply_button) to filter as soon as the user picks a value:

```ruby{3-4}
dynamic_filter :category,
  type: :select,
  apply_on_select: true,
  render_apply_button: false
```

### Humanize the filter pills

Applied filters render as pills like "Is active **is true**". When raw values or auto-generated condition labels read poorly, override them with [`humanized_value`](./dynamic-filters-api#humanized_value) and [`humanized_condition`](./dynamic-filters-api#humanized_condition):

```ruby{4-11}
field :is_capital,
  as: :boolean,
  filterable: {
    humanized_value: -> {
      case filter.condition
      when "is_true"
        "yes"
      when "is_false"
        "no"
      end
    }
  }
```

## Keep a filter in the bar

<VersionReq package="avo-dynamic_filters" version="4.4.0" />

If people reach for a filter all the time, set [`pinned`](./dynamic-filters-api.html#pinned) on it. Its pill sits next to "Add filter" before anyone picks a value, and stays out of the URL until it is applied.

```ruby
# app/avo/resources/ticket.rb
field :status, as: :select, filterable: {pinned: true}
```

<Image src="/assets/img/4_0/dynamic-filters/pinned.webp" dark-src="/assets/img/4_0/dynamic-filters/pinned-dark.webp" width="2438" height="570" alt="Avo Tickets index with three pinned filters, Due on, Status and Urgent, as pills next to Add filter. Status is applied and reads Status, is, Open in separate segments; the table lists open tickets." />

## Try the new filter dropdown

<VersionReq package="avo-dynamic_filters" version="4.4.0" />

If you want dropdowns that fit each filter type and filter as you click, with no Apply button, turn on [`simple_filters`](./dynamic-filters-api.html#simple_filters). It is off by default and becomes the default in a future release.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  # ...
  config.dynamic_filters.simple_filters = true
end
```

<Image src="/assets/img/4_0/dynamic-filters/dropdown.webp" dark-src="/assets/img/4_0/dynamic-filters/dropdown-dark.webp" width="2438" height="604" alt="The Status pill's dropdown open on the Tickets index: an is condition menu next to the name, and a checklist of every status with a coloured dot. Open and In progress are ticked, the pill reads Open, In progress, and the table already shows only those tickets, with no Apply button." />

With it on, [`inline`](./dynamic-filters-api.html#inline) lays a pinned filter's control out in the bar ([`config.dynamic_filters.inline_filters = true`](./dynamic-filters-api.html#inline_filters) does it for every pinned filter), and [`presets`](./dynamic-filters-api.html#presets) sets the range buttons on a date filter. [The filter dropdown](./dynamic-filters-api.html#the-filter-dropdown) lists what each type shows.

```ruby
# app/avo/resources/ticket.rb
field :urgent, as: :boolean, filterable: {pinned: true, inline: true}
```

<Image src="/assets/img/4_0/dynamic-filters/inline.webp" dark-src="/assets/img/4_0/dynamic-filters/inline-dark.webp" width="2420" height="620" alt="Inline filters in the Tickets filter bar: Due on with its condition menu and date preset buttons; Status as a row of coloured chips with Open picked; Urgent as Urgent and Not urgent buttons with Urgent picked. The table lists urgent open tickets." />

## Configure the filters bar

The bar itself is configured globally under `config.dynamic_filters` in the initializer — the toggle button's label, whether the bar starts expanded, and the URL param it reads from:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.dynamic_filters.button_label = -> { I18n.t("my.filters") } # [!code focus]
  config.dynamic_filters.always_expanded = false
end
```

Pass `button_label` a proc rather than a string. The initializer runs once at boot, so a string is pinned for every request afterwards — see [`button_label`](./dynamic-filters-api#button_label). Also [`always_expanded`](./dynamic-filters-api#always_expanded) and [`param_key`](./dynamic-filters-api#param_key) in the API reference.

:::warning `Avo::DynamicFilters.configure` is deprecated
<VersionReq package="avo-dynamic_filters" version="4.4.0" /> The standalone `Avo::DynamicFilters.configure` block still works, but it logs a deprecation warning and will be removed in Avo 5. Move its options into `Avo.configure` as shown above. See the [upgrade guide](./upgrade.html#upgrade-to-avo-dynamic-filters-4-4-0).
:::

## Localization

Every built-in string in the filters bar resolves through `I18n` on each request, under the `avo.dynamic_filters.*` namespace. The gem ships English only — add a file per locale in your app, the same way you do for Avo's own `avo.*` keys.

Copy this tree, rename the root key to your locale, and translate the values:

```yaml
# config/locales/avo.dynamic_filters.sv.yml
sv:
  avo:
    dynamic_filters:
      apply: Apply
      remove_filter: Remove filter
      remove_tag: Remove tag
      save_scope: Save scope
      conditions:
        defaults:
          array_contained_in: Contained in
          array_contains: Contain
          array_is: Are
          array_overlap: Overlap
          contains: Contains
          does_not_contain: Does not contain
          ends_with: Ends with
          gt: ">"
          gte: ">="
          is: Is
          is_blank: Is blank
          is_false: Is false
          is_not: Is not
          is_not_null: Is not null
          is_null: Is null
          is_present: Is present
          is_true: Is true
          is_within: Is within
          lt: "<"
          lte: "<="
          starts_with: Starts with
        date:
          gte: Is on or after
          lte: Is on or before
        number:
          is: "="
          is_not: "!="
      pill_conditions:
        defaults:
          array_contained_in: contained in
          array_contains: contain
          array_is: are
          array_overlap: overlap
          contains: contains
          does_not_contain: does not contain
          ends_with: ends with
          gt: ">"
          gte: ">="
          is: is
          is_blank: blank
          is_empty: empty
          is_false: "false"
          is_not: is not
          is_not_empty: not empty
          is_not_null: not null
          is_null: "null"
          is_present: present
          is_true: "true"
          is_within: is within
          lt: "<"
          lte: "<="
          starts_with: starts with
```

### How the keys resolve

**Condition labels** — the entries in the condition dropdown — resolve per filter type first, then fall back to `defaults`. That is why a number filter shows `=` where a text filter shows `Is`, without you having to repeat every shared label under all six types. Override a type only where it differs.

**Pill conditions** are the phrase inside a filter pill: the `is` in `Name | is | Austin`. They resolve `pill_conditions.<type>` → `pill_conditions.defaults` → the dropdown label, so translating only `conditions` still gets you a localized pill — you just get the dropdown's capitalization inside the sentence. A menu item and a mid-sentence fragment often inflect differently, which is why the two are separate.

:::warning Condition labels must be unique within a filter type
The condition dropdown is built from a `label => condition_key` hash, so two conditions that translate to the same string would collapse into one and quietly disappear from the dropdown. Avo raises `Avo::DynamicFilters::DuplicateConditionLabelError` instead, naming the filter type and the duplicated label.

Watch for this on nullable text fields, which offer `Is null`, `Is not null`, `Is present` and `Is blank` together — four database distinctions that are easy to collapse into two phrases.
:::

A `conditions:` hash you pass yourself is used exactly as written and never translated — you own those strings. Call `I18n.t` directly: `filters` runs on every request, so the lookups follow the request locale with no lambda needed.

```ruby
def filters
  dynamic_filter :first_name,
    conditions: {
      case_sensitive: I18n.t("my.filters.case_sensitive"),
      not_case_sensitive: I18n.t("my.filters.not_case_sensitive")
    }.invert
end
```

The pill for a custom condition is lowercased from your label, so write the label the way you want it to read in the dropdown.

## Caveats

At some point we'll integrate the [basic filters](./basic-filters) into the dynamic filters bar. Until then, if a resource has both basic and dynamic filters **and** you've set [`always_expanded`](./dynamic-filters-api#always_expanded) to `false`, you'll see two `Filters` buttons on the <Index /> view. The default (`always_expanded = true`) avoids this, since the dynamic filters bar renders directly without its own toggle button.

## Guides & Tutorials

<Option name="How to filter associations">

Learn how to effectively filter records based on their associations in Avo. This video tutorial demonstrates how to set up and use dynamic filters to query records through the attributes of their associations, enabling powerful and flexible data filtering capabilities.

<div style="position: relative; padding-bottom: 56.25%; height: 0;"><iframe src="https://www.loom.com/embed/d8bd49086d014d77a3013796c8480339?sid=aaaec555-b19f-429b-b0a7-e998a2d2128e" frameborder="0" webkitallowfullscreen mozallowfullscreen allowfullscreen style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"></iframe></div>

#### `belongs_to` example, searching its attributes

```ruby{5-11,16-18}
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  # Using field's filterable option
  def fields
    field :user,
      as: :belongs_to,
      filterable: {
        label: "User (email & first_name)",
        icon: "heroicons/solid/users",
        query_attributes: [:user_email, :user_first_name]
      }
  end

  # OR using dynamic_filter method
  def filters
    dynamic_filter label: "User (email & first_name)",
      icon: "heroicons/solid/users",
      query_attributes: [:user_email, :user_first_name]
  end
end
```

#### `has_many` example

```ruby{19-22}
# app/avo/resources/author.rb
class Avo::Resources::Author < Avo::BaseResource
  self.record_selector = false

  def fields
    field :preview, as: :preview
    field :book_list, only_on: :preview do
      tag.div do
        tag.ul do
          safe_join(
            record.books.map do |book|
              tag.li("#{book.title} (#{book.genre})")
            end
          )
        end
      end
    end

    field :name, filterable: true
    # Filter the books by title and genre
    field :books, as: :has_many, filterable: {
      query_attributes: [:books_title, :books_genre]
    }
  end
end
```
</Option>

<Option name="Composable filters">

When you have multiple fields that require similar filtering logic, you can create reusable filter helpers to avoid code duplication. This is particularly useful when working with JSON columns, complex queries, or any scenario where multiple fields share the same filtering pattern.

This guide demonstrates four different approaches to create composable filters, each with its own benefits and use cases.

### The problem: repetitive filter code

Before diving into the solutions, let's look at a common problem where filter logic is repeated across multiple fields:

```ruby
# app/avo/resources/feedback.rb
class Avo::Resources::Feedback < Avo::BaseResource
  def fields
    field :company_size, filterable: {
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'company_size'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'company_size' = '#{filter_param.value}'")) }
    }

    field :company_industry, filterable: {
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'company_industry'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'company_industry' = '#{filter_param.value}'")) }
    }

    field :title, filterable: {
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'title'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'title' = '#{filter_param.value}'")) }
    }

    field :description, filterable: {
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'description'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'description' = '#{filter_param.value}'")) }
    }
  end
end
```

As you can see, the same filtering logic is repeated for each field, which violates the DRY (Don't Repeat Yourself) principle and makes the code harder to maintain.

### Method 1: helper method with field configuration

This approach extracts the common filtering logic into a helper method that returns the filterable configuration hash. It's the most straightforward refactoring and maintains the existing field-based approach.

```ruby
# app/avo/resources/feedback.rb
class Avo::Resources::Feedback < Avo::BaseResource
  def filterable_helper(field_name)
    {
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'#{field_name}'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'#{field_name}' = '#{filter_param.value}'")) }
    }
  end

  def fields
    field :company_size, filterable: filterable_helper(:company_size)
    field :company_industry, filterable: filterable_helper(:company_industry)
    field :title, filterable: filterable_helper(:title)
    field :description, filterable: filterable_helper(:description)
  end
end
```

**Benefits:**
- Simple refactoring that maintains the existing field structure
- Easy to understand and implement
- Minimal changes to existing code

**Best for:** Quick refactoring of existing resources with repetitive filter logic.

:::warning
When you're using this approach within a `with_options` block, you need to allow the extra args that are passed to the helper method.

```ruby
def filterable_helper(field_name, **args)
  # ...
end
```
:::

### Method 2: separate fields and filters with helper

This approach separates the field definitions from the filter definitions using the `dynamic_filter` method. The helper method now directly creates the dynamic filter instead of returning a configuration hash.

```ruby
# app/avo/resources/feedback.rb
class Avo::Resources::Feedback < Avo::BaseResource
  def fields
    field :company_size
    field :company_industry
    field :title
    field :description
  end

  def filterable_helper(field_name)
    dynamic_filter field_name,
      type: :select,
      options: -> { Feedback.pluck(Arel.sql("answers->>'#{field_name}'")).uniq },
      query: -> { query.where(Arel.sql("answers->>'#{field_name}' = '#{filter_param.value}'")) }
  end

  def filters
    filterable_helper(:company_size)
    filterable_helper(:company_industry)
    filterable_helper(:title)
    filterable_helper(:description)
  end
end
```

**Benefits:**
- Clear separation between field definitions and filter logic
- Uses the more flexible `dynamic_filter` method
- Filters can be defined independently of fields

**Best for:**

- Resources where you want to maintain clean separation between display fields and filtering logic.
- Dynamic filters that are common across multiple resources.

### Method 3: programmatic filter generation

This approach uses Ruby's array iteration to programmatically generate multiple filters with the same logic. It's the most concise and reduces the code to its essential elements.

```ruby
# app/avo/resources/feedback.rb
class Avo::Resources::Feedback < Avo::BaseResource
  def fields
    field :company_size
    field :company_industry
    field :title
    field :description
  end

  def filters
    [:company_size, :company_industry, :title, :description].map do |field_name|
      dynamic_filter field_name,
        type: :select,
        options: -> { Feedback.pluck(Arel.sql("answers->>'#{field_name}'")).uniq },
        query: -> { query.where(Arel.sql("answers->>'#{field_name}' = '#{filter_param.value}'")) }
    end
  end
end
```

**Benefits:**
- Most concise code
- Easy to add or remove filterable fields by modifying the array
- Clearly shows which fields share the same filtering logic

**Best for:** Resources with many fields that share identical filtering logic, especially when the list of filterable fields might change frequently.

### Method 4: custom DSL with method override

This approach creates a custom DSL by overriding the `field` method to intercept a special symbol (`:by_answer`). This provides the cleanest syntax at the field level while hiding the complexity in the method override.

```ruby
# app/avo/resources/feedback.rb
class Avo::Resources::Feedback < Avo::BaseResource
  def fields
    field :company_size, filterable: :by_answer
    field :company_industry, filterable: :by_answer
    field :title, filterable: :by_answer
    field :description, filterable: :by_answer
  end

  def field(field_name, **args, &block)
    if args[:filterable] == :by_answer
      args[:filterable] = {
        type: :select,
        options: -> { Feedback.pluck(Arel.sql("answers->>'#{field_name}'")).uniq },
        query: -> { query.where(Arel.sql("answers->>'#{field_name}' = '#{filter_param.value}'")) }
      }
    end

    super(field_name, **args, &block)
  end
end
```

**Benefits:**
- Creates a clean, semantic DSL
- Hides complexity while maintaining readable field definitions
- Easy to extend with additional filter types
- Most maintainable for resources with many similar filterable fields

**Best for:** Resources where you want to create a custom, reusable filtering pattern that feels natural and integrated with Avo's field DSL.

### Choosing the right approach

- **Method 1** for quick refactoring of existing code
- **Method 2** when you want clear separation between fields and filters
- **Method 3** when you have many fields with identical filtering logic
- **Method 4** when you want to create a clean, reusable DSL for your team

All approaches achieve the same goal of eliminating code duplication while providing different levels of abstraction and maintainability.

</Option>

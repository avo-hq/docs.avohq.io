---
feedbackId: 1273
---

# Native field components

One of the most important features of Avo is the ability to extend it pass the DSL. It's very important to us to enable you to add the features you need and create the best experience for your users.

That's why you can so easily create [custom fields](./custom-fields), [resource tools](./resource-tools), and [custom tools](./custom-tools) altogether. When you need to augment the UI even more you can use your [custom CSS and JS assets](./asset-handling) too.

When you start adding those custom views you might want to add your own fields, and you'd like to make them look like the rest of the app.
That's why Avo provides a way to use those fields beyond the DSL, in your own custom Rails partials.

## Declaring fields

When you generate a new [resource tool](./resource-tools) you get access to the resource partial.

:::details Sample resource tool
```erb
<div class="flex flex-col">
  <%= render ui.panel(title: "Post info") do |panel| %>
    <% panel.with_controls do %>
      <%= a_link('/avo', icon: 'tabler/outline/school', color: :primary, style: :primary) do %>
        Dummy link
      <% end %>
    <% end %>

    <% panel.with_card(title: "New resource tool") do %>
      <div class="flex flex-col p-4 min-h-24 space-y-4">
        <h3>🪧 This partial is waiting to be updated</h3>

        <p>
          You can edit this file here <code class='p-1 rounded bg-gray-500 text-white text-sm'>app/views/avo/resource_tools/post_info.html.erb</code>.
        </p>

        <p>
          The resource tool configuration file should be here <code class='p-1 rounded bg-gray-500 text-white text-sm'>app/avo/resource_tools/post_info.rb</code>.
        </p>

        <%
          # In this partial you have access to the following variables:
          # tool
          # @resource
          # @resource.record
          # params
          # Avo::Current.context
          # current_user
        %>
      </div>
    <% end %>
  <% end %>
</div>
```
:::

You may add new fields using the `avo_show_field`, or `avo_edit_field` methods and use [the arguments you are used to from resources](./field-options).

```ruby
# In your resource file
field :name, as: :text
```

```erb
<!-- In your partial file -->
<%= avo_edit_field :name, as: :text %>
```

## The `form` option

If this is an <Edit /> or a <New /> view, you should pass it the `form` object that an Avo resource tool provides for you.

```erb
<%= avo_edit_field :name, as: :text, form: form %>
```

## Save a field the form hides

A field you render in a resource tool is usually hidden from the form itself, so it doesn't show twice. A save writes only the fields its form shows, and an input drawn with `avo_edit_field` counts as shown. <VersionReq package="avo" version="4.5.14" />

```ruby
# app/avo/resources/city.rb
class Avo::Resources::City < Avo::BaseResource
  def fields
    field :name, as: :text, hide_on: :forms
    tool Avo::ResourceTools::CityEditor, only_on: :forms
  end
end
```

```erb
<%# app/views/avo/resource_tools/_city_editor.html.erb %>
<%= avo_edit_field :name, as: :text, form: form %>
```

Keep the field in the resource, because it is the one that processes the value, `update_using` included. `avo_edit_field` adds a signed hidden input beside the field it draws. The save reads it as proof that this record's form showed the input, and writes the hidden field.

:::warning
An input you write yourself for a hidden field, such as `form.text_field :name`, carries no proof and is dropped when the form is saved. Draw it with `avo_edit_field`, or list its param in [`extra_params`](./resource-tools.html#add-custom-fields-on-forms).
:::

## The `value` option

When you are building a show field and you want to give it a value to show, use the `value` options

```erb
<%= avo_show_field(:photo, as: :external_image, value: record.cdn_image) %>
```

## Other field options

The fields take all the [field options](./field-options) you are used to like, `help`, `required`, `readonly`, `placeholder`, and more.

```erb
<%= avo_edit_field :name, as: :text, form: form, help: "The user's name", readonly: -> { !current_user.is_admin? }, placeholder: "John Doe", nullable: true %>
```

## Field types

`as:` takes the same field types the resource DSL takes, resolved through the same registry. <VersionReq package="avo" version="4.2.9" /> That covers Avo's own fields, your [custom fields](./custom-fields), and any type a [plugin](./plugins.html#register-field-method-name-klass) registered with `register_field`, such as the money field's `:money`, whose class doesn't follow the `Avo::Fields::NameField` convention.

```erb
<%= avo_edit_field :price, as: :money, form: form %>
```

:::warning
Pass the type as a Symbol, not as the field class. Before `avo` <Version version="4.2.9" /> the helpers only tried the `Avo::Fields::NameField` constant, so a registered type named anything else raised `NoMethodError` on `nil`.
:::

## Component options

The field takes a new `component_options` argument that will be passed to the view component for that field. Please check out the [field wrapper documentation](./field-wrappers) for more details on that.

## `avo_field` helper

You may use the `avo_field` helper to conditionally switch from `avo_show_field` and `avo_edit_field`.

```erb
<%= avo_field :name, as: :text, view: :show %>
<%= avo_field :name, as: :text, view: :edit %>
<%= avo_field :name, as: :text, view: ExampleHelper.view_conditional %>
```

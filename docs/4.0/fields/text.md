---
license: community
description: "Renders a text input element."
fieldTags: [text]
outline: [2, 3]
api_docs: ./text-api.html
---

# Text

The `Text` field displays a single-line value and renders a regular `<input type="text" />` element on forms.

```ruby
# app/avo/resources/post.rb
class Avo::Resources::Post < Avo::BaseResource
  def fields
    field :title, as: :text
  end
end
```

By default, values are displayed as escaped text, without links or HTML rendering.

## Link to an email address or phone number {#protocol}

Set [`protocol`](./text-api.html#protocol) to turn the value into a link on the Index and Show views. For example, `:mailto` opens an email client and `:tel` creates a phone link.

```ruby
# app/avo/resources/user.rb
field :email,
  as: :text,
  protocol: :mailto
```

<DemoVideo demo-video="https://www.youtube.com/watch?v=MfryUtcXqvU&t=662s" />

## Link to the record

<span id="link_to_record"></span>
<span id="link-to-record"></span>

Set [`link_to_record`](./text-api.html#link_to_record) to `true` to make the value link to the record on the Index view.

```ruby
# app/avo/resources/post.rb
field :title, as: :text, link_to_record: true
```

## Render HTML in a value {#as_html}

<span id="as-html"></span>

Set [`as_html`](./text-api.html#as_html) to `true` to render the value as HTML on the Index and Show views. This is useful for a value that holds formatting, or for custom markup such as a link to another record or website.

```ruby
# app/avo/resources/post.rb
field :excerpt, as: :text, as_html: true
```

<VersionReq package="avo" version="4.5.3" /> Avo passes a plain string through Rails' [`sanitize`](https://api.rubyonrails.org/classes/ActionView/Helpers/SanitizeHelper.html#method-i-sanitize) before it renders it. Formatting tags, links and images stay. Scripts, event handlers such as `onclick`, and the `style`, `target` and `data-*` attributes are removed, so markup someone stored in a record can't run as script in the browser of the admin who opens it.

A safe string renders as it is. Rails helpers such as `link_to`, `tag` and `safe_join` return one, and they escape the record text you pass them. For markup you wrote yourself, call `.html_safe` on it.

```ruby
# app/avo/resources/post.rb
field :website, as: :text, as_html: true do
  link_to record.name, record.website, target: "_blank"
end
```

:::warning
Never call `.html_safe` on a string that interpolates record data. It marks the whole string as safe, the record's part included.
:::

For combined options, see the [rendering precedence](./text-api.html#rendering-precedence). These options do not change the text input on forms.

## Customize the label and input

Use [common field options](../field-options.html) to set a label, placeholder, required indicator, read-only input, or value formatting.

```ruby
# app/avo/resources/post.rb
field :title,
  as: :text,
  name: "Post title",
  required: true,
  readonly: true,
  placeholder: "My shiny new post",
  format_display_using: -> { value.to_s.truncate(30) }
```

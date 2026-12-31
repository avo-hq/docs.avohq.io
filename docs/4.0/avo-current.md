---
license: community
---

# `Avo::Current`

`Avo::Current` is based on the `Current` pattern Rails exposes using [`ActiveSupport/CurrentAttributes`](https://api.rubyonrails.org/classes/ActiveSupport/CurrentAttributes.html).

On each request Avo will set some values on it.

<Option name="`user`">

This is what will be returned by the [`current_user_method`](./authentication.html#customize-the-current-user-method) that you've set in your initializer.
</Option>

<Option name="`params`">

Equivalent of `request.params`.
</Option>

<Option name="`request`">

The Rails `request`.
</Option>

<Option name="`context`">

The [`context`](./customization.html#context) that you configured in your initializer evaluated in `Avo::ApplicationController`.
</Option>

<Option name="`view_context`">

An instance of [`ActionView::Rendering`](https://api.rubyonrails.org/classes/ActionView/Rendering.html#method-i-view_context) off of which you can run any methods or variables that are available in your partials.

```ruby
view_context.link_to "Avo", "https://avohq.io"
```
</Option>

<Option name="`locale`">

The `locale` of the app.
</Option>

<Option name="`interface`">

<VersionReq package="avo" version="4.2.7" /> The Avo surface the request came through. It names the client, not the screen — [`view`](./views.html) already means index, show, edit or new.

| Value | Set by |
| ----- | ------ |
| `:ui` | The admin panel |
| `:api` | [`avo-api`](./api.html), and the [CLI](./cli.html) that calls it |
| `:ai` | [`avo-ai`](./ai.html) |
| `:mcp` | [`avo-mcp_server`](./mcp.html) |

It defaults to `:ui` and resets to it after each request, so a block that only ever runs in the panel reads `:ui`. Read it anywhere `Avo::Current` is available, a field's `visible:` block included, to answer differently per surface.

[`avo-authorization`](./authorization.html) reads it for you: a policy keeps fields from one interface with [interface field lists](./authorization-api.html#interface-field-lists), and closes a whole resource on one with [interface access methods](./authorization-api.html#interface-access-methods).
</Option>

<Option name="`tenant_id`">

You can set the `tenant_id` for the current request.
</Option>

<Option name="`tenant`">

You can set the `tenant` for the current request.
</Option>

**Related:**
  - [Multitenancy](./multitenancy)

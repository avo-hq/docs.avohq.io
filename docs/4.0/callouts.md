---
license: community
outline: [2, 3]
api_docs: ./callouts-api.html
---

# Callouts

<VersionReq package="avo" version="4.5.11" />

A callout is a notice that sits above a resource's records, such as a sync that runs nightly, a record that is missing something, or a link to the page where the problem gets fixed. Declare them on the resource with `self.callouts`.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      title: "Events are listed on the public calendar",
      body: "Event times are shown in UTC."
    }
  ]

  # fields and other resource configuration
end
```

<Image src="/assets/img/4_0/callouts/callouts.webp" dark-src="/assets/img/4_0/callouts/callouts-dark.webp" width="1023" height="365" alt="An info callout above the events table" />

By default the option is unset and nothing renders. Pass one `Hash` or an array of them. A callout needs a [`title`](./callouts-api.html#title) or a [`body`](./callouts-api.html#body) to render, and it shows on the resource's <Index />, <Show />, <New /> and <Edit /> views, below the cards and above the main panel.

## Pick a type

Set [`type`](./callouts-api.html#type) to choose the color and the default icon. A callout is `:info` unless you say otherwise.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      type: :info,
      title: "Events are listed on the public calendar",
      body: "Event times are shown in UTC."
    },
    {
      type: :success,
      title: "The calendar feed is up to date",
      body: -> { safe_join(["Synced with ", tag.code("calendar.ics"), " a minute ago."]) }
    },
    {
      type: :warning,
      title: "This event has no location",
      body: "Add one so people know where to go."
    },
    {
      type: :error,
      title: "The last import failed",
      body: "3 events could not be read. Check the import log."
    }
  ]
end
```

<Image src="/assets/img/4_0/callouts/callout-types.webp" dark-src="/assets/img/4_0/callouts/callout-types-dark.webp" width="992" height="328" alt="The info, success, warning and error callouts" />

The success callout's body holds markup. [Add markup to the title or body](#add-markup-to-the-title-or-body) covers how that works.

## Show a callout on some views only

Every option except [`component`](./callouts-api.html#component) takes a static value or a block. Blocks run in an [`ExecutionContext`](./execution-context), so they read `record`, `resource` and `view`, along with `current_user`, `params` and the rest of the [common objects](./execution-context#common-objects).

If a callout belongs on one view, check `view` in [`visible`](./callouts-api.html#visible).

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      title: "Past events are archived after 90 days",
      visible: -> { view.index? }
    },
    {
      type: :warning,
      title: "Changes go live on the public calendar right away",
      visible: -> { view.form? }
    }
  ]
end
```

The same block can check who is looking, such as `visible: -> { current_user.admin? }`.

## Flag a record that needs attention

On <Show />, <New /> and <Edit /> the blocks get the record, so a callout can react to its state.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      type: :warning,
      title: "This event has no location",
      body: -> { "#{record.name} stays off the public calendar until it has one." },
      visible: -> { view.show? && record.location.blank? }
    }
  ]
end
```

:::warning
There is no record on the <Index /> view, so `record` is `nil` there. Check `view` first, as the example does, or use `record&.`. Avo evaluates `visible` before the other options, and the blocks of a hidden callout never run.
:::

## Turn a callout into a link

If the notice has a place to send people, add a [`url`](./callouts-api.html#url). The whole callout becomes one link. Use [`target`](./callouts-api.html#target) to open it somewhere else.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      type: :warning,
      title: "This event has no location",
      body: "Add one so people know where to go.",
      url: -> { avo.edit_resources_event_path(record) },
      visible: -> { view.show? && record.location.blank? }
    },
    {
      title: "Events are listed on the public calendar",
      url: "https://example.com/calendar",
      target: :_blank
    }
  ]
end
```

A `url` links only when it is a path or an `http`, `https`, `mailto` or `tel` URL. Anything else, such as a `javascript:` value stored in a record's column, renders the callout without the link.

Because the callout is the link, keep other links out of its `body`.

## Add markup to the title or body

`title` and `body` are text. Tags in a plain string show up as tags, so a record's name can't inject markup into the page. To render HTML, return a safe string from the block, such as the result of `tag`, `link_to`, `safe_join` or `render`.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      type: :success,
      title: "The calendar feed is up to date",
      body: -> { safe_join(["Synced with ", tag.code("calendar.ics"), " a minute ago."]) }
    },
    {
      type: :error,
      title: "The last import failed",
      body: -> { safe_join(["3 events could not be read. ", link_to("Open the import log", main_app.imports_path)]) }
    },
    {
      title: "Upcoming changes",
      body: -> { render partial: "avo/events/changelog", locals: {event: record} },
      visible: -> { view.show? }
    }
  ]
end
```

:::warning
Never call `.html_safe` on a string that interpolates record data. `"Hosted by #{record.host_name}".html_safe` prints whatever is stored in `host_name` as HTML, scripts included. Build the markup with `tag` and `safe_join` and the record's text stays text.
:::

## Change or remove the icon

Each type comes with its own icon. Set [`icon`](./callouts-api.html#icon) to use another one, or to `false` to drop it.

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {title: "Events are listed on the public calendar", icon: "tabler/outline/calendar-event"},
    {type: :success, title: "The calendar feed is up to date", icon: false}
  ]
end
```

## Render your own component

If a callout needs its own markup, point [`component`](./callouts-api.html#component) to a component of yours. The easiest one to write is a subclass of `Avo::CalloutComponent` with its own template. It already takes every option, and it reads the record from `@resource`.

```ruby
# app/avo/resources/account.rb
class Avo::Resources::Account < Avo::BaseResource
  self.callouts = [
    {
      type: :warning,
      title: "Trial",
      component: "Avo::TrialCalloutComponent",
      visible: -> { view.show? && record.trial? }
    }
  ]
end
```

```ruby
# app/components/avo/trial_callout_component.rb
class Avo::TrialCalloutComponent < Avo::CalloutComponent
  def days_left
    (@resource.record.trial_ends_at.to_date - Date.current).to_i
  end
end
```

```erb
<%# app/components/avo/trial_callout_component.html.erb %>
<div class="callout callout--<%= @type %>">
  <%= helpers.svg icon, class: "callout__icon" %>

  <div class="callout__content">
    <div class="callout__title"><%= @title %></div>
    <div class="callout__body"><%= pluralize days_left, "day" %> left in the trial.</div>
  </div>
</div>
```

A component that doesn't inherit from `Avo::CalloutComponent` has to accept the [keywords Avo passes](./callouts-api.html#component).

## Where callouts don't show

Callouts belong to the resource's own pages. They don't render:

- in a `has_many`, `has_one` or [array](./fields/array.html) panel on another record's page
- in a form opened in a modal, such as the one behind a `belongs_to` field's "Create new" button

## Full example

```ruby
# app/avo/resources/event.rb
class Avo::Resources::Event < Avo::BaseResource
  self.callouts = [
    {
      type: :info,
      title: "Events are listed on the public calendar",
      body: -> { safe_join(["Event times are shown in ", tag.strong("UTC"), "."]) },
      icon: "tabler/outline/calendar-event",
      url: "https://example.com/calendar",
      target: :_blank,
      visible: -> { view.index? }
    },
    {
      type: :warning,
      title: -> { "#{record.name} has no location" },
      body: "Add one so people know where to go.",
      url: -> { avo.edit_resources_event_path(record) },
      visible: -> { view.show? && record.location.blank? }
    },
    {
      type: :error,
      title: "The last import failed",
      component: "Avo::ImportCalloutComponent",
      visible: -> { current_user.admin? }
    }
  ]

  # fields and other resource configuration
end
```

---
license: community
next:
  text: 'Field options'
  link: '/4.0/field-options'
---

# HTML attributes

Using the `html` option you can attach `style`, `classes`, and `data` attributes. The `style` attribute adds the `style` tag to your element, `classes` adds the `class` tag, and the `data` attribute the `data` tag to the element you choose. Any other attribute goes in [`attributes`](#any-other-attribute).

Pass the `style` and `classes` attributes as strings, and the `data` and `attributes` attributes a Hash.

```ruby{4-11}
field :name, as: :text, html: {
  edit: {
    wrapper: {
      style: "background: red; text: white;" # string
      classes: "absolute h-[41px] w-full" # string
      data: {
        action: "input->resource-edit#toggle",
        resource_edit_toggle_target_param: "skills_tags_wrapper",
      } # Hash
    }
  }
}
```


## Declare the fields from the outside in

When you add these attributes, you need to think from the outside in. So first the `view` (`index`, `show`, or `edit`), next the element to which you add the attribute (`wrapper`, `label`, `content` or `input`), and then the attribute `style`, `classes`, `data`, or `attributes`.

**The `edit` value will be used for both the `Edit` and `New` views.**

There are two notations through which you can attach the attributes; `object` or `block` notation.

## The `object` notation

This is the simplest way of attaching the attribute. You usually use this when you want to add _static_ content and params.

```ruby{3-9}
field :has_skills,
  as: :boolean,
  html: {
    edit: {
      wrapper: {
        classes: "hidden"
      }
    }
  }
```

In this example, we're adding the `hidden` class to the field wrapper on the `Edit` and `New` views.

## The `block` notation

You can use the' block' notation if you need to do a more complex transformation to add your attributes. You'll have access to the `params`, `current_user`, `record`, and `resource` variables. It's handy in multi-tenancy scenarios and when you need to scope out the information across accounts.

```ruby{3-18}
field :has_skills,
  as: :boolean,
  html: -> do
    edit do
      wrapper do
        classes do
          "hidden"
        end
        data do
          if current_user.admin?
            {
              action: "click->admin#do_something_admin"
            }
          else
            {
              record: record,
              resource: resource,
            }
          end
        end
      end
    end
  end
```

For the `data`, `style`, and `classes` options, you may use the `method` notation alongside the block notation for simplicity.

```ruby{6,7}
field :has_skills,
  as: :boolean,
  html: -> do
    edit do
      wrapper do
        classes("hidden")
        data({action: "click->admin#do_something_admin"})
      end
    end
  end
```

## Any other attribute

<VersionReq package="avo" version="4.5.21" />

Put every other HTML attribute in an `attributes` Hash: `maxlength`, `inputmode`, `autocapitalize`, `spellcheck`, `title`, `aria-*`, and so on. Avo writes each key and value to the element.

```ruby{4}
field :sku, as: :text, html: {
  edit: {
    input: {
      attributes: {maxlength: 8, autocapitalize: "characters", spellcheck: false}
    }
  }
}
```

In the block notation, call `attributes` with a Hash, or with a block that returns one.

```ruby{3,6}
field :sku, as: :text, html: -> do
  edit do
    input { attributes(maxlength: 8) }
  end
  show do
    content { attributes { {title: "Last changed #{record.updated_at.to_fs(:long)}"} } }
  end
end
```

`attributes` works on the `wrapper`, `label`, and `content` of the <Show /> and <Edit /> views and on the <Index /> `wrapper`. On the `input`, it reaches the fields that render a native form control: text, textarea, number, password, select, badge, country, status, external image, boolean, boolean group, checkbox list, radio, location, hidden, progress bar, file, files, and a `belongs_to` that isn't searchable. On the stars field it lands on the group of stars. The money field takes them on its amount and currency inputs from `avo-money_field` `1.0.1`. The other fields leave their `input` alone, among them the date and time pickers, code, tags, and the rich text editors.

A few rules keep the field working:

- An attribute the element gets from a field option always comes from that option, even when the option isn't set. Set `placeholder`, `disabled`, `autocomplete`, `rows`, `min`, `max`, `step`, and `accept` as field options.
- `class`, `style`, `data`, and any `data-*` key are ignored. Set them with `classes`, `style`, and `data`.
- `id`, `name`, `value`, `type`, `checked`, `multiple`, `form`, and `required` are ignored too, because the form sets them itself. Use `aria-required` to mark a field as required for screen readers.
- In the block notation, the attributes of every level are merged and the most specific level wins, as it does for `data` and `style`. `edit { input { attributes(title: "Edit") } }` beats a top-level `attributes(title: "Any")`.

:::info
Avo forms are `novalidate`, so `pattern` doesn't stop a submit. Validate on the model to block a bad value.
:::

## Where are the attributes added?

You can add attributes to the wrapper element for the `index`, `show`, or `edit` blocks.

<Option name="Index field wrapper">

```ruby
field :name, as: :text, html: {
  index: {
    wrapper: {}
  }
}
```

<Image src="/assets/img/4_0/html/index-field-wrapper.webp" dark-src="/assets/img/4_0/html/index-field-wrapper-dark.webp" width="2824" height="664" alt="Index field wrapper" />

</Option>

<Option name="Show field wrapper">

```ruby
field :name, as: :text, html: {
  show: {
    wrapper: {}
  }
}
```

<Image src="/assets/img/4_0/html/show-field-wrapper.webp" dark-src="/assets/img/4_0/html/show-field-wrapper-dark.webp" width="1960" height="646" alt="Show field wrapper" />

</Option>
<Option name="Show label target">

```ruby
field :name, as: :text, html: {
  show: {
    label: {}
  }
}
```

<Image src="/assets/img/4_0/html/show-label-target.webp" dark-src="/assets/img/4_0/html/show-label-target-dark.webp" width="1960" height="646" alt="Show label target" />

</Option>
<Option name="Show content target">

```ruby
field :name, as: :text, html: {
  show: {
    content: {}
  }
}
```

<Image src="/assets/img/4_0/html/show-content-target.webp" dark-src="/assets/img/4_0/html/show-content-target-dark.webp" width="1960" height="646" alt="Show content target" />

</Option>
<Option name="Edit field wrapper">

```ruby
field :name, as: :text, html: {
  edit: {
    wrapper: {}
  }
}
```

<Image src="/assets/img/4_0/html/edit-field-wrapper.webp" dark-src="/assets/img/4_0/html/edit-field-wrapper-dark.webp" width="1960" height="548" alt="Edit field wrapper" />

</Option>
<Option name="Edit label target">

```ruby
field :name, as: :text, html: {
  edit: {
    label: {}
  }
}
```

<Image src="/assets/img/4_0/html/edit-label-target.webp" dark-src="/assets/img/4_0/html/edit-label-target-dark.webp" width="1960" height="548" alt="Edit label target" />

</Option>
<Option name="Edit content target">

```ruby
field :name, as: :text, html: {
  edit: {
    content: {}
  }
}
```

<Image src="/assets/img/4_0/html/edit-content-target.webp" dark-src="/assets/img/4_0/html/edit-content-target-dark.webp" width="1960" height="548" alt="Edit content target" />

</Option>
<Option name="Edit input target">

```ruby
field :name, as: :text, html: {
  edit: {
    input: {}
  }
}
```

<Image src="/assets/img/4_0/html/edit-input-target.webp" dark-src="/assets/img/4_0/html/edit-input-target-dark.webp" width="1960" height="548" alt="Edit input target" />


</Option>

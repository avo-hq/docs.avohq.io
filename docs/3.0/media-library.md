---
version: "3.17.0"
betaStatus: Alpha
demoVideo: https://youtu.be/wnWvzQyyo6A?t=1698
---

# Media Library

<Image src="/assets/img/3_0/media-library/media-library.webm" alt="Media Library" size="800x453" />

If you run an asset-intensive, having a place to view all those asses would be great. It's becoming easier with Avo and it's Media Library feature.

The Media Library has two goals in mind.

1. Browse and manage all your assets
2. Use it to inject assets in all three of Avo's rich text editors ([trix](./fields/trix), [rhino](./fields/rhino), and [markdown](./fields/markdown)).

:::warning
The Media Library feature is still in alpha and future releases might contain breaking changes so keep an eye out for the upgrade guide.

This is just the initial version and we'll be adding more features as we progress and get more feedback on usage.
:::

<div class="aspect-video">
  <iframe width="100%" height="100%" src="https://www.youtube.com/embed/wnWvzQyyo6A?start=1698" title="Avo 3.17 - Media Library, new Markdown field &amp; the Array Adapter" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## How to enable it

The Media Library feature is disabled by default (until we release the stable version). To enable it, you need to do the following:

```ruby{4}
# config/initializers/avo.rb
if defined?(Avo::MediaLibrary)
  Avo::MediaLibrary.configure do |config|
    config.enabled = true
  end
end
```

This is the killswitch of the whole feature.
When disabled, the Media Library will not be available to anyone. It will hide the menu item, block the all the routes, and hide media the library icons from the editors.

## Control who can use it

`visible` decides who may use the Media Library. It gates the sidebar item, the Media Library button in the rich text editors, and the Media Library routes themselves — a user it returns `false` for gets a 404 on every one of them.

Turn it off for everyone with a Boolean:

```ruby
# config/initializers/avo.rb
if defined?(Avo::MediaLibrary)
  Avo::MediaLibrary.configure do |config|
    config.visible = false
  end
end
```

Or restrict it per user with a [block](./execution-context), which has access to the `Avo::Current` object:

```ruby
# config/initializers/avo.rb
if defined?(Avo::MediaLibrary)
  Avo::MediaLibrary.configure do |config|
    config.visible = -> { Avo::Current.user.is_developer? }
  end
end
```

Anyone who isn't a developer then has no Media Library at all — no menu item, no button in the editors, and a 404 on every Media Library URL.

`visible` defaults to `true`, so an enabled Media Library is available to everyone who can sign in to Avo. What each of them finds in it follows your record policies, as [Which files a user sees](#which-files-a-user-sees) explains. In an app with no [authorization](./authorization) client, every one of them can browse, rename and delete every uploaded asset.

:::warning
Before Avo 3.32.4, `visible` hid the menu item but left the routes reachable by URL, so any authenticated Avo user could browse, rename and delete every asset. See [GHSA-cff8-4h3c-9r4q](https://github.com/avo-hq/avo/security/advisories/GHSA-cff8-4h3c-9r4q).
:::

## Which files a user sees

<VersionReq version="3.35.4" />

`visible` decides who gets a Media Library. The files they find in it are decided by the [policies](./authorization) of the records those files are attached to, the same ones your resource pages ask.

| In the Media Library                 | What it asks                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| Listing a file, in the picker too    | The file is attached to no record, or to one inside the user's [policy scope](./authorization.html#scopes) that also passes what opening it asks |
| Opening a file                       | `show?` and `download_<field>?` on at least one record it is attached to, or `show?` alone where it is embedded in rich text |
| Renaming it or editing its details   | `update?` on every record it is attached to                                                  |
| Deleting it                          | `delete_<field>?` on every record it is attached to, or `update?` where it is embedded in rich text |

A file the user may not open answers with a 404, like one that doesn't exist.

The Media Library hands out the file itself, so it asks the same [`download_<field>?`](./authorization.html#attachments) as the Download button on the record's file field. A policy that has no such method refuses, as it does for the Download button, whether [`explicit_authorization`](./authorization.html#explicit-authorization) is on or off. The files of that field stay out of the Media Library until you add the method.

The policy scope narrows the list in the database, and `show?` and `download_<field>?` are then asked for each file on the page. A page can therefore show fewer files than its count says.

- **A file attached to no record is shared.** A file uploaded straight to the Media Library belongs to nothing, so everyone the library is `visible` to can see it, rename it and delete it. That is what lets it be reused in the rich text editors.
- **A file embedded in a rich text field** follows the record the field belongs to.
- **A file attached to several records** opens when one of them allows it. **Attached to** names only the records the user can open and lists the others as "A record you can't open". Renaming and deleting need every record to agree.
- **A file with no policy to ask is hidden.** That is a file on a model with no Avo resource, or one whose record was removed with `delete` or `delete_all`. Nobody can open, rename or delete it from the Media Library.
- **A file on a single table inheritance record** follows the resource of the record's own class, or the one of its base class. <VersionReq version="3.35.5" /> Before that, it needed a resource for the base class, or an entry for it in [`model_resource_mapping`](./resources.html#use-multiple-resources-for-the-same-model).

Without an authorization client nothing is asked, here as everywhere else in Avo: everyone the library is `visible` to sees and manages every file.

:::warning
Before Avo 3.35.4, the Media Library asked no record policy. Everyone it was `visible` to could list, open, rename and delete every uploaded file. See [GHSA-vjc2-887v-jr32](https://github.com/avo-hq/avo/security/advisories/GHSA-vjc2-887v-jr32).
:::

## Add it to the menu editor

The Media Library is a menu item in the sidebar. You can add it to the menu editor by using the `media_library` helper.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.main_menu = lambda {
    link_to 'Media Library', avo.media_library_index_path
  }
end
```

## Use it with the rich text editors

The Media Library will seamlessly integrate with all the rich text editors.

<Image src="/assets/img/3_0/media-library/media-library-rhino.webm" alt="Media Library with Rhino field" size="800x453" />

```ruby
field :body, as: :trix
field :body, as: :rhino
field :body, as: :markdown
```

The editors will each have a button to open the Media Library modal.
Once open, after the user selects the asset, it will be injected into the editor.

The button follows `visible` too, so a user the Media Library is not visible to won't see it.

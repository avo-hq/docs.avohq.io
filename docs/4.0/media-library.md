---
license: community
betaStatus: Alpha
demoVideo: "https://youtu.be/wnWvzQyyo6A?t=1698"
outline: [2, 3]
---

# Media Library

<Image src="/assets/img/4_0/media-library/media-library.webm" dark-src="/assets/img/4_0/media-library/media-library-dark.webm" alt="Media Library" size="800x402" />

If you run an asset-intensive app, having one place to view and manage all those assets is invaluable. Avo's Media Library feature makes that easier.

The Media Library has two goals in mind.

1. Browse and manage all your assets
2. Use it to inject assets in Avo's rich text editors ([trix](./fields/trix), [rhino](./fields/rhino), [markdown](./fields/markdown), and [lexxy](./fields/lexxy)).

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
When disabled, the Media Library will not be available to anyone. It will hide the menu item, block all the routes, and hide the Media Library icons from the editors.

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
Before Avo 4.1.7, `visible` hid the menu item but left the routes reachable by URL, so any authenticated Avo user could browse, rename and delete every asset. See [GHSA-cff8-4h3c-9r4q](https://github.com/avo-hq/avo/security/advisories/GHSA-cff8-4h3c-9r4q).
:::

## Which files a user sees

<VersionReq package="avo" version="4.5.4" />

`visible` decides who gets a Media Library. The files they find in it are decided by the [policies](./authorization) of the records those files are attached to, the same ones your resource pages ask.

| In the Media Library                 | What it asks                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| Listing a file, in the picker too    | The file is attached to no record, or to one inside the user's [policy scope](./authorization.html#limit-which-records-a-user-sees) that also passes what opening it asks |
| Opening a file                       | `show?` and `download_<field>?` on at least one record it is attached to, or `show?` alone where it is embedded in rich text |
| Renaming it or editing its details   | `update?` on every record it is attached to                                                  |
| Deleting it                          | `delete_<field>?` on every record it is attached to, or `update?` where it is embedded in rich text |

A file the user may not open answers with a 404, like one that doesn't exist.

The Media Library hands out the file itself, so it asks the same [`download_<field>?`](./authorization.html#authorize-file-attachments) as the Download button on the record's file field. A policy that has no such method answers as it does for the Download button. With Pundit that is a refusal, whether [`explicit_authorization`](./authorization-api.html#explicit_authorization) is on or off, and the files of that field stay out of the Media Library until you add the method.

The policy scope narrows the list in the database, and `show?` and `download_<field>?` are then asked for each file on the page. A page can therefore show fewer files than its count says.

- **A file attached to no record is shared.** A file uploaded straight to the Media Library belongs to nothing, so everyone the library is `visible` to can see it, rename it and delete it. That is what lets it be reused in the rich text editors.
- **A file embedded in a rich text field** follows the record the field belongs to.
- **A file attached to several records** opens when one of them allows it. **Attached to** names only the records the user can open and lists the others as "A record you can't open". Renaming and deleting need every record to agree.
- **A file with no policy to ask is hidden.** That is a file on a model with no Avo resource, or one whose record was removed with `delete` or `delete_all`. Nobody can open, rename or delete it from the Media Library.
- **A file on a single table inheritance record** follows the resource of the record's own class, or the one of its base class. <VersionReq package="avo" version="4.5.5" /> Before that, it needed a resource for the base class, or an entry for it in [`model_resource_mapping`](./customization-api.html#model_resource_mapping).

Without an authorization client nothing is asked, here as everywhere else in Avo: everyone the library is `visible` to sees and manages every file.

:::warning
Before Avo 4.5.4, the Media Library asked no record policy to list, open or rename a file. Everyone it was `visible` to could do all three with every uploaded file. See [GHSA-vjc2-887v-jr32](https://github.com/avo-hq/avo/security/advisories/GHSA-vjc2-887v-jr32).
:::

## Add it to the menu editor

If you [customize the menu](./menu-editor), the Media Library won't appear automatically. Add it back with a `link_to` (or `link`) item pointing at `avo.media_library_index_path`.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.main_menu = lambda {
    link_to 'Media Library', avo.media_library_index_path
  }
end
```

## File previews

Opening a file shows a preview next to its details.

| File type                                             | Preview                                   |
| ----------------------------------------------------- | ----------------------------------------- |
| Images                                                | The image                                 |
| Audio and video                                       | A player                                  |
| CSV (`text/csv`)                                      | A table, with the first row as the header |
| Other text files (`text/*`: `.txt`, `.md`, and so on) | The file's content as plain text          |
| Everything else                                       | A placeholder icon                        |

Markdown files are shown as source, not rendered.

A CSV table loads up to 1,000 rows at a time, and never more than 1 MB of the file per read — whichever limit it reaches first, so very wide rows arrive in smaller pages. Use **Load more rows** at the bottom of the table to load the next page, **View raw** to see the file as plain text instead, and **View as table** to come back.

Plain text previews show the first 1 MB of the file. **Download** always gives you the whole file.

The details next to the preview list every record the file is **Attached to**. Each one links to the record's <Show /> page when the record still exists and its model has an Avo resource. Anything else is listed as plain text, the model name and the id, such as `Post #12`. That covers a record deleted with `delete` or `delete_all`, which skip Active Storage's purge callbacks and leave the attachment behind, and a model with no resource, such as the `ActionText::RichText` an image embedded in a rich text field is attached to. <VersionReq package="avo" version="4.2.8" />

With an authorization client, a record the user can't open is listed as "A record you can't open". See [Which files a user sees](#which-files-a-user-sees).

**Delete** removes the file from your storage service along with its record in the database. When the file is attached to records, the confirmation names them, and deleting the file removes it from those records too. Each record is checked the same way as the delete button on its own file field: its `delete_<field>?` policy method has to allow it, and the record has to stay valid without the file. A file embedded in a rich text field asks `update?` on the record that field belongs to. If any record refuses, nothing is deleted and Avo tells you which record and why. <VersionReq package="avo" version="4.3.14" />

:::info
Text previews are read from your storage service by the server, so they work the same on local disk, S3, and the other Active Storage services. No extra configuration is needed.
:::

## Use it with the rich text editors

The Media Library will seamlessly integrate with all the rich text editors.

<Image src="/assets/img/4_0/media-library/media-library-rhino.webm" dark-src="/assets/img/4_0/media-library/media-library-rhino-dark.webm" alt="Media Library with Rhino field" size="800x373" />

```ruby
field :body, as: :trix
field :body, as: :rhino
field :body, as: :markdown
field :body, as: :lexxy
```

The editors will each have a button to open the Media Library modal.
Once open, after the user selects the asset, it will be injected into the editor.

The button follows `visible` too, so a user the Media Library is not visible to won't see it.

### Disable it on a single markdown field

The [`markdown`](./fields/markdown) field accepts a `media_library` option (defaults to `true`). Set it to `false` to hide the gallery button on that field while keeping the Media Library enabled everywhere else.

```ruby
field :body, as: :markdown, media_library: false
```

This is a `markdown`-only option; the `trix` and `rhino` fields don't support per-field toggling. The [`lexxy`](./fields/lexxy) field hides the button when its attachments are disabled (`attachments_disabled: true`).

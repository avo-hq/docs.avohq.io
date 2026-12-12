---
license: addon
addon_link: https://avohq.io/addons/authorization
outline: [2, 3]
api_docs: ./authorization-api.html
---

# Authorization

Authorization decides what each user can see and do in Avo: which resources show up in the sidebar, which buttons appear on a record, which records a list returns, and which fields a user can reach. Avo reads these answers from policy classes, using [Pundit](https://github.com/varvet/pundit) by default.

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def index?
    true
  end

  def show?
    true
  end

  def update?
    user.admin?
  end

  def destroy?
    user.admin?
  end
end
```

Authorization is off until you [set the authorization client](#set-up-authorization). Once it's on, a resource without a policy, or an action whose policy method is missing, is denied. That strictness is controlled by [`explicit_authorization`](./authorization-api.html#explicit_authorization).

## Set up authorization

Add Pundit to your `Gemfile`. Avo doesn't pull it in for you.

```ruby
# Gemfile
gem "pundit"
```

If Pundit is new to the app, run `bin/rails g pundit:install` to generate `ApplicationPolicy`.

Then tell Avo to use it. The initializer Avo generates sets [`authorization_client`](./authorization-api.html#authorization_client) to `nil`, which turns authorization off, so change that line to `:pundit`:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = nil # [!code --]
  config.authorization_client = :pundit # [!code ++]
end
```

While the client is `nil`, Avo doesn't call your policies, and anyone who can sign in to Avo can reach everything. If your initializer has no `authorization_client` line, Avo uses `:pundit`.

Policies receive the current user, so make sure Avo knows who that is. `current_user` is usually right; see [the authentication guide](./authentication.html#customize-the-current-user-method) if yours differs.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_method = :current_user
end
```

:::info Action Policy, CanCanCan and other libraries
If your app authorizes with Action Policy or CanCanCan, Avo has a built-in client for each. See [Use Action Policy](#use-action-policy) and [Use CanCanCan](#use-cancancan). For another library, see [Use a different authorization library](#use-a-different-authorization-library).
:::

## Write a policy

Generate a policy for each model Avo shows:

```bash
bin/rails g pundit:policy Post
```

Each method answers one question for the current `user` and `record`. Avo calls the standard CRUD methods plus a few of its own:

| Method | Controls |
| --- | --- |
| [`index?`](./authorization-api.html#index) | The sidebar entry and the <Index /> view |
| [`show?`](./authorization-api.html#show) | The view button and the <Show /> view |
| [`new?`](./authorization-api.html#new) / [`create?`](./authorization-api.html#create) | The "Create new" button, and saving a new record |
| [`edit?`](./authorization-api.html#edit) / [`update?`](./authorization-api.html#update) | The edit button, and saving changes |
| [`destroy?`](./authorization-api.html#destroy) | The delete button and deleting |
| [`act_on?`](./authorization-api.html#act_on) | The actions dropdown, and running actions |
| [`reorder?`](./authorization-api.html#reorder) | The [record reordering](./record-reordering.html) controls |
| [`search?`](./authorization-api.html#search) | The resource search input |
| [`preview?`](./authorization-api.html#preview) | The [preview field](./fields/preview.html) endpoint |

A policy that answers all of them:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def index?
    true
  end

  def show?
    true
  end

  def new?
    create?
  end

  def create?
    user.admin?
  end

  def edit?
    true
  end

  def update?
    user.admin?
  end

  def destroy?
    user.admin?
  end

  def act_on?
    user.admin?
  end

  def reorder?
    user.admin?
  end

  def search?
    true
  end

  def preview?
    true
  end
end
```

`create?` runs when the form is saved, so `record` already holds the submitted values. Use that if the answer depends on what the user typed.

`update?` runs twice on a save. <VersionReq package="avo" version="4.3.8" /> Avo asks it on the record as loaded from the database, then again with the submitted values filled in, and both have to allow the write. A rule like `record.user_id == user.id` has to hold for the record as it exists, so submitting a new `user_id` can't make a record pass its own check. A [`react_on`](./field-options-api.html#react_on) re-render of an open edit form asks `edit?` the same way.

If you use the [menu editor](./menu-editor.html), `index?` doesn't hide its items. Add the check to the item's [`visible`](./menu-editor.html#item-visibility) block instead.

## Authorize association controls

The buttons on an association panel are answered by the **parent's** policy, with methods named after the association: `{action}_{association}?`. For a `Post` that `has_many :comments`:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def view_comments?
    true
  end

  def create_comments?
    user.admin?
  end

  def attach_comments?
    user.admin?
  end

  def detach_comments?
    record.user_id == user.id
  end

  def show_comments?
    true
  end

  def edit_comments?
    record.user_id == user.id
  end

  def destroy_comments?
    user.admin?
  end

  def act_on_comments?
    user.admin?
  end

  def reorder_comments?
    user.admin?
  end
end
```

:::warning
Match the association's pluralization. For `has_many :comments`, write `detach_comments?`, not `detach_comment?`.
:::

Methods for panel-level controls (`view_`, `create_`, `attach_`, `act_on_`) get the parent `Post` as `record`. Methods for row controls (`show_`, `edit_`, `detach_`, `destroy_`, `reorder_`) get each `Comment`. The [association policy methods](./authorization-api.html#association-policy-methods) reference lists which is which.

If you want to hide the whole comments panel, use `view_comments?`. If you want to hide only the view button on each row, use `show_comments?`.

Most of these methods only control buttons. Access to the comment's own pages is still decided by `CommentPolicy`, so if `CommentPolicy#edit?` allows it, a user can reach the edit page by URL even when `edit_comments?` hides the button. Likewise, running an action from the comments panel also needs `CommentPolicy#act_on?` for each selected comment, whatever `act_on_comments?` allows.

`view_comments?` is the exception: it also answers the requests behind the panel.

- **The association's show route.** <VersionReq package="avo" version="4.3.4" /> `/resources/posts/:id/comments/:comment_id` renders one comment's show page. A `has_one` panel loads its frame from it, and for a `has_many` it is reachable by URL. It asks `view_comments?`, then `CommentPolicy#show?` for the comment, and looks a `has_many` row up inside `CommentPolicy::Scope`, so a comment the scope doesn't hold is not found. Before that, anyone who could see the post could open any of its comments ([GHSA-x65r-p6hf-94hv](https://github.com/avo-hq/avo/security/advisories/GHSA-x65r-p6hf-94hv)).
- **The requests that list the association.** <VersionReq package="avo" version="4.3.8" /> The panel's rows, its search, a [`summarizable`](./field-options-api.html#summarizable) column's chart, and [scope](./scopes.html) counts all ask `view_comments?`. Each has to name the resource the association field lists with, its [`use_resource`](./associations/has_many.html#use_resource) when the field sets one, and answers `404` otherwise ([GHSA-5qcq-2vq9-62hj](https://github.com/avo-hq/avo/security/advisories/GHSA-5qcq-2vq9-62hj)).

`create_comments?` guards a request too. <VersionReq package="avo" version="4.5.3" /> The form behind the panel's `Create new` button names the post in its `via_*` params, and Avo attaches the new comment to that post only when the post's resource has a comments panel over that association and the user passes `view_comments?` and `create_comments?`. Any other request is saved from the comment's own fields, so a [`disabled`](./field-options-api.html#disabled) `post` field, or one the resource doesn't declare, stays empty. `CommentPolicy#create?` is then asked again with the post set, so it can read `record.post` ([GHSA-588g-rm6g-9xrw](https://github.com/avo-hq/avo/security/advisories/GHSA-588g-rm6g-9xrw)).

### Reuse another policy for an association

Often the answer for `edit_comments?` is the same as `CommentPolicy#edit?`. Include `Avo::Authorization::Concerns::PolicyHelpers` in `ApplicationPolicy` and inherit the association's rules from its own policy with [`inherit_association_from_policy`](./authorization-api.html#inherit_association_from_policy):

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy
  include Avo::Authorization::Concerns::PolicyHelpers
end
```

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  inherit_association_from_policy :comments, CommentPolicy

  def destroy_comments?
    false
  end
end
```

Every `*_comments?` method now delegates to `CommentPolicy`, except the ones you define yourself, like `destroy_comments?` above.

For a single method, delegate by hand:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def edit_comments?
    Pundit.policy!(user, record).edit?
  end
end
```

In an [Action Policy](#use-action-policy) policy, ask `allowed_to?(:edit?, record, with: CommentPolicy)` instead.

Keeping the two sets of rules separate is sometimes what you want. If `ContractPolicy#edit?` lets admins edit any contract, `UserPolicy#edit_contracts?` can still hide the edit button when those contracts are listed on a user.

## Authorize file attachments

File fields get three methods each, named after the field id: [`upload_{FIELD_ID}?`](./authorization-api.html#upload_FIELD_ID), [`download_{FIELD_ID}?`](./authorization-api.html#download_FIELD_ID), and [`delete_{FIELD_ID}?`](./authorization-api.html#delete_FIELD_ID).

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def upload_cover_photo?
    user.admin?
  end

  def download_cover_photo?
    true
  end

  def delete_cover_photo?
    user.admin?
  end
end
```

If several fields share the same rule, define them in a loop:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  [:cover_photo, :audio].each do |file|
    [:upload, :download, :delete].each do |action|
      define_method "#{action}_#{file}?" do
        true
      end
    end
  end
end
```

The same methods authorize file fields in [actions](./actions.html) that run on the resource. An action on `Avo::Resources::Post` with `field :cover_photo, as: :file` checks `PostPolicy#upload_cover_photo?`.

The [Media Library](./media-library.html#which-files-a-user-sees) asks the record's policy too. It lists and opens a file only when the file is attached to a record inside the user's policy scope that allows `show?` and `download_{FIELD_ID}?`, and it asks `update?` to rename the file and `delete_{FIELD_ID}?` to delete it. <VersionReq package="avo" version="4.5.4" />

## Limit which records a user sees

Add a [`Scope`](./authorization-api.html#Scope) to the policy to filter the records on the <Index />, <Show />, and <Edit /> views:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      if user.admin?
        scope.all
      else
        scope.where(published: true)
      end
    end
  end
end
```

The scope also filters the rows of `has_many` and `has_and_belongs_to_many` association panels, using the policy of the resource the panel lists, not the parent's. A post's comments panel shows only what `CommentPolicy::Scope` returns, or the scope of the policy that resource sets with [`authorization_policy`](./authorization-api.html#authorization_policy). The panel's [buttons](#authorize-association-controls) still ask the parent's policy. A `has_one` panel isn't filtered: the associated resource's `show?` decides whether its record shows.

The field's [`scope` option](./associations/has_many.html#add-scopes-to-associations) runs on the query the policy scope already narrowed, so use it only to narrow further. If you added `scope: -> { Pundit.policy_scope(parent, query) }` from an earlier version of this page, remove it: it passes the post where Pundit expects the user.

## Hide fields from a user

A policy can name which of a resource's fields a user may reach. A withheld field isn't rendered anywhere Avo draws it and can't be set from anywhere.

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def blacklisted_fields
    user.admin? ? [] : [:budget, :internal_notes]
  end
end
```

A non-admin never sees `budget` on the index table, the show page, the edit form, in global search, in a `record_link`, through the [API](./api.html), in the [AI chat](./ai.html), or over [MCP](./mcp.html). They can't set it with a hand-built form submission either, because it's gone from the permitted params too.

### Allow or deny fields

Declare [`blacklisted_fields`](./authorization-api.html#blacklisted_fields) to deny specific fields, [`whitelisted_fields`](./authorization-api.html#whitelisted_fields) to allow only specific fields, or both. The allowlist applies first and the denylist subtracts from it, so a denial on `ApplicationPolicy` survives an allowlist on a subclass:

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy
  # Nobody reaches api_secret through Avo, whatever a subclass allows.
  def blacklisted_fields
    [:api_secret]
  end
end
```

```ruby
# app/policies/user_policy.rb
class UserPolicy < ApplicationPolicy
  def whitelisted_fields
    user.admin? ? :all : [:id, :name, :email]
  end
end
```

List field ids, not column names. `:price` covers both columns behind a money field and `:author` covers `author_id` for a `belongs_to`. An id that matches no field on the current view is ignored, so `ApplicationPolicy` can deny a field only some resources have.

If a list can't be resolved, Avo raises instead of showing everything. See the [errors](./authorization-api.html#field-list-errors) it raises.

A policy that declares neither list restricts nothing, whatever `explicit_authorization` says.

:::info A policy that refuses a nil user
Some policies raise in their constructor when there is no current user (`raise Pundit::NotAuthorizedError, "must be logged in" if user.nil?`), and a resource built in a job, a mailer, a rake task or a model spec has no user. When the policy declares no list and no [`*_access?` method](#close-a-resource-to-one-interface) there is nothing to read from it, so `avo-authorization` swallows that error and the answer is "no restriction". <VersionReq package="avo-authorization" version="4.2.2" />

Declare a list or an `*_access?` method, on the policy or on a parent such as `ApplicationPolicy`, and the error propagates, because resolution never falls open. Hand those call sites a user, or let the constructor accept a nil user and have the list answer restrictively for it. The list's own body never runs when the constructor raises first.
:::

### What a withheld field is withheld from

Denied means invisible and unsettable, from one list. A withheld field is:

- Not rendered on the <Index />, <Show /> and <Edit /> views, including inside a `panel`, `tabs` or `sidebar` block, and not offered as a dynamic filter.
- Not in the permitted params, so a form post naming it doesn't set it. Nested forms inherit this.
- Not used as a record's title. Global search results, breadcrumbs, `record_link` fields and association pickers name the record by its id when its title attribute is withheld.
- Not in the [API](./api.html)'s responses, and not settable through it.
- Not returned, named or written by the [AI assistant](./ai.html)'s tools or over the [MCP server](./mcp.html). Columns with no declared field are never exposed to those surfaces either.
- Not in the changeset an [audit trail](./audit-logging.html) row previews. The stored row is unchanged.
- Not writable by dragging a card on a [kanban board](./kanban-boards.html) grouped by it.

### Hide a field from one interface

<VersionReq package="avo-authorization" version="4.5.1" />

If a user should see more in the admin panel than through the API or an AI client, prefix the list with the interface it applies to:

```ruby
# app/policies/user_policy.rb
class UserPolicy < ApplicationPolicy
  # The panel is behind SSO; a leaked API token or a connected AI client is not.
  def api_blacklisted_fields
    [:home_address, :date_of_birth]
  end

  def agent_blacklisted_fields
    [:home_address, :date_of_birth]
  end
end
```

The other prefixes work the same way. Each example below is one method on a resource's policy:

```ruby
# app/policies/user_policy.rb
class UserPolicy < ApplicationPolicy
  # Only the panel: admins see every field, everyone else the contact details.
  def ui_whitelisted_fields
    user.admin? ? :all : [:id, :name, :email]
  end

  # Only the AI chat: the assistant never reads the salary.
  def ai_blacklisted_fields
    [:salary]
  end

  # Only the MCP server: connected clients get the public profile.
  def mcp_whitelisted_fields
    [:id, :name, :team]
  end
end
```

Each interface reads the general lists and its own:

| Prefix   | Applies to                                                              | `Avo::Current.interface` |
| -------- | ----------------------------------------------------------------------- | ------------------------ |
| `ui_`    | The admin panel, and code that runs outside a request (jobs, mailers)   | `:ui`                    |
| `api_`   | The [REST API](./api.html) and the [CLI](./cli.html)                 | `:api`                   |
| `ai_`    | The [AI chat](./ai.html)                                                  | `:ai`                    |
| `mcp_`   | The [MCP server](./mcp.html)                                              | `:mcp`                   |
| `agent_` | Both agent interfaces: the AI chat and the MCP server                   | `:ai` or `:mcp`          |

So the chat reads `whitelisted_fields`, `ai_whitelisted_fields` and `agent_whitelisted_fields`, and the same three denylists. A field is reachable when every allowlist that applies names it and no denylist that applies does. An interface list can only narrow what the general lists allow, never widen it. One list covers reads and writes on its interface.

Each list takes the same values as the general ones: `:all`, `:none`, or an `Array` of field ids. A list that raises or answers anything else raises, as the general lists do.

The CLI has no interface of its own. It is a client of the REST API, so `api_` lists govern it.

Branching on [`Avo::Current.interface`](./authorization-api.html#interface) inside `blacklisted_fields` keeps working, but it can't close a whole resource. For that, see [Close a resource to one interface](#close-a-resource-to-one-interface).

### Combine with `visible:`

The policy removes fields first, then any `visible:` block narrows what's left. Nothing on the resource can bring back a field the policy withholds. Use `visible:` for rules about the record, such as a field that only makes sense in one state, and the policy for rules about who's asking.

### Limits

- **Without a client, it's inert.** While [`authorization_client`](./authorization-api.html#authorization_client) is `nil`, or left unset on a license without the `avo-authorization` add-on, every policy check is skipped, these lists included, so they aren't a security boundary. A client your initializer sets on a license without the add-on refuses every resource instead; see [When the license lapses](#when-the-license-lapses).
- **Only Avo's surfaces.** `record.ssn` in a custom partial, a `self.search[:item]` block, a background job or raw SQL reads the attribute regardless. See [What the policy can't see](#what-the-policy-can-t-see).
- **A column no field declares can't be governed.** To govern a column, declare a field for it.
- **"May see but may not write"** isn't expressible in one list. See [Let a user see a field but not change it](#let-a-user-see-a-field-but-not-change-it).
- **Kanban's read side.** The column a card sits in discloses the value of the board's grouping property. A drag that would write a withheld field is refused, but the board still renders.

## Close a resource to one interface

<VersionReq package="avo-authorization" version="4.5.1" />

To keep a whole resource away from one interface while the panel keeps it, answer `false` from the policy's `*_access?` method for that interface:

```ruby
# app/policies/payroll_policy.rb
class PayrollPolicy < ApplicationPolicy
  def agent_access?
    false
  end
end
```

The methods take the same prefixes as [the field lists](#hide-a-field-from-one-interface): `ui_access?`, `api_access?`, `ai_access?`, `mcp_access?` and `agent_access?`. The chat asks `ai_access?` and `agent_access?`, and both must answer `true`.

On an interface whose method answers `false`, every policy method refuses for that resource and its scope returns no records. The resource answers as if it didn't exist:

- The [AI chat](./ai.html) doesn't list it, and its tools answer as they do for a name that doesn't exist.
- The [MCP server](./mcp.html) answers `Unknown resource`.
- The [REST API](./api.html) answers `404` on every endpoint, and the resource leaves the schema and the OpenAPI document.
- On those three, an association to it is left out of every record, with no id, title or count, it can't be filtered, sorted or grouped by, and a write that sets it is refused. A polymorphic association is judged per record: it is left out on the records that point at the closed resource, a write can't name that type or move a record away from it, and it can't be sorted, filtered or grouped by while one of its `types` is closed. The chat also counts a type a record stores that `types` doesn't list.
- On those three, a [nested](./associations/has_many.html#nested-in-forms) field whose child resource is closed is ignored, and the REST API refuses its `<association>_attributes` key.
- A resource with an association to it counts as hiding a field there, so its proc or model-method `title` and its `search` block don't run. See [What the policy can't see](#what-the-policy-can-t-see).

`ui_access?` closes the resource's own pages and its sidebar entry. Association fields on other resources that point at it still render in the panel.

### Allowlist or denylist

The example above is the denylist form: `false` on one policy closes that resource. For sensitive data, use the allowlist form: `false` on the base policy, and `true` on the policies that opt in. A resource you add later stays closed to agents until its policy says otherwise.

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy
  def agent_access?
    false
  end
end
```

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  def agent_access?
    true
  end
end
```

### How the method is asked

- **About the resource, never a record.** It's asked with the model class, so read `user` and leave `record` alone.
- **`true` or `false`, nothing else.** Any other answer raises `InvalidDeclarationError`, `nil` included, so `user&.admin?` raises when there is no user. A method that raises raises `ResolutionFailedError`. See [Field list errors](./authorization-api.html#field-list-errors).
- **A missing method allows.** A policy with none of these five method names changes nothing on upgrade. One that already has a method by one of these names, public, private or inherited, is asked on upgrade: see the [upgrade notes](./upgrade.html#avo-authorization-4-5-1).

### Resources with no policy class

A resource with no policy class of its own isn't covered. Pundit looks a policy up by the model's name and never falls back to `ApplicationPolicy`, so the allowlist form above doesn't reach it. It follows [`explicit_authorization`](./authorization-api.html#explicit_authorization) like every other check: on, every interface is refused; off, every interface is allowed, agents included.

To find those resources instead of guessing, set [`raise_error_on_missing_policy`](./authorization-api.html#raise_error_on_missing_policy), and Avo raises `Avo::NoPolicyError` for a resource with no policy class:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.raise_error_on_missing_policy = true
end
```

## Securing sensitive data from agents

The field lists and `*_access?` methods govern what Avo reads. To keep a value away from the AI chat, the MCP server and the API, use them this way, and check the code they can't see.

### Use the allowlist forms

Close every resource to agents on `ApplicationPolicy` and open the ones they need, as in [Allowlist or denylist](#allowlist-or-denylist). On an open resource that holds sensitive columns, list the fields agents may read with `agent_whitelisted_fields` instead of the ones they may not:

```ruby
# app/policies/user_policy.rb
class UserPolicy < ApplicationPolicy
  def agent_access?
    true
  end

  def agent_whitelisted_fields
    [:id, :name, :email, :team]
  end
end
```

An allowlist fails closed. A field you add to the resource later stays hidden from agents, and a mistyped id hides that field. In a denylist, a mistyped id hides nothing. A misspelled method name is ignored in both forms, so ask the chat or an MCP client for the record and check the field is gone.

### What the policy can't see

The lists cover the fields Avo reads. Code you write runs with the whole record, and the lists don't reach inside it:

| Your code                                             | How it can expose a hidden value                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Computed fields                                       | The block can read any attribute.                                                      |
| `format_using`                                        | It can read any attribute. Masking a column with it isn't a control: hide the field.   |
| `options` procs, `help` and `description` procs       | They can interpolate record data.                                                      |
| Action messages (`succeed`, `error`, `inform`)        | Free text, often built from the record.                                                |
| Tools you write                                       | They read what they like. Build their output with `readable_attributes` (below).       |
| `to_param`                                            | A slug built from a hidden column names it in every link and label.                    |
| A search block or scope that reads another resource   | The policy is asked about the resource being searched, not the one the block joins.    |
| [Basic filters](./basic-filters.html)                 | Their `apply` runs your query, unchecked.                                              |

Avo doesn't strip a hidden value that your code copied into another field, a title or a message.

On an interface that hides a field on the resource, or closes a resource it has an association to, Avo already stops two of these: a proc `title`, or a symbol `title` that calls a model method, isn't run there, and the record is named from its `to_param`: `12` in the REST API, `Post #12` over MCP, `Post (#12)` in the chat. The resource's `search` block doesn't run there either. See the [upgrade notes](./upgrade.html#avo-authorization-4-5-1).

A tool of your own can read a record's values as the current interface may read them:

```ruby
# app/tools/customer_summary_tool.rb
Avo::Authorization::FieldFiltering.readable_attributes(customer, user: Avo::Current.user)
# => {id: 12, name: "Ada Lovelace", email: "ada@example.com"}
```

It returns each readable field's value, formatted, keyed by field id. For a resource closed on the current interface, it returns `{}`.

### Delete the conversations that already hold a value

A policy change applies to the next tool call. Chat messages stored before it are replayed to the model as they are. If a conversation already holds a value you now hide, delete that chat.

### Check these before you rely on it

- **A custom authorization client** must implement `permitted_field_ids` and `interface_access?`, or the lists and `*_access?` methods have no effect. A `permitted_field_ids` of its own reads the interface lists only if it resolves through `Avo::Authorization::FieldResolver`, as the [client contract](./authorization-api.html#permitted_field_ids) example does. The `avo-permissions` client implements neither, so these methods have no effect under it.
- **Hiding a required field blocks creating** on that interface. The client can't send the field, so the record fails validation.
- **`ui_` lists also apply outside a request.** A job, a mailer or a rake task runs as `:ui`, so a field a `ui_` list hides is hidden from a resource built there too.
- **Without an authorization client, nothing applies.** See [Limits](#limits).

## Let a user see a field but not change it

Put the rule in a policy method and call it from the field's `disabled` option:

```ruby
# app/policies/product_policy.rb
class ProductPolicy < ApplicationPolicy
  def amount?
    user.admin?
  end
end
```

```ruby
# app/avo/resources/product.rb
field :amount,
  as: :money,
  currencies: %w[USD],
  disabled: -> { !@resource.authorization.authorize_action(:amount?, raise_exception: false) }
```

## Use a different policy for a resource

Avo finds the policy from the resource's model. If two resources share a model but need different rules, set [`authorization_policy`](./authorization-api.html#authorization_policy) on the resource:

```ruby
# app/avo/resources/photo_comment.rb
class Avo::Resources::PhotoComment < Avo::BaseResource
  self.model_class = "Comment"
  self.authorization_policy = PhotoCommentPolicy
end
```

## Rename the policy methods Avo calls

If your app already uses `index?`, `show?` and friends for something else, map Avo to its own methods with [`authorization_methods`](./authorization-api.html#authorization_methods):

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_methods = {
    index: "avo_index?",
    show: "avo_show?",
    edit: "avo_edit?",
    new: "avo_new?",
    update: "avo_update?",
    create: "avo_create?",
    destroy: "avo_destroy?",
    search: "avo_search?"
  }
end
```

Avo now calls `avo_index?` for the <Index /> view.

## Handle missing policies

By default, a missing policy class or method denies the action. If you'd rather allow it, turn off [`explicit_authorization`](./authorization-api.html#explicit_authorization):

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.explicit_authorization = false
end
```

It also takes a lambda, if strictness should depend on who's asking:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.explicit_authorization = -> { !current_user.admin? }
end
```

If you want a missing policy class to fail loudly instead, set [`raise_error_on_missing_policy`](./authorization-api.html#raise_error_on_missing_policy). Avo raises `Avo::NoPolicyError` instead of silently allowing or denying.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.raise_error_on_missing_policy = true
end
```

:::warning
With `explicit_authorization` on, adding a policy with only `destroy?` denies every other method, so the resource disappears from the sidebar. Define every method whose control you want to show.
:::

## When the license lapses

Your policies run only while your license includes the `avo-authorization` add-on. If your initializer sets [`authorization_client`](./authorization-api.html#authorization_client) and the license doesn't include the add-on, Avo fails closed instead of skipping your policies:

- every resource is refused, and lists come back empty;
- show and edit pages answer `404`;
- a banner in the panel explains why.

That covers a lapsed or downgraded license, and a development, test or CI environment that runs without your license key. The [license status page](./license-troubleshooting.html#check-the-license-status-page) stays reachable, so you can check the license from the panel.

If your initializer has no `authorization_client` line (Avo then uses `:pundit`), or sets it to `nil`, an unlicensed app skips your policies instead, and anyone who can sign in to Avo can reach everything.

### When the license can't be validated

A license Avo can't confirm is a different case from one without the add-on. Once the [grace period](./licensing.html#when-the-license-can-t-be-validated) ends, or when no valid answer was ever held, Avo pauses the whole admin with a "Temporarily unavailable" page. No policy is skipped, because no page is served. <VersionReq package="avo-licensing" version="4.4.0" />

If you set [`run_community_admin_without_valid_license`](./customization-api.html#run_community_admin_without_valid_license) to `true`, the admin keeps running instead, and your policies are not applied. Anyone who can sign in to Avo can reach everything, so turn it on only if that is acceptable for your app. A valid license that lacks `avo-authorization` still fails closed when your initializer sets a client, with the setting on or off.

:::tip
If every resource is refused at once, check the license before the policies.
:::

## Debug a denied action

When a [developer user](./authentication.html#check-if-a-user-is-an-developer) triggers a denial, Avo logs it. In development, the entry includes the global ids of the user and the record:

```bash
web     | [Avo->] Unauthorized action 'reorder?' for 'UserPolicy'
web     | user: gid://dummy/User/20
web     | record: gid://dummy/User/31
```

Load either one in a console with `GlobalID::Locator.locate("gid://dummy/User/20")`.

In production, the entry names only the policy and the action:

```bash
web     | [Avo->] Unauthorized action 'act_on?' for 'UserPolicy'
```

## Use Action Policy

<VersionReq package="avo-authorization" version="4.4.1" />

If your app authorizes with [Action Policy](https://github.com/palkan/action_policy), set [`authorization_client`](./authorization-api.html#authorization_client) to `:action_policy`. Avo ships the client, so you don't write an adapter.

```ruby
# Gemfile
gem "action_policy"
```

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = :action_policy
end
```

:::warning Beta
The Action Policy client is a beta feature of `avo-authorization`, tested with `action_policy` `0.7.8`.
:::

If Action Policy is new to the app, run `bin/rails g action_policy:install` to generate `ApplicationPolicy`, and `bin/rails g action_policy:policy Post` for each model Avo shows. If the `action_policy` gem isn't in the bundle, Avo raises `Avo::MissingGemError`.

Avo looks policies up at the top level, as it does with Pundit, so `Post` gets `PostPolicy`. It asks them the same [resource](#write-a-policy), [association](#authorize-association-controls) and [file](#authorize-file-attachments) rules. [`explicit_authorization`](./authorization-api.html#explicit_authorization), [`raise_error_on_missing_policy`](./authorization-api.html#raise_error_on_missing_policy) and a resource's [`authorization_policy`](./authorization-api.html#authorization_policy) work as they do with Pundit. The sections below cover what an Action Policy policy writes differently.

A plain Ruby policy written Pundit-style, without `ActionPolicy::Base`, works too, such as the ones [avo-ai](./ai.html) ships. Avo builds it with `new(user, record)`, asks each rule as a method, and scopes records with its `Scope` class. Give it a `Scope`, or a page that lists its model raises, as it does for a policy without `relation_scope`.

### Scope records with `relation_scope`

Where a Pundit policy has a `Scope` class, an Action Policy policy has a `relation_scope`. Avo uses it wherever it would use the Pundit `Scope`, as [Limit which records a user sees](#limit-which-records-a-user-sees) describes.

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  relation_scope do |relation|
    next relation if user.admin?

    relation.where(published: true)
  end
end
```

A policy without a `relation_scope` makes every page that lists that model raise `ActionPolicy::UnknownScopeType`, rather than list every row. `bin/rails g action_policy:policy` leaves the scope commented out, so write one, or `relation_scope { |relation| relation }` to list every record on purpose. A model with no policy at all behaves as it does with Pundit: Avo doesn't filter its records, or raises `Avo::NoPolicyError` when `raise_error_on_missing_policy` is on.

### Field lists and inherited association rules

[`whitelisted_fields`](./authorization-api.html#whitelisted_fields) and [`blacklisted_fields`](./authorization-api.html#blacklisted_fields) work the same on an Action Policy policy, and so does [`inherit_association_from_policy`](./authorization-api.html#inherit_association_from_policy). Include the helpers in `ApplicationPolicy` as you would with Pundit:

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy < ActionPolicy::Base
  include Avo::Authorization::Concerns::PolicyHelpers

  def blacklisted_fields
    [:api_secret]
  end
end
```

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  inherit_association_from_policy :comments, CommentPolicy
end
```

The inherited rules go through Action Policy, so `CommentPolicy`'s aliases and pre-checks apply to them.

### Authorize association controls with `alias_rule`

A rule you name in `alias_rule` counts as defined for `explicit_authorization`, the same as a method.

Avo checks an association rule (`view_comments?`, `attach_comments?`, `detach_comments?`, `create_comments?`, `act_on_comments?` and the rest) only when the policy defines it as a method or names it in `alias_rule`. Action Policy's `default_rule` (`manage?`) and `pre_check` never make a missing association rule exist. With `explicit_authorization = true`, a control whose rule is missing is hidden. With `false`, it's allowed, whatever `manage?` says. A `has_one` field's Create and Attach buttons are the exception, with either library: they show unless `create_{association}?` or `attach_{association}?` denies.

Resource and file rules are different. Avo asks the policy for them directly, so Action Policy resolves them as it does anywhere else in your app, `default_rule` and pre-checks included.

To send association rules through `manage?` and your pre-checks too, alias them:

```ruby
# app/policies/post_policy.rb
class PostPolicy < ApplicationPolicy
  alias_rule :view_comments?, :attach_comments?, to: :manage?
end
```

### Authorize without a signed-in user

`ActionPolicy::Base` declares `authorize :user` without `allow_nil`, so a check with no user fails with `ActionPolicy::AuthorizationContextMissing`. If your app authorizes without a user, for example in an API request or a background job, allow a nil user in `ApplicationPolicy` and handle it in your rules:

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy < ActionPolicy::Base
  authorize :user, allow_nil: true
end
```

Field lists treat that error the way they treat a Pundit policy that refuses a nil user. See [Allow or deny fields](#allow-or-deny-fields).

### Keep policies under the `Avo` namespace

Avo looks up `PostPolicy`, not `Avo::PostPolicy`. If your Avo policies live under `Avo::`, as earlier versions of this page advised, subclass the client and point Action Policy's namespace lookup at `Avo`:

```ruby
# app/services/namespaced_action_policy_client.rb
class NamespacedActionPolicyClient < Avo::Authorization::Clients::ActionPolicyClient
  def authorization_namespace
    ::Avo
  end

  def authorization_strict_namespace
    true
  end
end
```

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = "NamespacedActionPolicyClient"
end
```

Avo now uses `Avo::PostPolicy` for `Post`. Because `authorization_strict_namespace` returns `true`, Action Policy doesn't fall back to a top-level `PostPolicy` when `Avo::PostPolicy` is missing, so a model with no `Avo::` policy counts as having none, and under `explicit_authorization = false` it's allowed everything.

The adapter earlier versions of this page showed looked policies up at the top level. If you copied it, your `Avo::` policies may never have run, and this subclass turns them on. Check which policies answered before you switch.

### Pass more context than the user

The client hands each policy the `user`. If your policies need more, such as the current account, subclass the client and declare it with `authorize`:

```ruby
# app/services/account_action_policy_client.rb
class AccountActionPolicyClient < Avo::Authorization::Clients::ActionPolicyClient
  authorize :account, through: :current_account

  def current_account
    Current.account
  end
end
```

```ruby
# app/policies/application_policy.rb
class ApplicationPolicy < ActionPolicy::Base
  authorize :account
end
```

Then set `config.authorization_client = "AccountActionPolicyClient"`. `current_account` runs in the client, not in a controller. Avo's controllers don't inherit your `ApplicationController`, so a `before_action` there that sets `Current.account` doesn't run on Avo's pages, and every check raises `ActionPolicy::AuthorizationContextMissing`. Set the account in a concern you [include in `Avo::ApplicationController`](./avo-application-controller.html#responsibly-extending-the-applicationcontroller), or derive it from the user, such as `Avo::Current.user&.account`.

## Use CanCanCan

<VersionReq package="avo-authorization" version="4.4.1" />

If your app authorizes with [CanCanCan](https://github.com/CanCanCommunity/cancancan), set [`authorization_client`](./authorization-api.html#authorization_client) to `:cancancan`. Avo asks your `Ability` the questions it asks a Pundit policy, so you write no adapter and no policy classes.

```ruby
# Gemfile
gem "cancancan"
```

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = :cancancan
end
```

:::warning Beta
The CanCanCan client is a beta feature of `avo-authorization`, tested with `cancancan` `3.7.0`.
:::

Avo builds `Ability.new(user)` with the current user and asks it each rule by name, without the question mark: `index?` becomes `:index` and `view_comments?` becomes `:view_comments`. A rule the Ability doesn't grant is denied, on a model it names no rule for too, so [`raise_error_on_missing_policy`](./authorization-api.html#raise_error_on_missing_policy) never raises under this client. If the `cancancan` gem isn't in the bundle, Avo raises `Avo::MissingGemError`.

CanCanCan's own aliases cover part of what Avo asks: `:read` covers `index` and `show`, `:create` covers `new`, and `:update` covers `edit`. Avo also asks `search`, `preview`, `act_on` and `reorder`, and the [association](#authorize-association-controls) and [file](#authorize-file-attachments) rules, which no alias covers. Grant them, or alias them to a rule you already write:

```ruby
# app/models/ability.rb
class Ability
  include CanCan::Ability

  def initialize(user)
    alias_action :search, :preview, to: :read
    return if user.nil?

    can :read, Post
    can :manage, :all if user.admin?
  end
end
```

If you rename the methods with [`authorization_methods`](./authorization-api.html#authorization_methods), Avo asks the new names: `search: "avo_search?"` asks `:avo_search`.

Avo looks for a class named `Ability` and passes it the user alone. If yours has another name, subclass the client and point `authorization_client` at it:

```ruby
# app/services/admin_ability_client.rb
class AdminAbilityClient < Avo::Authorization::Clients::CancancanClient
  def find_policy_class(_record)
    AdminAbility
  end
end
```

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = "AdminAbilityClient"
end
```

If the Ability needs more than the user, such as the current account, read it from your app's `Current` attributes, set in a concern you [include in `Avo::ApplicationController`](./avo-application-controller.html#responsibly-extending-the-applicationcontroller).

### Scope records with `:index` rules

Where a Pundit policy has a `Scope` class, Avo asks for `accessible_by(ability, :index)`. The conditions on the rules that cover `:index` (`:read` and `:manage` do) decide which records a user sees, everywhere [Limit which records a user sees](#limit-which-records-a-user-sees) describes:

```ruby
# app/models/ability.rb
can :read, Post, published: true
can :read, Post, user_id: user.id
```

Avo finds the record for the <Show /> and <Edit /> views through the same scope, so a user who can't `:index` a record can't open it either, even with `can :show`.

A rule that covers `:index` with only a block has no SQL, so a page that lists that model raises `CanCan::Error` instead of listing every row. Give the rule hash conditions.

### Name association rules on the record Avo asks about

Avo asks an [association rule](#authorize-association-controls) about the parent record for the panel's own controls, `view_`, `create_`, `attach_` and `act_on_`, and about each associated record for its row controls, `show_`, `edit_`, `destroy_`, `detach_` and `reorder_`. On a post's comments panel:

```ruby
# app/models/ability.rb
can %i[view_comments create_comments attach_comments], Post
can :show_comments, Comment
can %i[edit_comments destroy_comments], Comment, user_id: user.id
```

To answer a row rule with a rule the Ability already has, alias it. Then `can :update, Comment, user_id: user.id` decides `edit_comments` too, as [`inherit_association_from_policy`](./authorization-api.html#inherit_association_from_policy) does for a Pundit policy:

```ruby
# app/models/ability.rb
alias_action :edit_comments, to: :update
alias_action :destroy_comments, to: :destroy
```

An association rule counts as defined for [`explicit_authorization`](./authorization-api.html#explicit_authorization) when a `can` or `cannot` rule covers it on the model Avo asks about: the parent for the panel's controls, the associated model for row controls. `:manage` and `:all` count, so `can :manage, Comment` covers `edit_comments`, but `can :manage, Post` doesn't. When no rule covers it, `explicit_authorization` decides as it does with Pundit: `false` shows the control and `true`, the default, hides it. A `has_one` field's Create and Attach buttons are the exception, as with the other clients: they show unless their rule denies.

### Hide fields with `:read` rules

Instead of `whitelisted_fields` and `blacklisted_fields`, list attributes on the rules that cover `:index` or `:show`, which `:read`, `:manage` and your own aliases of either do. Avo reads them as the same two lists, so a field they withhold is withheld everywhere [Hide fields from a user](#hide-fields-from-a-user) describes:

```ruby
# app/models/ability.rb
can :read, Post
cannot :read, Post, [:budget, :internal_notes] unless user.admin?

can :read, User, [:id, :name, :email]
```

- A `cannot` with attributes is the denylist. It withholds those fields whatever order the rules are in.
- A `can` with attributes is the allowlist. A `can` with none allows every field. Once an allowlist exists, a record no `can` covers gets no field.
- With no rule that lists attributes, Avo restricts no field.
- Name field ids, not columns, as in the lists: `:author` covers `author_id` for a `belongs_to`.
- A rule with conditions counts only for the records that meet them. Each row of an index is checked against its own record.
- Where Avo has no record to check, such as an audit trail preview, or conditions Ruby can't check, such as raw SQL, it reads rules strictly. A `cannot` withholds its fields, and a `can` allows none unless it has no conditions and names the model itself, not a subclass. Give the fields every user may see a rule without conditions, such as `can :read, User, [:id, :name]` beside `can :read, User, [:email], id: user.id`.
- Attribute rules on other actions aren't read. A list decides both whether a user sees a field and whether they can set it, so `cannot :update, User, [:role]` doesn't stop an edit. To show a field a user can't change, see [Let a user see a field but not change it](#let-a-user-see-a-field-but-not-change-it).

### Hide from one interface in the Ability

An Ability has no per-model methods, so the [interface lists](#hide-a-field-from-one-interface) and [`*_access?` methods](#close-a-resource-to-one-interface) don't apply to it. Branch on [`Avo::Current.interface`](./authorization-api.html#interface) inside the Ability instead. Put the `cannot` rules after the `can` rules they narrow:

```ruby
# app/models/ability.rb
class Ability
  include CanCan::Ability

  def initialize(user)
    return if user.nil?

    can :read, Post
    can :manage, :all if user.admin?

    if Avo::Current.interface.in?([:ai, :mcp])
      cannot :read, Post, [:budget, :internal_notes]
      cannot :manage, Payroll
    end
  end
end
```

`:ai` is the AI chat, `:mcp` the MCP server and `:api` the REST API and the CLI. A `cannot :manage` refuses every rule on the resource and empties its scope on those interfaces.

### Use a different Ability for a resource

A resource's [`authorization_policy`](./authorization-api.html#authorization_policy) names the Ability class it asks instead of `Ability`:

```ruby
# app/avo/resources/photo_comment.rb
class Avo::Resources::PhotoComment < Avo::BaseResource
  self.model_class = "Comment"
  self.authorization_policy = PhotoCommentAbility
end
```

It can also name a plain Ruby policy written Pundit-style, such as the ones [avo-ai](./ai.html) ships. Avo builds it with `new(user, record)`, asks each rule as a method, and scopes records with its `Scope` class, so that resource follows its policy instead of your `Ability`. Without a `Scope`, its records come from your Ability's `:index` rules.

### Handle a nil user

Where there is no user, such as an API request or a background job, Avo builds `Ability.new(nil)`, so write the Ability to handle a nil user. An Ability that returns early for a nil user, as the one above does, grants it nothing, so it reads no record and its field rules don't matter. If a nil user may read records, put its `cannot :read` lists before the return.

An Ability that raises for a nil user makes field lists raise instead of restricting nothing, as a Pundit policy that refuses a nil user does. See [Allow or deny fields](#allow-or-deny-fields).

## Use a different authorization library

Avo has built-in clients for Pundit, [Action Policy](#use-action-policy) and [CanCanCan](#use-cancancan). For any other library, write a class that adapts it and point [`authorization_client`](./authorization-api.html#authorization_client) at its name:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = "CustomAuthorizationClient"
end
```

The client implements `authorize`, `policy`, `policy!` and `apply_policy`. The [client contract](./authorization-api.html#client-contract) has the signatures. Three rules keep it working:

- `authorize` raises `Avo::NotAuthorizedError` on denial. Avo ignores its return value, so a client that returns `false` allows the action.
- Every method accepts keyword arguments it doesn't use, through `**`. Avo passes keys such as `policy_class:` and `raise_exception:`.
- Avo passes the rule as a String, such as `"index?"`. Convert it if your library looks rules up by Symbol.

If you also want [field lists](#hide-fields-from-a-user), add the two optional [field methods](./authorization-api.html#permitted_field_ids) to the client. For the [`*_access?` methods](#close-a-resource-to-one-interface), add [`interface_access?`](./authorization-api.html#interface_access). A client without them ignores those policy methods.

## Manage roles with Rolify

See [the Rolify integration guide](./guides/rolify-integration.html) to add role management with Avo.

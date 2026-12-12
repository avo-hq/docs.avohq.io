---
license: addon
addon_link: https://avohq.io/addons/authorization
outline: [2, 3]
guide: ./authorization.html
prev:
  text: "Authorization"
  link: "./authorization.html"
next: false
---

# Authorization API

Per-option reference for authorization: the initializer options, the resource option, every policy method Avo calls, and the client contract. For task-oriented documentation and worked examples, see the [Authorization guide](./authorization.html).

Configuration options go in `config/initializers/avo.rb`:

```ruby
Avo.configure do |config|
  config.authorization_client = :pundit
  config.explicit_authorization = true
end
```

Policy methods go in the policy class for the resource's model, for example `app/policies/post_policy.rb`.

## Configuration

<Option name="`authorization_client`" headingSize="3">

The client Avo uses to answer authorization checks.

```ruby
config.authorization_client = :action_policy
```

| Value | Behavior |
| --- | --- |
| `:pundit` | Uses the built-in Pundit client. Requires `gem "pundit"` in the `Gemfile`. |
| `:action_policy` | Uses the built-in Action Policy client. Requires `gem "action_policy"` in the `Gemfile`. <VersionReq package="avo-authorization" version="4.4.1" /> |
| `:cancancan` | Uses the built-in CanCanCan client, which asks your `Ability`. Requires `gem "cancancan"` in the `Gemfile`. See [Use CanCanCan](./authorization.html#use-cancancan). <VersionReq package="avo-authorization" version="4.4.1" /> |
| `nil` | Uses the built-in nil client, which applies no policies. |
| `String` | The class name of a custom client that implements the [client contract](#client-contract), or of a subclass of a built-in client. |

- **Type:** `Symbol`, `String`, or `nil`
- **Default:** `:pundit` (the generated initializer sets it to `nil`)
- **Validation:** `:pundit`, `:action_policy` and `:cancancan` raise `Avo::MissingGemError` when their gem isn't loaded.
- **Without the add-on on your license:** a client set in the initializer refuses every resource, and no policy runs. Left unset or `nil`, policies are skipped. See [When the license lapses](./authorization.html#when-the-license-lapses).

</Option>

<Option name="`explicit_authorization`" headingSize="3">

How a missing policy class or policy method is treated.

```ruby
config.explicit_authorization = true
```

| Value | Behavior |
| --- | --- |
| `true` | A missing policy class or method denies the action. |
| `false` | A missing policy class or method allows the action. |
| `Proc` | Evaluated per request; a truthy result behaves like `true`, a falsy one like `false`. |

```ruby
config.explicit_authorization = -> {
  current_user.access_to_admin_panel? && !current_user.admin?
}
```

- **Type:** `Boolean` or `Proc`
- **Default:** `true`
- **Context:** the `Proc` runs in an [`Avo::ExecutionContext`](./execution-context.html)

:::info
Doesn't affect [field lists](#field-lists). A policy that declares neither `whitelisted_fields` nor `blacklisted_fields` restricts no fields, whatever this option says.
:::

</Option>

<Option name="`raise_error_on_missing_policy`" headingSize="3">

Raises `Avo::NoPolicyError` when a resource has no policy class, instead of applying [`explicit_authorization`](#explicit_authorization). It doesn't apply to a missing policy method.

```ruby
config.raise_error_on_missing_policy = true
```

- **Type:** `Boolean`
- **Default:** `false`

</Option>

<Option name="`authorization_methods`" headingSize="3">

Maps the actions Avo authorizes to the policy methods it calls. Keys not in the Hash fall back to the action name.

```ruby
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
```

- **Type:** `Hash` of action `Symbol` to method name `String`
- **Default:** `{index: "index?", show: "show?", edit: "edit?", new: "new?", update: "update?", create: "create?", destroy: "destroy?"}`

</Option>

## Resource options

<Option name="`authorization_policy`" headingSize="3">

The policy class for the resource. When unset, the policy is inferred from the resource's model.

```ruby
class Avo::Resources::PhotoComment < Avo::BaseResource
  self.model_class = "Comment"
  self.authorization_policy = PhotoCommentPolicy
end
```

- **Type:** `Class`
- **Default:** `nil`
- **CanCanCan:** under the [`:cancancan`](#authorization_client) client, the Ability class the resource asks instead of `Ability`.
- **Plain policy class:** under the [`:action_policy`](#authorization_client) and [`:cancancan`](#authorization_client) clients, it can also name a plain Ruby policy written Pundit-style, such as the ones [avo-ai](./ai.html) ships. Avo builds it with `new(user, record)`, asks each rule as a method, and scopes records with its `Scope` class. See [Use Action Policy](./authorization.html#use-action-policy) and [Use a different Ability for a resource](./authorization.html#use-a-different-ability-for-a-resource).

</Option>

## Resource policy methods

Called with the current `user` and the `record` (or the model class when there is no record yet). Return truthy to allow.

<Option name="`index?`" headingSize="3">

Controls the resource's sidebar entry in the auto-generated menu and access to the <Index /> view. A [`summarizable`](./field-options-api.html#summarizable) column's distribution chart asks it too, or the parent's [`view_{association}?`](#view_association) for a column on an association panel. <VersionReq package="avo" version="4.3.8" />

- **Type:** `Boolean`

:::info
Not used by the [menu editor](./menu-editor.html). Items there are hidden through their [`visible`](./menu-editor.html#item-visibility) block.
:::

</Option>

<Option name="`show?`" headingSize="3">

Controls the view button on the resource row and access to the <Show /> view.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-show.webp" dark-src="/assets/img/4_0/authorization/policy-show-dark.webp" width="3150" height="1100" alt="An Avo Posts index table with the View (eye) icon in a row's action controls highlighted, the control the show? policy governs." prompt="View (eye) icon highlighted on a resource row on the Index view" />

</Option>

<Option name="`new?`" headingSize="3">

Controls the `Create new {model}` button on the <Index /> view and on association panels, and access to the `/new` page. The `/new` page check doesn't raise on denial.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-new.webp" dark-src="/assets/img/4_0/authorization/policy-new-dark.webp" width="2032" height="834" alt="The Posts Index view with the “Create new post” button highlighted in the top-right of the header, illustrating the resource the Pundit new? policy controls." prompt="Create new post button highlighted on the Index view" />

</Option>

<Option name="`create?`" headingSize="3">

Controls whether a new record can be saved, from the `/new` page and from association create actions. Checked only on save, so `record` holds the submitted form values.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-create.webp" dark-src="/assets/img/4_0/authorization/policy-create-dark.webp" width="1960" height="988" alt="The Avo post create form, trimmed to the Name, Body and Status fields, with the Save button in the top-right action bar highlighted." prompt="Save button highlighted on the resource create form" />

</Option>

<Option name="`edit?`" headingSize="3">

Controls the edit button on the resource row and access to the <Edit /> view.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-edit.webp" dark-src="/assets/img/4_0/authorization/policy-edit-dark.webp" width="3150" height="1100" alt="An Avo Posts index table with the Edit (pencil) icon in a row's action controls highlighted, the control the edit? policy governs." prompt="Edit (pencil) icon highlighted on a resource row on the Index view" />

</Option>

<Option name="`update?`" headingSize="3">

Controls whether changes to a record can be saved. Asked twice on a save <VersionReq package="avo" version="4.3.8" />: once on the record as loaded from the database, then again once the submitted form values are filled in. Both have to allow the write.

- **Type:** `Boolean`
- **`record`:** the stored record on the first check, the record carrying the submitted values on the second

<Image src="/assets/img/4_0/authorization/policy-update.webp" dark-src="/assets/img/4_0/authorization/policy-update-dark.webp" width="1960" height="722" alt="The Avo resource edit form with the Save button highlighted, illustrating the Pundit update? policy that controls whether a user can save changes." prompt="Save button highlighted on the resource edit form" />

</Option>

<Option name="`destroy?`" headingSize="3">

Controls the delete button and whether a record can be deleted. Per-file deletion is controlled by [`delete_{FIELD_ID}?`](#delete_FIELD_ID).

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-destroy.webp" dark-src="/assets/img/4_0/authorization/policy-destroy-dark.webp" width="3150" height="1100" alt="An Avo Posts index table with the Delete (trash) icon in a row's action controls highlighted, the control the destroy? policy governs." prompt="Delete (trash) icon highlighted on a resource row on the Index view" />

</Option>

<Option name="`act_on?`" headingSize="3">

Controls the actions button, and running an action: Avo asks it of the record on the page and of each selected record (the model class when there are none, and for Select all), and refuses the run if any is denied.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-act-on.webp" dark-src="/assets/img/4_0/authorization/policy-act-on-dark.webp" width="2032" height="850" alt="The Posts Index view with the “Actions” button highlighted in the header controls bar, illustrating the control the Pundit act_on? policy governs." prompt="Actions button highlighted on the Index view" />

</Option>

<Option name="`reorder?`" headingSize="3">

Controls the [record reordering](./record-reordering.html) controls on the <Index /> view. It also authorizes the move itself, from any panel.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-reorder.webp" dark-src="/assets/img/4_0/authorization/policy-reorder-dark.webp" width="2032" height="758" alt="An Avo Course links index table with a row's record reordering controls (drag handle and up, down, to-top, to-bottom arrows) highlighted, the controls the reorder? policy governs." prompt="Record reordering controls highlighted on the Index view" />

</Option>

<Option name="`search?`" headingSize="3">

Controls the [resource search input](./search.html#enable-search-for-a-resource) at the top of the <Index /> view.

- **Type:** `Boolean`

<Image src="/assets/img/4_0/authorization/policy-search.webp" dark-src="/assets/img/4_0/authorization/policy-search-dark.webp" width="2032" height="834" alt="The Posts Index view with the resource search input highlighted at the top of the page, illustrating the input the Pundit search? policy controls." prompt="Resource search input highlighted on the Index view" />

</Option>

<Option name="`preview?`" headingSize="3">

Controls access to the endpoint the [preview field](./fields/preview.html) calls.

- **Type:** `Boolean`

:::info
Doesn't hide the preview field itself. Use the field's `visible` option for that.
:::

<Image src="/assets/img/4_0/authorization/policy-preview.webp" dark-src="/assets/img/4_0/authorization/policy-preview-dark.webp" width="2032" height="758" alt="Preview field trigger highlighted on a team row in the Index view" prompt="Preview field trigger highlighted on a resource row on the Index view" />

</Option>

## Association policy methods

Defined on the **parent** resource's policy. `{association}` is the association name exactly as declared, including its pluralization: `has_many :comments` gives `attach_comments?`, not `attach_comment?`.

`record` is either the parent record or the associated row record, depending on the method:

| Method | `record` |
| --- | --- |
| `attach_`, `create_`, `act_on_`, `view_` | The parent record |
| `detach_`, `show_`, `edit_`, `destroy_`, `reorder_` | The associated row record |

<Option name="`view_{association}?`" headingSize="3">

Controls whether the association panel is displayed on the parent record. It also answers the requests behind the panel:

- **The association's show route** (`/resources/:resource/:id/:related_name/:related_id`), where a `has_one` panel loads its frame from. That route also asks the related record's own [`show?`](#show), and looks a `has_many` row up inside the related resource's [policy scope](#policy-scope). <VersionReq package="avo" version="4.3.4" />
- **The requests that list the association:** the panel's rows, its search, a [`summarizable`](./field-options-api.html#summarizable) column's chart, and [scope](./scopes.html) counts. Each has to name the resource the field lists with, its [`use_resource`](./associations/has_many.html#use_resource) when the field sets one. <VersionReq package="avo" version="4.3.8" />

- **Type:** `Boolean`
- **`record`:** the parent record
- **Refusal:** `Avo::NotAuthorizedError`. A list requested under a resource the association field does not list with answers `ActiveRecord::RecordNotFound` (`404`)

</Option>

<Option name="`attach_{association}?`" headingSize="3">

Controls the `Attach {model}` button.

- **Type:** `Boolean`
- **`record`:** the parent record

<Image src="/assets/img/4_0/authorization/attach.webp" dark-src="/assets/img/4_0/authorization/attach-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the “Attach team member” button highlighted — the control the attach_{association}? policy governs." />

</Option>

<Option name="`detach_{association}?`" headingSize="3">

Controls the detach button on each associated row.

- **Type:** `Boolean`
- **`record`:** the associated row record

<Image src="/assets/img/4_0/authorization/detach.webp" dark-src="/assets/img/4_0/authorization/detach-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the Detach (unlink) icon in an associated record row’s action controls highlighted, the control the detach_{association}? policy governs." />

</Option>

<Option name="`create_{association}?`" headingSize="3">

Controls the `Create new {model}` button on the association panel. It also controls adding new rows to a [nested form](./associations/has_many.html#nested-in-forms): the form hides its "Add" button, and a save with a new row is refused.

A record saved from that button is attached to the parent only when this method allows it. When it denies, the record is saved from its own fields. <VersionReq package="avo" version="4.5.3" />

- **Type:** `Boolean`
- **`record`:** the parent record

<Image src="/assets/img/4_0/authorization/create.webp" dark-src="/assets/img/4_0/authorization/create-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the “Create new team member” header button highlighted, the control the create_{association}? policy governs." />

</Option>

<Option name="`show_{association}?`" headingSize="3">

Controls the view button on each associated row.

- **Type:** `Boolean`
- **`record`:** the associated row record

:::warning
Doesn't control access to the associated record's <Show /> view. That's decided by the associated record's own policy.
:::

<Image src="/assets/img/4_0/authorization/show.webp" dark-src="/assets/img/4_0/authorization/show-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the View (eye) icon in an associated record row’s action controls highlighted, the control the show_{association}? policy governs." />

</Option>

<Option name="`edit_{association}?`" headingSize="3">

Controls the edit button on each associated row.

- **Type:** `Boolean`
- **`record`:** the associated row record

:::warning
Doesn't control access to the associated record's <Edit /> view. That's decided by the associated record's own policy.
:::

<Image src="/assets/img/4_0/authorization/edit.webp" dark-src="/assets/img/4_0/authorization/edit-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the Edit (pencil) icon in an associated record row’s action controls highlighted, the control the edit_{association}? policy governs." />

</Option>

<Option name="`destroy_{association}?`" headingSize="3">

Controls the delete button on each associated row.

- **Type:** `Boolean`
- **`record`:** the associated row record

<Image src="/assets/img/4_0/authorization/destroy.webp" dark-src="/assets/img/4_0/authorization/destroy-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the Delete (trash) icon in an associated record row’s action controls highlighted, the control the destroy_{association}? policy governs." />

</Option>

<Option name="`act_on_{association}?`" headingSize="3">

Controls the `Actions` dropdown on the association panel. Running an action from the panel also needs [`act_on?`](#act_on) on each selected record's own policy.

- **Type:** `Boolean`
- **`record`:** the parent record

<Image src="/assets/img/4_0/authorization/actions.webp" dark-src="/assets/img/4_0/authorization/actions-dark.webp" width="2032" height="1010" alt="The Team members association Index view with the “Actions” header dropdown button highlighted, the control the act_on_{association}? policy governs." />

</Option>

<Option name="`reorder_{association}?`" headingSize="3">

Controls the [record reordering](./record-reordering.html) controls on a `has_many` association panel. The move itself also needs [`reorder?`](#reorder) on the record's policy.

- **Type:** `Boolean`
- **`record`:** the associated row record

<Image src="/assets/img/4_0/authorization/policy-reorder-assoc.webp" dark-src="/assets/img/4_0/authorization/policy-reorder-assoc-dark.webp" width="2032" height="680" alt="A Course links association Index (on the Course Show page) with a row's record-reordering controls (drag handle and up, down, to-top, to-bottom arrows) highlighted, the controls the reorder_{association}? policy governs." prompt="Record reordering controls highlighted on an associated record row on the association Index view" />

</Option>

<Option name="`inherit_association_from_policy`" headingSize="3">

Class method that defines the association methods above by delegating to another policy. Available after including `Avo::Authorization::Concerns::PolicyHelpers`.

```ruby
class PostPolicy < ApplicationPolicy
  include Avo::Authorization::Concerns::PolicyHelpers

  inherit_association_from_policy :comments, CommentPolicy
end
```

| Defined method | Delegates to |
| --- | --- |
| `create_comments?` | `CommentPolicy#create?` |
| `edit_comments?` | `CommentPolicy#edit?` |
| `update_comments?` | `CommentPolicy#update?` |
| `destroy_comments?` | `CommentPolicy#destroy?` |
| `show_comments?` | `CommentPolicy#show?` |
| `reorder_comments?` | `CommentPolicy#reorder?` |
| `act_on_comments?` | `CommentPolicy#act_on?` |
| `attach_comments?` | `CommentPolicy#attach?` |
| `detach_comments?` | `CommentPolicy#detach?` |
| `view_comments?` | `CommentPolicy#index?` |

Inside a Pundit policy, each delegate is called as `CommentPolicy.new(user, record)`. Inside an Action Policy policy, it's asked through `allowed_to?` with `with: CommentPolicy`, so `CommentPolicy`'s aliases and pre-checks apply. A method defined in the policy after the call overrides the generated one.

- **Arguments:** `association_name` (`Symbol`), `policy_class` (`Class`)

</Option>

## Attachment policy methods

`{FIELD_ID}` is the file field's id. `user` and `record` are available. The same methods authorize file fields on [actions](./actions.html) that run on the resource.

<Option name="`upload_{FIELD_ID}?`" headingSize="3">

Controls whether a file can be uploaded to the field.

- **Type:** `Boolean`

</Option>

<Option name="`download_{FIELD_ID}?`" headingSize="3">

Controls whether the field's file can be downloaded.

- **Type:** `Boolean`

</Option>

<Option name="`delete_{FIELD_ID}?`" headingSize="3">

Controls whether the field's file can be deleted.

- **Type:** `Boolean`

</Option>

## Policy scope

<Option name="`Scope`" headingSize="3">

Nested policy class whose `resolve` method filters the records on the <Index />, <Show />, and <Edit /> views. `scope` is the query being run.

```ruby
class PostPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      user.admin? ? scope.all : scope.where(published: true)
    end
  end
end
```

- **Type:** `Class` with a `resolve` method returning a relation
- **Applies to:** the resource's own views, and the rows of `has_many` and `has_and_belongs_to_many` panels that list this resource. The association field's [`scope` option](./associations/has_many.html#add-scopes-to-associations) runs after it, on the narrowed query.
- **Action Policy:** under the [`:action_policy`](#authorization_client) client, the policy's `relation_scope` takes this place. See [Scope records with `relation_scope`](./authorization.html#scope-records-with-relation-scope).
- **CanCanCan:** under the [`:cancancan`](#authorization_client) client, `accessible_by(ability, :index)` takes this place. See [Scope records with `:index` rules](./authorization.html#scope-records-with-index-rules).

</Option>

## Field lists

Policy methods that name which of the resource's fields a user may reach. A withheld field is neither rendered nor settable on any Avo surface. See [Hide fields from a user](./authorization.html#hide-fields-from-a-user) for what that covers.

Both lists hold **field ids**, not column names. An id matching no field the resource declares on the current view is ignored. When both are declared, the allowlist resolves first and the denylist subtracts from it. A `private` declaration counts as declared.

<Option name="`whitelisted_fields`" headingSize="3">

The only field ids this user may reach.

```ruby
def whitelisted_fields
  user.admin? ? :all : [:id, :name, :email]
end
```

- **Type:** `:all`, `:none`, or `Array` of field id `Symbol`s
- **Default:** `:all` when undeclared

</Option>

<Option name="`blacklisted_fields`" headingSize="3">

Field ids this user may not reach.

```ruby
def blacklisted_fields
  user.admin? ? [] : [:budget, :internal_notes]
end
```

- **Type:** `:all`, `:none`, or `Array` of field id `Symbol`s
- **Default:** `:none` when undeclared

</Option>

<Option name="Interface field lists" id="interface_field_lists" headingSize="3">

The same two lists, prefixed with the interface they apply to: `ui_`, `api_`, `ai_`, `mcp_` or `agent_`. `agent_` applies on `:ai` and `:mcp`, and `api_` covers the CLI. See [Hide a field from one interface](./authorization.html#hide-a-field-from-one-interface).

```ruby
def agent_blacklisted_fields
  [:home_address, :date_of_birth]
end
```

- **Type:** `:all`, `:none`, or `Array` of field id `Symbol`s
- **Default:** `:all` for an allowlist and `:none` for a denylist, when undeclared
- **Combines:** the general lists and every list for the current interface apply. A field must be in every applicable allowlist and in no applicable denylist.
- **Since:** <VersionReq package="avo-authorization" version="4.5.1" />

</Option>

<Option name="`Avo::Current.interface`" id="interface" headingSize="3">

The surface the current request came through. Readable in field list methods and anywhere else `Avo::Current` is, including a field's `visible:` block.

| Value | Set by |
| --- | --- |
| `:ui` | The admin panel |
| `:api` | [`avo-api`](./api.html) |
| `:ai` | [`avo-ai`](./ai.html) |
| `:mcp` | [`avo-mcp_server`](./mcp.html) |

There is no `:cli` value. [avo-cli](./cli.html) calls the REST API, so its requests are `:api`.

- **Type:** `Symbol`
- **Default:** `:ui`, including in jobs, mailers and rake tasks

</Option>

### Field list errors

A list that can't be resolved raises rather than falling back to no restriction. Every error subclasses `Avo::Authorization::FieldResolver::Error`:

| Error | Raised when |
| --- | --- |
| `InvalidDeclarationError` | A method returns something other than `:all`, `:none` or an `Array`. `nil` counts. |
| `ResolutionFailedError` | A method raised while being read. |

## Resource access

<Option name="`*_access?`" id="access" headingSize="3">

Closes the whole resource on one interface when it answers `false`: `ui_access?`, `api_access?`, `ai_access?`, `mcp_access?` or `agent_access?`. `agent_access?` applies on `:ai` and `:mcp`, beside that interface's own method. See [Close a resource to one interface](./authorization.html#close-a-resource-to-one-interface).

```ruby
def agent_access?
  false
end
```

- **Type:** `true` or `false`. Anything else raises `InvalidDeclarationError`, and a method that raises raises `ResolutionFailedError`.
- **Default:** allowed, when undeclared
- **Asked with:** the model class, never a record
- **Effect of `false`:** every policy method refuses on that interface and the scope returns no records. The AI chat, the MCP server and the REST API answer as for a resource that doesn't exist.
- **Since:** <VersionReq package="avo-authorization" version="4.5.1" />

</Option>

## Client contract

Methods a custom [`authorization_client`](#authorization_client) implements. The built-in `:pundit` and `:action_policy` clients implement all of them. The `:cancancan` client implements all of them except `policy` and `policy!`, since an Ability is not a per-record policy object.

Every method must accept keyword arguments it doesn't use, usually through `**`. Avo passes keys such as `policy_class:`, `raise_exception:` and `resource_class:`, and a method that doesn't accept them raises `ArgumentError`, which a UI check can swallow as a denial.

:::warning Raise on denial
`authorize` must raise on denial. Avo ignores its return value, so a client that returns `false` authorizes the action. When Avo passes `raise_exception: false`, it still expects the client to raise, and turns the exception into `false` itself.
:::

<Option name="`authorize`" headingSize="3">

Checks whether `user` can perform `action`, a String such as `"index?"`, on `record`. Called for sidebar items, buttons, menu visibility, and controller requests.

```ruby
def authorize(user, record, action, policy_class: nil, **)
  Pundit.authorize(user, record, action, policy_class: policy_class)
rescue Pundit::NotDefinedError => error
  raise Avo::NoPolicyError, error.message
rescue Pundit::NotAuthorizedError => error
  raise Avo::NotAuthorizedError, error.message
end
```

- **Arguments:** `user`, `record`, `action`, `policy_class:`, `**`
- **Raises:** `Avo::NotAuthorizedError` on denial, `Avo::NoPolicyError` when the policy is missing

</Option>

<Option name="`policy`" headingSize="3">

Returns the policy instance for a record or model class, or `nil` when none exists.

```ruby
def policy(user, record, **)
  Pundit.policy(user, record)
end
```

- **Arguments:** `user`, `record`, `**`
- **Returns:** a policy instance or `nil`

</Option>

<Option name="`policy!`" id="policy_bang" headingSize="3">

Returns the policy instance for a record or model class, raising when none exists.

```ruby
def policy!(user, record, **)
  Pundit.policy!(user, record)
rescue Pundit::NotDefinedError => error
  raise Avo::NoPolicyError, error.message
end
```

- **Arguments:** `user`, `record`, `**`
- **Raises:** `Avo::NoPolicyError` when the policy is missing

</Option>

<Option name="`apply_policy`" headingSize="3">

Scopes a query to the records `user` may see. Called on the <Index />, <Show />, and <Edit /> views.

```ruby
def apply_policy(user, model, policy_class: nil, **)
  scope_from_policy_class = scope_for_policy_class(policy_class)

  if scope_from_policy_class.present?
    scope_from_policy_class.new(user, model).resolve
  else
    Pundit.policy_scope!(user, model)
  end
rescue Pundit::NotDefinedError => error
  raise Avo::NoPolicyError, error.message
end
```

- **Arguments:** `user`, `model` (a relation or model class), `policy_class:`, `**`
- **Returns:** the scoped query
- **Raises:** `Avo::NoPolicyError` when the policy is missing

</Option>

<Option name="`permitted_field_ids`" headingSize="3">

Optional. Returns the subset of `declared_field_ids` this user may reach, for reads and writes alike. A client that implements neither this nor [`field_reachable?`](#field_reachable) imposes no field restriction.

```ruby
def permitted_field_ids(user, record, declared_field_ids:, policy_class: nil)
  resolved = policy_class ? policy_class.new(user, record) : policy(user, record)
  return declared_field_ids if resolved.nil?

  Avo::Authorization::FieldResolver.new(
    policy: resolved,
    declared_field_ids: declared_field_ids
  ).permitted_field_ids
end
```

- **Arguments:** `user`, `record`, `declared_field_ids:` (`Array` of `Symbol`s), `policy_class:` (the resource's [`authorization_policy`](#authorization_policy), if set)
- **Returns:** `Array` of field id `Symbol`s
- **Raises:** on resolution failure. Returning the full list on error falls open.

</Option>

<Option name="`field_reachable?`" headingSize="3">

Optional. Returns whether one field id survives the policy's lists, for callers that resolve a single field, such as a record title in a search result or an association picker.

```ruby
def field_reachable?(user, record, field_id, declared_field_ids: [], policy_class: nil)
  resolved = policy_class ? policy_class.new(user, record) : policy(user, record)
  return true if resolved.nil?

  Avo::Authorization::FieldResolver.new(
    policy: resolved,
    declared_field_ids: declared_field_ids
  ).reaches?(field_id)
end
```

- **Arguments:** `user`, `record`, `field_id`, `declared_field_ids:` (empty when the resource hasn't detected its fields), `policy_class:`
- **Returns:** `Boolean`

</Option>

<Option name="`interface_access?`" id="interface_access" headingSize="3">

Optional. Returns whether the policy's [`*_access?`](#access) methods let the current interface reach the resource. A client that doesn't implement it ignores those methods.

```ruby
def interface_access?(user, model_class, policy_class: nil)
  prefixes = {ui: %i[ui], api: %i[api], ai: %i[ai agent], mcp: %i[mcp agent]}.fetch(Avo::Current.interface, [])
  resolved = policy_class ? policy_class.new(user, model_class) : policy(user, model_class)
  return true if resolved.nil?

  prefixes.all? do |prefix|
    method = :"#{prefix}_access?"
    !resolved.respond_to?(method) || resolved.public_send(method)
  end
end
```

- **Arguments:** `user`, `model_class`, `policy_class:`
- **Returns:** `Boolean`
- **Built-in clients:** `:pundit`, `:action_policy` and `:cancancan` implement it.

</Option>

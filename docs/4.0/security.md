---
license: community
outline: [2, 3]
---

# Security overview

Avo runs inside your Rails app, so it is as secure as the app around it. Avo protects its own requests and params, but it doesn't decide who may sign in or what they may see. You set that up. This page lists what to set up, what Avo already handles, and where each answer lives.

:::warning
Out of the box, [`mount_avo`](./routing.html#default-mounting-behavior) has no [authentication](./authentication.html) and no [authorization](./authorization.html). Anyone who can reach the route can read, edit, and delete every record. [Put Avo behind authentication](#_1-require-a-signed-in-user) before you deploy it, then [turn on authorization](#_2-decide-who-can-do-what).
:::

## What you need to set up

| Step                                | Why                                                                                    | Guide                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Require a signed-in user            | Avo's routes are open until you protect them.                                          | [Authentication](./authentication.html)                            |
| Decide who can do what              | Without an authorization client, every user can reach every resource and action.       | [Authorization](./authorization.html)                              |
| Keep tenants apart                  | Each request has to know which account it belongs to, or users see each other's data. | [Multitenancy](./multitenancy.html)                                |
| Keep `secret_key_base` secret       | Avo's encrypted params are only as safe as this key.                                   | [Encryption service](./encryption-service.html#the-encryption-key) |
| Record who changed what (optional)  | An audit trail of edits and actions, with the user who made them.                      | [Audit Logging](./audit-logging.html)                              |

### 1. Require a signed-in user

Wrap the mount in your authentication. With Devise:

```ruby
# config/routes.rb
authenticate :user, ->(user) { user.admin? } do
  mount_avo
end
```

Then tell Avo who the user is, so policies, audit logs, and the profile widget can use it.

- **Protect the routes:** with Devise, [wrap the mount](./authentication.html#filter-out-requests). With anything else, run your own check in [`authenticate_with`](./authentication.html#authenticate-with-method).
- **Name the current user:** set [`current_user_method`](./authentication.html#customize-the-current-user-method). There are examples for the [Rails 8 authentication scaffold](./guides/rails-authentication-scaffold.html), Devise, and `Current.user`.
- **No user model yet:** [HTTP basic authentication](./guides/basic-authentication.html) protects a small internal panel in a few lines.
- **Admins and developers:** Avo's [user roles](./authentication.html#user-roles) control what `is_admin?` and `is_developer?` unlock, such as the debug pages.
- **Sign out:** point Avo at your [sign-out route](./authentication.html#customize-the-sign-out-link).
- **Different path or subdomain:** see [Routing](./routing.html) and [Mount Avo to a subdomain](./manual-installation.html#mount-avo-to-a-subdomain).

### 2. Decide who can do what

Install `avo-authorization` and set the client in the initializer. While [`authorization_client`](./authorization-api.html#authorization_client) is `nil`, Avo calls no policies.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authorization_client = :pundit
end
```

Once it's on, a resource without a policy is denied. That strictness is [`explicit_authorization`](./authorization-api.html#explicit_authorization). Then find your case:

| You want to                                            | See                                                                                                   |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Allow or deny index, show, create, edit, delete        | [Write a policy](./authorization.html#write-a-policy)                                                 |
| Show each user only some records                       | [Limit which records a user sees](./authorization.html#limit-which-records-a-user-sees)               |
| Hide a field from some users                           | [Hide fields from a user](./authorization.html#hide-fields-from-a-user)                               |
| Let a user see a field but not change it               | [Let a user see a field but not change it](./authorization.html#let-a-user-see-a-field-but-not-change-it) |
| Control attach, detach, and create on associations     | [Authorize association controls](./authorization.html#authorize-association-controls)                 |
| Control who uploads, downloads, or deletes files       | [Authorize file attachments](./authorization.html#authorize-file-attachments)                         |
| Control who sees and runs an action                    | [Control visibility and authorization](./actions.html#control-visibility-and-authorization)           |
| Decide what happens when a policy is missing           | [Handle missing policies](./authorization.html#handle-missing-policies)                               |
| Find out why something was denied                      | [Debug a denied action](./authorization.html#debug-a-denied-action)                                   |
| Use Action Policy, CanCanCan, or your own library      | [Use Action Policy](./authorization.html#use-action-policy), [Use CanCanCan](./authorization.html#use-cancancan), [Use a different authorization library](./authorization.html#use-a-different-authorization-library) |
| Manage roles                                           | [Manage roles with Rolify](./authorization.html#manage-roles-with-rolify)                             |

Every policy method Avo calls is listed in the [Authorization API](./authorization-api.html).

### 3. Keep tenants apart

If several accounts share one app, set the current tenant on every request and scope your queries and policies to it.

- **Tenant in the URL** (`/acme/avo`): [Route-based tenancy](./multitenancy.html#route-based-tenancy).
- **Tenant in the session** (an account switcher): [Session-based tenancy](./multitenancy.html#session-based-tenancy).
- **Scope queries per tenant automatically:** the [acts_as_tenant guide](./guides/acts_as_tenant_integration.html).

### 4. Keep `secret_key_base` secret

Avo encrypts params with a key taken from `secret_key_base`. Anyone who has it can read and forge those params. Keep it in credentials or `ENV`, never in the repository. Rotating it breaks open "select all" and action links until the page reloads. See [The encryption key](./encryption-service.html#the-encryption-key).

### 5. Record who changed what

The Audit Logging add-on records every create, update, delete, and action with the user who did it.

- **Turn it on:** [Enable and configure audit logging](./audit-logging.html#enable-and-configure-audit-logging).
- **Keep tokens and passwords out of the log:** [Keep secrets out of the payload](./audit-logging.html#keep-secrets-out-of-the-payload).
- **Revert a change:** [Enable change logs and revert changes](./audit-logging.html#enable-change-logs-and-revert-changes).
- **Limit who reads the log:** [Control who sees which activities](./audit-logging.html#control-who-sees-which-activities).
- **Log changes made outside Avo:** [Log changes made outside Avo](./audit-logging.html#log-changes-made-outside-avo).

## What Avo does for you

- **CSRF protection.** Avo's controllers use Rails' `protect_from_forgery` and reject forged form posts. See [Rails' CSRF guide](https://guides.rubyonrails.org/security.html#cross-site-request-forgery-csrf).
- **Encrypted params.** The [select all](./select-all.html) query, action arguments, and return paths travel encrypted and signed, so users can't read or change them. See [Encryption service](./encryption-service.html).
- **Writes go through fields.** Saving a form runs each field's own rules, and only the fields on the form are accepted. A field a policy [makes read-only](./authorization.html#let-a-user-see-a-field-but-not-change-it) can't be written by editing the request.
- **Content Security Policy.** Avo's script tags carry your app's CSP nonce, so a nonce-based policy works without exceptions for Avo. See [Rails' CSP guide](https://guides.rubyonrails.org/security.html#content-security-policy-header).

## Other ways into your data

The admin panel isn't the only door. Each of these add-ons has its own sign-in, and each runs every call through the same policies as the panel.

| Add-on      | How clients sign in                                                     | What limits them                                                                                       |
| ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| API        | [API tokens](./api.html#authentication) or [your own authentication](./api.html#bring-your-own-authentication) | The token owner's policies, plus [entitlements](./api.html#entitle-a-token) |
| MCP server  | [OAuth, on the admin's behalf](./mcp.html#connect-a-client)              | [The admin's own permissions](./mcp.html#every-call-stays-inside-the-admin-s-own-permissions), plus [what the connection can do](./mcp.html#choose-what-a-connection-can-do) |

## Things to watch in your own code

Avo can't check code it doesn't run. These are the places to look:

- **Rendering HTML.** [`as_html: true`](./fields/text.html#as_html) and [custom field views](./custom-fields.html) render your markup without escaping it. Only render trusted HTML, or sanitize it first with Rails' `sanitize` helper.
- **Custom tools and controllers.** Avo's authorization covers its resource pages, actions, and fields. A [custom tool](./custom-tools.html) or [resource tool](./resource-tools.html) runs your code, so check `current_user` and call your policy there yourself.
- **Actions.** An action's `handle` runs with full access to your models. [Authorize who can run it](./actions.html#control-visibility-and-authorization), and only touch the `records` Avo passes in.
- **Computed fields.** A field with a [block](./field-options.html#compute-the-value-with-a-block) shows whatever the block returns, even data from records the user can't otherwise see.
- **Secrets in audit logs.** Audit Logging stores changed values. [Filter them out](./audit-logging.html#keep-secrets-out-of-the-payload).

## Further reading

- [Rails security guide](https://guides.rubyonrails.org/security.html): sessions, CSRF, injection, and headers for the app around Avo.
- [Rails credentials](https://guides.rubyonrails.org/security.html#custom-credentials): where to keep `secret_key_base` and other secrets.

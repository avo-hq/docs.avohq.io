---
license: addon
addon_link: https://avohq.io/addons/mcp
addon: avo-mcp_server
outline: [2, 3]
guide: ./mcp.html
prev:
  text: "MCP Server"
  link: "./mcp.html"
next: false
---

# MCP Server reference

Per-item reference for the `avo-mcp_server` add-on. For installation, connecting a client, and worked examples, see the [MCP Server guide](./mcp.html).

All options live under `config.mcp_server` inside `Avo.configure`, in `config/initializers/avo.rb`:

```ruby
Avo.configure do |config|
  config.mcp_server.enabled = true
  config.mcp_server.resource_identifier = "https://app.example.com/avo/mcp"
  config.mcp_server.tool_calls_per_minute = 300
  config.mcp_server.connection_log = true
  config.mcp_server.connection_log_size = 500
end
```

## Configuration

<Option name="`enabled`" headingSize="3">

Turns the server on. While `false`, every protocol endpoint and the consent screen answer `404` and no new connection can be authorized. The MCP connections resource belongs to the panel rather than to the server, so it stays available — existing connections can be reviewed and revoked while the server is off.

```ruby
config.mcp_server.enabled = true
```

- **Type:** `Boolean`
- **Default:** `false`

</Option>

<Option name="`resource_identifier`" headingSize="3">

The public URL of the MCP server — the string an admin pastes into their AI client. Left unset, the address is derived per request from the origin the request arrived on plus the mount path. Once set, it is the single value read by the discovery document's `resource` field, the audience stamped on every issued token, and the audience checked on every incoming call; a request arriving at any other scheme, host, or port is answered `421 Misdirected Request`.

```ruby
config.mcp_server.resource_identifier = "https://app.example.com/avo/mcp"
```

- **Type:** `String`
- **Default:** `nil` — derived from the request origin plus the mount path
- **Validation:** raises `Avo::McpServer::ConfigurationError` at boot when its path differs from the path passed to [`mount_avo_mcp_server`](#mount_avo_mcp_server), or when it uses `http://` on a host other than `localhost` or `127.0.0.1`.

:::warning Changing it is a migration
Tokens are bound to the address they were minted under. After a change, every live connection's next call is answered `421`, and admins reconnect through the authorize page.
:::

</Option>

<Option name="`issuer_path`" headingSize="3">

<VersionReq package="avo-mcp_server" version="4.4.1" />

Makes the MCP endpoint's URL the OAuth issuer instead of the bare origin, for apps whose own OAuth server already owns `/.well-known/oauth-authorization-server`. The authorization server metadata moves to the RFC 8414 path-inserted URL, and the bare path is not drawn.

```ruby
config.mcp_server.issuer_path = true
```

| Value   | Issuer                                | Authorization server metadata at                            |
| ------- | ------------------------------------- | ----------------------------------------------------------- |
| `false` | `https://app.example.com`             | `/.well-known/oauth-authorization-server`                   |
| `true`  | `https://app.example.com/avo/mcp`     | `/.well-known/oauth-authorization-server/avo/mcp`           |

- **Type:** `Boolean`
- **Default:** `false`

:::info
Dynamic Client Registrations are kept per issuer, so a client registered before the switch registers again on its next connection.
:::

</Option>

<Option name="`tool_calls_per_minute`" headingSize="3">

How many JSON-RPC requests one connection may make in a minute before the endpoint answers `429` with a `Retry-After` header. The counter runs through `Rails.cache`: on `:null_store` nothing is counted, and on a per-process store each worker keeps its own count.

```ruby
config.mcp_server.tool_calls_per_minute = 600
```

- **Type:** `Integer`
- **Default:** `300`
- **Values:** `nil` turns the ceiling off

</Option>

<Option name="`connection_log`" headingSize="3">

Whether the JSON-RPC endpoint records every request a connection makes — tool calls, list requests, the handshake, and the ones it refused — for the Log card on the connection's page. Rows are written after the endpoint has rendered its answer and never fail a request.

```ruby
config.mcp_server.connection_log = false
```

- **Type:** `Boolean`
- **Default:** `true`

</Option>

<Option name="`connection_log_size`" headingSize="3">

How many log rows each connection keeps. Older rows are dropped as new ones arrive.

```ruby
config.mcp_server.connection_log_size = 2_000
```

- **Type:** `Integer`
- **Default:** `500`
- **Values:** `nil` keeps every row

</Option>

<Option name="`extra_tools`" headingSize="3">

Tools of the app's own, served beside the ten. Each entry is a class name — never a constant, since the initializer runs before the app's classes are loadable — or a Hash whose `tool:` key names the class. The class is either an `Avo::McpServer::Tool`, which the `avo:mcp_server:tool` generator scaffolds, or a `RubyLLM::Tool` written for [Avo AI](./ai.html#bring-your-own-tool) that declares `def self.capability`; the second is served through an adapter. Either shape names the resources it touches (`resources "Ticket", "Project"`, or `def self.resources` on a `RubyLLM::Tool`), which a connection narrowed to named resources must all grant; a call that names none is refused on such a connection. Names are resolved on every request, and an entry that can't be served is dropped with a log line naming the reason while the rest keep serving. See [Add tools of your own](./mcp.html#add-tools-of-your-own).

A Hash entry's remaining keys are passed to the tool's initializer, so the Hash form is for a `RubyLLM::Tool`. An `Avo::McpServer::Tool` runs as class methods and is never instantiated; an entry naming one and carrying settings is dropped rather than served without them.

```ruby
config.mcp_server.extra_tools = [
  "IssueInvoiceTool",                            # an Avo::McpServer::Tool takes no settings
  {tool: "CrmTool", api_key: ENV["CRM_API_KEY"]} # a RubyLLM::Tool receives them in its initializer
]
```

`user:` is reserved: the key is dropped from an entry, and the admin the connection was authorized by is passed instead to a tool whose initializer accepts one.

| Entry dropped because                                                                                   | Applies to             |
| ------------------------------------------------------------------------------------------------------- | ---------------------- |
| The class name doesn't resolve                                                                          | both                   |
| The class is neither an `Avo::McpServer::Tool` nor a `RubyLLM::Tool`                                    | both                   |
| It declares no `capability`, or one that isn't `avo:read`, `avo:write`, `avo:actions` or one of [`app_capabilities`](#app_capabilities) | both |
| Its tool name is already taken by a shipped tool or by an earlier entry                                 | both                   |
| The entry carries keys besides `tool:`                                                                  | `Avo::McpServer::Tool` |
| It overrides `call`, where the capability gate runs                                                     | `Avo::McpServer::Tool` |
| Reading its capability, name, description, resources or argument schema raised                          | `RubyLLM::Tool`        |
| Its argument schema doesn't resolve to an object                                                        | `RubyLLM::Tool`        |

- **Type:** `Array` of `String` or `Hash` with a String `tool:` key
- **Default:** `[]`
- **Validation:** raises `ArgumentError` at boot for an entry that is neither a String nor a Hash with a String `tool:` key. Everything else is checked per request, and a failure drops that entry alone.

</Option>

<Option name="`app_capabilities`" headingSize="3">

<VersionReq package="avo-mcp_server" version="4.5.6" />

Capabilities of the app's own, for [tools of your own](#extra_tools) that reach outside the panel. Each is a checkbox of its own on the authorize page and the connection's Entitlements card, next to **Run actions**, and a tool is unlocked by it when it declares `capability "app:<name>"`. See [Give a tool a capability of its own](./mcp.html#give-a-tool-a-capability-of-its-own).

```ruby
config.mcp_server.app_capabilities = {
  "app:mail_send" => {label: "Send email from the company mailbox"},
  "app:seo_read" => {label: "Read SEO and analytics data", default: true}
}
```

| Key        | Type      | Meaning                                                            |
| ---------- | --------- | ------------------------------------------------------------------ |
| `label`    | `String`  | Required. The checkbox's title on the authorize page and in the panel. |
| `default`  | `Boolean` | Ticked when the authorize page opens. Defaults to `false`.         |

- **Type:** `Hash` of scope string to options
- **Default:** `{}`
- **Validation:** raises `ArgumentError` at boot for a key that isn't `app:` followed by a snake_case name, or an entry without a `label`.

</Option>

<Option name="`upstream_servers`" headingSize="3">

<VersionReq package="avo-mcp_server" version="4.5.7" />

Other MCP servers whose tools are served on this one. Each entry is a Hash. The server's listed tools are served as `<name>_<tool>`, behind the entry's capability, and called with its headers. See [Pass through another MCP server's tools](./mcp.html#pass-through-another-mcp-server-s-tools).

| Key          | Required | Value                                                                                                                               |
| ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `name`       | yes      | The prefix of the server's tools. Letters, digits, `_` and `-`.                                                                     |
| `url`        | yes      | The server's MCP endpoint.                                                                                                          |
| `capability` | yes      | `avo:read`, `avo:write`, `avo:actions`, or one of [`app_capabilities`](#app_capabilities). Unlocks every listed tool of the server. |
| `tools`      | yes      | The server's tool names to serve. Any other tool it has is never served.                                                            |
| `headers`    | no       | A Hash, or a lambda returning one, sent to this server only. A lambda runs per request.                                             |

| Dropped, with a line in the log                                                                           | What is dropped          |
| --------------------------------------------------------------------------------------------------------- | ------------------------ |
| `url` is blank                                                                                            | the server               |
| `capability` isn't `avo:read`, `avo:write`, `avo:actions` or one of `app_capabilities`                    | the server               |
| Listing the server's tools failed (unreachable, refused, timed out)                                       | the server, for a minute |
| A listed tool isn't among the server's tools                                                              | that tool                |
| The server's argument schema for a tool isn't valid JSON Schema                                           | that tool                |
| The tool takes an argument named `identity` or `server_context`                                           | that tool                |
| The prefixed name is over 128 characters, or has a character other than letters, digits, `_`, `-` and `.` | that tool                |
| The prefixed name is already taken by another tool                                                        | that tool                |

- **Type:** `Array` of `Hash`
- **Default:** `[]`
- **Validation:** raises `ArgumentError` at boot for an entry that isn't a Hash, has a key outside the five above, a `name` outside letters, digits, `_` and `-`, a missing or empty `tools`, or `headers` that is neither a Hash nor a lambda. The message names the entry by its `name`, never by its headers. A blank `url` drops the server with a warning instead, so an environment that doesn't set the variable still boots.

</Option>

## Routing

<Option name="`mount_avo_mcp_server`">

The routing method that draws every endpoint an AI client calls. Available inside `Rails.application.routes.draw`.

```ruby
# config/routes.rb
mount_avo_mcp_server                    # JSON-RPC endpoint at /avo/mcp
mount_avo_mcp_server at: "/admin/mcp"   # moved
```

| Endpoint                       | Path                                                      | Authentication |
| ------------------------------ | --------------------------------------------------------- | -------------- |
| Protected resource metadata    | `/.well-known/oauth-protected-resource` (origin root)     | None           |
| Authorization server metadata  | `/.well-known/oauth-authorization-server` (origin root), or with the mount path appended under [`issuer_path`](#issuer_path) | None |
| Token endpoint                 | `<mount path>/token`                                      | None           |
| Client registration (RFC 7591) | `<mount path>/register`                                   | None           |
| Token revocation (RFC 7009)    | `<mount path>/revoke`                                     | None           |
| JSON-RPC endpoint              | `<mount path>`                                            | Bearer token   |

The discovery documents are always at the origin root, where the protocol requires them; `at:` moves only the endpoints under the mount path. The consent screen and the MCP connections resource are mounted with the panel, not here.

- **Type:** routing method
- **Values:** `at:` — the JSON-RPC endpoint's path. Default `"/avo/mcp"`.
- **Validation:** raises `Avo::McpServer::ConfigurationError` at boot when drawn inside an `authenticate` or `constraints` block, when drawn after `mount_avo` at a path under Avo's mount prefix, or when `at:` differs from the path in a pinned [`resource_identifier`](#resource_identifier).

</Option>

## Generators

<Option name="`avo:mcp_server install`">

Writes the migration and appends the configuration block to `config/initializers/avo.rb`.

```bash
bin/rails generate avo:mcp_server install
bin/rails db:migrate
```

| Migration                                    | Tables                                                                                                                                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `create_avo_mcp_server`                      | `avo_mcp_server_connections`, `avo_mcp_server_access_grants` (single-use codes), `avo_mcp_server_access_tokens` (digests), `avo_mcp_server_clients` (registered clients), `avo_mcp_server_events` (the connection log) |
| `add_slug_to_avo_mcp_server_connections`     | Only for an app whose `create_avo_mcp_server` predates the `slug` column on `avo_mcp_server_connections` — the connection's [name](./mcp.html#tell-connections-apart). Names every existing connection. A fresh install has the column in the first migration. |

The installer is additive. A migration the app already has is skipped, and the configuration block is appended only when `config.mcp_server.enabled` appears nowhere in the initializer. Run it again after upgrading the gem: it reads the app's own `create_avo_mcp_server` migration and adds the upgrade migration only when that one lacks the columns.

- **Values:** `--skip-avo-version` — don't print the installed Avo version

</Option>

<Option name="`avo:mcp_server:tool`">

Scaffolds a tool of the app's own under `app/tools/`: an `Avo::McpServer::Tool` with the wire name pinned, a capability, a description, an input schema and a `perform` skeleton. Register the class with [`extra_tools`](#extra_tools).

```bash
bin/rails generate avo:mcp_server:tool issue_invoice
```

Writes `app/tools/issue_invoice_tool.rb`, defining `IssueInvoiceTool`, called `issue_invoice` by a client. `issue_invoice`, `issue_invoice_tool` and `IssueInvoiceTool` name the same tool; the suffix is added once. An app that also runs Avo AI scaffolds with [`avo:ai:tool`](./ai.html#bring-your-own-tool) instead and registers the one class with both gems.

</Option>

## Tools

The ten tools a connection can call, each gated by the capability it declares. Tools the app registers through [`extra_tools`](#extra_tools) are served beside them, gated the same way by the capability each declares, and by the [`resources`](./mcp.html#add-tools-of-your-own) each declares. Tools of [`upstream_servers`](#upstream_servers) are served as `<name>_<tool>`, gated by their server's capability. Tool names are what a client prints in its transcript and are never translated.

| Tool             | Capability    | Does                                              |
| ---------------- | ------------- | ------------------------------------------------- |
| `list_resources` | `avo:read`    | Lists the resources this panel serves             |
| `list_records`   | `avo:read`    | Pages through a resource's records                |
| `count_records`  | `avo:read`    | Counts a resource's records without returning any |
| `show_record`    | `avo:read`    | Opens one record in full, with its associations   |
| `search_records` | `avo:read`    | Searches records by text                          |
| `list_actions`   | `avo:read`    | Lists the actions a resource registers            |
| `create_record`  | `avo:write`   | Creates a record                                  |
| `update_record`  | `avo:write`   | Changes a record's fields                         |
| `delete_record`  | `avo:write`   | Deletes a record                                  |
| `run_action`     | `avo:actions` | Runs one of this app's actions on records         |

### Arguments

| Tool             | Required                       | Optional                                        |
| ---------------- | ------------------------------ | ----------------------------------------------- |
| `list_resources` | —                              | —                                               |
| `list_records`   | `resource`                     | `page`, `per_page`, `sort_by`, `sort_direction` |
| `count_records`  | `resource`                     | —                                               |
| `show_record`    | `resource`, `id`               | —                                               |
| `search_records` | `query`                        | `resource`, `limit`                             |
| `list_actions`   | `resource`                     | —                                               |
| `create_record`  | `resource`, `attributes`       | —                                               |
| `update_record`  | `resource`, `id`, `attributes` | —                                               |
| `delete_record`  | `resource`, `id`               | —                                               |
| `run_action`     | `resource`, `action`           | `record_ids`, `fields`                          |

- `resource` is a resource name as `list_resources` reports it (`"Post"`), never a table name. `id` and each of `record_ids` is the record's id as the tools return it: its `to_param`, the id in the panel's URL (a slug or a hashid where the model hides its primary key), always a string. It is found through the resource's [`find_record_method`](./resources-api.html#self.find_record_method), within the admin's policy scope.
- Paging is 1-based. `per_page` defaults to `25` and is capped at `100`; `search_records`' `limit` behaves the same way, per resource searched.
- `sort_by` must name a column the resource exposes to the connecting admin, or `created_at`, which the panel sorts by even when no field declares it; anything else is refused with `sortableColumns`. `sort_direction` is `asc` or `desc`. Left out, the resource's [`default_sort_column`](./resources-api.html#self.default_sort_column) applies even when no field shows that column, falling back to `created_at` when a field does show it but the admin can't reach it, and then to the primary key, as the panel does. <VersionReq package="avo-mcp_server" version="4.5.10" />
- `attributes` maps the names the resource's edit form takes to values: a field name (as `list_resources` reports it) or the param the form submits. A `belongs_to` is written as `user` or `user_id`, a polymorphic one as `commentable_type` and `commentable_id` together. The record is filled through the resource's fields (`fill_record`), so `update_using`, a `belongs_to`'s finder and attach scope, and a key-value field's locks all apply. A column a field writes under another name (a money field's `price_cents`) and a field the form doesn't render (a badge) are refused, and so are `id`, `created_at`, `updated_at`, and names matching `password`, `token`, `secret`, or `digest`. Values are JSON types: an object for a key-value field, `{option: true}` for a boolean group, ISO 8601 with an offset for a date-time. A refused attribute fails the call with `fields` naming it. `update_record` changes only the attributes passed.
- A field that states what its value is written in reports it as `valueFormat` (`"HTML"`, `"Markdown"`) in `list_resources` and `list_actions`, so a client writes the value in that format. The server reports it and converts nothing. See [State the format of the value](./field-options.html#state-the-format-of-the-value). <VersionReq package="avo-mcp_server" version="4.5.13" />
- A field only the forms show (`only_on: :forms`, or hidden on Show) is in no read, and `create_record` and `update_record` still take it. On a resource the connection may write, `list_resources` lists it after the readable fields with `writeOnly: true`, so a client can find its name and its `valueFormat`. Only fields a write accepts are listed this way: a read-only or disabled field and a credential-named one are left out. A field declared once per view, as text on Show and as `trix` on the forms, stays one readable entry and reports the `valueFormat` of its form declaration. <VersionReq package="avo-mcp_server" version="4.5.14" />
- `create_record` starts from the resource's [`new_record`](./resources-api.html#new_record), `create_record` and `update_record` save with its [`save_record`](./resources-api.html#save_record), and `delete_record` removes with its [`destroy_record`](./resources-api.html#destroy_record), as the panel does. A resource that archives a record in `destroy_record` archives it here too. <VersionReq package="avo-mcp_server" version="4.5.4" />
- `run_action` takes the `action` id from `list_actions` (the class name) and `fields` keyed by the input names it reports. A standalone action takes no `record_ids` and is refused if given any; every other action needs at least one. Every id is authorized individually, so a partly-allowed batch is refused rather than partly run. An action whose `self.visible` or `self.authorize` block hides it from the admin, as the panel would, is left out of `list_actions` and refused by `run_action`. A block that raises in `list_actions` for want of a record (it reads `resource.record`, say) leaves the action listed unless `authorize` refuses it, and `run_action` asks again with the record.
- `count_records` returns `{resource, count}` and nothing else. The count is `list_records`' `total` for the same connection: the resource's `index_query` narrowed by the admin's policy scope, with no default filter or scope from the index screen applied.
- Every id a tool returns is a `to_param`: a record's, a `belongs_to`'s, and a `has_many`'s. `show_record` returns a `belongs_to` as the record's id and title, a `has_one` as the record's id and title read through the associated resource's policy scope (`null` when the scope hides it), and a `has_many` as a count plus up to 25 ids, narrowed by the associated resource's policy scope. An association the record's policy refuses with [`view_<association>?`](./authorization-api.html#view_association) is left out, as its panel is on the show page.
- `show_record` and `list_records` describe a [`file`](./fields/file.html) field as `{filename, content_type, byte_size}` (`null` when it is empty) and a [`files`](./fields/files.html) field as `{count, files}`, with up to 25 of those in `files`. A file whose blob row is missing from the database is `null`, and still counts. They return no URL to the file. <VersionReq package="avo-mcp_server" version="4.5.16" />
- `search_records` runs each resource's own `self.search` block. A resource without one is an error when named directly and is listed under `unsearchable` in an all-resource search; it never falls back to listing the resource's records.
- The MCP connections resource is excluded from every tool.

## Capabilities

The scope strings a grant is stored as. Write carries read; a per-resource grant appends the resource's name.

| Capability   | Scope string  | Per-resource form | Selected at consent |
| ------------ | ------------- | ----------------- | ------------------- |
| Read         | `avo:read`    | `avo:read:Post`   | Yes                 |
| Read & write | `avo:write`   | `avo:write:Post`  | No                  |
| Run actions  | `avo:actions` | —                 | No                  |
| Your app's   | `app:<name>`  | —                 | With `default: true` |

Run actions has no per-resource form: over a narrowed read it applies to the resources the read grant names. Neither has a capability declared in [`app_capabilities`](#app_capabilities). It grants no records: a tool behind one reads only the resources it declares that the records grant allows, and one that declares no resource isn't refused on a narrowed read. A connection's capabilities are set at consent and changed later from the connection's [Entitlements card](./mcp.html#see-and-change-what-a-connection-may-reach), by whoever the policy's `edit_entitlements?` allows; the change binds the connection's next tool call on the tokens the client already holds.

## Error codes

Refusals are JSON-RPC errors carrying a numeric `code`, a message, and a `data` object.

| Code     | Constant                    | Means                                                             | `data` carries                                                              |
| -------- | --------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `-32000` | `CAPABILITY_REQUIRED`       | The connection was never granted the capability the tool requires | `requiredCapability`, `grantedCapabilities`                                 |
| `-32001` | `UNAUTHORIZED`              | Capability held; the owning admin's policy said no                | `action`, `subject`                                                         |
| `-32002` | `AUTHORIZATION_UNAVAILABLE` | Authorization isn't licensed, so nothing was attempted            | —                                                                           |
| `-32003` | `VALIDATION_FAILED`         | The model refused a create, update, or destroy                    | `validationErrors`, `fieldErrors`, `requiredAttributes`, `optionalAttributes`, `missingRequiredAttributes` |
| `-32004` | `SEARCH_UNAVAILABLE`        | The resource has no `self.search` configured                      | `resource`                                                                  |
| `-32005` | `UNSUPPORTED_RESOURCE`      | The resource is not backed by Active Record                       | `resource`                                                                  |
| `-32602` | `INVALID_PARAMS`            | Unknown tool, resource, record, or argument                       | `writableFields`, `availableActions`, `availableInputs`, or `sortableColumns`, depending on the argument |
| `-32020` | —                           | An `Mcp-Method`, `Mcp-Name`, or `Mcp-Protocol-Version` header disagrees with the body | —                                                       |
| `-32022` | —                           | A protocol revision this server doesn't implement                 | —                                                                           |

The first six are the add-on's own, in the `-32000` to `-32019` band the MCP specification leaves to implementations; the rest are the specification's.

`-32000` names what was withheld and what the connection holds, so a client can tell the admin what to re-authorize:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32000,
    "message": "This connection was not granted avo:write, which is required by delete_record.",
    "data": {
      "requiredCapability": "avo:write",
      "grantedCapabilities": ["avo:read"]
    }
  }
}
```

`-32003` is shaped for an agent that should correct its own call. `requiredAttributes` is read from the schema and the model — `NOT NULL` columns without a default, presence validators, non-optional `belongs_to` — which is what makes `missingRequiredAttributes` worth acting on:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32003,
    "message": "Post could not be saved: Title can't be blank",
    "data": {
      "validationErrors": ["Title can't be blank"],
      "fieldErrors": { "title": ["can't be blank"] },
      "requiredAttributes": ["title", "user_id"],
      "optionalAttributes": ["body", "published_at"],
      "missingRequiredAttributes": ["title"]
    }
  }
}
```

A record outside the admin's policy scope reports as `-32602`, identical to an id that never existed. A resource they may not list reports as `-32001`. A successful result on the `2026-07-28` revision carries `"resultType": "complete"`. Results on the classic `initialize` lifecycle leave it out, because those revisions define no such field.

## Connection log

One row per request a connection makes, shown on the connection's page as the Log card and polled from `<your-avo-path>/mcp_server/connections/:id/events`. Rows are written by the JSON-RPC endpoint after it has answered, and pruned per connection to [`connection_log_size`](#connection_log_size).

| Outcome        | Recorded when                                                                              |
| -------------- | ------------------------------------------------------------------------------------------ |
| `ok`           | The request was served                                                                     |
| `error`        | The answer was a JSON-RPC error; the row keeps its `code` and message                      |
| `tool_error`   | The tool's result carried `isError`; the row keeps its text                                |
| `refused`      | The request was refused for a malformed header before any tool ran                         |
| `rate_limited` | The connection was over [`tool_calls_per_minute`](#tool_calls_per_minute)                  |
| `rejected`     | The token no longer authenticates — expired, revoked, or on a revoked connection           |

A tool call's arguments are stored after the app's `filter_parameters` and capped at 4 KB; over that, only the keys and the size are kept. Requests that resolve to no connection — a request with no token, or a token that names nothing — are not recorded.

## Panel classes

| Class                               | What it is                                                              |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `Avo::Resources::McpConnection`     | The MCP connections resource, at `<your-avo-path>/resources/mcp_connections` |
| `Avo::Actions::McpRevokeConnection` | The Revoke action                                                       |
| `Avo::McpServer::Connection`        | The model behind the resource. Its identity — client, owner, name — is immutable and it refuses `destroy`; the grant (`capabilities`) is edited through the Entitlements card. |
| `Avo::McpServer::Event`             | One row of the connection log                                           |
| `Avo::McpServer::ConnectionPolicy`  | The policy **you** write; the gem ships none                            |

### Policy methods

| Method           | Decides                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- |
| `use?`           | **Required.** Whether the admin gets the server at all: every call, code exchange and refresh, the consent screen, the connect page and its buttons. Never revocation or the list. A policy without it refuses every admin. See [Turn MCP on or off per admin](./mcp.html#turn-mcp-on-or-off-per-admin) |
| `Scope#resolve`  | Which connections are listed and findable                                                                 |
| `index?`         | Whether the resource appears at all under `explicit_authorization`                                        |
| `show?`          | A connection's page — and every card on it that the three methods below do not claim                      |
| `act_on?`        | The Revoke action. Asked once with the class, then per selected connection                                |
| `view_log?`      | Optional. The Log card and its poll endpoint, in place of `show?`                                         |
| `view_audit_trail?` | Optional. The Audit log table **and** the endpoint that fills it, in place of `show?`             |
| `view_entitlements?` | Optional. The Entitlements card, in place of `show?`                                                  |
| `view_tools?`    | Optional. The Tools card, in place of `show?`                                                             |
| `edit_entitlements?` | Optional. Changing the grant from the Entitlements card, and the request Apply sends. Denied — or undefined in a policy — the card renders read-only; it does not fall back to `show?`. Editing implies `view_entitlements?` |
| `create?`, `edit?`, `destroy?` | The corresponding controls. Identity is immutable and the model refuses deletes regardless; the grant is changed through `edit_entitlements?`, not `edit?` |

The three card methods are separate because the cards disclose different things: the Log carries data about your own records, the Entitlements matrix is computed against the connection **owner's** reach (so on another admin's connection it names resources the reader's own policies may hide from them), and the Tools list is derived from the registry and the grant. Refusing one leaves the rest of the page intact.

A host with an explicit `config.resources` array must add `"Avo::Resources::McpConnection"` to it. `Avo::Resources::McpConnection.visible_on_sidebar = false` in a `to_prepare` block keeps it off the sidebar.

### Translations

Every string the resource shows is translatable, in each of the nineteen languages Avo ships: field names under `avo.resource_translations.mcp_connection.fields.<field id>`, everything else under `avo.mcp_server.connections` — the Revoke action's copy, the Tools card (`.tools.*`), the Entitlements card (`.entitlements.*`), the Log card (`.log.*`), and the capability titles (`.capabilities.read|write|actions`). Tool names and descriptions are never translated, and the consent screen is English throughout.

## Rate limits

| Endpoint                              | Ceiling                      | Keyed by   |
| ------------------------------------- | ---------------------------- | ---------- |
| JSON-RPC                              | [`tool_calls_per_minute`](#tool_calls_per_minute), `300` by default | Connection |
| Token                                 | `60` a minute                | IP         |
| Authorize (consent screen)            | `30` a minute                | IP         |
| Client registration                   | `10` a minute                | IP         |

Over a limit the endpoint answers `429` with a `Retry-After` header. Every counter runs through `Rails.cache`.

## Protocol

| Item                  | Value                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------- |
| MCP revision          | `2026-07-28` (the stateless lifecycle and `server/discover`), and the classic `initialize` lifecycle for clients on `2025-11-25` and earlier |
| Transport             | Streamable HTTP, JSON responses. No stdio, no event stream, no shared token             |
| Client authentication | Public clients only (`token_endpoint_auth_methods_supported: ["none"]`), PKCE required |
| Client identity       | Client ID Metadata Document, or RFC 7591 dynamic registration                          |
| Tokens                | Audience-bound to [`resource_identifier`](#resource_identifier) or the derived address; access tokens live an hour, refresh tokens rotate with family-wide revocation on reuse |
| Log filtering         | `code`, `code_verifier`, `refresh_token`, `access_token`, and `client_secret` are filtered from request logs. `_meta` is not |

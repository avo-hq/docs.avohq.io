---
license: community
outline: [2, 3]
api_docs: ./encryption-service-api.html
---

# Encryption service

`Avo::Services::EncryptionService` encrypts and signs a value with your app's secret key, and gives it back only to code that asks for it with the same purpose. Avo uses it to pass data through URLs and forms without letting anyone read or change it, and you can use it in your own actions, tools, and controllers.

```ruby
token = Avo::Services::EncryptionService.encrypt(message: "Secret string", purpose: :demo)
# => "x+rnETtClF2cb80PtYzlULnVB0vllf+FvwoqBpPbHWa8q6vl...--h2MiT1P5ctTUjwfQ--k2WsIRknFVE53QwXADDDJw=="

Avo::Services::EncryptionService.decrypt(message: token, purpose: :demo)
# => "Secret string"
```

There is nothing to configure. The key comes from `Rails.application.secret_key_base`, which every Rails app already has.

## Encrypt and decrypt a value

Call [`encrypt`](./encryption-service-api.html#encrypt) with the value and a [`purpose`](./encryption-service-api.html#purpose), and [`decrypt`](./encryption-service-api.html#decrypt) with the result and the same `purpose`. Strings, numbers, arrays, and hashes work out of the box.

```ruby
token = Avo::Services::EncryptionService.encrypt(
  message: {"user_ids" => [1, 2, 3], "status" => "active"},
  purpose: :bulk_export
)

Avo::Services::EncryptionService.decrypt(message: token, purpose: :bulk_export)
# => {"user_ids" => [1, 2, 3], "status" => "active"}
```

The `purpose` is a label you pick. A value encrypted for one purpose won't decrypt for another, so a token you hand out for `:bulk_export` can't be replayed somewhere that expects `:password_reset`.

## Pass an encrypted value through a URL

The default output contains `+`, `/`, and `=`, which break query strings. Pass [`url_safe: true`](./encryption-service-api.html#url_safe) to both calls and the token can go straight into a URL.

```ruby
# app/avo/actions/export_users.rb
class Avo::Actions::ExportUsers < Avo::BaseAction
  self.name = "Export users"

  def handle(query:, **)
    token = Avo::Services::EncryptionService.encrypt(
      message: query.pluck(:id),
      purpose: :users_export,
      url_safe: true
    )

    redirect_to main_app.users_export_path(token:)
  end
end
```

```ruby
# app/controllers/users_exports_controller.rb
class UsersExportsController < ApplicationController
  def show
    ids = Avo::Services::EncryptionService.decrypt(
      message: params[:token],
      purpose: :users_export,
      url_safe: true
    )
    return head :not_found if ids.nil?

    send_data User.where(id: ids).pluck(:email).join("\n"), filename: "users.csv"
  rescue ActiveSupport::MessageEncryptor::InvalidMessage
    head :bad_request
  end
end
```

The user can't read the ids in the URL, and can't edit them to export someone else's records.

## Encrypt objects

To encrypt something JSON can't represent, like an Active Record relation or a model instance, pass [`serializer: Marshal`](./encryption-service-api.html#serializer) to both calls. Avo does this for the "select all" query.

```ruby
token = Avo::Services::EncryptionService.encrypt(message: Course::Link.first, purpose: :demo, serializer: Marshal)

Avo::Services::EncryptionService.decrypt(message: token, purpose: :demo, serializer: Marshal)
# => #<Course::Link id: 1, link: "http://ortiz.com/cher_mohr", course_id: 1, ...>
```

:::warning
A Marshal payload holds a copy of the object as it was when encrypted. Rename the class or change its attributes and older tokens stop loading. When an id is enough, encrypt the id and look the record up again.
:::

## Handle values that don't decrypt

`decrypt` fails in two ways, and your code should expect both:

| Case                                                             | Result                                                |
| ---------------------------------------------------------------- | ----------------------------------------------------- |
| The purpose doesn't match                                        | Returns `nil`                                       |
| The value was changed, cut short, or encrypted with another key  | Raises `ActiveSupport::MessageEncryptor::InvalidMessage` |

```ruby
def read_token(token)
  Avo::Services::EncryptionService.decrypt(message: token, purpose: :users_export, url_safe: true)
rescue ActiveSupport::MessageEncryptor::InvalidMessage
  nil
end
```

## Pick your own purposes

Avo encrypts its own values with these purposes. Use different names for yours, so a value from one feature can't be fed to another.

| Purpose              | Used for                                                    |
| -------------------- | ----------------------------------------------------------- |
| `:select_all`        | The query behind "select all matching records" in actions |
| `:action_arguments`  | Arguments passed to an action through a link              |
| `:return_to`         | Where to send the user back after a form                  |

## Make a token expire

The service has no `expires_in` option. Put the expiry in the message and check it after decrypting.

```ruby
token = Avo::Services::EncryptionService.encrypt(
  message: {"ids" => ids, "expires_at" => 1.hour.from_now.to_i},
  purpose: :users_export,
  url_safe: true
)

data = Avo::Services::EncryptionService.decrypt(message: token, purpose: :users_export, url_safe: true)
return head :gone if data.nil? || Time.now.to_i > data["expires_at"]
```

## The encryption key

The service uses the first 32 bytes of `Rails.application.secret_key_base`. In development and test Rails generates one in `tmp/local_secret.txt`. In production it reads `ENV["SECRET_KEY_BASE"]` or `secret_key_base` from your credentials.

:::warning
Changing `secret_key_base` makes every token encrypted with the old key fail with `InvalidMessage`. That includes Avo's own: pages left open in a browser lose their "select all" and action links until they are reloaded. Expect it when you rotate the key.
:::

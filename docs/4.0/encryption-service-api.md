---
license: community
outline: [2, 3]
guide: ./encryption-service.html
prev:
  text: "Encryption service"
  link: "./encryption-service.html"
next: false
---

# Encryption service API

Per-argument reference for `Avo::Services::EncryptionService`. For task-oriented documentation and worked examples, see the [Encryption service guide](./encryption-service.html).

Both methods are class methods and take keyword arguments:

```ruby
token = Avo::Services::EncryptionService.encrypt(message: value, purpose: :my_purpose, **options)
value = Avo::Services::EncryptionService.decrypt(message: token, purpose: :my_purpose, **options)
```

## Methods

<Option name="`encrypt`">

Serializes, encrypts, and signs `message`, and returns the result as a Base64 string.

```ruby
Avo::Services::EncryptionService.encrypt(message: "Secret string", purpose: :demo)
```

- **Returns:** `String`
- **Arguments:** [`message`](#message), [`purpose`](#purpose), and any [encryptor option](#encryptor-options)

</Option>

<Option name="`decrypt`">

Verifies and decrypts a token made by `encrypt`, and returns the original value.

```ruby
Avo::Services::EncryptionService.decrypt(message: token, purpose: :demo)
```

| Input                                                            | Result                                                     |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| A token made with the same key, purpose, and options             | The original value                                         |
| A token made for another purpose                                 | `nil`                                                      |
| A changed or truncated token, or one made with another key       | Raises `ActiveSupport::MessageEncryptor::InvalidMessage`   |

- **Returns:** the decrypted value, or `nil`
- **Arguments:** [`message`](#message), [`purpose`](#purpose), and the same [encryptor options](#encryptor-options) passed to `encrypt`

</Option>

## Arguments

<Option name="`message`">

The value to encrypt, or the token to decrypt.

```ruby
Avo::Services::EncryptionService.encrypt(message: {"ids" => [1, 2]}, purpose: :demo)
```

- **Type:** for `encrypt`, anything the [`serializer`](#serializer) can dump; for `decrypt`, a `String`
- **Required:** yes

</Option>

<Option name="`purpose`">

A label bound into the token. `decrypt` returns the value only when it is given the same purpose.

```ruby
Avo::Services::EncryptionService.encrypt(message: "x", purpose: :users_export)
```

- **Type:** `Symbol` or `String`
- **Required:** yes
- **Reserved by Avo:** `:select_all`, `:action_arguments`, `:return_to`

</Option>

## Encryptor options

Every other keyword is passed to [`ActiveSupport::MessageEncryptor.new`](https://api.rubyonrails.org/classes/ActiveSupport/MessageEncryptor.html#method-c-new). Pass the same ones to `encrypt` and `decrypt`.

<Option name="`serializer`">

How the value is turned into bytes before encryption.

```ruby
Avo::Services::EncryptionService.encrypt(message: Post.first, purpose: :demo, serializer: Marshal)
```

| Value                                        | Behavior                                                      |
| -------------------------------------------- | ------------------------------------------------------------- |
| `:json`                                      | JSON only. Hash keys come back as strings.                    |
| `:json_allow_marshal`                        | Writes JSON, reads JSON or Marshal.                           |
| `:marshal` or `Marshal`                      | Any Ruby object, including records and relations.             |
| `:message_pack`, `:message_pack_allow_marshal` | MessagePack. Needs the `msgpack` gem.                       |
| Any object with `dump` and `load`            | Used as is.                                                   |

- **Type:** `Symbol` or an object that responds to `dump` and `load`
- **Default:** `config.active_support.message_serializer` (`:json_allow_marshal` on Rails 7.1 defaults)

</Option>

<Option name="`url_safe`">

Uses the URL-safe Base64 alphabet, so the token has no `+` or `/` and can go in a URL without escaping.

```ruby
Avo::Services::EncryptionService.encrypt(message: ids, purpose: :users_export, url_safe: true)
```

- **Type:** `Boolean`
- **Default:** `false`

</Option>

<Option name="`cipher`">

The OpenSSL cipher. The key is 32 bytes, so it must be a 256-bit cipher.

```ruby
Avo::Services::EncryptionService.encrypt(message: "x", purpose: :demo, cipher: "aes-256-gcm")
```

- **Type:** `String`
- **Default:** `"aes-256-gcm"` when `config.active_support.use_authenticated_message_encryption` is on (Rails 5.2 defaults and later), `"aes-256-cbc"` otherwise

</Option>

:::info
Per-message options such as `expires_in` and `expires_at` are not supported: the service doesn't forward them to `encrypt_and_sign`. To expire a token, put a timestamp in the message and check it after decrypting.
:::

## Key

<Option name="Encryption key">

The first 32 bytes of `Rails.application.secret_key_base`. It is not configurable.

- **Development and test:** generated in `tmp/local_secret.txt`
- **Production:** `ENV["SECRET_KEY_BASE"]`, or `secret_key_base` in your credentials
- **Rotation:** every token made with the old key raises `InvalidMessage`

</Option>

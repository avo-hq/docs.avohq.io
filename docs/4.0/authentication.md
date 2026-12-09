---
license: community
---

# Authentication

With Avo, you have the flexibility to build apps either with or without authentication. While Avo has minimal assumptions about its users, a few guidelines still apply:

1. Users can be either authenticated or not. Avo apps can be developed without requiring user authentication.
2. If you choose to implement authentication, you need to [define the current_user](#customize-the-current-user-method).
3. You can assign [lightweight roles](#user-roles) to your users.
4. Any authentication strategy or gem of your choice can be utilized.

:::info Rails 8 authentication scaffold
In essence, the [authentication scaffold](https://github.com/rails/rails/pull/52328) that Rails 8 comes with is custom authentication so we need to do a few things to ensure it's working.

Please follow [this guide](./guides/rails-authentication-scaffold) to enable it.
:::

## Customize the `current_user` method

Avo will not assume your authentication provider (the `current_user` method returns `nil`). That means that you have to tell Avo who the `current_user` is.

<Option name="Rails authentication scaffold">

Please follow [this guide](./guides/rails-authentication-scaffold) to Rails' authentication scaffold.

</Option>

<Option name="Devise">

For [devise](https://github.com/heartcombo/devise), you should set it to `current_user`.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_method = :current_user
end
```
</Option>

<Option name="Other methods">

Using another authentication provider, you may customize the `current_user` method to something else.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_method = :current_admin
end
```

If you get the current user from another object like `Current.user`, you may pass a block to the `current_user_method` key.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_method do
    Current.user
  end
end
```

</Option>

## Customize the profile widget

The sidebar footer shows a small profile widget displaying three pieces of information about the current user — `name`, `photo`, and `title` — all read from the object returned by your [`current_user_method`](#customize-the-current-user-method).

Clicking the widget opens the [profile menu](./menu-editor.html#profile-menu), which spans the sidebar's width. <VersionReq package="avo" version="4.4.2" />

- **Name:** Avo calls the `name` method. If the object doesn't respond to it, it tries `email`, then falls back to `Avo user`.
- **Photo:** the `avatar` method, used as the `src` of the photo.
- **Title:** the `avo_title` method, displayed under the name.

## Customize the sign-out link

A sign-out item is added to the profile menu (click the profile widget in the sidebar footer to open it). Avo picks the route helper behind it in this order:

| Order | Route helper | When |
| ----- | ------------ | ---- |
| 1 | [`sign_out_path_name`](./customization-api.html#sign_out_path_name) | You set it. It always wins. |
| 2 | `session_path` | Your app uses Rails' [authentication generator](./guides/rails-authentication-scaffold). Avo recognizes the generated `Authentication` concern, so there is nothing to configure. |
| 3 | `destroy_<current_user_resource_name>_session_path` | Neither of the above applies. With the default [`current_user_resource_name`](./customization-api.html#current_user_resource_name) that is `destroy_user_session_path`, the helper Devise provides. |

The item is submitted with `DELETE`, and it renders only when your app actually routes the helper Avo picked. If it doesn't, the link is hidden until you point Avo at the right one. There are two ways to do that.

### Customize the current user resource name

You can customize just the "user" part of the path name by setting `current_user_resource_name`. For example if you follow the `User` -> `current_user` convention, you might have a `destroy_current_user_session_path` that logs the user out.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_resource_name = :current_user
end
```

Or if your app provides a `destroy_current_admin_session_path` then you would need to set `current_user_resource_name` to `current_admin`.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.current_user_resource_name = :current_admin
end
```

### Customize the entire sign-out path

Alternatively, you can customize the sign-out path name completely by setting `sign_out_path_name`. For example, if your app provides `logout_path` then you would pass this name to `sign_out_path_name`.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.sign_out_path_name = :logout_path
end
```

If both `current_user_resource_name` and `sign_out_path_name` are set, `sign_out_path_name` takes precedence.

### What signing out clears in the browser

<VersionReq package="avo" version="4.4.6" />

Browsers keep whole pages in memory so the Back button can show them at once. After a sign-out, those pages would put the admin back on screen. So before it signs the user out, the sign-out menu item does two things:

- It empties the page it is on. If the browser brings that page back, it loads again and the visitor lands on your sign-in page.
- It asks the browser to drop the pages opened earlier, with the [`Clear-Site-Data: "cache"`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Clear-Site-Data) response header.

:::info
That header also clears the files the browser cached for your domain, so your CSS, JavaScript and images download once more after a sign-out. Browsers honor it over HTTPS and on `localhost` only.
:::

Only this menu item does it. A sign-out link of your own, a session that expires, or a sign-out in another tab leave those pages in the browser until it drops them on its own.

## Filter out requests

You probably do not want to allow Avo access to everybody. If you're using [devise](https://github.com/heartcombo/devise) in your app, use this block to filter out requests in your `routes.rb` file.

```ruby
authenticate :user do
  mount_avo at: '/avo'
end
```

You may also add custom user validation such as `user.admin?` to only permit a subset of users to your Avo instance.

```ruby
authenticate :user, -> user { user.admin? } do
  mount_avo at: '/avo'
end
```

Check out more examples of authentication on [sidekiq's authentication section](https://github.com/mperham/sidekiq/wiki/Monitoring#authentication).

## `authenticate_with` method

Alternatively, you can use the `authenticate_with` config attribute. It takes a block and evaluates it in Avo's `ApplicationController` as a `before_action`.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authenticate_with do
    authenticate_admin_user
  end
end
```

Note that Avo's `ApplicationController` does not inherit from your app's `ApplicationController`, so any protected methods you defined would not work. Instead, you would need to explicitly write the authentication logic in the block. For example, if you store your `user_id` in the session hash, then you can do:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.authenticate_with do
    redirect_to '/' unless session[:user_id] == 1 # hard code user ids here
  end
end
```

## User roles

There might be cases where you want to signal to Avo that the current user has a role.

Avo roles are very lightweight and that's for a reason. Building with roles in mind requires a bit more integration with the parent app. This is something that you can definitely take upon yourself to build if you need it.

There are two extra roles that you can give to a user, besides the regular user. These roles can be assigned with a check on the `current_user` object.

<Option name="1. Admin user">

The check that Avo will do to figure that out is to run the `is_admin?` method on the [`current_user`](#customize-the-current-user-method) object.

#### Check if a user is an admin

You can do that check yourself using the `Avo::Current.user_is_admin?`.

#### When does Avo check if the use is an admin (`is_admin?`)

Admin users can access the private **Avo Status** page at `/status` (under your Avo mount path) and see the **Avo Status** item in the sidebar profile menu on production, with a colored status badge on the profile widget. <VersionReq package="avo" version="4.4.2" />

</Option>

<Option name="2. Developer user">

There might be cases where you want to signal that a user is a developer. The developer will be able to see extra things like long backtrace messages in errors.

The check that Avo will do to figure that out is to run the `is_developer?` method on the [`current_user`](#customize-the-current-user-method) object.

### Check if a user is an developer

You can do that check yourself using the `Avo::Current.user_is_developer?`.

### When does Avo check if the use is an developer (`is_developer?`)

Avo uses this role to display long backtraces on non-validation errors.
Ex: on record save, you might call an API which by some reason errors out. Instead of just getting a generic "Something went wrong" error, the developer user will see the error message and backtrace

Developer users can also access the private **Avo Status** page and see its profile menu item on production (same access as [admin users](#1-admin-user)). In development, the item is visible to everyone.

<Image src="/assets/img/4_0/authentication/backtrace.webp" dark-src="/assets/img/4_0/authentication/backtrace-dark.webp" alt="Backtrace alert" width="1060" height="484" />

</Option>

### Customize the methods that check for roles

You may customize the methods that Avo uses to assign roles in the initializer.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  config.is_admin_method = :is_admin?
  config.is_developer_method = :is_developer?
end
```

:::warning Name a method your user object responds to
Avo calls [`is_admin_method`](./customization-api.html#is_admin_method) and
[`is_developer_method`](./customization-api.html#is_developer_method) only when `current_user` responds to them, and
treats a user that doesn't as neither admin nor developer. A typo, or a name missing the question mark
(`:is_admin` where the model defines `is_admin?`), raises nothing: every user silently loses the role, and the
**Avo Status** page stays hidden in production.
:::

## Authorization

When you share access to Avo with your clients or large teams, you may want to restrict access to a resource or a subset of resources. You should set up your authorization rules (policies) to do that. Check out the [authorization page](authorization) for details on how to set that up.

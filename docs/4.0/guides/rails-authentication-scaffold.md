# Authentication using Rails' scaffold

In essence, the [authentication scaffold](https://github.com/rails/rails/pull/52328) that Rails 8 comes with is custom authentication so we need to do a few things to ensure it's working properly with Avo.

## 1. Set the current user

The scaffold uses the `Current.user` thread-safe global to hold the current authenticated user so we need to tell Avo how to fetch them.

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  # other pieces of configuration

  # tell Avo how to find the current authenticated user.
  config.current_user_method do
    Current.user
  end
end
```

## 2. The sign out link

The scaffold signs the user out through `SessionsController#destroy`, whose route helper is `session_path`. Avo recognizes the `Authentication` concern the scaffold generates and uses that helper on its own, so the sign-out link works with no configuration.

Set [`sign_out_path_name`](../customization-api.html#sign_out_path_name) only if you renamed the route:

```ruby
# config/initializers/avo.rb
Avo.configure do |config|
  # other pieces of configuration

  # only needed when the sign-out route is not `session_path`
  config.sign_out_path_name = :logout_path
end
```

## 3. Ensure only authenticated users are allowed on Avo

Now, here comes the part which might seem unfamiliar but it's actually pretty standard.

The scaffold adds the `Authentication` concern to your `ApplicationController` which is great. We will add it to Avo's `ApplicationController` and also add the `before_action`, but instead of just appending it we will prepend it so we can ensure it will be fired as soon as possible in the request lifecycle.

Since `require_authentication` runs in the Avo context, it's necessary to delegate the `new_session_path` to the `main_app` to ensure proper routing.

```ruby{4,5,8}
# app/controllers/avo/application_controller.rb
module Avo
  class ApplicationController < BaseApplicationController
    include Authentication
    delegate :new_session_path, to: :main_app

    # we are prepending the action to ensure it will be fired very early on in the request lifecycle
    prepend_before_action :require_authentication
  end
end
```

<!-- @include: ./../common/application_controller_eject_notice.md -->

## 4. Don't send users to a background request after sign-in

When a signed-out request reaches `require_authentication`, the scaffold remembers its URL and sends the user there after they sign in. Avo also makes requests that fetch only part of a page: the live search, the timed reloads of [`self.index_refresh_every`](../resources-api.html#self.index_refresh_every), and the frames that load association panels. If the session ends while a page that makes them is open, the scaffold remembers one of those requests. After signing in, the user can land on a bare list instead of a page.

Skip remembering the URL for those requests. The live search and the reloads send `X-Requested-With: XMLHttpRequest`, which `request.xhr?` checks, and a frame sends the `Turbo-Frame` header, which `turbo_frame_request?` checks:

```ruby
# app/controllers/concerns/authentication.rb
def request_authentication
  session[:return_to_after_authenticating] = request.url # [!code --]
  session[:return_to_after_authenticating] = request.url unless request.xhr? || turbo_frame_request? # [!code ++]
  redirect_to new_session_path
end
```

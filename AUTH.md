# Hack Club Auth

How "Sign in with Hack Club" works, using [Hack Club Auth](https://auth.hackclub.com) (HCA) as an
OpenID Connect (OIDC) provider. Read this before writing anything to do with login, sessions or
user identity. Sources: the [OIDC guide](https://auth.hackclub.com/docs/oidc-guide), the
[OAuth guide](https://auth.hackclub.com/docs/oauth-guide), the
[API docs](https://auth.hackclub.com/docs/api) and the
[discovery document](https://auth.hackclub.com/.well-known/openid-configuration).

## Rules

- **Use an OIDC library** and point it at the discovery URL, rather than calling the endpoints by
  hand. The docs suggest `openid-client` for Node, or Better Auth (below).
- **The client secret and tokens stay on the server.** The token exchange needs the secret, so
  sign-in needs server code, not just a static page.
- **Identify users by `sub`** (for example `ident!abc123`). It's stable. Email and names can
  change.
- **Request only the scopes you need.** Community apps can only use the scopes marked as
  available to community apps below.
- **Refresh tokens rotate.** Always store the newest one.

## Registering an app

1. Go to https://auth.hackclub.com/developer/apps and click "app me up!".
2. Fill in the form, including every redirect URI (for example `https://<site>/auth/callback`).
3. Copy the Client ID and Client Secret into environment variables.

New apps are `community_untrusted`, which means users see a warning on the consent screen. Once
the integration works, ask Nora at HQ to promote it to `community_trusted`. Apps for official
Hack Club HQ programs can choose `hq_official`, which shows no warning and unlocks the HQ-only
scopes.

## Endpoints

The issuer is `https://auth.hackclub.com`. Most libraries configure themselves from the
discovery URL:

```
https://auth.hackclub.com/.well-known/openid-configuration
```

| Endpoint | URL |
| --- | --- |
| Authorize | `https://auth.hackclub.com/oauth/authorize` |
| Token | `https://auth.hackclub.com/oauth/token` |
| Userinfo | `https://auth.hackclub.com/oauth/userinfo` |
| JWKS (ID token keys) | `https://auth.hackclub.com/oauth/discovery/keys` |
| Revoke | `https://auth.hackclub.com/oauth/revoke` (listed in discovery, not documented) |
| Introspect | `https://auth.hackclub.com/oauth/introspect` (listed in discovery, not documented) |

Facts from the discovery document:

- Only the authorization code flow (`response_type=code`) is supported.
- Grant types are `authorization_code`, `refresh_token` and `client_credentials`. The last one
  isn't documented.
- The client can authenticate with `client_secret_basic` or `client_secret_post`.
- ID tokens are signed with RS256.

## The sign-in flow

**1. Send the user to the authorize endpoint:**

```
GET https://auth.hackclub.com/oauth/authorize
  ?client_id=...
  &redirect_uri=https%3A%2F%2F<site>%2Fauth%2Fcallback
  &response_type=code
  &scope=openid+profile+email
```

Optional parameters:

- **Prefill** the signup form for new users with `email`, `first_name`, `last_name`, `country`
  (ISO code such as `US`), `birthday` (`YYYY-MM-DD`) or `phone_number`. Users can edit these,
  and they're ignored for existing accounts.
- **Make the user sign in again** with `prompt=login`, or with `max_age=<seconds>` when the
  session is older than that.

**2. HCA redirects back** to `redirect_uri?code=...`.

**3. Exchange the code** for tokens, from the server:

```
POST https://auth.hackclub.com/oauth/token

{
  "client_id": "...",
  "client_secret": "...",
  "redirect_uri": "https://<site>/auth/callback",
  "code": "...",
  "grant_type": "authorization_code"
}
```

```json
{
  "access_token": "idntk.…",
  "token_type": "Bearer",
  "expires_in": 15778800,
  "refresh_token": "idnrf.…",
  "scope": "openid profile",
  "id_token": "eyJhbGciOiJSUzI1NiIs…"
}
```

**4. Read the user.** Either validate the `id_token` (a JWT; check it against the JWKS), or call
`GET /oauth/userinfo` with `Authorization: Bearer <access_token>`.

### Tokens

- Access tokens (`idntk.…`) last 6 months (`expires_in` is in seconds).
- To refresh, `POST /oauth/token` with `grant_type: "refresh_token"`, `refresh_token`,
  `client_id` and `client_secret`. The response has a new refresh token (`idnrf.…`). The old one
  stops working once the new access token is used.
- There is no documented logout or end-session endpoint. Signing out means clearing the
  session on this site.

## Scopes and claims

| Scope | Claims / data | Community apps |
| --- | --- | --- |
| `openid` | `sub` (required for OIDC) | Yes |
| `profile` | `name`, `given_name`, `family_name`, `nickname`, `updated_at` | Yes |
| `email` | `email`, `email_verified` | Yes |
| `name` | First and last name | Yes |
| `slack_id` | `slack_id`, the user's Hack Club Slack ID (e.g. `U00000825`) | Yes |
| `verification_status` | `verification_status`, `ysws_eligible` | Yes |
| `phone` | `phone_number`, `phone_number_verified` | HQ only |
| `birthdate` | `birthdate` (ISO 8601) | HQ only |
| `address` | `address` (`street_address`, `locality`, `region`, `postal_code`, `country`) | HQ only |
| `basic_info` | Email, name, verification status, birthday, phone | HQ only |
| `legal_name` | Legal first and last name | HQ only |

`verification_status` is one of `needs_submission`, `pending`, `verified` or `ineligible`.
`ysws_eligible` is a boolean. Use both to decide whether someone can take part in a YSWS.

Example ID token claims for `openid profile email verification_status`:

```json
{
  "iss": "https://auth.hackclub.com",
  "sub": "ident!sdfjksfjd",
  "aud": "your_client_id",
  "exp": 1700000000,
  "iat": 1699996400,
  "name": "Heidi Trashworth",
  "given_name": "Heidi",
  "family_name": "Trashworth",
  "email": "racc@garbagemail.biz",
  "email_verified": true,
  "verification_status": "verified",
  "ysws_eligible": true
}
```

HCA doesn't provide a profile picture (`picture`) claim.

## Other API endpoints

- **`GET /api/v1/me`** with `Authorization: Bearer <access_token>` returns `{identity, scopes}`.
  `identity` holds the fields allowed by the granted scopes. These use different names from
  the OIDC claims: `id`, `first_name`, `last_name`, `primary_email`, `slack_id`, `birthday`,
  `verification_status`, `ysws_eligible`, `addresses`.
- **`GET /api/external/check`** needs no auth. Pass one of `idv_id`, `email` or `slack_id`, for
  example `/api/external/check?email=orpheus@hackclub.com`. It returns `{"result": …}`, where
  the result is one of `needs_submission`, `pending`, `verified_eligible` (verified and under 18),
  `verified_but_over_18`, `rejected` or `not_found`.
- **Program keys** (`prgmk.…`) can read every identity that has authorized the app, through
  `GET /api/v1/identities` and `/api/v1/identities/:id`. They're for HQ official programs only.
  The docs say to avoid them; you probably don't need one.

Errors are `401` (missing or invalid token), `403` (missing scope), `404`, or `422` (bad
parameters), with a body like `{"error": "Unauthorized", "message": "Invalid or expired token"}`.

## Better Auth

If the site uses [Better Auth](https://www.better-auth.com), the docs give this setup:

```ts
// auth.ts
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";

export const auth = betterAuth({
  plugins: [
    genericOAuth({
      config: [
        {
          providerId: "hackclub",
          discoveryUrl: "https://auth.hackclub.com/.well-known/openid-configuration",
          clientId: process.env.HACKCLUB_CLIENT_ID,
          clientSecret: process.env.HACKCLUB_CLIENT_SECRET,
          scopes: ["openid", "profile", "email", "verification_status"],
        },
      ],
    }),
  ],
});
```

```ts
// auth-client.ts
import { createAuthClient } from "better-auth/client";
import { genericOAuthClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({ plugins: [genericOAuthClient()] });

await authClient.signIn.oauth2({ providerId: "hackclub", callbackURL: "/dashboard" });
```

Better Auth's callback is `/api/auth/oauth2/callback/hackclub`. Add it to the app's redirect
URIs.

## Not documented

Test these before relying on them:

- **PKCE** support.
- **`state` and `nonce`.** Send `state` anyway to protect against CSRF; most libraries do this
  for you.
- **The userinfo response shape.**
- **How long ID tokens and refresh tokens last.**
- **Whether the token request accepts JSON, form encoding or both.** The examples use JSON.
- **The HQ-only scopes.** The OIDC guide lists `phone` and `birthdate` without marking them
  HQ-only. The scope table above follows the API docs, which mark them HQ-only.

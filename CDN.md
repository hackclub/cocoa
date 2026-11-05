# Hack Club CDN

How Cocoa stores images with the [Hack Club CDN](https://cdn.hackclub.com). Read this before
writing anything that uploads, renames or deletes files. Sources:
[llms.txt](https://cdn.hackclub.com/llms.txt), [API docs](https://cdn.hackclub.com/docs/api) and
the full [OpenAPI spec](https://cdn.hackclub.com/openapi.json).

## Rules

- **The API key is a secret.** Keep it in an environment variable and call the API only from
  server code, never from the browser. Every upload counts against the key owner's quota.
- **Every CDN URL is public** to anyone who has it. Don't upload anything private: ID photos,
  personal data, credentials.
- **Save both `id` and `url`** from the upload response (for example in Airtable). There's no
  endpoint that lists uploads, and rename and delete need the `id`.
- **Use the returned `url` as is.** Don't build CDN URLs by hand.
- **Files can't be changed.** To replace an image, upload a new file and store the new URL.
- **Batch instead of looping**, don't upload a file you already have a URL for, and don't poll.
  No rate limit is published.
- **Branch on the error `code`**, not on `error` or `message`.

## Authentication

A person creates a key at https://cdn.hackclub.com/api_keys after signing in with Hack Club Auth.
Keys look like `sk_cdn_...` and are shown only once. Send the key on every `/api/v4` request:

```
Authorization: Bearer sk_cdn_...
```

A missing, invalid or revoked key returns `401` with code `invalid_auth`.

## Endpoints

The base URL is `https://cdn.hackclub.com`. The API is under `/api/v4`.

| Method and path | Does | Body | Success |
| --- | --- | --- | --- |
| `POST /api/v4/upload` | Upload one file | `multipart/form-data`, field `file` | `201` Upload |
| `POST /api/v4/uploads` | Upload up to 40 files | `multipart/form-data`, repeated field `files[]` | `201` batch result |
| `POST /api/v4/upload_from_url` | Copy a file from a URL | JSON `{"url": "https://..."}` | `201` Upload |
| `PATCH /api/v4/uploads/{id}/rename` | Rename a file (**the old URL stops working**) | JSON `{"filename": "new.png"}` | `200` Upload |
| `DELETE /api/v4/upload/{id}` | Delete one file for good | none | `200` `{"id", "deleted": true}` |
| `DELETE /api/v4/uploads/batch` | Delete several files | JSON `{"ids": ["uuid", ...]}` | `200` `{"deleted": [{id, filename}], "not_found": [ids]}` |
| `GET /api/v4/me` | Key owner and quota usage | none | `200` User |
| `POST /api/v4/revoke` | Revoke the key making the request (can't be undone) | none | `200` |

The single-file delete is `/upload/{id}` (singular). The rename path is `/uploads/{id}/rename`
(plural).

Notes:

- **Batch upload** can partly succeed. The response is `{"uploads": [Upload...], "failed":
  [{"filename", "reason"}]}`, with status `201` if at least one file was stored and `422` if none
  were.
- **`upload_from_url`** fetches the file from Hack Club's servers, so it can't reach `localhost`
  or private addresses. If the source needs auth, send it in an `X-Download-Authorization`
  header, which is passed on as that request's `Authorization`.
- **Batch delete** puts IDs that don't exist or belong to someone else in `not_found` rather
  than failing. `not_found` is left out when every ID matched.
- **`/me`** returns `{id, email, name, storage_used, storage_limit, quota_tier}`. Sizes are in
  bytes. Check it before a large batch.

### The Upload object

```json
{
  "id": "01927c1a-8f4e-7b3a-9c2d-5e6f7a8b9c01",
  "filename": "diagram.png",
  "size": 20481,
  "content_type": "image/png",
  "url": "https://cdn.hackclub.com/01927c1a-8f4e-7b3a-9c2d-5e6f7a8b9c01/diagram.png",
  "created_at": "2026-01-29T12:00:00Z"
}
```

`size` is in bytes. `url` is permanent and public.

### Example

```js
const formData = new FormData();
formData.append("file", file);

const response = await fetch("https://cdn.hackclub.com/api/v4/upload", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.CDN_API_KEY}` },
  body: formData,
});
if (!response.ok) {
  const { code, message } = await response.json();
  throw new Error(`CDN upload failed (${code}): ${message}`);
}
const { id, url } = await response.json();
```

`CDN_API_KEY` isn't set up in this project yet. It's just the name this example uses.

## Serving files

- URLs look like `https://cdn.hackclub.com/{id}/{filename}`. They need no auth, redirect to the
  storage bucket, are cached for a year and allow every origin (CORS). Hotlinking is fine.
- `{id}` is a UUIDv7 that can't be guessed, and there's no directory listing.
- `GET /rescue?url=<original url>` redirects to the CDN copy of a file that was brought in with
  `upload_from_url`.

## Limits

Any file type is accepted.

| Tier (`quota_tier`) | Per file | Total storage |
| --- | --- | --- |
| `unverified` (default) | 10 MB | 50 MB |
| `verified` | 100 MB | 50 GB |
| `functionally_unlimited` | 500 MB | 300 GB |

The tier goes up to `verified` automatically once the key owner's identity is verified on Hack
Club Auth. Going over the quota returns `402` with code `quota_exceeded`, plus a `quota` object
(`storage_used`, `storage_limit`, `quota_tier`, `percentage_used`).

## Errors

Every error has `error`, `code`, `message`, `status` and `documentation_url`. Some also have
`hint`, `details`, `parameter`, or `error_id` (server errors; quote this when asking for help).

| Status | Codes | What to do |
| --- | --- | --- |
| 400 | `missing_parameter`, `too_many_files` | Fix the request |
| 401 | `invalid_auth` | Check the key |
| 402 | `quota_exceeded`, `file_too_large` | Free up space or get a higher tier. Don't retry |
| 404 | `not_found`, `upload_not_found`, `route_not_found`, `original_url_not_found` | Wrong ID, or not the key owner's file |
| 422 | `validation_failed`, `upload_failed`, `rename_failed` | Fix the request |
| 500 | `internal_error` | Retry later |

For help, ask in #cdn-dev on the Hack Club Slack or open an issue at
https://github.com/hackclub/cdn/issues.

# php-shared-hosting Extension v0

## Admin API Payload Spec v0

**Base:** `{{adminApiBasePath}}` default `/admin-api`
**Auth:** cookie session (default)
**Envelope:** `ok_data` / `ok_data_meta` (recommended)

---

## 1) Envelope Standard

### 1.1 Success Envelope: `ok_data`

```json
{
  "ok": true,
  "data": {}
}
```

### 1.2 Success Envelope with Meta: `ok_data_meta`

```json
{
  "ok": true,
  "data": {},
  "meta": {}
}
```

### 1.3 Error Envelope (recommended)

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message",
    "details": {},
    "fieldErrors": [
      { "field": "title", "message": "Required" }
    ]
  }
}
```

**Notes**

* `error.details` optional (any JSON)
* `fieldErrors` optional; only present when relevant

---

## 2) HTTP & Content-Type Rules

### 2.1 Request parsing

* JSON endpoints:

  * `Content-Type: application/json`
  * parse JSON body into object
* Text endpoints:

  * `Content-Type: text/plain; charset=utf-8`
  * treat raw body as UTF-8 markdown string
* Multipart uploads:

  * `Content-Type: multipart/form-data` (browser sets boundary)
  * use `$_FILES`

### 2.2 Response types

* JSON responses:

  * `Content-Type: application/json; charset=utf-8`
* HTML responses (preview):

  * `Content-Type: text/html; charset=utf-8`
* Text responses (raw markdown):

  * `Content-Type: text/plain; charset=utf-8`

### 2.3 Status codes

Use status codes meaningfully (recommended):

* `200` success
* `201` created (optional)
* `400` bad request (malformed payload)
* `401` unauthorized
* `403` forbidden
* `404` not found
* `409` conflict (slug exists)
* `422` validation error
* `500` internal

Even if status is non-2xx, return JSON error envelope where possible.

---

## 3) Auth Endpoints

### 3.1 `GET /auth/me`

**Purpose:** return current session user.

**Request**

* No body

**Response (200)**

```json
{
  "ok": true,
  "data": {
    "isAuthenticated": true,
    "user": {
      "id": "admin",
      "username": "admin",
      "displayName": "Admin",
      "roles": ["admin"]
    }
  }
}
```

**Response (401)**

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Not logged in"
  }
}
```

---

### 3.2 `POST /auth/login`

**Auth mode v0 default:** cookie session.

#### Option A (recommended): `application/x-www-form-urlencoded`

**Request body**

* `username` (string)
* `password` (string)

**Response (200)**

```json
{
  "ok": true,
  "data": {
    "isAuthenticated": true,
    "user": {
      "id": "admin",
      "username": "admin",
      "displayName": "Admin",
      "roles": ["admin"]
    }
  }
}
```

**Response (401)**

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid credentials"
  }
}
```

#### Option B: JSON (optional)

`Content-Type: application/json`

```json
{ "username": "admin", "password": "secret" }
```

---

### 3.3 `POST /auth/logout`

**Request**

* No body

**Response (200)**

```json
{ "ok": true, "data": { "isAuthenticated": false } }
```

---

## 4) Posts Endpoints

**Frontmatter rules (v0)**

* `updatedAt` is always set by the server.
* `publishedAt` is set on first publish and not changed on re-publish.
* `status` is the source of truth (`published` only).
* `publishedAt` sent via `PUT /posts/{slug}/raw` is ignored.

### 4.1 `GET /posts`

**Query params (optional)**

* `q` string (search in slug/title)
* `status` = `draft|published|all` (default `all`)
* `page` number (optional)
* `limit` number (optional)

**Response (200)**

```json
{
  "ok": true,
  "data": [
    {
      "slug": "hello",
      "title": "Hello",
      "updatedAt": "2026-01-11T04:15:00.000Z",
      "publishedAt": null,
      "status": "draft",
      "tags": [],
      "summary": null,
      "cover": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

**Notes**

* Pagination fields optional in v0; can be omitted if list is small:

  * meta may be `{ "total": n }` or omitted entirely.

---

### 4.2 `POST /posts`

**Purpose:** create a post.

**Request (JSON)**

```json
{
  "slug": "hello",
  "title": "Hello",
  "markdown": "# Hello\n\nContent..."
}
```

**Rules**

* `slug` optional (server may generate)
* `title` required (JSON or frontmatter in markdown)
* `markdown` optional (default empty)
* Validate slug characters (recommend: `[a-z0-9-]+`)

**Response (201/200)**

```json
{
  "ok": true,
  "data": {
    "slug": "hello",
    "created": true
  }
}
```

**Response (409) slug exists**

```json
{
  "ok": false,
  "error": {
    "code": "CONFLICT",
    "message": "Slug already exists",
    "details": { "slug": "hello" }
  }
}
```

---

### 4.3 `GET /posts/{slug}/raw`

**Purpose:** get raw markdown.

**Response (200, text/plain)**
Body is raw markdown string.

**Response (404, JSON)**

```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "Post not found" } }
```

> When returning error, JSON is preferred, even if success is text.
> Admin runtime should handle this via normalized error parsing (status + content-type).

---

### 4.4 `PUT /posts/{slug}/raw`

**Purpose:** save raw markdown draft.

**Request**

* `Content-Type: text/plain; charset=utf-8`
* Body: full markdown document with frontmatter

**Response (200, JSON)**

```json
{
  "ok": true,
  "data": {
    "slug": "hello",
    "updatedAt": "2026-01-11T04:15:00.000Z"
  }
}
```
**Response (422)**

```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "Frontmatter required" } }
```

**Response (422)**

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid content",
    "fieldErrors": []
  }
}
```

---

### 4.5 `POST /posts/{slug}/preview`

**Purpose:** preview render.

#### Option A (simplest): server reads saved draft

**Request**

* No body

**Response (200, text/html)**
Returns rendered HTML string (full doc or fragment; choose one and document it).
Recommended: full HTML document so it can be opened in new tab.

#### Option B (optional): preview arbitrary markdown (unsaved)

**Request**

* `Content-Type: text/plain; charset=utf-8`
* Body: markdown string
  * If frontmatter is missing, server reuses metadata from saved draft.

**Response** same as above.

---

### 4.6 `POST /posts/{slug}/publish`

**Purpose:** publish a single post (and optionally regenerate index).

**Request**

* No body

**Response (200)**

```json
{
  "ok": true,
  "data": {
    "slug": "hello",
    "publicUrl": "/site/posts/hello/",
    "publishedAt": "2026-01-11T04:20:00.000Z"
  }
}
```

**Notes**

* Extension may choose to always rebuild full site; but payload stays same.

---

### 4.7 `DELETE /posts/{slug}`

**Purpose:** delete a post (hard delete).

**Response (200)**

```json
{ "ok": true, "data": { "slug": "hello", "deleted": true } }
```

**Notes**

* Removes `public/site/posts/{slug}/` if present and rebuilds `public/site/index.html`.

---

## 5) Site Publishing Endpoint

### 5.1 `POST /publish`

**Purpose:** rebuild entire static output.

**Request**

* No body

**Response (200)**

```json
{
  "ok": true,
  "data": {
    "publishedCount": 12
  },
  "meta": {
    "warnings": []
  }
}
```

**Response (500)**

```json
{
  "ok": false,
  "error": {
    "code": "INTERNAL",
    "message": "Publish failed",
    "details": { "step": "render", "file": "data/posts/hello.md" }
  }
}
```

---

## 6) Media Endpoints

### 6.1 `POST /media`

**Purpose:** upload media file.

**Request**

* `Content-Type: multipart/form-data`
* Form fields:

  * `file` (required)
  * `dir` (optional; e.g. `posts/hello`)

**Response (200)**

```json
{
  "ok": true,
  "data": {
    "url": "/uploads/hello.png",
    "path": "uploads/hello.png",
    "name": "hello.png",
    "size": 12345,
    "mime": "image/png"
  }
}
```

**Response (413) payload too large (optional)**

```json
{
  "ok": false,
  "error": {
    "code": "PAYLOAD_TOO_LARGE",
    "message": "File too large"
  }
}
```

---

### 6.2 `GET /media` (optional)

**Query**

* `q`, `page`, `limit`

**Response (200)**

```json
{
  "ok": true,
  "data": [
    { "url": "/uploads/hello.png", "path": "uploads/hello.png", "mime": "image/png", "size": 12345 }
  ],
  "meta": { "page": 1, "limit": 50, "total": 1 }
}
```

---

## 7) Common Validation Rules (Recommended)

### Slug

* Lowercase: `a-z`
* digits: `0-9`
* dash: `-`
* no spaces
* length: 1..80

Return `422` with fieldErrors:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid slug",
    "fieldErrors": [{ "field": "slug", "message": "Only a-z0-9- allowed" }]
  }
}
```

### Markdown

* UTF-8
* May be empty (allowed)
* Size limit: decide per hosting; if exceeded return `413` or `422`

---

## 8) Security Notes (Shared Hosting Friendly)

* Use cookie session:

  * `HttpOnly`, `SameSite=Lax`, `Secure` (if HTTPS)
* Consider CSRF:

  * optional v0; recommended for v1
* Ensure file uploads:

  * validate extension/mime
  * store outside executable paths if possible (shared hosting constraints vary)

---

## Appendix A — Content Negotiation for Text/HTML Endpoints

Because `GET /posts/{slug}/raw` returns `text/plain`, while errors are JSON:

* On error, always set `Content-Type: application/json`.
* Client runtime should:

  * if status non-2xx, attempt JSON parse first,
  * else fall back to text.

This pattern keeps API developer-friendly and consistent.

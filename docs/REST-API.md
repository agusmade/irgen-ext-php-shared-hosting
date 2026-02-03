# REST API Reference - v0.3.3

This document covers two types of APIs provided by the extension:
1. **Admin/Blog API**: Internal API for managing posts and media.
2. **Internal App API**: Auto-generated REST endpoints for your business `entity()` definitions.

## Base URL
- Default base path: `/admin-api`
- All endpoints below are relative to the base path.

## Response envelope
Success (JSON):
```json
{ "ok": true, "data": {}, "meta": {} }
```

Error (JSON):
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message",
    "details": {},
    "fieldErrors": [{ "field": "slug", "message": "Only a-z0-9- allowed" }]
  }
}
```

Notes:
- `meta`, `details`, `fieldErrors` are optional.
- Text/HTML endpoints return raw body on success, but **errors are still JSON**.

## Content types
- JSON endpoints: `Content-Type: application/json`
- Form login: `Content-Type: application/x-www-form-urlencoded`
- Raw markdown: `Content-Type: text/plain; charset=utf-8`
- Preview HTML response: `Content-Type: text/html; charset=utf-8`
- Uploads: `Content-Type: multipart/form-data`

## Status codes (recommended)
- `200` OK
- `201` Created
- `400` Bad Request
- `401` Unauthorized
- `403` Forbidden
- `404` Not Found
- `409` Conflict
- `422` Validation Error
- `500` Internal Error

## Auth + session
Session is cookie-based. Most admin endpoints require a valid session.

### GET `/auth/me`
Returns current session info.

Response (200):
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

Response (401):
```json
{ "ok": false, "error": { "code": "UNAUTHORIZED", "message": "Not logged in" } }
```

### POST `/auth/login`
Form body (`application/x-www-form-urlencoded`):
- `username` (string)
- `password` (string)

Response (200):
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

Response (401):
```json
{ "ok": false, "error": { "code": "UNAUTHORIZED", "message": "Invalid credentials" } }
```

Notes:
- JSON body is not accepted in v0 (form only).

### POST `/auth/logout`
Response (200):
```json
{ "ok": true, "data": { "isAuthenticated": false } }
```

## Posts

### Frontmatter (required)
Post content is stored as a single Markdown file with YAML frontmatter.
Raw markdown responses and editor submissions should include the frontmatter block.

Rules (v0):
- `updatedAt` is always set by the server (client values are ignored).
- `publishedAt` is set only on first publish and not changed on re-publish.
- `status` is the source of truth for publishing (`published` only).
- `publishedAt` provided in `PUT /posts/{slug}/raw` is ignored.

Example:
```md
---
title: "Hello"
slug: "hello"
status: "draft"
updatedAt: "2026-01-16T10:30:00Z"
publishedAt: null
tags: ["umkm", "news"]
summary: "Ringkasan pendek..."
cover: "/uploads/covers/abc.jpg"
canonical: "https://example.com/posts/hello/"
---
# Hello

Content...
```

### GET `/posts`
Query params (optional):
- `q` (string, search in slug/title)
- `status` (`draft` | `published` | `all`, default `all`)
- `page` (number)
- `limit` (number)

Response (200):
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
  "meta": { "page": 1, "limit": 20, "total": 1 }
}
```

### POST `/posts`
Create a post.

Request (JSON):
```json
{ "slug": "hello", "title": "Hello", "markdown": "# Hello\n\nContent..." }
```
Notes:
- `title` is required (either in JSON or inside frontmatter within `markdown`).

Response (201/200):
```json
{ "ok": true, "data": { "slug": "hello", "created": true } }
```

Response (409):
```json
{
  "ok": false,
  "error": { "code": "CONFLICT", "message": "Slug already exists", "details": { "slug": "hello" } }
}
```

### GET `/posts/{slug}/raw`
Returns raw markdown as `text/plain`.

Response (200, text/plain):
```
---
title: "Hello"
slug: "hello"
status: "draft"
updatedAt: "2026-01-16T10:30:00Z"
publishedAt: null
tags: []
---
# Hello

Content...
```

Response (404, JSON):
```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "Post not found" } }
```

### PUT `/posts/{slug}/raw`
Updates raw markdown draft.

Request (text/plain):
```
# frontmatter required
---
title: "Hello"
slug: "hello"
status: "draft"
updatedAt: "2026-01-16T10:30:00Z"
publishedAt: null
tags: []
---
# Hello

Updated content...
```

Response (200):
```json
{ "ok": true, "data": { "slug": "hello", "updatedAt": "2026-01-11T04:15:00.000Z" } }
```
Response (422):
```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "Frontmatter required" } }
```

### POST `/posts/{slug}/preview`
Returns rendered HTML as `text/html`.

Request:
- No body (preview reads saved draft), or
- `text/plain` body to preview unsaved content.
  - If the body has no frontmatter, the server reuses metadata from the saved draft.

Response (200, text/html):
```html
<!doctype html>
<html><head><title>Hello</title></head><body>...</body></html>
```

### POST `/posts/{slug}/publish`
Publishes a single post.

Response (200):
```json
{
  "ok": true,
  "data": { "slug": "hello", "publicUrl": "/site/posts/hello/", "publishedAt": "2026-01-11T04:20:00.000Z" }
}
```
Notes:
- Static output is written under `public/site/posts/{slug}/index.html` (URL `/site/posts/{slug}/`).

### POST `/publish`
Publishes the whole site.

Response (200):
```json
{ "ok": true, "data": { "publishedCount": 12 }, "meta": { "warnings": [] } }
```
Notes:
- Writes `public/site/index.html` and all published posts under `public/site/posts/{slug}/index.html`.

Response (500):
```json
{
  "ok": false,
  "error": { "code": "INTERNAL", "message": "Publish failed", "details": { "step": "render", "file": "data/posts/hello.md" } }
}
```

## Media

### POST `/media`
Multipart upload.

Form fields:
- `file` (required)

Response (200):
```json
{
  "ok": true,
  "data": { "url": "/uploads/hello.png", "path": "uploads/hello.png", "name": "hello.png", "size": 12345, "mime": "image/png" }
}
```

Response (413):
```json
{ "ok": false, "error": { "code": "PAYLOAD_TOO_LARGE", "message": "File too large" } }
```

### GET `/media` (optional)
Not implemented in v0.

## Delete

### DELETE `/posts/{slug}`
Deletes a post file (hard delete).

Response (200):
```json
{ "ok": true, "data": { "slug": "hello", "deleted": true } }
```
Notes:
- Removes `public/site/posts/{slug}/` if present and rebuilds `public/site/index.html`.

## Internal App API (Entity REST)

If your DSL defines an `entity("Ticket", ...)`, the extension generates a corresponding endpoint at `/api/ticket.php`.

### Base URL
- Default: `/api/`
- Every entity gets its own `.php` file (e.g., `ticket.php`, `user.php`).

### Generic CRUD Pattern

All entity endpoints follow a unified pattern using the `GenericController`.

#### GET `/api/{entity}.php` (List)
Returns a list of records.
- Query params: `page`, `limit`.

Response:
```json
{
  "ok": true,
  "data": [
    { "id": 1, "title": "...", "status": "..." }
  ],
  "meta": { "total": 12, "page": 1, "limit": 20 }
}
```

#### GET `/api/{entity}.php?id={id}` (Detail)
Returns a single record.

Response:
```json
{
  "ok": true,
  "data": { "id": 1, "title": "...", "status": "..." }
}
```

#### POST `/api/{entity}.php` (Save)
Creates or updates a record.
- If `id` is present in body: Update.
- If `id` is absent: Create.

Request (JSON):
```json
{ "title": "My Ticket", "status": "open" }
```

Response:
```json
{ "ok": true, "data": { "id": 42, "status": "saved" } }
```

---

## Diagnostics

### GET `/health`
Response (200):
```json
{ "ok": true, "data": { "time": "2026-01-11T00:00:00.000Z", "version": "0.1.0" } }
```

### GET `/info`
Response (200):
```json
{
  "ok": true,
  "data": {
    "manifestVersion": "v0",
    "pathsResolved": { "adminApiBasePath": "/admin-api", "uploadsDir": "public/uploads" },
    "phpVersion": "8.4.0"
  }
}
```

## Validation rules (recommended)
- Slug: lowercase `a-z`, digits `0-9`, dash `-`, length 1..80.
- Markdown: UTF-8, may be empty.
- Uploads: minimal extension filter (forbids php-like extensions).

## Security notes
- Use cookie session with `HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS.
- Errors are always JSON (even for text/HTML endpoints).

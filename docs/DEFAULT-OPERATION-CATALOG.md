# php-shared-hosting Extension v0

## Default Operation Catalog v0 (Internal)

**Status:** v0 (posts-only)
**Audience:** Extension authors / contributors
**Goal:** Define the internal DataSources, Operations, Adapters, and Signals that the extension emits by default.

> Convention: IDs bersifat stabil agar template admin panel bisa mengacu ke ID tanpa coupling ke path.

---

## 1) DataSources

### DS1: `adminApi`

**Purpose:** komunikasi admin panel ↔ PHP admin API (session cookie).
**Defaults:**

* `baseUrl`: `{{adminApiBasePath}}` default `/admin-api`
* `withCredentials`: `true`
* `authStrategyId`: `cookieSession`
* `csrfStrategyId`: optional (`csrfDoubleSubmit` atau `csrfTokenEndpoint`) — boleh *off by default* untuk kompatibilitas shared hosting.

**Config knobs:**

* `adminApiBasePath`
* `authMode` (v0 default cookie)
* `csrfMode` (default off)

---

## 2) Envelope & Pagination Adapters

### EA1: `ok_data_meta`

**Backend payload shape (recommended):**

```json
{ "ok": true, "data": <any>, "meta": <any> }
```

**Extract:**

* `data` from `payload.data`
* `meta` from `payload.meta`
* optional `errorPayload` from `payload.error`

### EA2: `ok_data`

Simpler payload:

```json
{ "ok": true, "data": <any> }
```

### PA1: `page_total`

For list endpoints if you choose page-based pagination later:

```json
{ "meta": { "page": 1, "limit": 20, "total": 123 } }
```

> v0 minimal bisa tanpa pagination adapter. Kalau list sederhana saja, cukup `ok_data_meta` dan meta berisi `total` opsional.

---

## 3) Normalized Error Expectations

Server SHOULD use HTTP status codes:

* `401` unauthorized
* `403` forbidden
* `404` not found
* `409` conflict
* `422` validation error
* `429` rate limited
* `500` internal error

If server returns JSON errors, it may use:

```json
{ "ok": false, "error": { "message": "...", "fieldErrors": [...] } }
```

Runtime MUST normalize into `NormalizedError`.

---

## 4) Operation Naming Rules

* Prefix by domain: `posts.*`, `media.*`, `auth.*`, `system.*`
* Use stable IDs regardless of routes/basePath.
* Paths are relative to `adminApi.baseUrl`.

---

## 5) Operations (Minimum Set)

## 5.1 Auth (Minimal)

### OP-A1: `auth.me`

* **Method:** `GET`
* **Path:** `/auth/me`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true` (or optional; depends on whether unauth returns ok=false)
* **Purpose:** load session state (user info, roles)
* **Result Signals:** none

### OP-A2: `auth.login`

* **Method:** `POST`
* **Path:** `/auth/login`
* **Body:** `formUrlEncoded` (default) OR `json` (optional)
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `false`
* **Signals:**

  * `toastOnSuccess`: “Logged in”
  * `invalidate`: `auth.me`

> Implementation note: the preset wires `formUrlEncoded` by default and the runtime encodes objects into URL-encoded bodies.

### OP-A3: `auth.logout`

* **Method:** `POST`
* **Path:** `/auth/logout`
* **Body:** `none`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `toastOnSuccess`: “Logged out”
  * `invalidate`: `auth.me`

> Jika v0 ingin super-minimal, login/logout bisa diganti “single password” config atau HTTP Basic. Tapi untuk admin panel UX, session cookie + login form paling manusiawi.

---

## 5.2 Posts (Core Workflow)

### OP-P1: `posts.list`

* **Method:** `GET`
* **Path:** `/posts`
* **Query (optional):**

  * `q` (search)
  * `status` (`draft|published|all`) default `all`
  * `page`, `limit` (optional)
* **ResponseType:** `json`
* **Envelope:** `ok_data_meta`
* **RequiresAuth:** `true`
* **Data shape (recommended):**

  ```ts
  type PostListItem = {
    slug: string;
    title?: string;
    date?: string;        // ISO
    updatedAt?: string;   // ISO
    status?: "draft" | "published";
  }
  ```
* **Signals:** none

### OP-P2: `posts.getRaw`

* **Method:** `GET`
* **Path:** `/posts/:slug/raw`
* **PathParams:** `slug`
* **ResponseType:** `text`
* **RequiresAuth:** `true`
* **Purpose:** load raw markdown (single source)
* **Signals:** none

### OP-P3: `posts.getMeta`

* **Method:** `GET`
* **Path:** `/posts/:slug/meta`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Purpose:** load metadata (title/date/status/tags) if admin wants structured view
* **Signals:** none

> OP-P3 opsional. Kalau Anda ingin v0 ultra sederhana, metadata bisa diambil dari list + raw.

### OP-P4: `posts.saveRaw`

* **Method:** `PUT`
* **Path:** `/posts/:slug/raw`
* **BodyType:** `text` (`text/plain; charset=utf-8`)
* **Input:** `{ slug, markdown }`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Draft saved”
  * `toastOnError`: “Failed to save”
* **Notes:**
  * Request body must include YAML frontmatter.

### OP-P5: `posts.create`

* **Method:** `POST`
* **Path:** `/posts`
* **BodyType:** `json`
* **Input:** `{ slug?, title, markdown? }`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Post created”

> Slug generation bisa dilakukan server-side jika slug tidak dikirim.
> Title required (or provided inside frontmatter in markdown).

### OP-P6: `posts.rename`

* **Method:** `POST`
* **Path:** `/posts/:slug/rename`
* **BodyType:** `json`
* **Input:** `{ newSlug }`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Post renamed”

> Opsional v0.

---

## 5.3 Preview & Publish (Command-Oriented)

### OP-C1: `posts.preview`

* **Method:** `POST`
* **Path:** `/posts/:slug/preview`
* **BodyType:** `text` (markdown) **or** `none` (server reads current draft)
* **ResponseType:** `html` (string)
* **RequiresAuth:** `true`
* **Signals:**

  * `toastOnSuccess`: “Preview generated”
* **Notes (UI behavior suggestion, still headless):**

  * UI may open preview in new tab using Blob URL.
  * Alternative: server returns `{ ok:true, data:{ url } }` and responseType becomes json.

> Untuk shared hosting, versi “return HTML string” paling sederhana.

### OP-C2: `posts.publish`

* **Method:** `POST`
* **Path:** `/posts/:slug/publish`
* **BodyType:** `none`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Published”
  * optional `openUrl`: public post URL

### OP-C2b: `posts.delete`

* **Method:** `DELETE`
* **Path:** `/posts/:slug`
* **BodyType:** `none`
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Deleted”

### OP-C3: `system.publishAll`

* **Method:** `POST`
* **Path:** `/publish`
* **BodyType:** `none`
* **ResponseType:** `json`
* **Envelope:** `ok_data_meta`
* **RequiresAuth:** `true`
* **Signals:**

  * `invalidate`: `posts.list`
  * `toastOnSuccess`: “Site published”
* **Response data (recommended):**

  ```ts
  { publishedCount: number; warnings?: string[] }
  ```

> Ini operation paling penting untuk “manual publish” flow.

---

## 5.4 Media Upload

### OP-M1: `media.upload`

* **Method:** `POST`
* **Path:** `/media`
* **BodyType:** `multipart`
* **Input:** `{ file }` (File/Blob)
* **ResponseType:** `json`
* **Envelope:** `ok_data`
* **RequiresAuth:** `true`
* **Response data (recommended):**

  ```ts
  { url: string; path: string; name?: string; size?: number; mime?: string }
  ```
* **Signals:**

  * `toastOnSuccess`: “Uploaded”

### OP-M2: `media.list`

* **Method:** `GET`
* **Path:** `/media`
* **Query:** `q`, `page`, `limit` (optional)
* **ResponseType:** `json`
* **Envelope:** `ok_data_meta`
* **RequiresAuth:** `true`
* **Signals:** none

> OP-M2 opsional v0; admin bisa cukup upload saja.

---

## 6) Resource Sugars (Internal Optional)

Resource ini tidak harus diekspos ke enduser DSL; ini internal convenience untuk template admin.

### R1: `resource.posts`

* `listOpId`: `posts.list`
* `getOpId`: (opsional; kalau Anda membuat `posts.getMeta`)
* `createOpId`: `posts.create`
* `updateOpId`: `posts.saveRaw` (atau structured update bila ada)
* `deleteOpId`: (opsional; `posts.delete` kalau disediakan)
* Cache keys:

  * list: `posts.list`
  * detail: `posts.getRaw(slug)` (treat as query op)

---

## 7) Result Signals Standard (v0)

Untuk konsistensi UI, gunakan standar:

* `invalidate` targets:

  * `{ kind: "operation", operationId: "posts.list" }`
  * `{ kind: "operation", operationId: "auth.me" }`

* Toast messages:

  * save: “Draft saved”
  * publish: “Published”
  * publishAll: “Site published”
  * upload: “Uploaded”

* Optional openUrl:

  * open public post URL setelah publish

---

## 8) Recommended PHP API Routes (Mapping)

Ini bukan wajib, tapi disarankan supaya implementasi PHP rapi:

* `GET    /admin-api/auth/me`

* `POST   /admin-api/auth/login`

* `POST   /admin-api/auth/logout`

* `GET    /admin-api/posts`

* `POST   /admin-api/posts`

* `GET    /admin-api/posts/{slug}/raw`

* `PUT    /admin-api/posts/{slug}/raw`

* `POST   /admin-api/posts/{slug}/preview`

* `POST   /admin-api/posts/{slug}/publish`

* `DELETE /admin-api/posts/{slug}`

* `POST   /admin-api/publish`

* `POST   /admin-api/media`

* `GET    /admin-api/media` (optional)

---

## 9) Minimal Contract for Server Storage (Behavioral)

Server must guarantee:

* slug is unique
* raw markdown save is atomic enough for single admin usage
* publish generates static output into public directory
* media upload returns stable URL

No background worker required.

---

## 10) Catalog Summary (Copy-Paste Friendly)

### DataSources

* `adminApi`

### Adapters

* `ok_data_meta`
* `ok_data`
* (optional) `page_total`

### Operations (minimum)

* `auth.me`
* `auth.login`
* `auth.logout`
* `posts.list`
* `posts.getRaw`
* `posts.saveRaw`
* `posts.create` (optional but recommended)
* `posts.preview` (optional but recommended)
* `posts.publish`
* `posts.delete` (optional but recommended)
* `system.publishAll`
* `media.upload`

# Admin Posts App Preset v0 Spec

**Extension:** `php-shared-hosting` (posts-only)
**Version:** v0

This document defines the **Admin Posts App Preset**, ensuring the extension doesn't rebuild the React generator. Instead, it **provides a "preset definition"** that is compiled by the irgen core frontend generator into a bundle at `public/admin/**`.

---

## 1) What This Preset Is (and is not)

### This preset IS:

* A **frontend app definition** (apps/routes/pages/actions) emitted by the extension.
* A **binding layer** from pages → Operation IDs (from Default Operation Catalog v0).
* A declaration of **required UI components** by registry keys.

### This preset is NOT:

* A new React generator.
* A custom runtime.
* A second transport/auth implementation.
* A bespoke admin framework.

> **Core builds the React bundle.** Extension only supplies the preset definition + API target.

---

## 2) Preset Identity

* `presetId`: `phpSharedHosting.adminPosts.v0`
* `appId`: `admin-posts`
* `appName`: `Admin Posts`
* `basePath`: `{{adminBasePath}}` default `/admin/`
* `layoutPreset`: `Admin` (core layout preset)
* `requiresAuth`: `true`

---

## 3) DataSource Binding

This app binds to DataSource:

* `dataSourceId`: `adminApi`
* `authMode`: cookie session (core AuthStrategy: `cookieSession`)
* `withCredentials`: true

> DataSource definition itself is emitted by extension (internal) and must match the runtime contract.

---

## 4) Operation Bindings (by stable IDs)

All bindings refer to Operation IDs from **Default Operation Catalog v0**:

### Required operations

* `posts.list`
* `posts.getRaw`
* `posts.saveRaw`
* `posts.create` (recommended)
* `system.publishAll`
* `media.upload`
* `auth.me`
* `auth.login`
* `auth.logout`

### Optional operations (nice-to-have)

* `posts.preview`
* `posts.publish` (if you want single publish instead of publishAll)

---

## 5) Routes & Pages

### Route R1: Posts List

* **path:** `/` (resolved as `/admin/`)
* **pageId:** `posts-list`
* **pageType:** `TablePage` (core template)
* **title:** `Posts`
* **data:**

  * `queryOperationId`: `posts.list`
  * `rowKey`: `slug`

**Columns (suggested):**

* `slug`
* `title` (optional)
* `updatedAt`
* `status` (optional)

**Row actions (required):**

* `Edit` → navigate to `/posts/:slug`
* `Publish` → invoke `posts.publish` with `{ slug }`
* `Delete` → invoke `posts.delete` with `{ slug }` (confirm required)

> v0 note: implemented via `table.rowNavigateTo` + `table.rowActions` (core contracts), not emitter heuristics.

**Top actions (recommended):**

* `New Post` → navigates to `/posts/new`

  * uses `posts.create`

**Filters (optional v0):**

* Search input → maps to query `q`
* Status dropdown → maps to query `status`

---

## 120) Route R2: Post Editor

* **path:** `/posts/:slug`
* **pageId:** `post-editor`
* **pageType:** `FormPage` (basic form)
* **title:** `Edit Post`

**Data sources in page:**

* `loadOperationId`: `posts.getRaw`
* `saveOperationId`: `posts.saveRaw`
* slug is taken from the route params and the raw markdown is prefetched into the editor form.

**Editor field**

* `fieldId`: `markdown`
* `valueType`: `text`
* `componentKey`: `MarkdownEditor` (registry key)
* **frontmatter required** (the saved body must include YAML frontmatter)

**Buttons (required):**

* `Save Draft`
  * invokes `posts.saveRaw`
* `Publish Site`
  * invokes `system.publishAll`
* `Delete Post`
  * invokes `posts.delete`
  * confirm required

**Buttons (optional):**

* `Preview`

  * invokes `posts.preview`
  * behavior: open returned HTML in new tab
* `Publish This Post`

  * invokes `posts.publish` (if enabled)
  * still must rebuild index per v0 locked decisions (server-side)

**Media upload integration (required):**

* `Upload` button bound to `media.upload`
* on success:

  * copy markdown snippet to clipboard OR insert at cursor
  * snippet form (suggested): `![](<url>)`

> “insert at cursor” depends on editor component capability; fallback is “copy to clipboard”.

---

## 173) Route R3: Login (only if auth UI is generated)

* **path:** `/login`
* **pageId:** `login`
* **pageType:** `AuthPage` (core template) OR minimal custom page
* **bindings:**

  * `loginOperationId`: `auth.login`
  * `meOperationId`: `auth.me`
* **guard behavior:**

* if already logged in → redirect to `/`

---

## 188) v0 Implementation Notes

* The current preset uses a simple form for editor/create pages so it works with the existing core renderer.
* Dynamic row actions and dialog-based create are not supported yet in core.
* The editor form includes `slug` + `markdown` fields to drive `posts.saveRaw`.
* `slug` should be read-only (rename is not supported in v0).
* The editor requires full frontmatter in the markdown body.

> If core already has standard auth routes, preset should just enable them rather than create new.

---

## 200) Guards & Navigation

### App Guard

* The app requires auth:

  * On app start: call `auth.me`
  * If 401:

    * redirect to `/login`
  * If ok:

    * continue

### Logout

* Put a `Logout` menu item in layout header:

  * calls `auth.logout`
  * then redirect to `/login`

---

## 223) Required UI Component Keys (Registry Contract)

Preset declares that it needs these component keys from core registry:

### Required

* `MarkdownEditor`
* `Button`
* `Table`
* `TextInput`
* `Modal` (if create dialog exists)
* `Toast` (or notification API)
* `UploadButton` (or `FileInput`)

### Optional

* `ConfirmDialog`
* `CodeBlock` (for showing URLs/snippets)
* `ClipboardCopyButton`

> Extension must **not** provide implementations; it only references registry keys.
> If core doesn’t have `MarkdownEditor` yet, that’s a **core gap**, not extension responsibility.

---

## 248) Minimal UX Guarantees (v0)

The resulting admin app MUST allow:

* list posts
* create a new post (recommended; can be “quick create”)
* edit markdown
* upload media and obtain a usable URL/snippet
* publish (manual)

The admin app MUST NOT require:

* websocket
* server-side JS runtime
* watcher

---

## 266) Output Mapping (Responsibility Split)

### Extension emits:

* DataSource `adminApi`
* Operations catalog (internal)
* App preset definition `admin-posts`

### Core generates:

* `public/admin/**` bundle
* runtime + hooks wiring for operations/auth/errors

---

## 281) Optional: Preset-to-Manifest Linkage

During build, the generator SHOULD emit:

* `config/manifest.json` includes:

  * `adminAppId: "admin-posts"`
  * `adminBasePath: "/admin/"`
  * `adminApiBasePath: "/admin-api/"`

This helps diagnostics via `/info`.

---

## 295) Acceptance Checklist (v0)

* Open `/admin/`:

  * redirects to `/admin/login` if not logged in
* Login works:

  * session cookie set
  * `/auth/me` returns user
* Posts list loads (calls `posts.list`)
* Create post works (calls `posts.create`)
* Edit loads markdown (calls `posts.getRaw`)
* Save works (calls `posts.saveRaw`)
* Upload returns URL and snippet usable
* Publish works (calls `system.publishAll`) and static files appear in `public/`

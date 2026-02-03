# php-shared-hosting Extension v0

## Target Options + Default Behavior Spec

**Status:** v0 (posts-only)
**Audience:** End users, extension authors, contributors
**Goal:** Provide a grounded deployment target for **cheap PHP shared hosting** in Indonesia, enabling a **public static site + React admin panel** with **manual publish** workflow.

---

## 1) Scope & Non-Goals

### In Scope (v0)

* Generate a **public static site** from Markdown posts.
* Generate an **Admin app definition (preset) compiled by the irgen core frontend generator into a React bundle**.
* Generate a **minimal PHP backend** required for post management and static publishing.
* Produce an **upload-ready file manifest** (a folder you can upload to shared hosting).
* Publish is **manual** (no watcher required).

### Out of Scope (v0)

* General REST for internal business apps (this is v1, via Backend DSL target).
* WebSocket / realtime updates.
* Multi-user RBAC beyond minimal session login (optional for v0; more in v1).
* Auto-build on server (shared hosting constraints).

---

## 2) Product Definition (What You Get)

When you enable target `php-shared-hosting` (posts-only v0), the extension MUST generate:

### A) Public Site Output (Static)

* Pre-rendered HTML pages for posts.
* Assets (CSS/JS/images) suitable for static hosting.
* Optional `404.html`.

### B) Admin Panel Output (React Bundle)

* A CSR admin UI (built once, uploaded as `dist`).
* Capable of:

  * listing posts,
  * editing raw Markdown,
  * uploading media,
  * previewing render (optional),
  * publishing (server-side static build).

### C) PHP Backend (Minimal)

* A small set of endpoints to support admin operations:

  * list/load/save posts,
  * upload media,
  * trigger publish,
  * optional preview render,
  * auth session endpoints (minimal).

### D) File Manifest (Upload-Ready)

* A folder structure that can be uploaded to shared hosting as-is.
* Minimal config file(s).

---

## 3) Default Behavior (Zero-Config)

If the user provides no special configuration beyond selecting the target, the extension MUST:

1. Create a **single public site**:

   * `/` shows a post index (latest posts).
   * `/posts/<slug>/` shows the rendered post.
2. Create a **single admin app** accessible under a default base path (e.g. `/admin/`).
3. Store posts on the server as Markdown files:

   * each post is one `.md` file,
   * filename convention maps to slug.
4. Publish is **manual**:

   * admin triggers “Publish”
   * server generates static output into the public folder.
5. Uploads are stored in a predictable directory, served publicly.

---

## 4) Minimal Storage Model (v0)

### Posts Storage (Server)

* Directory: `data/posts/`
* Format: Markdown (`.md`)
* Optional frontmatter supported (recommended):

  * `title`
  * `date`
  * `draft` (optional)
  * `tags` (optional)

**Slug rules (default):**

* slug = filename without extension
* URL path = `/posts/<slug>/`

### Media Storage

* Directory: `public/uploads/`
* Admin upload returns a public URL.

---

## 5) Rendering & Publishing (v0)

### Render Engine

Extension may choose a default Markdown pipeline (same philosophy as core docs):

* Markdown → HTML
* Optional: syntax highlight, footnotes, KaTeX (only if already supported elsewhere)

### Publishing Algorithm (Default)

On “Publish” operation:

1. Scan `data/posts/` for `.md`
2. Parse frontmatter + markdown
3. Render HTML
4. Write:

   * `public/index.html` (post list)
   * `public/posts/<slug>/index.html`
5. Write an assets manifest if needed (optional)
6. Return publish result (count, time, errors)

### Draft Handling (Optional v0)

* If `draft: true`, exclude from public index and/or public output.

---

## 6) Routes & Base Paths (Default)

### Public

* `/` → index
* `/posts/<slug>/` → post page
* `/uploads/<file>` → media

### Admin

* `/admin/` → React admin app
* Admin API base (default):

  * `/admin-api/…` or `/api/admin/…`

> Base paths must be configurable via Target Options (see §7).

---

## 7) Target Options (The Only “Config Surface” in v0)

v0 is **zero-config by default**, but target options exist to avoid hardcoding deployment realities.

### 7.1 Required Options (optional to set; have defaults)

* `publicBasePath` (default: `/`)
* `adminBasePath` (default: `/admin/`)
* `adminApiBasePath` (default: `/admin-api/`)
* `postsDir` (default: `data/posts`)
* `uploadsDir` (default: `public/uploads`)
* `siteTitle` (default: derived from project/app name)

### 7.2 Auth Options

* `authMode` (default: `cookieSession`)
* `requireLogin` (default: `true`)
* `initialAdminUser` (optional; if provided, extension may generate bootstrap script)

### 7.3 Publish Options

* `includeDraftsInBuild` (default: `false`)
* `indexPageSize` (default: e.g. `20`)
* `generate404` (default: `true`)

### 7.4 Rendering Options (optional)

* `enableFootnotes` (default: `false`)
* `enableKatex` (default: `false`)
* `enableHighlight` (default: `false`)

> Keep v0 rendering knobs minimal; advanced rendering should be extension v1+.

---

## 8) Internal Contracts (Not User-Facing, But Must Exist)

Even if the user does not define operations explicitly, the extension MUST internally define:

### DataSources (minimum)

* `adminApi` (cookie session; `withCredentials: true`)

### Operations (minimum)

* `posts.list` (GET)
* `posts.getRaw` (GET text)
* `posts.saveRaw` (PUT text)
* `media.upload` (POST multipart)
* `posts.publish` (POST command)
* `posts.preview` (optional; POST returns html)

These MUST be implemented through the generated frontend runtime in a way consistent with **Frontend Runtime Contract v0**:

* response types honored (`text/html/json/blob`)
* envelope/pagination adapters used if needed
* normalized errors returned to UI hooks

---

## 9) Deployment Manifest (Upload-Ready Output)

The extension MUST generate an output folder that can be uploaded to a shared hosting root.

Recommended structure:

```
deploy/
  public/                 # Public document root
    index.html
    posts/
      <slug>/
        index.html
    admin/                # React admin bundle
      index.html
      assets/...
    uploads/
      ...
    .htaccess (optional)
  api/                    # PHP scripts/endpoints (may live under public/ depending hosting)
  data/
    posts/
      hello.md
  config/
    app.php (or json)
```

Notes:

* Some hostings require PHP inside `public/`. The extension may adapt via options.
* `.htaccess` can provide routing convenience; must be optional.

---

## 10) UX Guarantees (v0)

Admin panel MUST provide:

* List posts (title/date/slug)
* Edit Markdown (single source)
* Upload media (returns link)
* Publish button (manual)
* Clear error messages (from NormalizedError)

Admin panel MUST NOT require:

* server-side build tools,
* running node on the server,
* websocket.

---

## 11) Compatibility Notes (Shared Hosting Reality)

* WebSocket support is not assumed.
* Server storage is file-based by default.
* PHP version constraints vary; target should aim for maximum compatibility (configurable).
* No background processes assumed; publish is user-triggered.

---

## 12) v1 Preview (Not Implemented in v0)

### v1 REST for Internal Apps

* Implemented via **Backend DSL** with target `php-shared-hosting`.
* Frontend internal app is manual (uses frontend core runtime).

This keeps v0 small and grounded while allowing v1 to scale properly.

---

## Appendix A — Minimal CLI/Target Selection (Conceptual)

Examples (conceptual; adapt to your CLI):

* Generate posts-only shared hosting package:

```
irgen build --targets=php-shared-hosting
```

* Override base paths:

```
irgen build --targets=php-shared-hosting --adminBasePath=/panel/ --adminApiBasePath=/panel-api/
```

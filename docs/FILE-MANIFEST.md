# PHP Shared Hosting Extension v0

## File Manifest v0 (Posts-only)

**Status:** v0
**Goal:** Define an output folder structure that is **ready to upload** to PHP shared hosting (e.g., cPanel) without requiring Node.js on the server.

---

## 1) Output Root

The generator MUST produce a single deployable folder, for example:
```
deploy-php-shared-hosting/
```
This folder is the deployment unit. Its contents (or the contents of its `public/` folder, depending on the hosting setup) are uploaded to the document root.

---

## 2) Mandatory Folder Structure

### 2.1 Default Layout (Recommended)

```
deploy-php-shared-hosting/
  public/                       # Document root (web accessible)
    index.html                  # Homepage / posts index (generated on publish)
    404.html                    # Optional (generated on publish)
    posts/                      # Generated static posts
      <slug>/
        index.html
    admin/                      # React admin bundle (CSR)
      index.html
      assets/...
    uploads/                    # Uploaded media (public)
      .gitkeep (optional)
    admin-api/                  # PHP admin API entry point
      index.php                 # API router / front controller
      .htaccess (optional)
    .htaccess (optional)        # Root routing rules
    robots.txt (optional)
    favicon.ico (optional)

  data/                         # Not web accessible (recommended)
    posts/                      # Source Markdown files
      hello.md
      ...
    state/                      # Optional internal state
    .gitkeep (optional)

  app/                          # PHP application code (not web accessible)
    bootstrap.php
    config.php                  # Generated config loader
    router.php                  # Router helpers
    auth/
      session.php
    posts/
      posts_store.php
      renderer.php
      publisher.php
    media/
      upload.php
    utils/
      http.php

  config/
    app.config.php              # Generated deployment configuration
    manifest.json               # Manifest v0 marker and resolved paths
    README.txt                  # Deployment guide snippet

  tmp/                          # Optional runtime temp dir (server-writable)
    .gitkeep
```

> If the hosting provider does not allow folders outside the `public/` directory, the extension must support a fallback layout (see Section 2.2).

---

### 2.2 Fallback Layout (Single-Root Hosting)

Some shared hosting environments force all files to be within the document root. In such cases:

```
deploy-php-shared-hosting/
  public/
    ...
    _app/                       # PHP code (web accessible but protected)
    _data/                      # Posts source (protected)
    _config/                    # Configuration (protected)
```

**Mandatory Rule for Fallback Layout:**
- HTTP access to `_app`, `_data`, and `_config` **must be blocked** via `.htaccess` (or the equivalent hosting mechanism).

---

## 3) Essential Files and Roles

### 3.1 Public Site (Static)
- `public/index.html`: Created by the publishing process. Displays the list of posts.
- `public/posts/<slug>/index.html`: Created by the publishing process for each post.
- `public/404.html` (Optional, default: true): Created during publishing if `generate404=true`.

### 3.2 Admin App (React Bundle)
This is the result of the irgen core frontend build.
- `public/admin/index.html`
- `public/admin/assets/*`
**Note:** The admin bundle is built locally at build-time, not on the server.

### 3.3 PHP Admin API
- `public/admin-api/index.php`: The main API entry point (router).
- `app/*`: PHP libraries used by the API.

### 3.4 Data and Storage
- `data/posts/*.md`: The single source of truth for post content.
- `public/uploads/*`: Media files uploaded by the administrator.

### 3.5 Configuration
- `config/app.config.php`: Stores deployment options such as base paths and storage locations.
- `config/manifest.json`: Metadata marker for layout versioning and resolved paths.

---

## 4) Permissions & Writable Directories

The server MUST have write permissions for:
- `data/posts/` (to create and update Markdown files).
- `public/uploads/` (for media uploads).
- `tmp/` (for atomic write operations and rendering temporary files).

---

## 5) Base Path Mapping (Target Options)

Target options map to the following folders/routes:

| Option             | Default       | Resolves To         |
| ------------------ | ------------- | ------------------- |
| `publicBasePath`   | `/`           | `public/`           |
| `adminBasePath`    | `/admin/`     | `public/admin/`     |
| `adminApiBasePath` | `/admin-api/` | `public/admin-api/` |
| `postsDir`         | `data/posts`  | `data/posts/`       |
| `uploadsDir`       | `public/uploads`| `public/uploads/`   |

---

## 6) Routing Rules (.htaccess)

### 6.1 Root `.htaccess` (Optional)
Used for:
- Static routing for `/posts/<slug>/`.
- Admin SPA routing for `/admin/*`.
- API routing for `/admin-api/*`.
Example logic: `/admin/*` falls back to `/admin/index.html`.

### 6.2 Protection of Internal Folders (Fallback Layout)
If using `_app`, `_data`, or `_config` within the public folder, `.htaccess` must deny all HTTP access to them.

---

## 7) Deployment Modes

### Mode A (Recommended): Document Root = `public/`
The user uploads the contents of the `public/` folder to the hosting document root (e.g., `public_html/`) and places `data/`, `app/`, and `config/` outside the web root if possible.

### Mode B (Single-Root): Upload Everything to Document Root
The entire `deploy-php-shared-hosting/` folder is uploaded to `public_html/`. The extension provides `.htaccess` protection for internal folders.

---

## 8) Generated Artifacts (Build-time vs. Publish-time)

### Build-time (Local, via irgen)
- `public/admin/**` (React distribution).
- `public/admin-api/**` (PHP API entry point).
- `app/**`, `config/**`, and folder skeleton structures.

### Publish-time (On Server, via PHP)
- `public/index.html` (Index page).
- `public/posts/<slug>/index.html` (Post pages).

---

## 9) Manifest Version Marker
A marker file at `config/manifest.json` allows tooling to detect the layout version:
```json
{
  "manifestVersion": "v0",
  "target": "php-shared-hosting",
  "mode": "posts-only",
  "paths": {
    "publicRoot": "public",
    "postsDir": "data/posts",
    "uploadsDir": "public/uploads",
    "adminBasePath": "/admin/",
    "adminApiBasePath": "/admin-api/"
  }
}
```

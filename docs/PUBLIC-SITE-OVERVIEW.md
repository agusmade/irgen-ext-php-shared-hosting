# Public Site v0 Overview

This document outlines the recommended approach for the public site implementation in version 0, focusing on being shared-hosting friendly, minimizing dependencies, and maintaining a clear path for future expansion without major refactors.

---

## 0) Core Principles

1. **Static Output**: All public output must be static (HTML/CSS/JS).
2. **Publish-Triggered**: The "Publish" action is the sole build trigger (no background watchers).
3. **Template-Based**: The theme is a set of templates and an asset folder, not a complex CMS engine.
4. **Independent Features**: Additional features (tags, archive, feed) must be derivable from the **index metadata** without re-parsing build outputs.

The key strategy: **Create a single "public index artifact" as the source of truth for all listing pages.**

---

## 1) Core Artifact: `posts.index.json`

Despite the public site being HTML, the generator must produce a single JSON file containing normalized metadata for all published posts.

**Recommended Path:**
* `public/site/assets/posts.index.json`

**Minimum Schema per Item:**
* `slug`, `title`
* `publishedAt`, `updatedAt`
* `tags[]`
* `summary`, `cover`, `canonical`, `author`
* `url` (computed)

**Why this matters:**
* Pagination, tag pages, archives, feeds, and search indices can all be built from this single file.
* Eliminates the need to scan HTML folders or re-parse content.
* Ensures stability even if the theme changes.

---

## 2) Pagination & Archive

### Recommended Output
* Home page: `public/site/index.html` (page 1)
* Subsequent pages: `public/site/page/<n>/index.html`

**Rules:**
* Fixed `pageSize` in configuration (e.g., 10).
* Sort order: `publishedAt DESC`, fallback to `updatedAt DESC`.
* Template requirements: "Prev/Next" navigation and simple page number links.

---

## 3) Tag Listing

### Recommended Output
* Tags Index: `public/site/tags/index.html` (list of all tags with counts)
* Tag Pages: `public/site/tags/<tagSlug>/index.html` (list of posts for a specific tag)

**Rules:**
* Normalize tags to the same slug rules as posts (`^[a-z0-9]+(-[a-z0-9]+)*$`).
* Categories are deferred beyond v0 to avoid system complexity.

---

## 4) RSS Feed

Version 0 requires at least one RSS 2.0 feed.

**Output Path:**
* `public/site/feed.xml`

**Data Strategy:**
* Include the latest N posts (e.g., 20).
* Map `title`, `publishedAt`, `summary`, and `url` to the RSS schema.

---

## 5) Minimal SEO (v0)

Every post and index page should include these 5 essential elements:
1. Correct `<title>` tag.
2. `<meta name="description">` (derived from the summary).
3. Canonical link (explicitly provided or computed).
4. Basic OpenGraph tags: `og:title`, `og:description`, `og:url`, `og:image`.
5. Strict Filtering: Ensure drafts are never published (eliminating the need for `noindex` hacks).

*JSON-LD structured data is deferred to v1.*

---

## 6) Draft Handling

**v0 Rule**: The public site **only** renders posts with `status: published`.

*Preview functionality is handled via the separate Admin Preview endpoint, not the public site output.*

---

## 7) Asset Pipeline

Maintain a simple structure:
* `public/site/assets/theme.css`
* `public/site/assets/theme.js` (optional)

**Code Highlighting**:
For v0, use server-side wrapping (`<pre><code class="language-...">`) with a light highlight CSS, or defer entirely to typography if necessary.

---

## 8) Automation Workflow

Instead of complex watchers, use a manual "Preview Build Target":
1. Admin triggers `POST /api/publish?mode=preview`.
2. Output is written to `public/site-preview/`.
3. Admin reviews the preview.
4. "Publish Live" triggers the final output to `public/site/`.

---

## v0 Roadmap

1. **Foundation**: `posts.index.json` (Mandatory)
2. **Navigation**: Pagination (`/page/N/`)
3. **Taxonomy**: Tag pages (`/tags/...`)
4. **Syndication**: RSS (`/feed.xml`)
5. **Visibility**: Minimal SEO (OG + Canonical)
6. **Design**: Asset baseline (`theme.css`)
7. **Workflow**: Preview mode folder (Optional)

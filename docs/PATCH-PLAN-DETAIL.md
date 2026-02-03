# Patch Plan Detail: PHP Shared Hosting v0

## v0 Frontmatter: Minimum Fields

Frontmatter is located at the beginning of each Markdown file:

```md
---
title: "Post Title"
slug: "post-title"
status: "draft"
updatedAt: "2026-01-16T10:30:00Z"
publishedAt: null
tags: ["news", "feature"]
summary: "Short summary..."
cover: "/uploads/covers/abc.jpg"
canonical: "https://example.com/posts/post-title/"
---
Markdown content...
```

### 1) Required Fields

#### `title: string`
- **Required.**
- Recommended: 3–120 characters (UI validation).

#### `slug: string`
- **Required.**
- Must follow the "Slug Rules" defined below.

#### `status: "draft" | "published"`
- **Required.**
- Default for new posts: `"draft"`.

#### `updatedAt: string (ISO-8601)`
- **Required.**
- Set by the server on every content or metadata change.
- The admin UI may send it, but the server **may override** it to maintain consistency.

> Note: `updatedAt` is required to ensure the generator and list view can sort posts without parsing dates from filenames.

---

### 2) Optional Fields (v0)

#### `publishedAt: string (ISO-8601) | null`
- Optional, but **recommended**.
- If `status: published` and `publishedAt` is empty, the server fills it with the current timestamp upon publication.
- If `status: draft`, it may be `null`.

#### `tags: string[]`
- Optional.
- Default: `[]`.
- Normalization: trim + lowercase.

#### `summary: string`
- Optional.
- Default: A generated snippet from the beginning of the content (e.g., 160–220 chars) if not provided.

#### `cover: string`
- Optional.
- Contains the public URL/path of the media (result of upload), e.g., `"/uploads/..."`.

#### `canonical: string`
- Optional.
- Used for SEO if the content is also published elsewhere.

#### `author: string`
- Optional.
- For v0, a simple string is sufficient.

---

### 3) Fields **Not in v0** (Keeping it Simple)

The following are deliberately **not standardized** for now:
- `category`, `series`, `lang`, `featured`, `draftReason`, `layout`, `toc`, etc.
- Add these in v1 with clear migration paths if necessary.

---

## v0 Slug Rules

### 1) Slug Grammar (Hard Rules)

A slug **MUST** satisfy:
- Only lowercase letters `a-z`
- Numbers `0-9`
- Hyphens `-`
- Length: 1–80 characters (recommended)
- **Cannot** start or end with `-`
- **Cannot** contain `--` (double hyphen)
- **Cannot** contain spaces, underscores, dots, or slashes

Recommended Regex:
```txt
^[a-z0-9]+(?:-[a-z0-9]+)*$
```

### 2) Reserved Slugs

The following slugs are prohibited to avoid conflicts with routing folders:
- `index`, `posts`, `tags`, `assets`, `uploads`, `api`, `admin`, `public`, `site`, `favicon`, `sitemap`, `feed`, `rss`

### 3) Uniqueness
- Slugs must be unique within the posts collection.
- If an admin attempts to create a slug that already exists:
  - The server must reject it with `fieldErrors.slug = "already exists"`.

### 4) Canonical Slug = Identity
- The `slug` is the identity of the post.
- v0: **Slug renaming is allowed**, but consequences must be handled:
  - The markdown file is renamed.
  - Old published output is cleaned up (delete the old folder).
- For a super simple v0, renaming could be disabled (server rejects changes to the slug field). If renaming is allowed, ensure output cleanup is implemented.

---

## v0 Publish Output Paths

### 0) Public Folder Concept

Distinguish between two public folders:

1. **Public Uploads** (for media):
   - Path: `public/uploads/...`
   - Public URL: `"/uploads/..."`

2. **Static Site Output** (generator results):
   - Path: `public/site/...` (recommended to avoid conflicts)
   - Public URL: `"/site/..."` or if `public/site/` is the docroot, `"/"`.

> v0 should choose one consistently:
> - **Mode A (Easiest for Shared Hosting):** docroot = `public/`, static site at `public/site/` (access via `/site/...`)
> - **Mode B (Standard Website):** docroot points to `public/site/` (access via `/...`)

### 1) Post Output

For each post `slug`:

#### Mode A (Site under `/site`)
- File: `public/site/posts/<slug>/index.html`
- URL: `/site/posts/<slug>/`

#### Mode B (Site is docroot)
- File: `public/site/posts/<slug>/index.html`
- URL: `/posts/<slug>/`

> We recommend the `.../<slug>/index.html` structure (rather than `<slug>.html`) for:
> - Prettier URLs (`/posts/x/`).
> - Ease of adding per-post assets later.

### 2) Index Output

#### Mode A
- File: `public/site/index.html`
- URL: `/site/`

#### Mode B
- File: `public/site/index.html`
- URL: `/`

Minimal Content:
- List of posts with `status: published` (sorted by `publishedAt desc`, fallback `updatedAt desc`).
- Excerpt/Summary.
- Optional cover thumbnail.

### 3) Tags Output (Optional v0, but format locked)

If `tags` are used:

#### Mode A
- File: `public/site/tags/<tag>/index.html`
- URL: `/site/tags/<tag>/`

#### Mode B
- File: `public/site/tags/<tag>/index.html`
- URL: `/tags/<tag>/`

`<tag>` Rules:
- Use the same slug rules (normalize tag → tagSlug).

### 4) Public Metadata Output (Optional but highly useful)

We recommend the generator writes a JSON file for future enhancements (simple search, client-side listing, etc.):
- File: `public/site/assets/posts.index.json`
- Contains a compact array of published posts (slug/title/publishedAt/tags/summary/cover).

---

## v0 Publication Rules (for PHP Implementation)

- Publication **ALWAYS** regenerates:
  - `index.html`
  - The specific post page being published.
  - (Optional) Related tag pages.
- Publication **DOES NOT** modify the markdown body, but:
  - Ensures `publishedAt` is populated if necessary.
  - Writes the output files.

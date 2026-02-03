# Public Site Theme Contract v0

## 0) Objectives

This contract defines:
* The **output folder structure** for the public site.
* The **data artifacts** that must be provided by the publish pipeline.
* The **Template API** (available variables in templates).
* The **minimum required pages** and v0 optional features (pagination, tags, feed).

This contract is **extension-owned** and does not impact the irgen core.

---

## 1) Folder Layout (Output)

All public output is written to:
* **Live Site**: `public/site/`
* **(Optional) Preview**: `public/site-preview/`

### 1.1 HTML Output
* `public/site/index.html` (Page 1)
* `public/site/posts/<slug>/index.html` (Single Post)
* `public/site/page/<n>/index.html` (Pagination n >= 2)
* `public/site/tags/index.html` (Tags Index)
* `public/site/tags/<tagSlug>/index.html` (Posts per Tag)

### 1.2 Asset Output
* `public/site/assets/theme.css` (Mandatory)
* `public/site/assets/theme.js` (Optional)
* `public/site/assets/posts.index.json` (Mandatory)
* `public/site/feed.xml` (Recommended)

---

## 2) Data Contract

The publish pipeline **must** build a stable **Posts Index Artifact**.

### 2.1 `posts.index.json` (Mandatory)
**Format:**
```json
{
  "generatedAt": "2026-01-16T12:00:00Z",
  "site": {
    "title": "Site Title",
    "baseUrl": "https://example.com",
    "basePath": "/site"
  },
  "pageSize": 10,
  "items": [
    {
      "slug": "post-slug",
      "title": "Post Title",
      "status": "published",
      "publishedAt": "2026-01-15T10:00:00Z",
      "updatedAt": "2026-01-15T10:05:00Z",
      "tags": ["news", "tech"],
      "summary": "Introduction...",
      "cover": "/uploads/covers/a.jpg",
      "url": "/site/posts/post-slug/"
    }
  ]
}
```

**Rules:**
* Only include items with `status: published`.
* `url` is always computed from `basePath` + slug.

---

## 3) Template API

Templates are simple PHP files using standard variables.

### 3.1 Common Page Context (`$ctx`)
Available to every page:
```php
$ctx = [
  "site" => [ "title" => "...", "tagline" => "...", "nav" => [...] ],
  "page" => [ "kind" => "post", "title" => "...", "url" => "...", "canonical" => "..." ],
  "seo" => [ "og" => [ "title" => "...", "image" => "..." ] ],
  "assets" => [ "css" => "...", "js" => "..." ]
];
```

### 3.2 Post Page Context (`$post`)
For single post templates:
```php
$post = [
  "slug" => "...",
  "title" => "...",
  "publishedAt" => "...",
  "tags" => [...],
  "html" => "<p>...</p>" // Rendered content
];
```

### 3.3 Listing Context (`$listing`)
For index, pagination, and tag pages:
```php
$listing = [
  "items" => [ ... ],
  "pagination" => [
    "page" => 1,
    "totalPages" => 4,
    "prevUrl" => null,
    "nextUrl" => "/site/page/2/"
  ]
];
```

---

## 4) Required Templates

A minimum v0 theme requires the following files:
* `theme/layout.php`: The HTML skeleton.
* `theme/home.php`: The first page of the index.
* `theme/listing.php`: Used for pagination and tags.
* `theme/post.php`: The single post view.
* `theme/partials/`: Small reusable components (header, footer, head).

---

## 5) Contract Satisfaction

A theme is considered valid if the pipeline successfully generates:
1. `index.html`
2. At least one post page.
3. `assets/theme.css`
4. `assets/posts.index.json`
5. All internal links correctly utilize the `basePath`.

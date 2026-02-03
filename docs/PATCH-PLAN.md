# Patch Plan: PHP Shared Hosting v0

This document outlines the "ideal" direction for v0, while respecting the current implementation in `REST-API.md`.

---

## 1) Frontmatter: Use YAML, No Sidecar JSON

### Principle
- **Single Source of Truth** for content + metadata: `post.md` (Markdown + YAML frontmatter).
- The PHP server only needs two capabilities:
  - Parse frontmatter → structured metadata.
  - Render Markdown → HTML.

### Recommended File Structure
`data/posts/<slug>.md`

Example:
```md
---
title: "Hello"
status: "draft"
publishedAt: null
updatedAt: "2026-01-16T12:00:00Z"
tags: ["news", "feature"]
cover: "/uploads/hello.png"
---
# Hello

Content...
```

**Why is this cross-language friendly (JS+PHP)?**
- In the JS editor/admin, treat this as a *single string* (simplified management).
- In PHP, parse it once for listing, preview, or publishing.
- Not locked into a specific JSON structure (future-proof).

---

## 2) Do Not Force "Everything as JSON"

### A. Raw Markdown Content should remain `text/plain`
We already follow this pattern: `GET /posts/{slug}/raw` returns `text/plain`, and `PUT /posts/{slug}/raw` accepts `text/plain`. This is appropriate for markdown editors.

**Requirement:**
- Keep raw content as text.
- Metadata resides within the YAML frontmatter inside that text.
- This results in the admin editing *one complete document*.

### B. Media Uploads: `multipart/form-data`, not JSON
We are already on the right track: `POST /media` is a multipart upload.
- Uploading media via JSON is unnecessary. Multipart is the standard for web uploads.
- (Direct-to-object-storage can be considered for v1/v2).

JSON remains used for:
- Response envelopes (`{ ok, data, error, meta }`).
- "Command/control" endpoints (publish, delete, list, etc.).

---

## 3) Recommended v0 API Patches

Based on the current spec, here is the v0 organization for a more editor-friendly and static-publication-ready system:

### (1) POST `/posts` (Create)
Currently uses JSON: `{ slug, title, markdown }`.
- **v0 Direction:** Continue supporting JSON for convenience, but internally immediately convert it to a **Markdown file with YAML frontmatter**.
- If the user sends a `title`, inject it into the frontmatter.

### (2) GET `/posts` (List)
Add a list endpoint based on frontmatter metadata.
- Minimal response:
  ```json
  {
    "ok": true,
    "data": [
      { "slug": "hello", "title": "Hello", "status": "draft", "updatedAt": "...", "publishedAt": null }
    ]
  }
  ```

### (3) Preview: Support Optional `text/plain` Body
- **v0 Direction (Small upgrade, large impact):**
  - `POST /posts/{slug}/preview`
    - If a body is provided (`text/plain`), render from that body.
    - If the body is empty, render from the saved draft file.
  - This significantly improves the editor UX.

### (4) Publication: Distinguish "Single" vs "Site"
We have:
- `POST /posts/{slug}/publish` (single)
- `POST /publish` (site)
- v0 Direction: Publication generates static output (e.g., `public/site/posts/<slug>/index.html`) and potentially index/tag pages.

### (5) DELETE `/posts/{slug}` (Optional but Necessary)
If permanent deletion is too risky, implement a "trash" state via frontmatter `status: trashed`.

---

## 4) Key Recommendation: Separate Draft vs. Published States

Goal: **CSR Admin Panel → Update → PHP Static Site Generation**.
- `data/posts/<slug>.md` = Draft (editable).
- `public/site/posts/<slug>/index.html` = Published artifact (read-only output).
- `publishedAt` lives in the frontmatter as the single source of truth.

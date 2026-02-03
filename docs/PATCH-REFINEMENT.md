# Patch Refinement: PHP Shared Hosting v0

After reviewing the latest `REST-API.md`, the overall approach is **exactly what's needed for v0**, aligning with our key decisions: **Single YAML frontmatter**, CSR Admin, and PHP-based static site publishing.

Below are final suggestions for **refining and solidifying the contract** (minor adjustments, not major changes).

---

## 1) v0 Frontmatter: Lockdown 3 Behavioral Rules

The document already includes the agreed-upon minimal fields (`title/slug/status/updatedAt/publishedAt/...`). 
To ensure implementation and UI consistency, we must lock down these rules:

1. **`updatedAt` is always set by the server**
   - The admin UI may send whatever it wants, but the server **overrides** it.
   - This ensures consistent sorting and listing.

2. **`publishedAt` is set upon the first publication**
   - Once published, if re-published, `publishedAt` **does not change** (unless we deliberately provide a "republish resets date" feature in v1).

3. **`status` is the source of public truth**
   - The generator only publishes posts with `status: published`.

---

## 2) Consistency in Create vs Update Raw: Final Adjustment

Currently:
- `POST /posts` accepts JSON `{ slug, title, markdown }`
- `PUT /posts/{slug}/raw` accepts `text/plain`, but the request body example shows markdown without frontmatter.

However, we established: *"Raw markdown responses and editor submissions should include the frontmatter block."*

**Requirement (to avoid ambiguity):**
- `PUT /posts/{slug}/raw` **must receive the full document** (frontmatter + body).
- If the submitted body is missing frontmatter, the server should:
  - **(Recommended for v0)** Reject with `422 VALIDATION_ERROR` ("frontmatter required"), or
  - Inject the last stored frontmatter (too "magical", not recommended).

I recommend **rejecting with 422** to ensure the editor stays in sync.

---

## 3) GET `/posts` List: `date` Field Decision

The list response currently includes `date: null`.

**Recommendation:**
- Do not use a separate `date` field in v0.
- Use **`publishedAt`** for the "public date" and `updatedAt` for the "last edit date".
- List items should be: `slug, title, status, updatedAt, publishedAt, tags?`.

If we later need an "event date" (e.g., for news events), we can add a `date` field to the v1 frontmatter.

---

## 4) Preview Endpoint: Ideal implementation (Saved Draft + Unsaved Body)

The confirmed behavior (previewing without a body to read the saved draft, **or** sending `text/plain` for unsaved content) is excellent for editor UX.

**Minor suggestion:** Clarify that the `text/plain` body sent to preview **may or may not** contain frontmatter:
- If frontmatter exists → use it.
- If not → use metadata from the stored file (title/slug/status).

This makes the preview flexible without forcing UI constraints.

---

## 5) Publish Output Path: Cleanup Rule

The output paths are locked:
- `public/site/posts/{slug}/index.html` and URL `/site/posts/{slug}/`

**Rule to add:**
- When `DELETE /posts/{slug}` (hard delete) is successful, the system should also:
  - Delete `public/site/posts/{slug}/` if it exists.
  - Trigger index regeneration (at least rewrite `public/site/index.html`).

For the simplest v0: Index regeneration only happens at `POST /publish`, but for a polished admin UX, updating the index on delete is preferred.

---

## 6) Media: Response Enhancement

Current response:
```json
{ "url": "/uploads/hello.png", "path": "uploads/hello.png", "size": 12345, "mime": "image/png" }
```

**Recommendation for v0:**
- Add a `name` (original filename) or `id` (basename) field to facilitate:
  - References.
  - De-duplication.
  - Deletion.

This is optional but provides high value for low cost.

---

## Conclusion

This refinement closes the major gaps (frontmatter validation, preview flexibility, publish paths, and cleanup on delete) and fits 100% with the **CSR Admin + PHP Static Generator** model.

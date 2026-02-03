# v0 Decisions (Locked)

**Extension:** `php-shared-hosting` (Posts-only)
**Version:** v0

This document locks down crucial high-level architectural decisions to ensure implementation consistency and avoid expensive bugs in shared hosting environments.

---

## D1) Preview Output Format
**Decision:** `POST /posts/{slug}/preview` returns a **full HTML document**.
- **ResponseType:** `text/html; charset=utf-8`
- The UI can open the preview in a new tab (using a Blob URL) without requiring additional templates.
**Rationale:** Avoids the "fragment vs. layout" contract issues that lead to inconsistent UI/template behavior.

---

## D2) Publish Single Rebuilds Index
**Decision:** `POST /posts/{slug}/publish` must regenerate:
- The specific post page: `public/site/posts/<slug>/index.html`
- **And** the main index: `public/site/index.html` (and `404.html` if enabled).
**Rationale:** Prevents "stale" indices and simplifies the system's state management.

---

## D3) Publish All as Canonical Build
**Decision:** `POST /publish` (`system.publishAll`) is the canonical build command.
- It always rebuilds the entire static output.
- Generates `public/site/index.html`, all post pages, and optional `404.html`.
**Rationale:** Provides a single, reliable build path for debugging and state recovery.

---

## D4) Default Deployment Mode
**Decision:** The default layout is **Mode A**:
- Document root = `public/` folder.
**Mode B** (single-root) remains supported as a fallback:
- Categorized as "best effort".
- Requires protecting `_app`, `_data`, and `_config` folders via `.htaccess` if available.
**Rationale:** Mode A is the cleanest and most secure configuration for routing and permissions.

---

## D5) Auth: `auth.me` Semantics
**Decision:** `GET /auth/me` does not fail silently.
- If not logged in → **401** + error envelope.
- If logged in → **200** + `ok:true`.
**Rationale:** Simplifies route-guard implementations and auth state management in the UI.

---

## D6) Storage Write Must Be Atomic
**Decision:** All writes to Markdown files and state must be **sufficiently atomic**:
- Use temporary files → rename/replace pattern.
- Use `flock` during writes whenever possible.
**Rationale:** Shared hosting is prone to partial writes; this prevents file corruption.

---

## D7) Uploads Hardening
**Decision:** The uploads folder (`public/uploads/`) must prevent script execution:
- Block `*.php`, `*.phtml`, etc. (via `.htaccess` if possible).
- Validate MIME types and extensions before saving.
- Save files with safe, sanitized names.
**Rationale:** This is the baseline security required for shared hosting environments.

---

## D8) Slug Rules: Server is Source of Truth
**Decision:** The server performs final slug normalization and validation.
- Normalization: lowercase, trim, collapse whitespace to dashes, collapse multiple dashes.
- Valid charset: `[a-z0-9-]`.
- Invalid input → **422** with `fieldErrors`.
**Rationale:** The client can assist with UX, but the server must enforce consistency and security.

---

## D9) Error Envelope is Always JSON
**Decision:** For endpoints that return `text/plain` or `text/html` on success, error responses (non-2xx) must still return:
- `Content-Type: application/json`
- Error envelope: `{ ok: false, error: {...} }`
**Rationale:** Facilitates error normalization in the runtime without requiring complex heuristics.

---

## D10) Config Split (Manifest vs Runtime Config)
**Decision:** Use two distinct configuration files:
- `config/manifest.json` → Version marker and resolved paths (non-secret).
- `config/app.config.php` → Runtime configuration (secrets, auth mode, options).
**Rationale:** Separates metadata from sensitive runtime configuration, benefiting both security and tooling.

---

## D11) Diagnostic Endpoints
**Decision:** Include two diagnostic endpoints:
- `GET /health` → `{ ok: true, data: { time, version } }`
- `GET /info` → `{ ok: true, data: { manifestVersion, pathsResolved, phpVersion } }`
**Rationale:** Significantly reduces debugging time in restrictive hosting environments.

---

## D12) v0 Feature Boundary
**Decision:** v0 is strictly **posts-only** with manual publishing.
- No general REST for internal apps (reserved for v1 via Backend DSL).
- No WebSocket support.
**Rationale:** Maintains focus and ensures the extension is localized and deployable quickly.

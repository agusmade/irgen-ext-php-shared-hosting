# Extension Public API v0 — `irgen-ext-php-shared-hosting`

**Status:** v0 (PoC-ready, developer-facing)
**Goal:** Provide a **preset/builder** compatible with irgen's two entry points: `frontend()` and `app()`.
**Principle:** The extension returns a **callback builder** (not a raw object), allowing DSL users to perform natural overrides.

---

## 1) Exports

### 1.1 Frontend (Admin Posts)
```ts
export function adminPreset(
  opts?: AdminPresetOptions
): (a: FrontendCallbackArgs) => void;
```

### 1.2 Advanced (Optional but recommended)
```ts
export function createAdminPreset(opts?: AdminPresetOptions): DeclFrontendApp;
export function applyAdminPreset(appDecl: DeclFrontendApp): (a: FrontendCallbackArgs) => void;
```
> `adminPreset(opts)` is shorthand for:
> `applyAdminPreset(createAdminPreset(opts))`

### 1.3 Backend (Reserved for v0, implemented in v1)
```ts
export function phpSharedHostingApp(
  opts?: PhpSharedHostingAppOptions
): (a: AppBuilder) => void;
```
> **v0 Note:** This export may not yet have an implementation. If it doesn't, do not export it yet to avoid providing a false API.

### 1.4 Combined (Optional sugar)
```ts
export function phpSharedHosting(
  opts?: CombinedOptions
): {
  frontend: (a: FrontendCallbackArgs) => void;
  app: (a: AppBuilder) => void;
};
```

---

## 2) `AdminPresetOptions`

```ts
export type AdminPresetOptions = {
  // Routing
  basePath?: string;          // default: "/admin"
  loginPath?: string;         // default: "/login" (relative to basePath)

  // DataSource
  adminApiBaseUrl?: string;   // default: "/admin-api"
  withCredentials?: boolean;  // default: true
  authStrategyId?: string;    // default: "cookieSession"
  csrfStrategyId?: string;    // default: (core default) or "doubleSubmitCookie" if used

  // UX / Branding
  appTitle?: string;          // default: "Admin Posts"
  navTitle?: string;          // optional
  layoutPreset?: string;      // default: "Admin"

  // Feature Toggles (v0)
  enablePreview?: boolean;    // default: true
  enableUpload?: boolean;     // default: true
  enablePublishAll?: boolean; // default: true

  // Customization Hook (Recommended)
  patch?: (decl: DeclFrontendApp) => void;
};
```

### Behavioral Rules
- `basePath` **must not** be baked into page route paths. Page paths stay relative: `/`, `/posts/:slug`, `/login`.
- `adminApiBaseUrl` is stored in `DataSource.baseUrl` as-is.
- `patch()` runs **after defaults are applied** and **before** returning/applying the declaration.

---

## 3) Return Shapes & Guarantees

### 3.1 `createAdminPreset()` returns `DeclFrontendApp`
The returned `DeclFrontendApp` **must include**:
- `basePath`
- `datasources[]` containing `adminApi`
- `operations[]` containing the required admin operations
- `pages[]` (or routes) forming a minimal admin app
- `requiredComponentKeys[]` listing all registry keys required by macros/components

### 3.2 `adminPreset()` / `applyAdminPreset()` Apply to Core Builder
When invoked with `FrontendCallbackArgs`, the builder must:
- Register the app into the current frontend build context.
- Not perform filesystem I/O.
- Not require a running PHP server.
- Remain deterministic and pure.

---

## 4) Required Operation IDs (v0 Admin App Contract)

The admin preset must define (at a minimum):

### Auth
- `auth.me`
- `auth.login`
- `auth.logout`

### Posts
- `posts.list`
- `posts.create` (Recommended; optional if supporting "create via new slug" in the editor)
- `posts.getRaw`
- `posts.saveRaw`

### Media
- `media.upload` (If `enableUpload=true`)

### Publish
- `system.publishAll` (If `enablePublishAll=true`)

### Preview (Optional)
- `posts.preview` (If `enablePreview=true`)

---

## 5) Required Macro/Component Keys

The preset must declare `requiredComponentKeys` including at least:
- `TablePage` (or your specific table macro key)
- `EditorPage` / `MarkdownEditorPage` (macro)
- `MarkdownEditor` (widget)
- `Toast` (if signals are used)
- `UploadButton` or `FileInput` (if upload is enabled)
- `AdminLayout` or `Layout:Admin` (if a layout preset is required)

---

## 6) Compatibility & Versioning (v0 Rules)

### 6.1 Semver Expectations
- v0 may evolve quickly, but **avoid renames** for exported function names.
- Prefer adding optional fields rather than changing existing semantics.

### 6.2 Metadata (Recommended)
The extension should attach:
- `decl.meta.generator = "irgen-ext-php-shared-hosting@x.y.z"`
- `decl.meta.presetId = "phpSharedHosting.adminPosts.v0"`
- `decl.meta.presetVersion = "0"`
- `decl.meta.coreMinVersion = "<min-irgen-version>"`

---

## 7) Example Usage Patterns

### Basic (Shorthand)
```ts
import { frontend } from "irgen";
import { adminPreset } from "irgen-ext-php-shared-hosting";

frontend("admin", adminPreset({ basePath: "/admin", adminApiBaseUrl: "/admin-api" }));
```

### With Core `FrontendOptions`
```ts
frontend("admin", { outDir: "dist/admin" }, adminPreset());
```

### Deep Override via `patch`
```ts
frontend("admin", adminPreset({
  patch(app) {
    app.name = "My Admin";
    // Inject extra pages, tweak operations, etc.
  }
}));
```

### Inspect then Apply
```ts
import { createAdminPreset, applyAdminPreset } from "irgen-ext-php-shared-hosting";

const decl = createAdminPreset({ basePath: "/admin" });
decl.pages[0].title = "Articles";

frontend("admin", applyAdminPreset(decl));
```

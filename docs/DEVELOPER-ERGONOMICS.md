# Developer Ergonomics: PHP Shared Hosting Extension

Given the irgen core signatures `frontend(name, optsOrFn, maybeFn)` and `app(name, optsOrFn, maybeFn)`, the `adminPreset` design **must not** return a raw application object to be passed directly. This is because the core entry point is a **builder callback** (or options + callback). Therefore, the extension should provide **helpers compatible with these entry points** rather than introducing a new format.

Below is the recommended design for maximum flexibility (supporting DSL overrides and future backend expansion).

---

## 1) Design Principle: Return an "Installer/Builder", Not a "Preset Object"

The extension should export functions that serve as arguments for the `frontend()` (or `app()`) callback, or helpers that explicitly produce `{opts, fn}`.

The desired User Experience (UX):
```ts
frontend("admin", adminPreset({...}));
```

Based on core signatures, `adminPreset({...})` must return:
- **A function:** `(a: FrontendCallbackArgs) => void` ✅ (not an object).

Additionally, for the options + callback version:
```ts
frontend("admin", { ... }, adminPreset({...}));
```
This remains valid since the third argument is a function.

---

## 2) Recommended Public API (Frontend)

### A) Preset as a Callback Function (Primary)
```ts
export function adminPreset(opts?: AdminPresetOptions): (a: FrontendCallbackArgs) => void;
```

**Usage:**
```ts
import { frontend } from "irgen";
import { adminPreset } from "irgen-ext-php-shared-hosting";

frontend("admin", adminPreset({ basePath: "/admin", adminApiBaseUrl: "/admin-api" }));
```
This is the most natural pattern as it plugs directly into the `frontend()` entry point.

### B) Factory Version for Inspection/Patching
Sometime users want to perform deep overrides (e.g., renaming pages, injecting operations). For this, provide:
```ts
export function createAdminPreset(opts?: AdminPresetOptions): DeclFrontendApp;
export function applyAdminPreset(app: DeclFrontendApp): (a: FrontendCallbackArgs) => void;
```

**Usage:**
```ts
const appDecl = createAdminPreset({ basePath: "/admin" });
appDecl.pages[0].title = "Articles"; // Custom override

frontend("admin", applyAdminPreset(appDecl));
```
This maintains the builder-callback pattern while providing room for modification.

---

## 3) DSL Override Patterns

There are two healthy levels of overrides:

### Level 1 Override: Via Core `FrontendOptions`
Users retain control over core options:
```ts
frontend("admin", { outDir: "dist/admin" }, adminPreset({ basePath: "/admin" }));
```

### Level 2 Override: Via Extension "After Hook"
Include a patch hook in the extension options:
```ts
type AdminPresetOptions = {
  basePath?: string;
  adminApiBaseUrl?: string;
  patch?: (decl: DeclFrontendApp) => void; // Official extension hook
};
```

**Usage:**
```ts
frontend("admin", adminPreset({
  basePath: "/admin",
  patch(decl) {
    decl.name = "My Admin";
    // Inject extra internal pages, etc.
  }
}));
```
This is safer than requiring the user to know the internal schema from the start.

---

## 4) Future-Proofing: Backend (App) Handling

For backend entry points, the same pattern applies:

### A) Backend Preset as a Callback
```ts
export function phpSharedHostingApp(opts?: PhpHostingAppOptions): (a: AppBuilder) => void;
```

**Usage:**
```ts
import { app } from "irgen";
import { phpSharedHostingApp } from "irgen-ext-php-shared-hosting";

app("site", phpSharedHostingApp({ mode: "A" }));
```

### B) Paired Presets (Frontend + Backend)
Provide a combined helper while still respecting the two entry points:
```ts
export function phpSharedHosting(opts?: CombinedOptions): {
  frontend: (a: FrontendCallbackArgs) => void;
  app: (a: AppBuilder) => void;
};
```

**Usage:**
```ts
const preset = phpSharedHosting({ basePath: "/admin" });

frontend("admin", preset.frontend);
app("site", preset.app);
```
This cleanly avoids "unifying" the entry points, providing a matched pair instead.

---

## 5) Important Detail: "Name" Belongs to the DSL User

Since `frontend(name, ...)` and `app(name, ...)` require a name, do not include `name` as a mandatory parameter in the preset. The preset should handle:
- `basePath`, `datasources`, `operations`, `pages`, `requiredComponentKeys`

The `name` remains the identifier for the build unit and output directory, which is best controlled by the DSL.

---

## 6) Final Extension API Recommendation (Summary)

Minimal suggested exports:
- `adminPreset(opts?) => (a) => void` ✅
- `createAdminPreset(opts?) => DeclFrontendApp` (Optional)
- `applyAdminPreset(decl) => (a) => void` (Optional)
- (v1) `phpSharedHostingApp(opts?) => (a) => void`

Benefits:
- Aligned with core entry points.
- Supports both light and extreme overrides.
- Allows the extension to evolve into backend support without changing usage style.

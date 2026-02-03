# Implementation Plan: irgen-ext-php-shared-hosting

## Overview

Create an irgen extension that generates a complete PHP-based blogging system deployable to shared hosting environments. The extension targets the "posts-only" use case with manual publishing workflow.

## User Review Required

> [!IMPORTANT]
> **Extension Architecture Decision**
> This extension will be a **standalone npm package** (`irgen-ext-php-shared-hosting`) that integrates with irgen's extension system. It will:
> - Export emitter functions that irgen can discover and use
> - Generate PHP backend code
> - **Emit admin app preset definition** (not React code directly)
> - The **irgen core frontend generator** will compile the preset into React bundle at `public/admin/`
> - Support both "Mode A" (separate public/ folder) and "Mode B" (single-root) deployments

> [!WARNING]
> **Scope Locked for v0**
> - Posts-only (no general CRUD/REST for internal apps)
> - Manual publish workflow (no auto-publish on save)
> - Cookie-based session auth only
> - No WebSocket support

## Proposed Changes

### [Extension Package Structure] ✅

#### [DONE] [package.json](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/package.json)
- ✅ Package name: `irgen-ext-php-shared-hosting`
- ✅ Main entry point for extension registration
- ✅ Dependencies: minimal (no runtime deps for generated code)
- ✅ Peer dependency: `irgen` (the main package)

#### [DONE] [src/index.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/index.ts)
- ✅ Extension registration and metadata
- ✅ Export emitter functions
- ✅ Target options schema definition

---

### [Core Emitter Logic] ✅

#### [DONE] [src/emitter/php-backend.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/emitter/php-backend.ts)
- ✅ Generate PHP application structure (`app/` folder)
- ✅ Emit router, auth, posts store, renderer, publisher modules
- ✅ Generate `public/admin-api/index.php` front controller
- ✅ Apply atomic write patterns and security hardening

#### [DONE] [src/emitter/admin-preset.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/emitter/admin-preset.ts)
- ✅ Generate **standard `DeclFrontendAppSchema` JSON** (compatible with irgen core v0.2.2)
- ✅ Use **Macro Components** (`TablePage`, `EditorPage`) for concise page definitions
- ✅ Use **Operation Binding** (`operationId`) for forms and actions
- ✅ Use **Universal Actions** (`onClick`) for buttons
- ✅ Define DataSource `adminApi` and Operations catalog
- ✅ Declare required UI component keys via `requiredComponentKeys`
- ✅ Ready to be consumed by irgen core's `frontend()` loader

#### [DONE] [src/emitter/config.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/emitter/config.ts)
- ✅ Generate `config/app.config.php`
- ✅ Generate `config/manifest.json` (File Manifest v0 marker)
- ✅ Resolve paths based on target options
- ✅ Create deployment README

#### [DONE] [src/emitter/htaccess.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/emitter/htaccess.ts)
- ✅ Generate `.htaccess` files for routing
- ✅ Protect non-public folders in Mode B
- ✅ Optional (can be disabled via target options)

---

### [PHP Templates & Modules] ✅

#### [DONE] [templates/php/](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/templates/php/)
Directory containing PHP code templates:
- ✅ `bootstrap.php` - Application bootstrap
- ✅ `router.php` - Simple router with `:param` support
- ✅ `http.php` - HTTP utilities (JSON/text response helpers)
- ✅ `session.php` - Cookie session management
- ✅ `posts_store.php` - Markdown file storage with atomic writes
- ✅ `renderer.php` - Base markdown to HTML rendering
- ✅ `publisher.php` - Static site generation logic
- ✅ `upload.php` - Media upload with security hardening

#### [DONE] [templates/php/admin-api-index.php](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/templates/php/admin-api-index.php)
- ✅ Front controller implementing all Admin API endpoints
- ✅ Routes: `/health`, `/info`, `/auth/*`, `/posts/*`, `/publish`, `/media`
- ✅ Follows Admin API Payload Spec v0 exactly

---

### [Operations Catalog Definition] ✅

#### [DONE] [src/catalog/operations.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/catalog/operations.ts)
Define all operations from Default Operation Catalog v0:
- ✅ `auth.me`, `auth.login`, `auth.logout`
- ✅ `posts.list`, `posts.create`, `posts.getRaw`, `posts.saveRaw`
- ✅ `posts.preview`, `posts.publish`
- ✅ `system.publishAll`, `system.health`, `system.info`
- ✅ `media.upload`

Each operation includes:
- ✅ HTTP method and path
- ✅ Request/response content types
- ✅ Description

---

### [Target Options Schema] ✅

#### [DONE] [src/index.ts](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/src/index.ts)
Define and validate target options:
```typescript
interface PhpSharedHostingOptions {
  deploymentMode: 'mode-a' | 'mode-b'; // default: 'mode-a'
  publicBasePath: string;              // default: '/'
  adminBasePath: string;               // default: '/admin/'
  adminApiBasePath: string;            // default: '/admin-api/'
  postsDir: string;                    // default: 'data/posts'
  uploadsDir: string;                  // default: 'public/uploads'
  generateHtaccess: boolean;           // default: true
  generate404: boolean;                // default: true
}
```

---

### [Build & Packaging] ✅

#### [DONE] [tsconfig.json](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/tsconfig.json)
- ✅ TypeScript configuration for extension build
- ✅ Output to `dist/` folder

#### [DONE] [.npmignore](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/.npmignore)
- ✅ Exclude source files, only publish `dist/` and templates

---

### [Documentation] ✅

#### [DONE] [README.md](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/README.md)
- ✅ Add user-facing documentation
- ✅ Installation guide
- ✅ Usage examples with irgen CLI
- ✅ Deployment checklist for shared hosting

#### [DONE] [CHANGELOG.md](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/CHANGELOG.md)
- ✅ Version history starting with v0.1.0

---

### [Testing] ✅

#### [DONE] [README.generated.md](file:///home/agusmade/project/ir-codegen/extensions/php-shared-hosting/templates/php/README.generated.md)
- ✅ Copy as `README.md` in generated output
- ✅ Test script for emitter logic
- ✅ Integration test generating sample output
- ✅ Verification of all expected files (including `README.md`)

## Verification Plan

### Automated Tests ✅
1. ✅ Run test script to verify emitter logic
2. ✅ Generate sample project to `test-output/`
3. ✅ Verify generated structure matches File Manifest v0 (19 files)
4. ✅ Check `config/manifest.json` contains correct metadata
5. ✅ Verify admin preset definition is correctly emitted
6. ⏳ Confirm core frontend generator compiles preset to `public/admin/` bundle (via User Land DSL)

### Manual Verification ⏳
1. ⏳ Deploy generated project to local PHP server (PHP 7.4+)
2. ⏳ Test admin login at `/admin/`
3. ⏳ Verify admin UI was built by core frontend generator (check bundle structure)
4. ⏳ Create, edit, preview, and publish a post
5. ⏳ Verify static site generation in `public/posts/`
6. ⏳ Test media upload
7. ⏳ Verify `.htaccess` routing works correctly

### Deployment Test ⏳
1. ⏳ Upload to actual shared hosting (cPanel or similar)
2. ⏳ Verify writable permissions on `data/posts/` and `public/uploads/`
3. ⏳ Run through full workflow: login → create post → publish → view public site

---

## Status: Extension v0.1.1 Complete ✅

**All core implementation complete!** Extension is ready for:
1. Consumption via standard irgen DSL (User Land)
2. Local PHP testing
3. npm publication
4. Shared hosting deployment testing

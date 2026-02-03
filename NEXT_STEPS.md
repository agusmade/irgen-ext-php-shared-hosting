# Next Steps: PHP Shared Hosting Extension

## Current Status ✅

The `irgen-ext-php-shared-hosting` extension **v0.1.1** is currently in "Hybrid App" alpha, supporting:
- ✅ **Multi-SPA Routing**: Host Admin and multiple User Apps on one account.
- ✅ **MySQL/PDO Store**: Secure database engine for business data.
- ✅ **Auto-REST API**: `entity()` to PHP controller mapping.
- ✅ **Premium Blog UI**: Refined CSS, RSS, and Sitemap.
- ✅ **Scaffolding**: `irgen init` support for the `php-blog` template.

## Roadmap & Next Actions

### 1. Complex Entity Support 🏗️
Current REST API is shallow (CRUD for flat entities).
- [ ] Support relations (`one-to-many`, `many-to-many`) in the generated PHP controllers.
- [ ] Automatic join handling for `list()` operations.
- [ ] Recursive deletion/soft-delete support.

### 2. Form Validation Sync 🛡️
- [ ] Sync `irgen` DSL validators (e.g., `email()`, `min(5)`) into the generated PHP `save()` method.
- [ ] Enhance PHP error messages to match the frontend expectations.

### 3. Real-world MySQL Stress Test ⚡
Current tests use mock/empty MySQL credentials.
- [ ] Perform full E2E testing on actual shared hosting (HostGator, Bluehost, etc.).
- [ ] Optimize PDO connection pooling for high-concurrency scenarios.

### 4. Developer Experience 🛠️
- [ ] Add `irgen check` specific rules for MySQL config validation.
- [ ] Improve PHP error logging to show in the Admin Dashboard.

## Immediate Priorities

1. **Relation Support** - Mapping related entities in the PHP emitter.
2. **Production Hardening** - Testing on actual LAMP shared hosting environments.
3. **Template Polish** - Adding more interactive macros to the `php-blog` template.

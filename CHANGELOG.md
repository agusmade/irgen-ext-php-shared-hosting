# Changelog - PHP Shared Hosting Extension

## [0.1.2] - 2026-02-04

### Bug Fixes
- **PHP 7.4 Compatibility**: Replaced modern PHP 8.0+ functions (`str_starts_with`, `str_ends_with`) with `substr` equivalents in `posts_store.php` to ensure compatibility with older shared hosting environments.
- **Scaffolding Logic**: Fixed `ENOTDIR` error by ensuring the generated `package.json` uses unambiguous CLI arguments and single entry point (`app.dsl.ts`).

## [0.1.1] - 2026-02-03

### New Features (The Hybrid Platform Release)
- **Hybrid App Support**: Seamlessly combine a public blog with custom internal application logic (React + PHP REST API).
- **Multi-App Routing**: Support for multiple React SPAs (e.g. Admin + User Portal) on the same shared hosting account. Master `.htaccess` is dynamically generated based on all detected apps and their `basePath`.
- **`appPreset`**: Specialized preset to quickly configure consumer-facing React apps to connect with the PHP REST API.
- **MySQL Integration**: Built-in PDO-based data layer for "Internal App" features, compatible with standard shared hosting.
- **Auto-generated REST API**: DSL `entity()` declarations are automatically mapped to secure PHP CRUD controllers under `/api/`.
- **Integrated Blogging**: Premium flat-file markdown system with RSS and Sitemap support.

### Enhancements
- **Admin Dashboard**: Refined CMS view with "System Status" and "Database Health" widgets.
- **Premium Aesthetics**: Polished default themes with modern typography, smoother transitions, and full dark-mode parity.
- **Health Checks**: Automatic `health.php` generation for monitoring.

## [0.1.0] - 2026-01-20
- Initial implementation of the PHP Shared Hosting backend and Admin UI preset.

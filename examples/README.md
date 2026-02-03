# PHP Shared Hosting Extension Examples

This directory contains example DSL files demonstrating how to build **Hybrid Apps** using the `irgen-ext-php-shared-hosting` extension.

## Concept: The Hybrid Platform 🐘

This extension transforms `irgen` from a static site generator into a full-stack platform:
1. **Public Blog**: A high-performance, SEO-friendly flat-file blog.
2. **Internal Admin**: A React-based CMS for managing posts.
3. **Custom WebApps**: Custom React applications connected to a generated PHP REST API (MySQL).

## Key Examples

### 1. Hybrid App (Recommended)
This is the most common use case. It sets up a blog, an admin panel, and an internal customer portal.

- **DSL Structure**: Split into `app.dsl.ts` (Data/Logic) and `ui.dsl.ts` (Frontend).
- **Features**: REST API, MySQL, and multiple SPAs.

### 2. Basic Blog
A minimalist setup for those who only need a simple blogging system without custom business logic.

### 3. REST-only Backend
Demonstrates using the extension solely as an API generator for existing React projects.

## How to Run

Use the `irgen` CLI with the extension flag. Ensure you point to both your logic and UI DSL files.

```bash
npx irgen \
  ./app.dsl.ts \
  ./ui.dsl.ts \
  --ext=php-shared-hosting \
  --targets=frontend,php-shared-hosting \
  --outDir=generated/my-project
```

The output structure will be:
- `generated/public/` -> All frontends (Blog, Admin, User App).
- `generated/api/`    -> The REST API endpoints.
- `generated/app/`    -> PHP business logic and utilities.

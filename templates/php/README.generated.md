# Generated Project (PHP Shared Hosting)

This folder contains the PHP backend and admin panel output produced by `irgen-ext-php-shared-hosting`.

## Next Steps (Local Test)

1) Build the admin panel (use base path)

```
cd frontend
npm install
npm run build -- --base=/admin/
```

2) Copy the admin build into the PHP public folder
   (If your generated frontend includes a postbuild hook, the copy happens automatically.)

```
rsync -a dist/ ../php-shared-hosting/public/admin/
```

3) Start a local PHP server (router already included)

```
cd php-shared-hosting/public
php -S localhost:8080 router.php
```

Open: `http://localhost:8080/admin/`

## Admin Routes (v0)

- `/admin/` posts list
- `/admin/posts/new` create post
- `/admin/posts/:slug` edit markdown (enter slug + markdown)

## Public Site Output (v0)

Publishing creates static HTML at:
- `/site/` (home + pagination)
- `/site/posts/<slug>/` (post page)
- `/site/tags/` and `/site/tags/<tag>/`
- `/site/feed.xml`

The theme assets live in `/site/assets/` and are copied from `/theme/` during publish.

To publish at the root (`/`), set `siteBasePath` to an empty string in `config/app.config.php`. The publisher will then write into `public/` instead of `public/site/`.


## Configure Admin Credentials

Edit `php-shared-hosting/config/app.config.php`:
- `auth.adminUser`
- `auth.adminPass`

## REST API + Auth + CORS

Quick checks:
- `GET /admin-api/health`
- `GET /admin-api/info`
- `POST /admin-api/auth/login` (form-urlencoded)
- `GET /admin-api/auth/me`

Enable CORS if your admin UI is served from a different origin:
1) Edit `config/app.config.php`
2) Set `options.cors.enabled = true`
3) Add your domain to `options.cors.allowedOrigins`

- If `/admin-api/health` returns HTML, your local router is serving the SPA instead of the API.
  Ensure the `router.php` checks `/admin-api` before `/admin`.

## Deployment Notes

Mode A (recommended): upload `public/` to `public_html`, place `app/`, `config/`, `data/`, `tmp/` above it.  
Mode B: upload everything to `public_html` (use the generated `.htaccess`).

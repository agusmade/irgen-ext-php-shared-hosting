# Default Theme v0 Specification

This document defines the default theme for version 0. It is designed to be lightweight, static-friendly, and easily extensible.

---

## 1) Theme Structure

```
theme/
  layout.php         # HTML skeleton
  home.php           # Index page (Page 1)
  listing.php        # Pagination and tag listing
  post.php           # Single post view
  tags-index.php     # Taxonomy index
  tag.php            # Posts filtered by tag
  partials/
    head.php
    header.php
    footer.php
    post-card.php
    pagination.php
    tag-pill.php
  assets/
    theme.css
    theme.js
```

---

## 2) Base Layout (`layout.php`)

```php
<?php
/** @var array $ctx */
/** @var string $contentHtml */

$basePath = $ctx["site"]["basePath"] ?? "";
$title = ($ctx["page"]["title"] ?? $ctx["site"]["title"] ?? "Site");
$siteTitle = ($ctx["site"]["title"] ?? "Site");
$fullTitle = $title ? ($title . " | " . $siteTitle) : $siteTitle;

$css = $ctx["assets"]["css"] ?? ($basePath . "/assets/theme.css");
$js  = $ctx["assets"]["js"]  ?? ($basePath . "/assets/theme.js");
?>
<!doctype html>
<html lang="en">
  <?php include __DIR__ . "/partials/head.php"; ?>
  <body>
    <?php include __DIR__ . "/partials/header.php"; ?>

    <main class="container">
      <?php if (!empty($ctx["page"]["title"])): ?>
        <header class="pageHeader">
          <h1><?= htmlspecialchars($ctx["page"]["title"]) ?></h1>
          <?php if (!empty($ctx["page"]["description"])): ?>
            <p class="lede"><?= htmlspecialchars($ctx["page"]["description"]) ?></p>
          <?php endif; ?>
        </header>
      <?php endif; ?>

      <?= $contentHtml ?>
    </main>

    <?php include __DIR__ . "/partials/footer.php"; ?>

    <?php if (!empty($js)): ?>
      <script src="<?= htmlspecialchars($js) ?>"></script>
    <?php endif; ?>
  </body>
</html>
```

---

## 3) Page Metadata (`partials/head.php`)

Handles minimal SEO and OpenGraph tags.

```php
<?php
/** @var array $ctx */
$basePath = $ctx["site"]["basePath"] ?? "";
$pageTitle = $ctx["page"]["title"] ?? ($ctx["site"]["title"] ?? "Site");
$siteTitle = $ctx["site"]["title"] ?? "Site";
$fullTitle = ($ctx["page"]["title"] ?? null) ? ($pageTitle . " | " . $siteTitle) : $siteTitle;

$desc = $ctx["page"]["description"] ?? ($ctx["site"]["tagline"] ?? "");
$canonical = $ctx["page"]["canonical"] ?? null;

$og = $ctx["seo"]["og"] ?? [];
?>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title><?= htmlspecialchars($fullTitle) ?></title>
  <?php if ($desc): ?><meta name="description" content="<?= htmlspecialchars($desc) ?>" /><?php endif; ?>
  <?php if ($canonical): ?><link rel="canonical" href="<?= htmlspecialchars($canonical) ?>" /><?php endif; ?>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="<?= htmlspecialchars($og["title"] ?? $pageTitle) ?>" />
  <meta property="og:description" content="<?= htmlspecialchars($og["description"] ?? $desc) ?>" />
  <?php if (isset($og["url"])): ?><meta property="og:url" content="<?= htmlspecialchars($og["url"]) ?>" /><?php endif; ?>
  <?php if (isset($og["image"])): ?><meta property="og:image" content="<?= htmlspecialchars($og["image"]) ?>" /><?php endif; ?>
  <link rel="stylesheet" href="<?= htmlspecialchars($ctx["assets"]["css"] ?? ($basePath . "/assets/theme.css")) ?>" />
</head>
```

---

## 4) Components

### Post Card (`partials/post-card.php`)
```php
<?php
/** @var array $postItem */
?>
<article class="postCard">
  <a class="postCardLink" href="<?= htmlspecialchars($postItem["url"] ?? "#") ?>">
    <?php if ($postItem["cover"]): ?>
      <div class="postCardCover">
        <img src="<?= htmlspecialchars($postItem["cover"]) ?>" alt="<?= htmlspecialchars($postItem["title"]) ?>" loading="lazy">
      </div>
    <?php endif; ?>
    <div class="postCardBody">
      <h2 class="postCardTitle"><?= htmlspecialchars($postItem["title"]) ?></h2>
      <p class="postCardSummary"><?= htmlspecialchars($postItem["summary"] ?? "") ?></p>
    </div>
  </a>
</article>
```

### Pagination (`partials/pagination.php`)
```php
<?php
$pg = $listing["pagination"] ?? null;
if (!$pg || ($pg["totalPages"] ?? 1) <= 1) return;
?>
<nav class="pagination">
  <div class="paginationInner">
    <?php if ($pg["prevUrl"]): ?>
      <a class="btn" href="<?= htmlspecialchars($pg["prevUrl"]) ?>">← Previous</a>
    <?php endif; ?>
    <span class="paginationInfo">Page <?= $pg["page"] ?> of <?= $pg["totalPages"] ?></span>
    <?php if ($pg["nextUrl"]): ?>
      <a class="btn" href="<?= htmlspecialchars($pg["nextUrl"]) ?>">Next →</a>
    <?php endif; ?>
  </div>
</nav>
```

---

## 5) Integration Logic

The PHP publisher connects these templates using the following patterns:
* **Single Post**: Pass `$ctx` + `$post` to `theme/post.php`.
* **Listings (Home/Tags)**: Pass `$ctx` + `$listing` to `theme/home.php` or `theme/listing.php`.
* **Taxonomy**: Pass `$ctx` + `$tagsIndex` to `theme/tags-index.php`.

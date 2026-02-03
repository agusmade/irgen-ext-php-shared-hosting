<?php
/** @var array $ctx */
$basePath = $ctx["site"]["basePath"] ?? "";
$css = $ctx["assets"]["css"] ?? ($basePath . "/assets/theme.css");

$pageTitle = $ctx["page"]["title"] ?? ($ctx["site"]["title"] ?? "Site");
$siteTitle = $ctx["site"]["title"] ?? "Site";
$fullTitle = ($ctx["page"]["title"] ?? null) ? ($pageTitle . " | " . $siteTitle) : $siteTitle;

$desc = $ctx["page"]["description"] ?? ($ctx["site"]["tagline"] ?? "");
$canonical = $ctx["page"]["canonical"] ?? null;

$og = $ctx["seo"]["og"] ?? [];
$ogTitle = $og["title"] ?? $pageTitle;
$ogDesc = $og["description"] ?? $desc;
$ogUrl = $og["url"] ?? ($canonical ?? "");
$ogImage = $og["image"] ?? null;
?>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />

  <title><?= htmlspecialchars($fullTitle) ?></title>

  <?php if ($desc): ?>
    <meta name="description" content="<?= htmlspecialchars($desc) ?>" />
  <?php endif; ?>

  <?php if ($canonical): ?>
    <link rel="canonical" href="<?= htmlspecialchars($canonical) ?>" />
  <?php endif; ?>

  <meta property="og:type" content="website" />
  <?php if ($ogTitle): ?><meta property="og:title" content="<?= htmlspecialchars($ogTitle) ?>" /><?php endif; ?>
  <?php if ($ogDesc): ?><meta property="og:description" content="<?= htmlspecialchars($ogDesc) ?>" /><?php endif; ?>
  <?php if ($ogUrl): ?><meta property="og:url" content="<?= htmlspecialchars($ogUrl) ?>" /><?php endif; ?>
  <?php if ($ogImage): ?><meta property="og:image" content="<?= htmlspecialchars($ogImage) ?>" /><?php endif; ?>

  <link rel="stylesheet" href="<?= htmlspecialchars($css) ?>" />
</head>

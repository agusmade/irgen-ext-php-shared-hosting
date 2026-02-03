<?php
/** @var array $ctx */
$site = $ctx["site"] ?? [];
$basePath = $site["basePath"] ?? "";
$nav = $site["nav"] ?? [
  ["label" => "Home", "href" => ($basePath ?: "/")],
  ["label" => "Tags", "href" => ($basePath . "/tags/")],
];
$homeHref = $basePath ?: "/";
?>
<header class="siteHeader">
  <div class="container headerInner">
    <a class="brand" href="<?= htmlspecialchars($homeHref) ?>">
      <span class="brandMark">■</span>
      <span class="brandText">
        <?= htmlspecialchars($site["title"] ?? "Site") ?>
        <?php if (!empty($site["tagline"])): ?>
          <span class="brandTagline"><?= htmlspecialchars($site["tagline"]) ?></span>
        <?php endif; ?>
      </span>
    </a>

    <nav class="nav">
      <?php foreach ($nav as $item): ?>
        <a class="navLink" href="<?= htmlspecialchars($item["href"]) ?>">
          <?= htmlspecialchars($item["label"]) ?>
        </a>
      <?php endforeach; ?>
      <a class="navLink subtle" href="<?= htmlspecialchars($basePath . "/feed.xml") ?>">RSS</a>
    </nav>

    <div class="headerTools">
      <button class="btn ghost" type="button" data-theme-toggle aria-label="Toggle theme">
        <span class="icon">~</span>
      </button>
    </div>
  </div>
</header>

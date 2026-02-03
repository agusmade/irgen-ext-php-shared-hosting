<?php
/** @var array $postItem */
$title = $postItem["title"] ?? "Untitled";
$url = $postItem["url"] ?? "#";
$summary = $postItem["summary"] ?? "";
$cover = $postItem["cover"] ?? null;
$publishedAt = $postItem["publishedAt"] ?? null;
$tags = $postItem["tags"] ?? [];
?>
<article class="postCard">
  <a class="postCardLink" href="<?= htmlspecialchars($url) ?>">
    <?php if ($cover): ?>
      <div class="postCardCover">
        <img src="<?= htmlspecialchars($cover) ?>" alt="<?= htmlspecialchars($title) ?>" loading="lazy">
      </div>
    <?php endif; ?>

    <div class="postCardBody">
      <div class="postCardTop">
        <?php if ($publishedAt): ?>
          <time class="postCardDate" datetime="<?= htmlspecialchars($publishedAt) ?>">
            <?= htmlspecialchars(substr($publishedAt, 0, 10)) ?>
          </time>
        <?php endif; ?>
      </div>

      <h2 class="postCardTitle"><?= htmlspecialchars($title) ?></h2>

      <?php if ($summary): ?>
        <p class="postCardSummary"><?= htmlspecialchars($summary) ?></p>
      <?php endif; ?>

      <?php if (!empty($tags)): ?>
        <div class="postCardTags">
          <?php foreach (array_slice($tags, 0, 3) as $t): ?>
            <span class="tagMini"><?= htmlspecialchars($t) ?></span>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
  </a>
</article>

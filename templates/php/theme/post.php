<?php
/** @var array $ctx */
/** @var array $post */
ob_start();

$cover = $post["cover"] ?? null;
$tags = $post["tags"] ?? [];
?>
<article class="post">
  <?php if ($cover): ?>
    <figure class="postCover">
      <img src="<?= htmlspecialchars($cover) ?>" alt="<?= htmlspecialchars($post["title"] ?? "") ?>" loading="lazy">
    </figure>
  <?php endif; ?>

  <div class="postMeta">
    <?php if (!empty($post["publishedAt"])): ?>
      <time datetime="<?= htmlspecialchars($post["publishedAt"]) ?>">
        <?= htmlspecialchars(substr($post["publishedAt"], 0, 10)) ?>
      </time>
    <?php endif; ?>
    <?php if (!empty($post["author"])): ?>
      <span class="dot">*</span>
      <span><?= htmlspecialchars($post["author"]) ?></span>
    <?php endif; ?>
  </div>

  <?php if (!empty($tags)): ?>
    <div class="tagRow">
      <?php foreach ($tags as $t): ?>
        <?php $tag = $t; include __DIR__ . "/partials/tag-pill.php"; ?>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>

  <?php if (!empty($post["summary"])): ?>
    <p class="postSummary"><?= htmlspecialchars($post["summary"]) ?></p>
  <?php endif; ?>

  <div class="prose">
    <?= $post["html"] ?? "" ?>
  </div>

  <hr class="divider" />

  <div class="postEnd">
    <a class="btn secondary" href="<?= htmlspecialchars(($ctx["site"]["basePath"] ?? "") ?: "/") ?>"><- Kembali</a>
  </div>
</article>
<?php
$contentHtml = ob_get_clean();
include __DIR__ . "/layout.php";

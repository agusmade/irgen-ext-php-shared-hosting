<?php
/** @var array $ctx */
/** @var array $tagsIndex */
ob_start();
?>
<section class="tagsIndex">
  <div class="card">
    <div class="cardTitle">Semua Tag</div>
    <div class="tagCloud">
      <?php foreach (($tagsIndex ?? []) as $t): ?>
        <a class="tagChip" href="<?= htmlspecialchars($t["url"]) ?>">
          <span class="tagChipText"><?= htmlspecialchars($t["tag"]) ?></span>
          <span class="tagChipCount"><?= (int)($t["count"] ?? 0) ?></span>
        </a>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php
$contentHtml = ob_get_clean();
include __DIR__ . "/layout.php";

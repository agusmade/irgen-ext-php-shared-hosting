<?php
/** @var array $ctx */
/** @var array $listing */
ob_start();
?>
<section class="listing">
  <div class="listingGrid">
    <?php foreach (($listing["items"] ?? []) as $it): ?>
      <?php $postItem = $it; include __DIR__ . "/partials/post-card.php"; ?>
    <?php endforeach; ?>
  </div>

  <?php include __DIR__ . "/partials/pagination.php"; ?>
</section>
<?php
$contentHtml = ob_get_clean();
include __DIR__ . "/layout.php";

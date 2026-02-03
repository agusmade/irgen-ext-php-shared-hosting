<?php
$pg = $listing["pagination"] ?? null;
if (!$pg) return;

$page = (int)($pg["page"] ?? 1);
$totalPages = (int)($pg["totalPages"] ?? 1);
$prevUrl = $pg["prevUrl"] ?? null;
$nextUrl = $pg["nextUrl"] ?? null;

if ($totalPages <= 1) return;
?>
<nav class="pagination" aria-label="Pagination">
  <div class="paginationInner">
    <?php if ($prevUrl): ?>
      <a class="btn secondary" href="<?= htmlspecialchars($prevUrl) ?>"><- Prev</a>
    <?php else: ?>
      <span class="btn secondary disabled"><- Prev</span>
    <?php endif; ?>

    <div class="paginationInfo">
      Page <?= $page ?> / <?= $totalPages ?>
    </div>

    <?php if ($nextUrl): ?>
      <a class="btn secondary" href="<?= htmlspecialchars($nextUrl) ?>">Next -></a>
    <?php else: ?>
      <span class="btn secondary disabled">Next -></span>
    <?php endif; ?>
  </div>
</nav>

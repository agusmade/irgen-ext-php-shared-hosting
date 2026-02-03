<?php
/** @var array $ctx */
/** @var string $contentHtml */

$basePath = $ctx["site"]["basePath"] ?? "";
$title = $ctx["page"]["title"] ?? ($ctx["site"]["title"] ?? "Site");
$siteTitle = $ctx["site"]["title"] ?? "Site";
$fullTitle = $title ? ($title . " | " . $siteTitle) : $siteTitle;

$css = $ctx["assets"]["css"] ?? ($basePath . "/assets/theme.css");
$js = $ctx["assets"]["js"] ?? ($basePath . "/assets/theme.js");
?>
<!doctype html>
<html lang="id">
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

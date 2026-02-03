<?php
/** @var string $tag */
/** @var array $ctx */
$basePath = $ctx["site"]["basePath"] ?? "";
$tagSlug = strtolower(trim($tag));
$tagSlug = preg_replace('/[^a-z0-9]+/', '-', $tagSlug);
$tagSlug = trim($tagSlug, '-');
$url = $basePath . "/tags/" . $tagSlug . "/";
?>
<a class="tagPill" href="<?= htmlspecialchars($url) ?>">#<?= htmlspecialchars($tag) ?></a>

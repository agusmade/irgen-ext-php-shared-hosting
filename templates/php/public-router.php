<?php
declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
$root = dirname(__DIR__); // /public -> project root

$appConfigPath = $root . '/config/app.config.php';
$app = file_exists($appConfigPath) ? require $appConfigPath : [];

$adminBase = rtrim((string)($app['paths']['adminBasePath'] ?? '/admin/'), '/');
$adminApiBase = rtrim((string)($app['paths']['adminApiBasePath'] ?? '/admin-api/'), '/');
$siteBase = $app['site']['basePath'] ?? ($app['options']['siteBasePath'] ?? '/site');
$siteBase = rtrim((string)$siteBase, '/');
$siteBase = ($siteBase === '') ? '' : $siteBase;
$siteRoot = ($siteBase === '') ? __DIR__ : (__DIR__ . $siteBase);

if ($path !== '/' && file_exists(__DIR__ . $path) && !is_dir(__DIR__ . $path)) {
  return false;
}

if (strpos($path, $adminApiBase) === 0) {
  require __DIR__ . '/admin-api/index.php';
  return true;
}

if (strpos($path, $adminBase) === 0) {
  $index = __DIR__ . $adminBase . '/index.html';
  if (file_exists($index)) {
    readfile($index);
    return true;
  }
}

// Public site root and assets
if ($siteBase === '') {
  if ($path === '/' || $path === '') {
    $file = $siteRoot . '/index.html';
    if (file_exists($file)) { readfile($file); return true; }
  }
  if (strpos($path, '/posts/') === 0 || strpos($path, '/tags/') === 0 || $path === '/feed.xml') {
    $file = $siteRoot . $path;
    if (is_dir($file)) $file .= '/index.html';
    if (file_exists($file)) { readfile($file); return true; }
  }
  if (strpos($path, '/assets/') === 0) {
    $file = $siteRoot . $path;
    if (file_exists($file)) { readfile($file); return true; }
  }
} else if (strpos($path, $siteBase) === 0) {
  $file = $siteRoot . substr($path, strlen($siteBase));
  if (is_dir($file)) $file .= '/index.html';
  if (file_exists($file)) { readfile($file); return true; }
}

http_response_code(404);
header('Content-Type: application/json');
echo json_encode(['ok' => false, 'error' => ['code' => 'NOT_FOUND', 'message' => 'Route not found']]);

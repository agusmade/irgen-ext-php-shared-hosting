<?php
declare(strict_types=1);

namespace App;

function load_config(): array
{
  $root = dirname(__DIR__); // /app -> project root

  $appConfigPath = $root . '/config/app.config.php';
  $manifestPath = $root . '/config/manifest.json';

  $app = file_exists($appConfigPath) ? require $appConfigPath : [];
  $manifest = [];
  if (file_exists($manifestPath)) {
    $json = file_get_contents($manifestPath);
    $manifest = is_string($json) ? (json_decode($json, true) ?: []) : [];
  }

  $siteBasePath = $app['site']['basePath'] ?? $app['options']['siteBasePath'] ?? '/site';
  $siteBasePath = rtrim((string) $siteBasePath, '/');
  $siteBasePath = ($siteBasePath === '') ? '' : $siteBasePath;
  $siteDir = ($siteBasePath === '') ? ($root . '/public') : ($root . '/public' . $siteBasePath);

  // Resolve paths
  $paths = [
    'projectRoot' => $root,
    'publicRoot' => $root . '/public',
    'dataPostsDir' => $root . '/' . ($app['paths']['postsDir'] ?? 'data/posts'),
    'uploadsDir' => $root . '/' . ($app['paths']['uploadsDir'] ?? 'public/uploads'),
    'tmpDir' => $root . '/' . ($app['paths']['tmpDir'] ?? 'tmp'),
    'adminApiBasePath' => $app['paths']['adminApiBasePath'] ?? '/admin-api',
    'themeDir' => $root . '/theme',
    'siteDir' => $siteDir,
    'siteAssetsDir' => $siteDir . '/assets',
  ];

  return [
    'app' => $app['app'] ?? [],
    'site' => $app['site'] ?? [],
    'auth' => $app['auth'] ?? [],
    'paths' => $paths,
    'manifest' => $manifest,
    'options' => $app['options'] ?? [],
    'db' => $app['db'] ?? [],
  ];
}

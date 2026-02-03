<?php
declare(strict_types=1);

namespace App\Posts;

use App\Utils\Http;

final class PostsStore
{
  private const RESERVED_SLUGS = [
    'index',
    'posts',
    'tags',
    'assets',
    'uploads',
    'api',
    'admin',
    'public',
    'site',
    'favicon',
    'sitemap',
    'feed',
    'rss',
  ];

  public static function posts_dir(array $config): string
  {
    return (string) $config['paths']['dataPostsDir'];
  }

  public static function list_posts(array $config, string $q, string $status, int $page, int $limit, ?array &$meta): array
  {
    $items = self::collect_posts($config);
    if ($q !== '') {
      $items = array_filter($items, function ($item) use ($q) {
        $hay = strtolower((string) ($item['slug'] ?? '') . ' ' . (string) ($item['title'] ?? ''));
        return strpos($hay, strtolower($q)) !== false;
      });
    }
    if ($status !== '' && $status !== 'all') {
      $items = array_filter($items, function ($item) use ($status) {
        return ($item['status'] ?? 'draft') === $status;
      });
    }

    $items = array_values($items);
    usort($items, function ($a, $b) {
      $ta = strtotime((string) ($a['updatedAt'] ?? '')) ?: 0;
      $tb = strtotime((string) ($b['updatedAt'] ?? '')) ?: 0;
      return $tb <=> $ta;
    });

    // naive pagination
    $total = count($items);
    $page = max(1, $page);
    $limit = max(1, min(200, $limit));
    $offset = ($page - 1) * $limit;
    $items = array_slice($items, $offset, $limit);

    $meta = ['page' => $page, 'limit' => $limit, 'total' => $total];
    return $items;
  }

  public static function normalize_slug(string $slug): string
  {
    $s = strtolower(trim($slug));
    $s = preg_replace('/\s+/', '-', $s);
    $s = preg_replace('/-+/', '-', $s);
    $s = preg_replace('/[^a-z0-9\-]/', '', $s);
    return (string) $s;
  }

  public static function validate_slug(string $slug): ?string
  {
    if ($slug === '')
      return 'Invalid slug';
    if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug))
      return 'Only a-z0-9- allowed';
    if (in_array($slug, self::RESERVED_SLUGS, true))
      return 'Reserved slug';
    return null;
  }

  public static function split_frontmatter(string $raw): array
  {
    $lines = preg_split('/\r?\n/', $raw);
    if (!$lines || trim((string) $lines[0]) !== '---') {
      return ['meta' => [], 'body' => $raw];
    }

    $metaLines = [];
    $i = 1;
    for (; $i < count($lines); $i++) {
      if (trim((string) $lines[$i]) === '---') {
        $i++;
        break;
      }
      $metaLines[] = (string) $lines[$i];
    }

    if ($i === 1) {
      return ['meta' => [], 'body' => $raw];
    }

    $meta = [];
    foreach ($metaLines as $line) {
      $line = trim($line);
      if ($line === '' || strpos($line, ':') === false)
        continue;
      [$key, $val] = array_map('trim', explode(':', $line, 2));
      $meta[$key] = self::parse_yaml_value($val);
    }

    $body = implode("\n", array_slice($lines, $i));
    return ['meta' => $meta, 'body' => $body];
  }

  private static function parse_yaml_value(string $val)
  {
    $v = trim($val);
    if ($v === '' || strtolower($v) === 'null')
      return null;
    if ($v === 'true')
      return true;
    if ($v === 'false')
      return false;
    if (preg_match('/^\[(.*)\]$/', $v, $m)) {
      $inner = trim($m[1]);
      if ($inner === '')
        return [];
      $parts = array_map('trim', explode(',', $inner));
      return array_values(array_map(function ($p) {
        return self::parse_yaml_value($p);
      }, $parts));
    }
    if ((substr($v, 0, 1) === '"' && substr($v, -1) === '"') || (substr($v, 0, 1) === "'" && substr($v, -1) === "'")) {
      return substr($v, 1, -1);
    }
    return $v;
  }

  public static function build_frontmatter(array $meta): string
  {
    $ordered = [
      'title',
      'slug',
      'status',
      'updatedAt',
      'publishedAt',
      'tags',
      'summary',
      'cover',
      'canonical',
      'author',
    ];
    $lines = [];
    foreach ($ordered as $key) {
      if (!array_key_exists($key, $meta))
        continue;
      $lines[] = $key . ': ' . self::yaml_encode_value($meta[$key]);
    }
    return implode("\n", $lines);
  }

  private static function yaml_encode_value($val): string
  {
    if ($val === null)
      return 'null';
    if (is_bool($val))
      return $val ? 'true' : 'false';
    if (is_array($val)) {
      $items = array_map(function ($v) {
        return self::yaml_encode_value($v);
      }, $val);
      return '[' . implode(', ', $items) . ']';
    }
    $s = (string) $val;
    return json_encode($s, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  }

  public static function compose_markdown(array $meta, string $body): string
  {
    $fm = self::build_frontmatter($meta);
    $body = ltrim($body, "\n");
    return "---\n" . $fm . "\n---\n" . $body;
  }

  public static function collect_posts(array $config): array
  {
    $dir = self::posts_dir($config);
    if (!is_dir($dir))
      @mkdir($dir, 0775, true);

    $files = glob($dir . '/*.md') ?: [];
    $items = [];

    foreach ($files as $f) {
      $slug = basename($f, '.md');
      $raw = file_get_contents($f);
      $parts = self::split_frontmatter(is_string($raw) ? $raw : '');
      $meta = $parts['meta'];

      $updatedAt = isset($meta['updatedAt']) ? (string) $meta['updatedAt'] : gmdate('c', (int) @filemtime($f));
      $status = isset($meta['status']) ? (string) $meta['status'] : 'draft';

      $items[] = [
        'slug' => $meta['slug'] ?? $slug,
        'title' => $meta['title'] ?? $slug,
        'updatedAt' => $updatedAt,
        'publishedAt' => $meta['publishedAt'] ?? null,
        'status' => $status,
        'tags' => $meta['tags'] ?? [],
        'summary' => $meta['summary'] ?? null,
        'cover' => $meta['cover'] ?? null,
        'canonical' => $meta['canonical'] ?? null,
        'author' => $meta['author'] ?? null,
      ];
    }

    return $items;
  }

  public static function get_raw(array $config, string $slug): ?string
  {
    $slug = self::normalize_slug($slug);
    if ($slug === '')
      return null;
    $path = self::posts_dir($config) . '/' . $slug . '.md';
    if (!is_file($path))
      return null;
    $txt = file_get_contents($path);
    return is_string($txt) ? $txt : '';
  }

  public static function atomic_write(string $path, string $content, string $tmpDir): array
  {
    if (!is_dir($tmpDir)) {
      if (!@mkdir($tmpDir, 0775, true)) {
        return ['ok' => false, 'error' => 'Could not create tmp directory: ' . $tmpDir];
      }
    }
    $tmp = rtrim($tmpDir, '/') . '/tmp_' . uniqid('', true) . '.md';

    $fp = @fopen($tmp, 'wb');
    if (!$fp) {
      $err = error_get_last();
      return ['ok' => false, 'error' => 'Could not open tmp file for writing: ' . ($err['message'] ?? 'unknown')];
    }

    // best effort lock
    @flock($fp, LOCK_EX);
    fwrite($fp, $content);
    fflush($fp);
    @flock($fp, LOCK_UN);
    fclose($fp);

    if (!@rename($tmp, $path)) {
      $err = error_get_last();
      @unlink($tmp);
      return ['ok' => false, 'error' => 'Could not rename tmp file to destination: ' . ($err['message'] ?? 'unknown')];
    }

    return ['ok' => true];
  }

  public static function save_raw(array $config, string $slug, string $markdown): array
  {
    $slug = self::normalize_slug($slug);
    $err = self::validate_slug($slug);
    if ($err !== null) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Invalid slug',
            'fieldErrors' => [['field' => 'slug', 'message' => $err]],
          ],
        ],
      ];
    }

    $dir = self::posts_dir($config);
    if (!is_dir($dir))
      @mkdir($dir, 0775, true);

    $path = $dir . '/' . $slug . '.md';
    $parts = self::split_frontmatter($markdown);
    $meta = $parts['meta'];
    $body = $parts['body'];

    if (empty($meta)) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Frontmatter required',
            'fieldErrors' => [['field' => 'frontmatter', 'message' => 'Frontmatter required']],
          ],
        ],
      ];
    }

    $meta['slug'] = $slug;
    if (empty($meta['title'])) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Title is required',
            'fieldErrors' => [['field' => 'title', 'message' => 'Required']],
          ],
        ],
      ];
    }
    if (empty($meta['status'])) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Status is required',
            'fieldErrors' => [['field' => 'status', 'message' => 'Required']],
          ],
        ],
      ];
    }
    $meta['updatedAt'] = gmdate('c');
    $existing = is_file($path) ? (string) file_get_contents($path) : '';
    if ($existing !== '') {
      $prev = self::split_frontmatter($existing);
      if (array_key_exists('publishedAt', $prev['meta'])) {
        $meta['publishedAt'] = $prev['meta']['publishedAt'];
      }
    }
    if (!isset($meta['publishedAt']))
      $meta['publishedAt'] = null;
    if (!isset($meta['tags']))
      $meta['tags'] = [];

    $markdownOut = self::compose_markdown($meta, $body);
    $res = self::atomic_write($path, $markdownOut, (string) $config['paths']['tmpDir']);

    if (!$res['ok']) {
      return [
        'ok' => false,
        'status' => 500,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'INTERNAL',
            'message' => 'Failed to write file: ' . $res['error'],
            'details' => ['path' => $path],
          ],
        ],
      ];
    }

    return [
      'ok' => true,
      'status' => 200,
      'payload' => [
        'ok' => true,
        'data' => [
          'slug' => $slug,
          'updatedAt' => $meta['updatedAt'],
        ],
      ],
    ];
  }

  public static function create_post(array $config, string $slug, string $title, string $markdown): array
  {
    $slug = $slug !== '' ? self::normalize_slug($slug) : '';
    if ($slug === '') {
      // minimal slug generation
      $slug = 'post-' . gmdate('Ymd-His');
    }
    $err = self::validate_slug($slug);
    if ($err !== null) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Invalid slug',
            'fieldErrors' => [['field' => 'slug', 'message' => $err]],
          ],
        ],
      ];
    }

    $path = self::posts_dir($config) . '/' . $slug . '.md';
    if (is_file($path)) {
      return [
        'ok' => false,
        'status' => 409,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'CONFLICT',
            'message' => 'Slug already exists',
            'details' => ['slug' => $slug],
          ],
        ],
      ];
    }

    $parts = self::split_frontmatter($markdown);
    $meta = $parts['meta'];
    $body = $parts['body'];

    $meta['slug'] = $slug;
    $meta['title'] = $title !== '' ? $title : ($meta['title'] ?? '');
    if ($meta['title'] === '') {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Title is required',
            'fieldErrors' => [['field' => 'title', 'message' => 'Required']],
          ],
        ],
      ];
    }
    $meta['status'] = $meta['status'] ?? 'draft';
    $meta['updatedAt'] = gmdate('c');
    if (!isset($meta['publishedAt']))
      $meta['publishedAt'] = null;
    if (!isset($meta['tags']))
      $meta['tags'] = [];

    $body = $body !== '' ? $body : "# " . $meta['title'] . "\n";
    $content = self::compose_markdown($meta, $body);
    $save = self::save_raw($config, $slug, $content);
    if ($save['ok'] !== true)
      return $save;

    return [
      'ok' => true,
      'status' => 201,
      'payload' => [
        'ok' => true,
        'data' => ['slug' => $slug, 'created' => true],
      ],
    ];
  }

  public static function delete_post(array $config, string $slug): array
  {
    $slug = self::normalize_slug($slug);
    $err = self::validate_slug($slug);
    if ($err !== null) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'Invalid slug',
            'fieldErrors' => [['field' => 'slug', 'message' => $err]],
          ],
        ],
      ];
    }

    $path = self::posts_dir($config) . '/' . $slug . '.md';
    if (!is_file($path)) {
      return [
        'ok' => false,
        'status' => 404,
        'payload' => ['ok' => false, 'error' => ['code' => 'NOT_FOUND', 'message' => 'Post not found']],
      ];
    }

    @unlink($path);
    $sitePath = rtrim((string) $config['paths']['publicRoot'], '/') . '/site/posts/' . $slug;
    if (is_dir($sitePath)) {
      $files = new \RecursiveIteratorIterator(
        new \RecursiveDirectoryIterator($sitePath, \FilesystemIterator::SKIP_DOTS),
        \RecursiveIteratorIterator::CHILD_FIRST
      );
      foreach ($files as $file) {
        if ($file->isDir()) {
          @rmdir($file->getRealPath());
        } else {
          @unlink($file->getRealPath());
        }
      }
      @rmdir($sitePath);
    }
    Publisher::rebuild_index($config);
    return [
      'ok' => true,
      'status' => 200,
      'payload' => [
        'ok' => true,
        'data' => ['slug' => $slug, 'deleted' => true],
      ],
    ];
  }
}

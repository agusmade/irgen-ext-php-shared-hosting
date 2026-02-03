<?php
declare(strict_types=1);

namespace App\Posts;

final class Publisher {
  private static function site_dir(array $config): string {
    return $config['paths']['siteDir'] ?? (rtrim((string)$config['paths']['publicRoot'], '/') . '/site');
  }

  private static function site_assets_dir(array $config): string {
    return $config['paths']['siteAssetsDir'] ?? (self::site_dir($config) . '/assets');
  }

  private static function theme_dir(array $config): string {
    return $config['paths']['themeDir'] ?? (rtrim((string)$config['paths']['projectRoot'], '/') . '/theme');
  }

  private static function site_config(array $config): array {
    $site = $config['site'] ?? [];
    $opts = $config['options'] ?? [];
    $appTitle = $config['app']['siteTitle'] ?? 'My Blog';

    $basePath = $site['basePath'] ?? ($opts['siteBasePath'] ?? '/site');
    $basePath = rtrim((string)$basePath, '/');
    if ($basePath === '') $basePath = '';

    $baseUrl = $site['baseUrl'] ?? ($opts['siteBaseUrl'] ?? '');
    $baseUrl = rtrim((string)$baseUrl, '/');

    $pageSize = (int)($site['pageSize'] ?? ($opts['indexPageSize'] ?? 10));
    $tagline = $site['tagline'] ?? ($opts['siteTagline'] ?? '');

    $nav = $site['nav'] ?? [];
    if (!is_array($nav) || count($nav) === 0) {
      $nav = [
        ['label' => 'Home', 'href' => ($basePath !== '' ? $basePath . '/' : '/')],
        ['label' => 'Tags', 'href' => ($basePath !== '' ? $basePath . '/tags/' : '/tags/')],
      ];
    }

    return [
      'title' => $site['title'] ?? $appTitle,
      'tagline' => $tagline,
      'baseUrl' => $baseUrl,
      'basePath' => $basePath,
      'pageSize' => $pageSize > 0 ? $pageSize : 10,
      'nav' => $nav,
    ];
  }

  private static function write_file(string $path, string $content): bool {
    $dir = dirname($path);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    return @file_put_contents($path, $content) !== false;
  }

  private static function copy_file(string $src, string $dest): void {
    if (!is_file($src)) return;
    $dir = dirname($dest);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    @copy($src, $dest);
  }

  private static function copy_theme_assets(array $config): void {
    $themeDir = self::theme_dir($config);
    $assetsDir = self::site_assets_dir($config);
    self::copy_file($themeDir . '/assets/theme.css', $assetsDir . '/theme.css');
    self::copy_file($themeDir . '/assets/theme.js', $assetsDir . '/theme.js');
  }

  private static function normalize_tag_slug(string $tag): string {
    $slug = strtolower(trim($tag));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    return trim((string)$slug, '-');
  }

  private static function post_url(array $site, string $slug): string {
    $base = $site['basePath'] ?? '';
    return ($base !== '' ? $base : '') . '/posts/' . $slug . '/';
  }

  private static function page_url(array $site, int $page): string {
    $base = $site['basePath'] ?? '';
    if ($page <= 1) return ($base !== '' ? $base : '') . '/';
    return ($base !== '' ? $base : '') . '/page/' . $page . '/';
  }

  private static function tag_url(array $site, string $tagSlug, int $page = 1): string {
    $base = $site['basePath'] ?? '';
    $base = ($base !== '' ? $base : '');
    if ($page <= 1) return $base . '/tags/' . $tagSlug . '/';
    return $base . '/tags/' . $tagSlug . '/page/' . $page . '/';
  }

  private static function absolute_url(array $site, string $url): string {
    $baseUrl = $site['baseUrl'] ?? '';
    if ($baseUrl === '') return $url;
    return rtrim($baseUrl, '/') . $url;
  }

  private static function render_template(string $themeDir, string $templateFile, array $vars): string {
    extract($vars);
    ob_start();
    include $themeDir . '/' . $templateFile;
    return ob_get_clean();
  }

  private static function build_ctx(array $site, array $page): array {
    $base = $site['basePath'] ?? '';
    $assets = [
      'css' => ($base !== '' ? $base : '') . '/assets/theme.css',
      'js' => ($base !== '' ? $base : '') . '/assets/theme.js',
    ];
    $pageData = [
      'kind' => $page['kind'] ?? 'home',
      'title' => $page['title'] ?? null,
      'description' => $page['description'] ?? '',
      'url' => $page['url'] ?? ($base !== '' ? $base : '') . '/',
      'canonical' => $page['canonical'] ?? null,
    ];
    $seo = [
      'og' => [
        'title' => $page['title'] ?? ($site['title'] ?? 'Site'),
        'description' => $page['description'] ?? ($site['tagline'] ?? ''),
        'url' => $page['canonical'] ?? '',
        'image' => $page['ogImage'] ?? null,
      ],
    ];
    return [
      'site' => $site,
      'page' => $pageData,
      'seo' => $seo,
      'assets' => $assets,
    ];
  }

  private static function summarize_markdown(string $markdown, int $maxLen = 180): string {
    $txt = preg_replace('/```.*?```/s', ' ', $markdown);
    $txt = preg_replace('/[#>*_`\\-]/', ' ', (string)$txt);
    $txt = preg_replace('/\\s+/', ' ', (string)$txt);
    $txt = trim((string)$txt);
    if ($txt === '') return '';
    return strlen($txt) > $maxLen ? (substr($txt, 0, $maxLen) . '...') : $txt;
  }

  private static function build_rss(array $site, array $items): string {
    $title = htmlspecialchars($site['title'] ?? 'Site', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $desc = htmlspecialchars($site['tagline'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $link = self::absolute_url($site, ($site['basePath'] ?? '') . '/');

    $rssItems = '';
    foreach (array_slice($items, 0, 20) as $it) {
      $itemTitle = htmlspecialchars($it['title'] ?? $it['slug'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
      $itemUrl = self::absolute_url($site, $it['url'] ?? '');
      $itemDesc = htmlspecialchars($it['summary'] ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
      $pub = $it['publishedAt'] ?? $it['updatedAt'] ?? null;
      $pubDate = $pub ? gmdate('r', strtotime((string)$pub)) : gmdate('r');
      $rssItems .= "<item>\n";
      $rssItems .= "  <title>{$itemTitle}</title>\n";
      $rssItems .= "  <link>{$itemUrl}</link>\n";
      $rssItems .= "  <guid>{$itemUrl}</guid>\n";
      if ($itemDesc !== '') $rssItems .= "  <description>{$itemDesc}</description>\n";
      $rssItems .= "  <pubDate>{$pubDate}</pubDate>\n";
      $rssItems .= "</item>\n";
    }

    return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" .
      "<rss version=\"2.0\">\n" .
      "<channel>\n" .
      "  <title>{$title}</title>\n" .
      "  <link>{$link}</link>\n" .
      "  <description>{$desc}</description>\n" .
      $rssItems .
      "</channel>\n" .
      "</rss>";
  }

  public static function render_post_page(array $config, array $meta, string $bodyHtml): string {
    $site = self::site_config($config);
    $themeDir = self::theme_dir($config);

    $slug = $meta['slug'] ?? '';
    $url = self::post_url($site, $slug);
    $summary = $meta['summary'] ?? '';
    $canonical = $meta['canonical'] ?? self::absolute_url($site, $url);

    $ctx = self::build_ctx($site, [
      'kind' => 'post',
      'title' => $meta['title'] ?? $slug,
      'description' => $summary,
      'url' => $url,
      'canonical' => $canonical,
      'ogImage' => $meta['cover'] ? self::absolute_url($site, (string)$meta['cover']) : null,
    ]);

    $post = [
      'slug' => $slug,
      'title' => $meta['title'] ?? $slug,
      'publishedAt' => $meta['publishedAt'] ?? null,
      'updatedAt' => $meta['updatedAt'] ?? null,
      'tags' => $meta['tags'] ?? [],
      'summary' => $summary,
      'cover' => $meta['cover'] ?? null,
      'canonical' => $canonical,
      'author' => $meta['author'] ?? null,
      'url' => $url,
      'html' => $bodyHtml,
    ];

    return self::render_template($themeDir, 'post.php', [
      'ctx' => $ctx,
      'post' => $post,
    ]);
  }

  public static function render_post_preview(array $config, string $slug, string $markdown): string {
    $parts = PostsStore::split_frontmatter($markdown);
    $meta = $parts['meta'];
    $meta['slug'] = PostsStore::normalize_slug($slug);
    if (!isset($meta['title'])) $meta['title'] = $meta['slug'];
    if (!isset($meta['summary'])) $meta['summary'] = '';
    if (!isset($meta['tags'])) $meta['tags'] = [];
    $bodyHtml = Renderer::render_markdown($parts['body']);
    return self::render_post_page($config, $meta, $bodyHtml);
  }

  private static function build_site(array $config): array {
    $site = self::site_config($config);
    $themeDir = self::theme_dir($config);
    $outRoot = self::site_dir($config);
    $assetsDir = self::site_assets_dir($config);

    if (!is_dir($outRoot)) @mkdir($outRoot, 0775, true);
    if (!is_dir($assetsDir)) @mkdir($assetsDir, 0775, true);
    self::copy_theme_assets($config);

    $all = PostsStore::collect_posts($config);
    $publishedMeta = array_values(array_filter($all, fn($p) => ($p['status'] ?? 'draft') === 'published'));

    usort($publishedMeta, function($a, $b) {
      $ta = strtotime((string)($a['publishedAt'] ?? '')) ?: 0;
      $tb = strtotime((string)($b['publishedAt'] ?? '')) ?: 0;
      if ($ta === $tb) {
        $ua = strtotime((string)($a['updatedAt'] ?? '')) ?: 0;
        $ub = strtotime((string)($b['updatedAt'] ?? '')) ?: 0;
        return $ub <=> $ua;
      }
      return $tb <=> $ta;
    });

    $published = [];
    foreach ($publishedMeta as $m) {
      $slug = (string)($m['slug'] ?? '');
      if ($slug === '') continue;
      $raw = PostsStore::get_raw($config, $slug);
      if ($raw === null) continue;
      $parts = PostsStore::split_frontmatter($raw);
      $meta = $parts['meta'];
      $body = $parts['body'];

      $meta['slug'] = PostsStore::normalize_slug($slug);
      $meta['title'] = $meta['title'] ?? $meta['slug'];
      $meta['status'] = $meta['status'] ?? 'published';
      $meta['updatedAt'] = $meta['updatedAt'] ?? ($m['updatedAt'] ?? gmdate('c'));
      $meta['publishedAt'] = $meta['publishedAt'] ?? ($m['publishedAt'] ?? null);
      $meta['tags'] = $meta['tags'] ?? [];
      $meta['summary'] = $meta['summary'] ?? '';
      $meta['cover'] = $meta['cover'] ?? null;
      $meta['canonical'] = $meta['canonical'] ?? null;
      $meta['author'] = $meta['author'] ?? null;
      if ($meta['summary'] === '') {
        $meta['summary'] = self::summarize_markdown($body);
      }
      $meta['url'] = self::post_url($site, $meta['slug']);
      $meta['sourcePath'] = $config['paths']['dataPostsDir'] . '/' . $meta['slug'] . '.md';

      $published[] = [
        'meta' => $meta,
        'body' => $body,
      ];
    }

    $indexItems = [];
    foreach ($published as $p) {
      $m = $p['meta'];
      $indexItems[] = [
        'slug' => $m['slug'],
        'title' => $m['title'],
        'status' => $m['status'],
        'publishedAt' => $m['publishedAt'],
        'updatedAt' => $m['updatedAt'],
        'tags' => $m['tags'],
        'summary' => $m['summary'],
        'cover' => $m['cover'],
        'canonical' => $m['canonical'],
        'author' => $m['author'],
        'url' => $m['url'],
        'sourcePath' => $m['sourcePath'],
      ];
    }

    $postsIndex = [
      'generatedAt' => gmdate('c'),
      'site' => [
        'title' => $site['title'],
        'baseUrl' => $site['baseUrl'],
        'basePath' => $site['basePath'],
      ],
      'pageSize' => $site['pageSize'],
      'items' => $indexItems,
    ];

    self::write_file($assetsDir . '/posts.index.json', json_encode($postsIndex, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));

    foreach ($published as $p) {
      $m = $p['meta'];
      $bodyHtml = Renderer::render_markdown($p['body']);
      $html = self::render_post_page($config, $m, $bodyHtml);
      $outPath = $outRoot . '/posts/' . $m['slug'] . '/index.html';
      self::write_file($outPath, $html);
    }

    $pageSize = (int)$site['pageSize'];
    $totalItems = count($indexItems);
    $totalPages = max(1, (int)ceil($totalItems / $pageSize));

    for ($page = 1; $page <= $totalPages; $page++) {
      $slice = array_slice($indexItems, ($page - 1) * $pageSize, $pageSize);
      $pageUrl = self::page_url($site, $page);
      $ctx = self::build_ctx($site, [
        'kind' => 'home',
        'title' => ($page === 1) ? null : ('Page ' . $page),
        'description' => $site['tagline'] ?? '',
        'url' => $pageUrl,
        'canonical' => self::absolute_url($site, $pageUrl),
        'ogImage' => null,
      ]);

      $listing = [
        'items' => $slice,
        'pagination' => [
          'page' => $page,
          'pageSize' => $pageSize,
          'totalItems' => $totalItems,
          'totalPages' => $totalPages,
          'prevUrl' => ($page > 1) ? self::page_url($site, $page - 1) : null,
          'nextUrl' => ($page < $totalPages) ? self::page_url($site, $page + 1) : null,
        ],
      ];

      $template = ($page === 1) ? 'home.php' : 'listing.php';
      $html = self::render_template($themeDir, $template, [
        'ctx' => $ctx,
        'listing' => $listing,
      ]);

      $outPath = ($page === 1) ? ($outRoot . '/index.html') : ($outRoot . '/page/' . $page . '/index.html');
      self::write_file($outPath, $html);
    }

    $tagsMap = [];
    foreach ($indexItems as $item) {
      foreach (($item['tags'] ?? []) as $tag) {
        $slug = self::normalize_tag_slug((string)$tag);
        if ($slug === '') continue;
        if (!isset($tagsMap[$slug])) {
          $tagsMap[$slug] = ['tag' => (string)$tag, 'slug' => $slug, 'items' => []];
        }
        $tagsMap[$slug]['items'][] = $item;
      }
    }

    $tagsIndexArr = [];
    foreach ($tagsMap as $tagSlug => $info) {
      $tagsIndexArr[] = [
        'tag' => $info['tag'],
        'slug' => $tagSlug,
        'count' => count($info['items']),
        'url' => self::tag_url($site, $tagSlug, 1),
      ];
    }
    usort($tagsIndexArr, fn($a, $b) => $b['count'] <=> $a['count']);

    $tagsCtx = self::build_ctx($site, [
      'kind' => 'tagIndex',
      'title' => 'Tags',
      'description' => 'Daftar topik',
      'url' => ($site['basePath'] !== '' ? $site['basePath'] : '') . '/tags/',
      'canonical' => self::absolute_url($site, ($site['basePath'] !== '' ? $site['basePath'] : '') . '/tags/'),
      'ogImage' => null,
    ]);

    $tagsHtml = self::render_template($themeDir, 'tags-index.php', [
      'ctx' => $tagsCtx,
      'tagsIndex' => $tagsIndexArr,
    ]);
    self::write_file($outRoot . '/tags/index.html', $tagsHtml);

    foreach ($tagsMap as $tagSlug => $info) {
      $items = $info['items'];
      $tagTotal = count($items);
      $tagPages = max(1, (int)ceil($tagTotal / $pageSize));
      for ($page = 1; $page <= $tagPages; $page++) {
        $slice = array_slice($items, ($page - 1) * $pageSize, $pageSize);
        $url = self::tag_url($site, $tagSlug, $page);
        $ctx = self::build_ctx($site, [
          'kind' => 'tag',
          'title' => 'Tag: ' . $info['tag'],
          'description' => 'Posting dengan tag ' . $info['tag'],
          'url' => $url,
          'canonical' => self::absolute_url($site, $url),
          'ogImage' => null,
        ]);

        $listing = [
          'items' => $slice,
          'pagination' => [
            'page' => $page,
            'pageSize' => $pageSize,
            'totalItems' => $tagTotal,
            'totalPages' => $tagPages,
            'prevUrl' => ($page > 1) ? self::tag_url($site, $tagSlug, $page - 1) : null,
            'nextUrl' => ($page < $tagPages) ? self::tag_url($site, $tagSlug, $page + 1) : null,
          ],
        ];

        $html = self::render_template($themeDir, 'tag.php', [
          'ctx' => $ctx,
          'listing' => $listing,
        ]);

        $outPath = ($page === 1)
          ? ($outRoot . '/tags/' . $tagSlug . '/index.html')
          : ($outRoot . '/tags/' . $tagSlug . '/page/' . $page . '/index.html');
        self::write_file($outPath, $html);
      }
    }

    $rss = self::build_rss($site, $indexItems);
    self::write_file($outRoot . '/feed.xml', $rss);

    return [
      'ok' => true,
      'meta' => [
        'publishedPosts' => count($indexItems),
        'pages' => $totalPages,
        'tags' => count($tagsMap),
      ],
    ];
  }

  public static function publish_single_and_index(array $config, string $slug): array {
    $md = PostsStore::get_raw($config, $slug);
    if ($md === null) {
      return [
        'ok' => false,
        'status' => 404,
        'payload' => ['ok' => false, 'error' => ['code' => 'NOT_FOUND', 'message' => 'Post not found']],
      ];
    }

    $parts = PostsStore::split_frontmatter($md);
    $meta = $parts['meta'];
    $body = $parts['body'];

    $meta['slug'] = PostsStore::normalize_slug($slug);
    $meta['title'] = $meta['title'] ?? $meta['slug'];
    $meta['status'] = 'published';
    if (empty($meta['publishedAt'])) {
      $meta['publishedAt'] = gmdate('c');
    }
    $meta['updatedAt'] = gmdate('c');
    if (!isset($meta['tags'])) $meta['tags'] = [];

    $rawOut = PostsStore::compose_markdown($meta, $body);
    $save = PostsStore::save_raw($config, $meta['slug'], $rawOut);
    if ($save['ok'] !== true) return $save;

    self::build_site($config);

    $site = self::site_config($config);
    $publicUrl = self::post_url($site, $meta['slug']);

    return [
      'ok' => true,
      'status' => 200,
      'payload' => [
        'ok' => true,
        'data' => [
          'slug' => $meta['slug'],
          'publicUrl' => $publicUrl,
          'publishedAt' => $meta['publishedAt'],
        ],
      ],
    ];
  }

  public static function publish_all(array $config): array {
    $all = PostsStore::collect_posts($config);
    $publishedCount = 0;

    foreach ($all as $p) {
      $slug = (string)($p['slug'] ?? '');
      if ($slug === '') continue;
      $raw = PostsStore::get_raw($config, $slug);
      if ($raw === null) continue;
      $parts = PostsStore::split_frontmatter($raw);
      $meta = $parts['meta'];
      $body = $parts['body'];

      $meta['slug'] = PostsStore::normalize_slug($slug);
      $meta['title'] = $meta['title'] ?? $meta['slug'];
      $meta['status'] = 'published';
      if (empty($meta['publishedAt'])) {
        $meta['publishedAt'] = gmdate('c');
      }
      $meta['updatedAt'] = gmdate('c');
      if (!isset($meta['tags'])) $meta['tags'] = [];

      $rawOut = PostsStore::compose_markdown($meta, $body);
      $save = PostsStore::save_raw($config, $meta['slug'], $rawOut);
      if ($save['ok'] !== true) continue;
      $publishedCount += 1;
    }

    $siteResult = self::build_site($config);

    return [
      'ok' => true,
      'status' => 200,
      'payload' => [
        'ok' => true,
        'data' => ['publishedCount' => $publishedCount],
        'meta' => ['site' => $siteResult['meta'] ?? []],
      ],
    ];
  }

  public static function rebuild_index(array $config): void {
    self::build_site($config);
  }
}

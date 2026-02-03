# Publish Pipeline Pseudocode v0

This document describes a clean and deterministic pipeline for generating a static public site from Markdown posts using PHP.

---

## Assumed Configuration

```php
$config = [
  "site" => [
    "title" => "...",
    "tagline" => "...",
    "baseUrl" => "https://example.com",
    "basePath" => "/site",        // "" for document root mode
    "pageSize" => 10,
    "nav" => [
      ["label" => "Home", "href" => "/site/"],
      ["label" => "Tags", "href" => "/site/tags/"],
    ],
  ],
  "paths" => [
    "postsDir" => "data/posts",           // Draft markdown (frontmatter + body)
    "themeDir" => "theme",
    "outRoot"  => "public/site",          // Use "public" if basePath is ""
    "assetsDir" => "public/site/assets",  // Use "public/assets" if basePath is ""
    "indexJson" => "public/site/assets/posts.index.json",
    "feedXml"   => "public/site/feed.xml",
  ],
];
```

---

## Helper Primitives

### 1) Read and Parse Markdown

```php
function readPostFile(string $path): array {
  $raw = file_get_contents($path);

  // parseFrontmatter: returns [ "meta" => array, "body" => string ]
  $parsed = parseFrontmatterYaml($raw);

  $meta = normalizeFrontmatter($parsed["meta"]); // Validate + normalize
  $body = $parsed["body"];

  return [
    "meta" => $meta,
    "body" => $body,
    "sourcePath" => $path,
  ];
}
```

### 2) Validation & Normalization

```php
function normalizeFrontmatter(array $meta): array {
  // Required fields
  assertNonEmptyString($meta["title"], "title required");
  assertValidSlug($meta["slug"], "slug invalid");
  assertInEnum($meta["status"], ["draft", "published"], "status invalid");
  assertIsoDate($meta["updatedAt"], "updatedAt invalid");

  // Optional dates
  if (!isset($meta["publishedAt"])) $meta["publishedAt"] = null;
  if ($meta["publishedAt"] !== null) assertIsoDate($meta["publishedAt"], "publishedAt invalid");

  // Arrays and optional strings
  if (!isset($meta["tags"])) $meta["tags"] = [];
  $meta["tags"] = array_values(array_filter(array_map("trim", $meta["tags"])));
  $meta["tags"] = array_values(array_unique($meta["tags"]));

  $meta["summary"] = $meta["summary"] ?? "";
  $meta["cover"] = $meta["cover"] ?? null;
  $meta["canonical"] = $meta["canonical"] ?? null;
  $meta["author"] = $meta["author"] ?? null;

  return $meta;
}
```

---

## Main Pipeline: `publishAll()`

```php
function publishAll(array $config): array {
  $site = $config["site"];
  $paths = $config["paths"];

  // 0) Initialize environment
  ensureDir($paths["outRoot"]);
  ensureDir($paths["assetsDir"]);

  // 1) Discovery
  $files = glob($paths["postsDir"] . "/*.md");
  $allPosts = [];
  foreach ($files as $file) {
    $p = readPostFile($file);
    $meta = $p["meta"];
    $meta["url"] = postUrl($site, $meta["slug"]);
    $meta["sourcePath"] = $p["sourcePath"];

    $allPosts[] = [
      "meta" => $meta,
      "body" => $p["body"],
    ];
  }

  // 2) Filtering and Sorting
  $published = array_values(array_filter($allPosts, fn($p) => $p["meta"]["status"] === "published"));
  usort($published, function($a, $b) {
    $ad = $a["meta"]["publishedAt"] ?: $a["meta"]["updatedAt"];
    $bd = $b["meta"]["publishedAt"] ?: $b["meta"]["updatedAt"];
    return strcmp($bd, $ad);
  });

  // 3) Create Index Artifact (posts.index.json)
  $indexItems = array_map(fn($p) => $p["meta"], $published);
  $postsIndex = [
    "generatedAt" => nowIso(),
    "site" => $site,
    "pageSize" => $site["pageSize"],
    "items" => $indexItems,
  ];
  writeFile($paths["indexJson"], json_encode($postsIndex, JSON_PRETTY_PRINT));

  // 4) Render Post Pages
  foreach ($published as $p) {
    $slug = $p["meta"]["slug"];
    $postHtml = renderMarkdownToHtml($p["body"]);
    
    $ctx = buildCtx($site, [
      "kind" => "post",
      "title" => $p["meta"]["title"],
      "description" => $p["meta"]["summary"],
      "url" => $p["meta"]["url"],
      "canonical" => $p["meta"]["canonical"] ?: absoluteUrl($site, $p["meta"]["url"]),
    ]);

    $model = array_merge($p["meta"], ["html" => $postHtml]);
    $html = renderTemplate($paths["themeDir"], "post.php", ["ctx" => $ctx, "post" => $model]);
    writeFile($paths["outRoot"] . "/posts/$slug/index.html", $html);
  }

  // 5) Render Home & Pagination
  $pageSize = (int)$site["pageSize"];
  $totalPages = max(1, (int)ceil(count($indexItems) / $pageSize));

  for ($page = 1; $page <= $totalPages; $page++) {
    $slice = array_slice($indexItems, ($page - 1) * $pageSize, $pageSize);
    $url = pageUrl($site, $page);
    
    $ctx = buildCtx($site, [
      "kind" => "home",
      "title" => ($page === 1) ? null : "Page $page",
      "url" => $url,
      "canonical" => absoluteUrl($site, $url),
    ]);

    $listing = [
      "items" => $slice,
      "pagination" => [
        "page" => $page,
        "totalPages" => $totalPages,
        "prevUrl" => ($page > 1) ? pageUrl($site, $page - 1) : null,
        "nextUrl" => ($page < $totalPages) ? pageUrl($site, $page + 1) : null,
      ],
    ];

    $template = ($page === 1) ? "home.php" : "listing.php";
    $html = renderTemplate($paths["themeDir"], $template, ["ctx" => $ctx, "listing" => $listing]);
    
    $outPath = ($page === 1) ? "/index.html" : "/page/$page/index.html";
    writeFile($paths["outRoot"] . $outPath, $html);
  }

  // 6) Render RSS Feed
  $rss = buildRssXml($site, array_slice($indexItems, 0, 20));
  writeFile($paths["feedXml"], $rss);

  return ["ok" => true];
}
```

---

## Key Design Decisions

1. **Mandatory `posts.index.json`**: Acts as the single source for all listings.
2. **Strict Filtering**: Only `status: published` items are generated for the public site.
3. **Decoupled Pagination**: Built from the index metadata, not by scanning the output files.
4. **Static Feed**: RSS feed is generated as part of the pipeline.

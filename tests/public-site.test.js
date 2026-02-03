const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");
const { execFileSync } = require("node:child_process");

const outDir = path.join(__dirname, "..", "test-output-public");
const outDirRoot = path.join(__dirname, "..", "test-output-public-root");

function removeDir(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

function writePost(baseDir, slug, frontmatter, body) {
  const dir = path.join(baseDir, "data", "posts");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const content = [
    "---",
    ...frontmatter,
    "---",
    body,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(dir, `${slug}.md`), content, "utf-8");
}

function fileExists(baseDir, relPath) {
  return fs.existsSync(path.join(baseDir, relPath));
}

function runScenario(baseDir, options, expectRootOutput) {
  removeDir(baseDir);

  const ext = require("../dist/index.js");
  assert.strictEqual(typeof ext.generate, "function", "generate() export missing");

  ext.generate(baseDir, options);

  const now = new Date().toISOString();
  writePost(baseDir, "hello-world", [
    'title: "Hello World"',
    'slug: "hello-world"',
    'status: "published"',
    `updatedAt: "${now}"`,
    `publishedAt: "${now}"`,
    "tags: [news, hello]",
    'summary: "Hello summary"',
  ], "# Hello World\n\nTest body.");

  writePost(baseDir, "second-post", [
    'title: "Second Post"',
    'slug: "second-post"',
    'status: "published"',
    `updatedAt: "${now}"`,
    `publishedAt: "${now}"`,
    "tags: [news]",
  ], "Second body.");

  execFileSync("php", ["-r", [
    'require "app/bootstrap.php";',
    '$config = App\\load_config();',
    '$res = App\\Posts\\Publisher::publish_all($config);',
    'echo json_encode($res);',
  ].join(" ")], {
    cwd: baseDir,
    stdio: "ignore",
  });

  const siteRoot = expectRootOutput ? "public" : "public/site";
  const expectedFiles = [
    `${siteRoot}/index.html`,
    `${siteRoot}/page/2/index.html`,
    `${siteRoot}/posts/hello-world/index.html`,
    `${siteRoot}/tags/index.html`,
    `${siteRoot}/tags/news/index.html`,
    `${siteRoot}/tags/news/page/2/index.html`,
    `${siteRoot}/feed.xml`,
    `${siteRoot}/assets/theme.css`,
    `${siteRoot}/assets/posts.index.json`,
  ];

  for (const file of expectedFiles) {
    assert.ok(fileExists(baseDir, file), `missing file: ${file}`);
  }

  const postsIndex = JSON.parse(
    fs.readFileSync(path.join(baseDir, `${siteRoot}/assets/posts.index.json`), "utf-8"),
  );
  assert.ok(Array.isArray(postsIndex.items), "posts.index.json missing items");
  assert.ok(postsIndex.items.length >= 2, "posts.index.json should include posts");
  const sample = postsIndex.items.find((it) => it.slug === "hello-world");
  assert.ok(sample, "hello-world missing in posts.index.json");
  assert.ok(sample.url.includes("/posts/hello-world/"), "post url not computed");

  const feed = fs.readFileSync(path.join(baseDir, `${siteRoot}/feed.xml`), "utf-8");
  assert.ok(feed.includes("<rss"), "feed.xml missing rss root");
  assert.ok(feed.includes("<item>"), "feed.xml missing item");

  const postHtml = fs.readFileSync(
    path.join(baseDir, `${siteRoot}/posts/hello-world/index.html`),
    "utf-8",
  );
  assert.ok(postHtml.includes('rel="canonical"'), "post page missing canonical tag");
  assert.ok(postHtml.includes('property="og:title"'), "post page missing og:title");
  assert.ok(postHtml.includes('property="og:description"'), "post page missing og:description");
  assert.ok(postHtml.includes('property="og:url"'), "post page missing og:url");
}

function main() {
  runScenario(outDir, {
    deploymentMode: "mode-a",
    adminBasePath: "/admin/",
    adminApiBasePath: "/admin-api/",
    siteTitle: "Test Blog",
    siteBaseUrl: "https://example.com",
    siteTagline: "Test site tagline",
    indexPageSize: 1,
    generateHtaccess: true,
    generate404: true,
  }, false);

  runScenario(outDirRoot, {
    deploymentMode: "mode-a",
    adminBasePath: "/admin/",
    adminApiBasePath: "/admin-api/",
    siteTitle: "Test Blog",
    siteBaseUrl: "https://example.com",
    siteTagline: "Test site tagline",
    siteBasePath: "",
    indexPageSize: 1,
    generateHtaccess: true,
    generate404: true,
  }, true);

  console.log("php-shared-hosting public site smoke test passed");
}

main();

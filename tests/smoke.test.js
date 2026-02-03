const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");

const outDir = path.join(__dirname, "..", "test-output");

function removeDir(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf-8");
}

function fileExists(filePath) {
  return fs.existsSync(filePath);
}

function main() {
  removeDir(outDir);

  const ext = require("../dist/index.js");
  assert.strictEqual(typeof ext.generate, "function", "generate() export missing");

  ext.generate(outDir, {
    deploymentMode: "mode-a",
    adminBasePath: "/admin/",
    adminApiBasePath: "/admin-api/",
    siteTitle: "Test Blog",
    generateHtaccess: true,
    generate404: true,
  });

  const expectedFiles = [
    ".irgen/admin-preset.json",
    "app/bootstrap.php",
    "app/config.php",
    "app/utils/http.php",
    "app/utils/router.php",
    "app/auth/session.php",
    "app/posts/posts_store.php",
    "app/posts/renderer.php",
    "app/posts/publisher.php",
    "app/media/upload.php",
    "public/admin-api/index.php",
    "config/manifest.json",
    "config/app.config.php",
    "config/README.txt",
    "public/.htaccess",
    "public/uploads/.htaccess",
    "data/posts/.gitkeep",
    "public/uploads/.gitkeep",
    "tmp/.gitkeep",
    "README.md",
  ];

  for (const file of expectedFiles) {
    const fullPath = path.join(outDir, file);
    assert.ok(fileExists(fullPath), `missing file: ${file}`);
  }

  const appConfig = readFile(path.join(outDir, "config/app.config.php"));
  assert.ok(appConfig.includes("'adminBasePath' => '/admin/'"), "adminBasePath missing in app.config.php");
  assert.ok(appConfig.includes("'adminApiBasePath' => '/admin-api/'"), "adminApiBasePath missing in app.config.php");
  assert.ok(appConfig.includes("'cors' =>"), "CORS config missing in app.config.php");

  const manifest = readFile(path.join(outDir, "config/manifest.json"));
  assert.ok(manifest.includes("\"adminApiBasePath\": \"/admin-api/\""), "adminApiBasePath missing in manifest.json");

  const apiIndex = readFile(path.join(outDir, "public/admin-api/index.php"));
  assert.ok(apiIndex.includes("/auth/login"), "auth/login route missing");
  assert.ok(apiIndex.includes("/auth/me"), "auth/me route missing");

  console.log("php-shared-hosting smoke test passed");
}

main();

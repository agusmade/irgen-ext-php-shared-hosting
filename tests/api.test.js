const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");
const { spawn } = require("node:child_process");
const net = require("node:net");

const outDir = path.join(__dirname, "..", "test-output-api");

function removeDir(target) {
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function writeRouter(publicDir) {
  const routerPath = path.join(publicDir, "router.php");
  const contents = `<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$adminBase = rtrim(getenv('ADMIN_BASE_PATH') ?: '/admin/', '/');
$adminApiBase = rtrim(getenv('ADMIN_API_BASE_PATH') ?: '/admin-api/', '/');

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

http_response_code(404);
header('Content-Type: application/json');
echo json_encode(['ok' => false, 'error' => ['code' => 'NOT_FOUND', 'message' => 'Route not found']]);
`;
  fs.writeFileSync(routerPath, contents, "utf-8");
  return routerPath;
}

async function waitForHealth(baseUrl, tries = 20) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(`${baseUrl}/health`);
      if (res.ok) return;
    } catch (_) {
      // ignore
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("PHP server did not become ready");
}

async function main() {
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

  const publicDir = path.join(outDir, "public");
  const routerPath = writeRouter(publicDir);
  const port = await getFreePort();

  const php = spawn("php", ["-S", `127.0.0.1:${port}`, "-d", "display_errors=On", "-d", "error_reporting=E_ALL", routerPath], {
    cwd: publicDir,
    stdio: "ignore",
    env: {
      ...process.env,
      ADMIN_BASE_PATH: "/admin/",
      ADMIN_API_BASE_PATH: "/admin-api/",
    },
  });

  const stopServer = () => {
    if (!php.killed) {
      php.kill("SIGTERM");
    }
  };
  process.on("exit", stopServer);

  try {
    const baseUrl = `http://127.0.0.1:${port}/admin-api`;
    await waitForHealth(baseUrl);

    const health = await fetch(`${baseUrl}/health`);
    assert.strictEqual(health.status, 200, "health endpoint failed");
    console.log("✓ health endpoint");

    const info = await fetch(`${baseUrl}/info`);
    assert.strictEqual(info.status, 200, "info endpoint failed");
    console.log("✓ info endpoint");

    const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: "username=admin&password=wrong",
    });
    assert.strictEqual(badLoginRes.status, 401, "login should fail with wrong password");
    console.log("✓ login rejects wrong password");

    const meNoCookieRes = await fetch(`${baseUrl}/auth/me`);
    assert.strictEqual(meNoCookieRes.status, 401, "auth/me should require session");
    console.log("✓ auth/me requires session");

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: "username=admin&password=admin",
    });
    assert.strictEqual(loginRes.status, 200, "login failed");
    console.log("✓ login success");

    const setCookie = loginRes.headers.get("set-cookie");
    assert.ok(setCookie, "login did not set session cookie");
    console.log("✓ session cookie set");

    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: {
        Cookie: setCookie,
      },
    });
    assert.strictEqual(meRes.status, 200, "auth/me failed with cookie");

    const meJson = await meRes.json();
    assert.strictEqual(meJson.ok, true, "auth/me response not ok");
    assert.strictEqual(meJson.data?.user?.username, "admin", "auth/me username mismatch");
    console.log("✓ auth/me success");

    const listRes = await fetch(`${baseUrl}/posts`, {
      headers: {
        Cookie: setCookie,
      },
    });
    assert.strictEqual(listRes.status, 200, "posts list failed");
    const listJson = await listRes.json();
    assert.strictEqual(listJson.ok, true, "posts list response not ok");
    console.log("✓ posts list");

    const loginJsonRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({ username: "admin", password: "admin" }),
    });
    assert.strictEqual(loginJsonRes.status, 422, "login should reject JSON body");
    console.log("✓ login rejects JSON body");

    const createRes = await fetch(`${baseUrl}/posts`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        slug: "hello-world",
        title: "Hello World",
        markdown: "# Hello",
      }),
    });
    if (createRes.status !== 201) {
      const errBody = await createRes.text();
      console.error("Posts create failed. Status:", createRes.status, "Body:", errBody);
    }
    assert.strictEqual(createRes.status, 201, "posts create failed");
    const createJson = await createRes.json();
    assert.strictEqual(createJson.ok, true, "posts create response not ok");
    console.log("✓ posts create");

    const createNoTitleRes = await fetch(`${baseUrl}/posts`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        slug: "missing-title",
        markdown: "# Missing title",
      }),
    });
    assert.strictEqual(createNoTitleRes.status, 422, "posts create should require title");
    console.log("✓ posts create requires title");

    const listAfterCreateRes = await fetch(`${baseUrl}/posts`, {
      headers: {
        Cookie: setCookie,
      },
    });
    assert.strictEqual(listAfterCreateRes.status, 200, "posts list after create failed");
    const listAfterCreateJson = await listAfterCreateRes.json();
    assert.strictEqual(listAfterCreateJson.ok, true, "posts list after create response not ok");
    const createdItem = (listAfterCreateJson.data || []).find((item) => item.slug === "hello-world");
    assert.ok(createdItem, "created post not found in list");
    assert.strictEqual(createdItem.title, "Hello World", "post title mismatch in list");
    assert.ok(Object.prototype.hasOwnProperty.call(createdItem, "publishedAt"), "posts list should include publishedAt");
    console.log("✓ posts list reflects created post");

    const rawRes = await fetch(`${baseUrl}/posts/hello-world/raw`, {
      headers: {
        Cookie: setCookie,
      },
    });
    assert.strictEqual(rawRes.status, 200, "posts raw get failed");
    const rawText = await rawRes.text();
    assert.ok(rawText.includes("---"), "raw markdown missing frontmatter");
    assert.ok(rawText.includes("slug: \"hello-world\""), "raw markdown missing slug");
    assert.ok(rawText.includes("title: \"Hello World\""), "raw markdown missing title");
    console.log("✓ posts raw includes frontmatter");

    const updatedBody = [
      "---",
      'title: "Hello World"',
      'slug: "hello-world"',
      'status: "draft"',
      `updatedAt: "${new Date().toISOString()}"`,
      "publishedAt: null",
      "tags: []",
      "---",
      "# Updated Title",
      "",
      "Updated content.",
      "",
    ].join("\n");
    const saveRawRes = await fetch(`${baseUrl}/posts/hello-world/raw`, {
      method: "PUT",
      headers: {
        Cookie: setCookie,
        "Content-Type": "text/plain; charset=utf-8",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: updatedBody,
    });
    assert.strictEqual(saveRawRes.status, 200, "posts raw save failed");
    const saveRawJson = await saveRawRes.json();
    assert.strictEqual(saveRawJson.ok, true, "posts raw save response not ok");
    console.log("✓ posts raw save");

    const saveRawBadRes = await fetch(`${baseUrl}/posts/hello-world/raw`, {
      method: "PUT",
      headers: {
        Cookie: setCookie,
        "Content-Type": "text/plain; charset=utf-8",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: "No frontmatter here",
    });
    assert.strictEqual(saveRawBadRes.status, 422, "posts raw save should require frontmatter");
    console.log("✓ posts raw requires frontmatter");

    const previewBody = "# Preview Test\n\nPreview body.";
    const previewBodyRes = await fetch(`${baseUrl}/posts/hello-world/preview`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "Content-Type": "text/plain; charset=utf-8",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: previewBody,
    });
    assert.strictEqual(previewBodyRes.status, 200, "posts preview with body failed");
    const previewBodyHtml = await previewBodyRes.text();
    assert.ok(previewBodyHtml.includes("Preview Test"), "preview body did not render");
    console.log("✓ posts preview (body)");

    const previewSavedRes = await fetch(`${baseUrl}/posts/hello-world/preview`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    assert.strictEqual(previewSavedRes.status, 200, "posts preview from saved failed");
    const previewSavedHtml = await previewSavedRes.text();
    assert.ok(previewSavedHtml.includes("Updated Title"), "preview saved did not render");
    console.log("✓ posts preview (saved)");

    const publishOneRes = await fetch(`${baseUrl}/posts/hello-world/publish`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    assert.strictEqual(publishOneRes.status, 200, "publish single failed");
    const publishOneJson = await publishOneRes.json();
    assert.strictEqual(publishOneJson.ok, true, "publish single response not ok");
    console.log("✓ publish single");

    const publishRes = await fetch(`${baseUrl}/publish`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    assert.strictEqual(publishRes.status, 200, "publish all failed");
    const publishJson = await publishRes.json();
    assert.strictEqual(publishJson.ok, true, "publish all response not ok");
    assert.ok((publishJson.data?.publishedCount ?? 0) > 0, "publish all should report published count");
    console.log("✓ publish all");

    const sitePostPath = path.join(publicDir, "site", "posts", "hello-world", "index.html");
    assert.ok(fs.existsSync(sitePostPath), "published post file missing");
    const siteIndexPath = path.join(publicDir, "site", "index.html");
    assert.ok(fs.existsSync(siteIndexPath), "site index file missing");
    console.log("✓ publish output written");

    const uploadBoundary = "----irgenBoundary";
    const uploadBody = [
      `--${uploadBoundary}`,
      'Content-Disposition: form-data; name="file"; filename="hello.txt"',
      "Content-Type: text/plain",
      "",
      "hello",
      `--${uploadBoundary}--`,
      "",
    ].join("\r\n");

    const uploadRes = await fetch(`${baseUrl}/media`, {
      method: "POST",
      headers: {
        Cookie: setCookie,
        "Content-Type": `multipart/form-data; boundary=${uploadBoundary}`,
        "X-Requested-With": "XMLHttpRequest",
      },
      body: uploadBody,
    });
    assert.strictEqual(uploadRes.status, 200, "media upload failed");
    const uploadJson = await uploadRes.json();
    assert.strictEqual(uploadJson.ok, true, "media upload response not ok");
    console.log("✓ media upload");

    const deleteRes = await fetch(`${baseUrl}/posts/hello-world`, {
      method: "DELETE",
      headers: {
        Cookie: setCookie,
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    assert.strictEqual(deleteRes.status, 200, "post delete failed");
    const deleteJson = await deleteRes.json();
    assert.strictEqual(deleteJson.ok, true, "post delete response not ok");
    console.log("✓ posts delete");

    const rawAfterDeleteRes = await fetch(`${baseUrl}/posts/hello-world/raw`, {
      headers: {
        Cookie: setCookie,
      },
    });
    assert.strictEqual(rawAfterDeleteRes.status, 404, "deleted post should return 404");
    console.log("✓ deleted post returns 404");

    console.log("php-shared-hosting API test passed");
  } finally {
    stopServer();
  }
}

main().catch((err) => {
  console.error("php-shared-hosting API test failed:", err);
  process.exit(1);
});

<?php
declare(strict_types=1);

namespace App\Utils;

final class Router {
  /** @var array<int, array{method:string, pattern:string, regex:string, keys:array<int,string>, handler:callable}> */
  private array $routes = [];

  public function get(string $pattern, callable $handler): void { $this->add('GET', $pattern, $handler); }
  public function post(string $pattern, callable $handler): void { $this->add('POST', $pattern, $handler); }
  public function put(string $pattern, callable $handler): void { $this->add('PUT', $pattern, $handler); }
  public function delete(string $pattern, callable $handler): void { $this->add('DELETE', $pattern, $handler); }

  private function add(string $method, string $pattern, callable $handler): void {
    $keys = [];
    $regex = preg_replace_callback('/\:([A-Za-z0-9_]+)/', function($m) use (&$keys) {
      $keys[] = $m[1];
      return '([^\/]+)';
    }, $pattern);

    $regex = '#^' . $regex . '$#';

    $this->routes[] = [
      'method' => $method,
      'pattern' => $pattern,
      'regex' => $regex,
      'keys' => $keys,
      'handler' => $handler,
    ];
  }

  public function dispatch(string $basePath = ''): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $uri = $_SERVER['REQUEST_URI'] ?? '/';

    // strip query
    $path = parse_url($uri, PHP_URL_PATH);
    if (!is_string($path)) $path = '/';

    // strip base path
    if ($basePath !== '' && strpos($path, $basePath) === 0) {
      $path = substr($path, strlen($basePath));
      if ($path === '') $path = '/';
    }

    foreach ($this->routes as $r) {
      if ($r['method'] !== $method) continue;
      if (!preg_match($r['regex'], $path, $matches)) continue;

      $params = [];
      foreach ($r['keys'] as $i => $k) {
        $params[$k] = urldecode($matches[$i + 1] ?? '');
      }

      // Handler signature: fn() or fn($params)
      $handler = $r['handler'];
      $ref = new \ReflectionFunction(\Closure::fromCallable($handler));
      if ($ref->getNumberOfParameters() >= 1) {
        $handler($params);
      } else {
        $handler();
      }
      return;
    }

    Http::send_error(404, 'NOT_FOUND', 'Route not found');
  }
}

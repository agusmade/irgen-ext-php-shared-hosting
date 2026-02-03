<?php
declare(strict_types=1);

namespace App\Utils;

final class Http {
  public static function cors_if_needed(array $config): void {
    // Optional. Keep off by default for shared hosting.
    // If enabled, set allowed origin(s) from config.
    $cors = $config['options']['cors'] ?? null;
    if (!is_array($cors) || empty($cors['enabled'])) {
      return;
    }

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = $cors['allowedOrigins'] ?? [];
    $allowAll = in_array('*', $allowed, true);

    if ($allowAll) {
      header('Access-Control-Allow-Origin: *');
    } elseif ($origin && in_array($origin, $allowed, true)) {
      header('Access-Control-Allow-Origin: ' . $origin);
      header('Vary: Origin');
    } else {
      return;
    }

    if (!empty($cors['allowCredentials'])) {
      header('Access-Control-Allow-Credentials: true');
    }

    $allowMethods = $cors['allowMethods'] ?? ['GET','POST','PUT','DELETE','OPTIONS'];
    header('Access-Control-Allow-Methods: ' . implode(', ', $allowMethods));

    $allowHeaders = $cors['allowHeaders'] ?? [];
    if (empty($allowHeaders)) {
      $reqHeaders = $_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS'] ?? '';
      if ($reqHeaders) {
        header('Access-Control-Allow-Headers: ' . $reqHeaders);
      }
    } else {
      header('Access-Control-Allow-Headers: ' . implode(', ', $allowHeaders));
    }
  }

  public static function require_methods(array $allowed): void {
    $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($m, $allowed, true)) {
      self::send_error(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      exit;
    }

    // CSRF Protection: Require X-Requested-With for state-changing methods
    if ($m !== 'GET' && $m !== 'OPTIONS') {
      $requestedWith = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
      if (strtolower($requestedWith) !== 'xmlhttprequest') {
        self::send_error(403, 'CSRF_ERROR', 'Security header missing');
        exit;
      }
    }
  }

  public static function query(string $key, string $default = ''): string {
    return isset($_GET[$key]) ? (string)$_GET[$key] : $default;
  }

  public static function read_json(): array {
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) {
      self::send_error(400, 'BAD_REQUEST', 'Invalid JSON');
      exit;
    }
    return $data;
  }

  public static function read_text(): string {
    $raw = file_get_contents('php://input');
    return is_string($raw) ? $raw : '';
  }

  public static function send_json(int $status, array $payload): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  }

  public static function send_text(int $status, string $text): void {
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    echo $text;
  }

  public static function send_html(int $status, string $html): void {
    http_response_code($status);
    header('Content-Type: text/html; charset=utf-8');
    echo $html;
  }

  public static function send_error(int $status, string $code, string $message, array $extra = []): void {
    $error = array_merge([
      'code' => $code,
      'message' => $message,
    ], $extra);

    self::send_json($status, [
      'ok' => false,
      'error' => $error,
    ]);
  }
}

<?php
declare(strict_types=1);

namespace App\Auth;

use App\Utils\Http;

final class Session {
  public static function start(array $config): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;

    // Basic cookie hardening (best effort)
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_set_cookie_params([
      'httponly' => true,
      'secure' => $secure,
      'samesite' => 'Lax',
      'path' => '/',
    ]);

    session_start();
  }

  public static function current_user(): ?array {
    return isset($_SESSION['user']) && is_array($_SESSION['user']) ? $_SESSION['user'] : null;
  }

  public static function login(array $user): void {
    $_SESSION['user'] = $user;
  }

  public static function logout(): void {
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
      session_destroy();
    }
  }

  public static function require_login(array $config): void {
    self::start($config);
    if (!self::current_user()) {
      Http::send_error(401, 'UNAUTHORIZED', 'Not logged in');
      exit;
    }
  }
}

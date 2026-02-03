<?php
declare(strict_types=1);

namespace App\Media;

final class Upload {
  public static function handle_upload(array $config, array $files, array $post): array {
    if (!isset($files['file'])) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => [
          'ok' => false,
          'error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => 'file is required',
            'fieldErrors' => [['field' => 'file', 'message' => 'Required']],
          ],
        ],
      ];
    }

    $f = $files['file'];
    if (!is_array($f) || ($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
      return [
        'ok' => false,
        'status' => 400,
        'payload' => ['ok' => false, 'error' => ['code' => 'BAD_REQUEST', 'message' => 'Upload failed']],
      ];
    }

    $uploadsDir = (string)$config['paths']['uploadsDir'];
    if (!is_dir($uploadsDir)) @mkdir($uploadsDir, 0775, true);

    $orig = (string)($f['name'] ?? 'file');
    $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION));
    $safeExt = preg_replace('/[^a-z0-9]/', '', $ext);

    // Minimal hardening: forbid php-ish extensions
    $forbidden = ['php','phtml','php3','php4','php5','phar'];
    if (in_array($safeExt, $forbidden, true)) {
      return [
        'ok' => false,
        'status' => 422,
        'payload' => ['ok' => false, 'error' => ['code' => 'VALIDATION_ERROR', 'message' => 'Forbidden file type']],
      ];
    }

    $name = 'upload_' . gmdate('Ymd_His') . '_' . bin2hex(random_bytes(4));
    $filename = $safeExt !== '' ? ($name . '.' . $safeExt) : $name;

    $dest = rtrim($uploadsDir, '/') . '/' . $filename;
    $tmp = (string)($f['tmp_name'] ?? '');

    if (!is_uploaded_file($tmp) || !move_uploaded_file($tmp, $dest)) {
      return [
        'ok' => false,
        'status' => 500,
        'payload' => ['ok' => false, 'error' => ['code' => 'INTERNAL', 'message' => 'Failed to store file']],
      ];
    }

    $url = rtrim((string)($config['options']['uploadsPublicBase'] ?? '/uploads'), '/') . '/' . $filename;

    return [
      'ok' => true,
      'status' => 200,
      'payload' => [
        'ok' => true,
        'data' => [
          'url' => $url,
          'path' => 'uploads/' . $filename,
          'name' => $orig,
          'size' => (int)@filesize($dest),
          'mime' => (string)($f['type'] ?? ''),
        ],
      ],
    ];
  }
}

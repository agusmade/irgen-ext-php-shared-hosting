<?php
declare(strict_types=1);

namespace App\Posts;

final class Renderer {
  public static function render_markdown(string $markdown): string {
    $lines = preg_split('/\r?\n/', $markdown);
    if (!$lines) return '';

    $out = [];
    $buf = [];
    $inCode = false;
    $codeLang = '';

    $flushParagraph = function() use (&$buf, &$out) {
      if (count($buf) === 0) return;
      $text = htmlspecialchars(implode(' ', $buf), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
      $out[] = "<p>{$text}</p>";
      $buf = [];
    };

    foreach ($lines as $line) {
      if (preg_match('/^```(.*)$/', $line, $m)) {
        if ($inCode) {
          $escaped = htmlspecialchars(implode("\n", $buf), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
          $langClass = $codeLang !== '' ? ' class="language-' . htmlspecialchars($codeLang, ENT_QUOTES, 'UTF-8') . '"' : '';
          $out[] = "<pre><code{$langClass}>{$escaped}</code></pre>";
          $buf = [];
          $inCode = false;
          $codeLang = '';
        } else {
          $flushParagraph();
          $inCode = true;
          $codeLang = trim($m[1]);
        }
        continue;
      }

      if ($inCode) {
        $buf[] = $line;
        continue;
      }

      $trimmed = trim($line);
      if ($trimmed === '') {
        $flushParagraph();
        continue;
      }

      if (preg_match('/^(#{1,3})\s+(.*)$/', $trimmed, $m)) {
        $flushParagraph();
        $level = strlen($m[1]);
        $text = htmlspecialchars($m[2], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $out[] = "<h{$level}>{$text}</h{$level}>";
        continue;
      }

      $buf[] = $trimmed;
    }

    if ($inCode) {
      $escaped = htmlspecialchars(implode("\n", $buf), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
      $langClass = $codeLang !== '' ? ' class="language-' . htmlspecialchars($codeLang, ENT_QUOTES, 'UTF-8') . '"' : '';
      $out[] = "<pre><code{$langClass}>{$escaped}</code></pre>";
    } else {
      $flushParagraph();
    }

    return implode("\n", $out);
  }

  public static function render_full_document(array $config, string $slug, string $markdown): string {
    $parts = PostsStore::split_frontmatter($markdown);
    $meta = $parts['meta'];
    $bodyMd = $parts['body'];

    $meta['slug'] = PostsStore::normalize_slug($slug);
    if (!isset($meta['title'])) $meta['title'] = $meta['slug'];
    if (!isset($meta['summary'])) $meta['summary'] = '';
    if (!isset($meta['tags'])) $meta['tags'] = [];

    $bodyHtml = self::render_markdown($bodyMd);
    return Publisher::render_post_page($config, $meta, $bodyHtml);
  }
}

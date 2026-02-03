/**
 * PHP Backend Emitter
 * Generates PHP application structure and copies templates
 */

import * as fs from 'fs';
import * as path from 'path';
import type { PhpSharedHostingOptions } from '../index';

/**
 * Copy a template file to destination
 */
function copyTemplate(templateName: string, destPath: string): void {
    const templatePath = path.join(__dirname, '../../templates/php', templateName);
    const content = fs.readFileSync(templatePath, 'utf-8');

    // Ensure directory exists
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(destPath, content, 'utf-8');
}

/**
 * Create directory structure
 */
function createDirectories(outputDir: string, options: Required<PhpSharedHostingOptions>): void {
    const dirs = [
        'app',
        'app/utils',
        'app/auth',
        'app/posts',
        'app/media',
        'config',
        'public/admin-api',
        'public/site',
        'public/site/assets',
        'theme',
        'theme/partials',
        'theme/assets',
        options.postsDir,
        options.uploadsDir,
        'tmp',
    ];

    for (const dir of dirs) {
        const fullPath = path.join(outputDir, dir);
        if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
        }
    }
}

/**
 * Create .gitkeep files for empty directories
 */
function createGitkeeps(outputDir: string, options: Required<PhpSharedHostingOptions>): void {
    const dirs = [
        options.postsDir,
        options.uploadsDir,
        'tmp',
    ];

    for (const dir of dirs) {
        const gitkeepPath = path.join(outputDir, dir, '.gitkeep');
        fs.writeFileSync(gitkeepPath, '', 'utf-8');
    }
}

/**
 * Main PHP backend emitter
 */
export function emitPhpBackend(outputDir: string, options: Required<PhpSharedHostingOptions>): void {
    // Create directory structure
    createDirectories(outputDir, options);

    // Copy core templates
    copyTemplate('bootstrap.php', path.join(outputDir, 'app/bootstrap.php'));
    copyTemplate('config.php', path.join(outputDir, 'app/config.php'));

    // Copy utilities
    copyTemplate('http.php', path.join(outputDir, 'app/utils/http.php'));
    copyTemplate('router.php', path.join(outputDir, 'app/utils/router.php'));
    copyTemplate('db.php', path.join(outputDir, 'app/utils/db.php'));

    // Copy auth
    copyTemplate('session.php', path.join(outputDir, 'app/auth/session.php'));

    // Copy posts modules
    copyTemplate('posts_store.php', path.join(outputDir, 'app/posts/posts_store.php'));
    copyTemplate('renderer.php', path.join(outputDir, 'app/posts/renderer.php'));
    copyTemplate('publisher.php', path.join(outputDir, 'app/posts/publisher.php'));

    // Copy media
    copyTemplate('upload.php', path.join(outputDir, 'app/media/upload.php'));

    // Copy admin-api front controller
    copyTemplate('admin-api-index.php', path.join(outputDir, 'public/admin-api/index.php'));
    // Copy default public router (auto-respects config/app.config.php)
    copyTemplate('public-router.php', path.join(outputDir, 'public/router.php'));

    // Copy public site theme templates
    copyTemplate('theme/layout.php', path.join(outputDir, 'theme/layout.php'));
    copyTemplate('theme/home.php', path.join(outputDir, 'theme/home.php'));
    copyTemplate('theme/listing.php', path.join(outputDir, 'theme/listing.php'));
    copyTemplate('theme/post.php', path.join(outputDir, 'theme/post.php'));
    copyTemplate('theme/tags-index.php', path.join(outputDir, 'theme/tags-index.php'));
    copyTemplate('theme/tag.php', path.join(outputDir, 'theme/tag.php'));
    copyTemplate('theme/partials/head.php', path.join(outputDir, 'theme/partials/head.php'));
    copyTemplate('theme/partials/header.php', path.join(outputDir, 'theme/partials/header.php'));
    copyTemplate('theme/partials/footer.php', path.join(outputDir, 'theme/partials/footer.php'));
    copyTemplate('theme/partials/post-card.php', path.join(outputDir, 'theme/partials/post-card.php'));
    copyTemplate('theme/partials/pagination.php', path.join(outputDir, 'theme/partials/pagination.php'));
    copyTemplate('theme/partials/tag-pill.php', path.join(outputDir, 'theme/partials/tag-pill.php'));
    copyTemplate('theme/assets/theme.css', path.join(outputDir, 'theme/assets/theme.css'));
    copyTemplate('theme/assets/theme.js', path.join(outputDir, 'theme/assets/theme.js'));
    // Copy generated project README
    copyTemplate('README.generated.md', path.join(outputDir, 'README.md'));

    // Create .gitkeep files
    createGitkeeps(outputDir, options);

    console.log('✓ PHP backend generated');
}

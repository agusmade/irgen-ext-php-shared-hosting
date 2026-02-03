
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Smoke test for PHP Hybrid App features (v0.3.2)
 */

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectDir = path.resolve(__dirname, '../../..');
const testOutDir = path.join(projectDir, 'generated/php-hybrid-test');

const indexPath = path.join(projectDir, 'src/index').replace(/\\/g, '/');
const extPath = path.join(projectDir, 'extensions/php-shared-hosting/src/index').replace(/\\/g, '/');

// 1. Create split DSL files
const backendDsl = `
import { app } from "${indexPath}";

app("HybridTest", (a) => {
  a.entity("Ticket", (e) => {
    e.model({ title: "string", status: "string" });
    e.list();
  });
});
`;

const frontendDsl = `
import { frontend } from "${indexPath}";
import { adminPreset, appPreset } from "${extPath}";

frontend("admin", (f) => {
  adminPreset({ adminBasePath: "/admin" })(f);
});

frontend("main-app", (f) => {
  appPreset({ publicBasePath: "/portal" })(f);
});
`;

const backendPath = path.join(testOutDir, 'backend.dsl.ts');
const frontendPath = path.join(testOutDir, 'frontend.dsl.ts');
if (!fs.existsSync(testOutDir)) fs.mkdirSync(testOutDir, { recursive: true });
fs.writeFileSync(backendPath, backendDsl);
fs.writeFileSync(frontendPath, frontendDsl);

console.log('--- Running irgen with PHP extension ---');
try {
    execSync(`npx tsx src/cli.ts ${backendPath} ${frontendPath} --targets=php-shared-hosting --ext=extensions/php-shared-hosting/src/index.ts --outDir=${testOutDir}`, {
        stdio: 'inherit',
        cwd: projectDir
    });

    console.log('\n--- Verifying Generated Artifacts ---');

    // Check Database Util
    const dbFile = path.join(testOutDir, 'app/utils/db.php');
    if (fs.existsSync(dbFile)) {
        console.log('✅ db.php exists');
    } else {
        throw new Error('db.php not found');
    }

    // Check REST Endpoint
    const apiFile = path.join(testOutDir, 'public/api/ticket.php');
    if (fs.existsSync(apiFile)) {
        console.log('✅ ticket.php REST endpoint exists');
    } else {
        throw new Error('ticket.php not found');
    }

    // Check .htaccess for multiple SPA rules
    const htaccessFile = path.join(testOutDir, 'public/.htaccess');
    if (fs.existsSync(htaccessFile)) {
        const content = fs.readFileSync(htaccessFile, 'utf-8');
        if (content.includes('SPA routing for admin') && content.includes('SPA routing for main-app')) {
            console.log('✅ .htaccess contains multi-SPA routing rules');
            if (content.includes('RewriteRule ^admin(.*) /admin/index.html') && content.includes('RewriteRule ^portal(.*) /portal/index.html')) {
                console.log('✅ .htaccess rules have correct base paths');
            }
        } else {
            throw new Error('multi-SPA routing rules missing from .htaccess');
        }
    } else {
        throw new Error('.htaccess not found');
    }

    console.log('\n🚀 PHP Hybrid App Multi-App Verification Successful!');

} catch (err: any) {
    console.error('❌ Verification failed:', err.message);
    process.exit(1);
}

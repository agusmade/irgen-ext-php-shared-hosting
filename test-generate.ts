/**
 * Simple test script to verify extension generation
 * Run with: npx tsx test-generate.ts
 */

import { generate } from './src/generate';
import * as fs from 'fs';
import * as path from 'path';

const testOutputDir = path.join(__dirname, 'test-output');

// Clean previous test output
if (fs.existsSync(testOutputDir)) {
    fs.rmSync(testOutputDir, { recursive: true });
}

console.log('🧪 Testing PHP shared hosting extension generation...\n');

// Run generation with test options
generate(testOutputDir, {
    deploymentMode: 'mode-a',
    adminBasePath: '/admin/',
    adminApiBasePath: '/admin-api/',
    siteTitle: 'Test Blog',
    generateHtaccess: true,
    generate404: true,
});

console.log('\n✅ Generation test completed!');
console.log('\n📋 Verifying generated files...\n');

// Verify key files exist
const expectedFiles = [
    '.irgen/admin-preset.json',
    'app/bootstrap.php',
    'app/config.php',
    'app/utils/http.php',
    'app/utils/router.php',
    'app/auth/session.php',
    'app/posts/posts_store.php',
    'app/posts/renderer.php',
    'app/posts/publisher.php',
    'app/media/upload.php',
    'public/admin-api/index.php',
    'config/manifest.json',
    'config/app.config.php',
    'config/README.txt',
    'public/.htaccess',
    'public/uploads/.htaccess',
    'data/posts/.gitkeep',
    'public/uploads/.gitkeep',
    'tmp/.gitkeep',
];

let allFilesExist = true;
for (const file of expectedFiles) {
    const fullPath = path.join(testOutputDir, file);
    const exists = fs.existsSync(fullPath);
    const status = exists ? '✓' : '✗';
    console.log(`${status} ${file}`);
    if (!exists) allFilesExist = false;
}

if (allFilesExist) {
    console.log('\n✅ All expected files generated successfully!');
    console.log(`\n📂 Test output available at: ${testOutputDir}`);
} else {
    console.log('\n❌ Some files are missing!');
    process.exit(1);
}

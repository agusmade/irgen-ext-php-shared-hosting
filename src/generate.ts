/**
 * Main Orchestrator
 * Coordinates all emitters to generate complete PHP shared hosting deployment
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveOptions, type PhpSharedHostingOptions } from './index';
import { emitAdminPreset, serializeAdminPreset } from './emitter/admin-preset';
import { emitPhpBackend } from './emitter/php-backend';
import { generateManifest, generateAppConfig, generateDeploymentReadme } from './emitter/config';
import { emitHtaccess } from './emitter/htaccess';

/**
 * Main generation function
 * This is the entry point called by irgen
 */
export function generate(outputDir: string, userOptions: PhpSharedHostingOptions = {}): void {
    console.log('🚀 Generating PHP shared hosting deployment...\n');

    // Resolve options with defaults
    const options = resolveOptions(userOptions);

    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // 1. Generate admin preset definition (for core frontend generator)
    console.log('📝 Generating admin preset definition...');
    const adminPreset = emitAdminPreset(options);
    const presetJson = serializeAdminPreset(adminPreset);

    // Save preset to a well-known location for core to pick up
    const presetPath = path.join(outputDir, '.irgen/admin-preset.json');
    fs.mkdirSync(path.dirname(presetPath), { recursive: true });
    fs.writeFileSync(presetPath, presetJson, 'utf-8');
    console.log('✓ Admin preset saved to .irgen/admin-preset.json\n');

    // 2. Generate PHP backend
    console.log('🐘 Generating PHP backend...');
    emitPhpBackend(outputDir, options);
    console.log('');

    // 3. Generate config files
    console.log('⚙️  Generating configuration files...');

    // manifest.json
    const manifest = generateManifest(options);
    const manifestPath = path.join(outputDir, 'config/manifest.json');
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
    console.log('✓ config/manifest.json');

    // app.config.php
    const appConfig = generateAppConfig(options);
    const appConfigPath = path.join(outputDir, 'config/app.config.php');
    fs.writeFileSync(appConfigPath, appConfig, 'utf-8');
    console.log('✓ config/app.config.php');

    // deployment README
    const deploymentReadme = generateDeploymentReadme(options);
    const readmePath = path.join(outputDir, 'config/README.txt');
    fs.writeFileSync(readmePath, deploymentReadme, 'utf-8');
    console.log('✓ config/README.txt\n');

    // 4. Generate .htaccess files
    console.log('🔒 Generating .htaccess files...');
    emitHtaccess(outputDir, {}, options);
    console.log('');

    // 5. Summary
    console.log('✅ Generation complete!\n');
    console.log('📂 Output structure:');
    console.log(`   ${outputDir}/`);
    console.log('   ├── app/              (PHP application code)');
    console.log('   ├── config/           (Configuration files)');
    console.log('   ├── public/           (Web-accessible files)');
    console.log('   │   ├── admin/        (React admin - to be built by core)');
    console.log('   │   ├── admin-api/    (PHP API endpoints)');
    console.log('   │   └── uploads/      (Media uploads)');
    console.log(`   ├── ${options.postsDir}/  (Markdown posts)`);
    console.log('   └── tmp/              (Temporary files)\n');

    console.log('📋 Next steps:');
    console.log('   1. Core frontend generator will compile admin preset to public/admin/');
    console.log('   2. Upload to shared hosting (see config/README.txt)');
    console.log('   3. Change default admin password in config/app.config.php');
    console.log(`   4. Access admin at ${options.adminBasePath}\n`);
}

// Export for use by irgen
export { generate as emitPhpSharedHosting };

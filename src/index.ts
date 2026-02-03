/**
 * irgen-ext-php-shared-hosting
 * Extension for generating PHP-based blogging system for shared hosting
 */

import type { ExtensionContext } from "irgen";

import { emitPhpBackend } from './emitter/php-backend';
import { generateManifest, generateAppConfig, generateDeploymentReadme } from './emitter/config';
import { emitHtaccess } from './emitter/htaccess';
import { adminPreset, createAdminPreset, applyAdminPreset, emitAdminPreset } from './emitter/admin-preset';
import { appPreset } from './emitter/app-preset';
import { emitPhpHealth } from './emitter/php-health';
import { emitPhpRestApi } from './emitter/php-rest';
import { emitSyndication } from './emitter/syndication';
import * as path from 'path';
import * as fs from 'fs';

export interface PhpSharedHostingOptions {
    deploymentMode?: 'mode-a' | 'mode-b';
    publicBasePath?: string;
    siteBasePath?: string;
    siteBaseUrl?: string;
    siteTagline?: string;
    siteNav?: Array<{ label: string; href: string }>;
    adminBasePath?: string;
    adminApiBasePath?: string;
    postsDir?: string;
    uploadsDir?: string;
    generateHtaccess?: boolean;
    generate404?: boolean;
    siteTitle?: string;
    includeDraftsInBuild?: boolean;
    indexPageSize?: number;
    db?: {
        host: string;
        name: string;
        user: string;
        pass: string;
        port?: number;
    };
}

export const defaultOptions: Required<PhpSharedHostingOptions> = {
    deploymentMode: 'mode-a',
    publicBasePath: '/',
    siteBasePath: '/site',
    siteBaseUrl: '',
    siteTagline: '',
    siteNav: [],
    adminBasePath: '/admin/',
    adminApiBasePath: '/admin-api/',
    postsDir: 'data/posts',
    uploadsDir: 'public/uploads',
    generateHtaccess: true,
    generate404: true,
    siteTitle: '',
    includeDraftsInBuild: false,
    indexPageSize: 20,
    db: {
        host: 'localhost',
        name: 'irgen_db',
        user: 'root',
        pass: '',
        port: 3306,
    },
};

export function resolveOptions(userOptions: PhpSharedHostingOptions = {}): Required<PhpSharedHostingOptions> {
    const siteBasePath = userOptions.siteBasePath ?? userOptions.publicBasePath ?? defaultOptions.siteBasePath;
    return {
        ...defaultOptions,
        ...userOptions,
        siteBasePath,
    };
}

export const extensionMetadata = {
    name: 'php-shared-hosting',
    version: '0.1.1',
    description: 'Generate PHP-based blogging system for shared hosting',
    target: 'php-shared-hosting',
    mode: 'hybrid',
    manifestVersion: 'v0',
};

export { emitPhpBackend } from './emitter/php-backend';
export { adminPreset, createAdminPreset, applyAdminPreset, emitAdminPreset } from './emitter/admin-preset';
export { appPreset } from './emitter/app-preset';
export { emitConfig } from './emitter/config';
export { emitHtaccess } from './emitter/htaccess';
export { generate, emitPhpSharedHosting } from './generate';

export async function phpBackendEmitter(ir: any, outDir: string, options: any = {}) {
    const metaOptions = (ir && typeof ir === "object" && ir.meta && ir.meta["php-shared-hosting"])
        ? ir.meta["php-shared-hosting"]
        : {};
    const resolvedOpts = resolveOptions({
        ...(metaOptions as PhpSharedHostingOptions),
        ...(options as PhpSharedHostingOptions),
    });

    emitPhpBackend(outDir, resolvedOpts);

    const manifest = generateManifest(resolvedOpts);
    const manifestPath = path.join(outDir, 'config/manifest.json');
    if (!fs.existsSync(path.dirname(manifestPath))) fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

    const appConfig = generateAppConfig(resolvedOpts);
    fs.writeFileSync(path.join(outDir, 'config/app.config.php'), appConfig, 'utf-8');

    const deploymentReadme = generateDeploymentReadme(resolvedOpts);
    fs.writeFileSync(path.join(outDir, 'config/README.txt'), deploymentReadme, 'utf-8');

    emitPhpHealth(outDir, resolvedOpts);
    emitPhpRestApi(outDir, ir, resolvedOpts);
    emitSyndication(outDir, [], resolvedOpts);
    emitHtaccess(outDir, ir, resolvedOpts);
}

export default function register(ctx: ExtensionContext, options?: PhpSharedHostingOptions) {
    const opts = options || {};

    ctx.root.registerMapper("php-shared-hosting", (decl: any) => {
        const apps = decl?.apps || [];
        const entities = apps.flatMap((app: any) => app.entities || []);

        return {
            apps,
            entities,
            meta: decl.meta || {}
        };
    });

    const boundEmitter = async (ir: any, outDir: string, runtimeOpts?: any) => {
        const finalOpts = { ...opts, ...(runtimeOpts || {}) };
        ctx.logger.info('🐘 Extension: Generating PHP Shared Hosting Backend...');
        await phpBackendEmitter(ir, outDir, finalOpts);
        ctx.logger.success(`PHP Backend generated in ${outDir}`);
    };

    ctx.root.registerEmitter("php-shared-hosting", boundEmitter);
    ctx.root.registerTargetEmitter("php-shared-hosting", "php-shared-hosting");

    ctx.registerValidator("php-path-consistency", (bundle: any) => {
        const messages: any[] = [];
        const phpMeta = bundle.meta?.["php-shared-hosting"] as PhpSharedHostingOptions;
        if (phpMeta) {
            if (phpMeta.siteBasePath && !phpMeta.siteBasePath.startsWith("/")) {
                messages.push({
                    type: "warning",
                    message: `PHP Extension: siteBasePath "${phpMeta.siteBasePath}" should ideally start with "/".`
                });
            }
        }
        return messages;
    });

    ctx.registerTemplate({
        id: "php-blog",
        title: "PHP Hybrid App (Blog + REST API)",
        description: "A full-stack hybrid app with a blog, Admin UI, and custom React User App connected to a PHP REST API.",
        generate: async (projectDir: string, options: any) => {
            const pkgJson = {
                name: options.projectName || "my-hybrid-app",
                version: "0.1.0",
                type: "module",
                scripts: {
                    "gen": "irgen app.dsl.ts ui.dsl.ts --ext=irgen-ext-php-shared-hosting --targets=frontend,php-shared-hosting",
                    "build": "irgen app.dsl.ts ui.dsl.ts --ext=irgen-ext-php-shared-hosting --targets=frontend,php-shared-hosting && cd generated/frontend && npm install && npm run build"
                },
                dependencies: { "irgen": "latest", "irgen-ext-php-shared-hosting": "latest" }
            };
            fs.writeFileSync(path.join(projectDir, "package.json"), JSON.stringify(pkgJson, null, 2));

            const appDsl = `
import { app } from "irgen";

app("${options.projectName}", (t) => {
  t.meta("php-shared-hosting", {
    deploymentMode: "mode-a",
    siteTitle: "${options.projectName}",
    db: { host: "localhost", name: "my_app_db", user: "root", pass: "" }
  });

  t.entity("Ticket", (e) => {
    e.model({ title: "string", status: "string" });
    e.list();
    e.get();
  });
});
`.trim();
            fs.writeFileSync(path.join(projectDir, "app.dsl.ts"), appDsl);

            const uiDsl = `
import { frontend } from "irgen";
import { adminPreset, appPreset } from "irgen-ext-php-shared-hosting";

// 1. Admin UI
frontend("admin", (f) => {
  adminPreset({ adminBasePath: "/admin" })(f);
});

// 2. User App
frontend("app", (f) => {
  appPreset({ publicBasePath: "/app" })(f);
  f.page("home", { path: "/" }, (p) => {
     p.component("Welcome", { content: "# Customer Portal" });
     p.component("Tickets", (c) => {
        c.useMacro("Table", { queryOperationId: "api.ticket.list" });
     });
  });
});
`.trim();
            fs.writeFileSync(path.join(projectDir, "ui.dsl.ts"), uiDsl);
            console.log("PHP Hybrid App template scaffolded successfully.");
        }
    });
}

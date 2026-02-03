/**
 * Admin Preset Emitter
 * Generates admin app preset definition compatible with irgen core DeclFrontendAppSchema
 */

import type { PhpSharedHostingOptions } from '../index';
import { allOperations } from '../catalog/operations';

// Minimal definition of irgen Core Schema types needed for this emitter
interface DeclFrontendApp {
    type: "frontend";
    name: string;
    basePath: string;
    datasources: any[];
    operations: any[];
    pages: any[];
    auth?: {
        enabled?: boolean;
        loginPath?: string;
        meOperationId?: string;
        logoutOperationId?: string;
        hideLoginWhenAuthed?: boolean;
    };
    meta?: Record<string, any>;
    requiredComponentKeys?: string[];
}

export type AdminPresetOptions = PhpSharedHostingOptions; // Allow partial options

import { resolveOptions } from '../index';

/**
 * Factory: Create the purely declarative preset object (DeclFrontendApp).
 * Use this if you want to inspect or modify the preset before applying it.
 */
export function createAdminPreset(userOptions: AdminPresetOptions = {}): DeclFrontendApp {
    const options = resolveOptions(userOptions);
    const { adminBasePath, adminApiBasePath } = options;
    const adminRedirect = "/";

    return {
        type: "frontend",
        name: "Admin Posts",
        basePath: adminBasePath,
        meta: {
            "php-shared-hosting": {
                deploymentMode: options.deploymentMode,
                publicBasePath: options.publicBasePath,
                siteBasePath: options.siteBasePath,
                siteBaseUrl: options.siteBaseUrl,
                siteTagline: options.siteTagline,
                siteNav: options.siteNav,
                adminBasePath: options.adminBasePath,
                adminApiBasePath: options.adminApiBasePath,
                postsDir: options.postsDir,
                uploadsDir: options.uploadsDir,
                generateHtaccess: options.generateHtaccess,
                generate404: options.generate404,
                siteTitle: options.siteTitle,
                includeDraftsInBuild: options.includeDraftsInBuild,
                indexPageSize: options.indexPageSize,
            },
        },
        auth: {
            enabled: true,
            loginPath: "/login",
            meOperationId: "auth.me",
            logoutOperationId: "auth.logout",
            hideLoginWhenAuthed: true,
        },

        // 1. DataSource
        datasources: [{
            id: 'adminApi',
            baseUrl: adminApiBasePath,
            withCredentials: true,
            defaultHeaders: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        }],

        // 2. Operations
        operations: allOperations.map(op => {
            const responseType =
                op.responseContentType.includes('json') ? 'json' :
                    op.responseContentType.includes('html') ? 'html' :
                        'text';
            const bodyType = op.requestContentType
                ? (op.requestContentType === 'multipart/form-data' ? 'multipart'
                    : op.requestContentType === 'application/x-www-form-urlencoded' ? 'formUrlEncoded'
                        : op.requestContentType.startsWith('text/') ? 'text'
                            : op.requestContentType.includes('json') ? 'json'
                                : 'json')
                : undefined;

            const slugOps = new Set([
                "posts.getRaw",
                "posts.saveRaw",
                "posts.preview",
                "posts.publish",
                "posts.delete",
            ]);

            const envelopeAdapterId =
                responseType === "json"
                    ? (op.id === "posts.list" ? "ok_data_meta" : "ok_data")
                    : undefined;

            const opEntry: any = {
                id: op.id,
                datasourceId: 'adminApi',
                method: op.method,
                path: op.path,
                response: { type: responseType, ...(envelopeAdapterId ? { envelopeAdapterId } : {}) },
                ...(bodyType ? { body: { type: bodyType, contentType: op.requestContentType } } : {})
            };

            if (slugOps.has(op.id)) {
                opEntry.pathParams = { slug: "slug" };
            }
            if (op.id === "posts.saveRaw") {
                opEntry.body = { type: "text", contentType: "text/plain", build: { var: "markdown" } };
            }
            if (op.id === "posts.delete") {
                opEntry.resultHandling = {
                    invalidate: [{ kind: "operation", operationId: "posts.list" }],
                };
            }

            return opEntry;
        }),

        // 3. Pages (using Macros)
        pages: [
            // Login page
            {
                type: "page",
                name: "login",
                path: "/login",
                hideHeader: true,
                components: [{
                    type: "component",
                    name: "AdminLogin",
                    macro: "AuthPage",
                    props: {
                        loginOperationId: 'auth.login',
                        meOperationId: 'auth.me',
                        redirectOnSuccess: adminRedirect
                    }
                }]
            },

            // Dashboard
            {
                type: "page",
                name: "dashboard",
                path: "/",
                hideHeader: true,
                components: [
                    {
                        type: "component",
                        name: "DashboardHeader",
                        props: { uiVariant: "header" },
                        content: "# Dashboard\nWelcome to your hybrid app control panel."
                    },
                    {
                        type: "component",
                        name: "SystemStatus",
                        props: { uiVariant: "card" },
                        content: "### System Status\n- **PHP Version**: 7.4+\n- **Health**: [Check Status](" + adminApiBasePath + "/health)\n- **Deployment**: Shared Hosting"
                    },
                    {
                        type: "component",
                        name: "DatabaseStatus",
                        props: { uiVariant: "card" },
                        content: "### Database Status\n- **Engine**: MySQL (PDO)\n- **Host**: " + options.db.host + "\n- **Database**: " + options.db.name
                    }
                ]
            },

            // Posts List Page
            {
                type: "page",
                name: "posts-list",
                path: "/posts",
                hideHeader: true,
                components: [{
                    type: "component",
                    name: "PostsTable",
                    macro: "TablePage",
                    props: {
                        title: "Posts",
                        queryOperationId: 'posts.list',
                        rowKey: 'slug',
                        rowNavigateTo: "/posts/:slug",
                        rowActions: [
                            {
                                label: 'Edit',
                                onClick: { kind: 'navigate', to: '/posts/:slug' }
                            },
                            {
                                label: 'Publish',
                                onClick: { kind: 'invoke', operationId: 'posts.publish', confirmMessage: 'Publish this post?', args: { slug: 'item.slug' } }
                            },
                            {
                                label: 'Delete',
                                onClick: { kind: 'invoke', operationId: 'posts.delete', confirmMessage: 'Delete this post?', args: { slug: 'item.slug' } }
                            },
                        ],
                        columns: [
                            { key: 'slug', label: 'Slug', sortable: true },
                            { key: 'title', label: 'Title' },
                            { key: 'updatedAt', label: 'Updated', type: 'datetime' },
                            { key: 'status', label: 'Status', type: 'badge' },
                        ],
                        topActions: [
                            {
                                label: 'New Post',
                                onClick: {
                                    kind: 'navigate',
                                    to: '/posts/new'
                                }
                            },
                            {
                                label: 'Publish All',
                                onClick: {
                                    kind: 'invoke',
                                    operationId: 'system.publishAll'
                                },
                                confirmMessage: 'Rebuild entire site?'
                            },
                        ],
                        filters: [
                            { name: 'q', label: 'Search', type: 'text' },
                            {
                                name: 'status',
                                label: 'Status',
                                type: 'select',
                                options: [
                                    { value: 'all', label: 'All' },
                                    { value: 'draft', label: 'Draft' },
                                    { value: 'published', label: 'Published' },
                                ],
                            },
                        ],
                    }
                }]
            },

            // Post Editor Page
            {
                type: "page",
                name: "post-create",
                path: "/posts/new",
                hideHeader: true,
                components: [
                    {
                        type: "component",
                        name: "PostCreateIntro",
                        props: {
                            uiVariant: "header"
                        },
                        content: "# New Post\nCreate a draft post. The slug becomes the URL path, and frontmatter will be generated on save."
                    },
                    {
                        type: "component",
                        name: "PostCreateForm",
                        form: {
                            submit: {
                                operationId: 'posts.create',
                                successMessage: 'Post created',
                                label: 'Create Post',
                                redirect: adminRedirect
                            },
                            fields: [
                                { name: 'slug', label: 'Slug', type: 'text', validators: { required: true } },
                                { name: 'title', label: 'Title', type: 'text', validators: { required: true } },
                                { name: 'markdown', label: 'Markdown', type: 'textarea' },
                            ]
                        }
                    }
                ]
            },
            {
                type: "page",
                name: "post-editor",
                path: "/posts/:slug",
                hideHeader: true,
                components: [
                    {
                        type: "component",
                        name: "PostEditorIntro",
                        props: {
                            uiVariant: "header"
                        },
                        content: "# Edit Post\nEdit the full markdown document (frontmatter + body)."
                    },
                    {
                        type: "component",
                        name: "PostEditorForm",
                        form: {
                            load: {
                                operationId: "posts.getRaw",
                                args: { slug: "params.slug" },
                                when: "params.slug",
                                mapFields: {
                                    slug: "params.slug",
                                    markdown: "response",
                                },
                            },
                            submit: {
                                operationId: 'posts.saveRaw',
                                successMessage: 'Draft saved',
                                label: 'Save Draft'
                            },
                            fields: [
                                { name: 'slug', label: 'Slug', type: 'text', validators: { required: true }, defaultValue: "params.slug", disabledIf: "true" },
                                { name: 'markdown', label: 'Markdown', type: 'textarea', helpHtml: 'Frontmatter is required. Keep the YAML block at the top (title/slug/status/updatedAt/publishedAt).' },
                            ]
                        }
                    },
                    {
                        type: "component",
                        name: "PostPublishAll",
                        button: {
                            label: 'Publish Site',
                            variant: 'secondary',
                            onClick: {
                                kind: 'invoke',
                                operationId: 'system.publishAll'
                            }
                        }
                    },
                    {
                        type: "component",
                        name: "PostDeleteForm",
                        form: {
                            submit: {
                                operationId: 'posts.delete',
                                confirmMessage: 'Delete this post? This will remove the draft file.',
                                label: 'Delete Post',
                                redirect: adminRedirect,
                                afterSubmit: { kind: "invalidate", id: "posts.list" }
                            },
                            fields: [
                                { name: 'slug', label: 'Slug', type: 'text', validators: { required: true }, defaultValue: "params.slug", className: 'hidden' },
                            ]
                        }
                    }
                ]
            }
        ],

        // 4. Component Dependencies
        requiredComponentKeys: [
            'MarkdownEditor',
            'Button',
            'Table',
            'TextInput',
            'Modal',
            'Toast',
            'UploadButton',
            'ConfirmDialog',
            'CodeBlock',
            'ClipboardCopyButton',
        ],
    };
}

// Re-export renamed function for backward compatibility with generate.ts or other consumers
export { createAdminPreset as emitAdminPreset };

// Type for the Frontend DSL callback argument
// This matches irgen's FrontendCallbackArgs
type FrontendCallbackArgs = {
    page: any;
    component: any;
    datasource: any;
    operation: any;
    resource: any;
    meta: any;
    policy: any;
};

/**
 * Adapter: Applies a DeclFrontendApp preset to a frontend() builder callback.
 * This bridges the gap between the static JSON preset and the builder API.
 */
export function applyAdminPreset(preset: DeclFrontendApp): (a: FrontendCallbackArgs) => void {
    return (f: FrontendCallbackArgs) => {
        // 1. Map Datasources
        if (preset.datasources) {
            for (const ds of preset.datasources) {
                // Remove 'id' from config as it's passed as first arg
                const { id, ...config } = ds;
                f.datasource(id, config);
            }
        }

        // 2. Map Operations
        if (preset.operations) {
            for (const op of preset.operations) {
                const { id, ...config } = op;
                f.operation(id, config);
            }
        }

        // 3. Map Pages & Components
        if (preset.pages) {
            for (const p of preset.pages) {
                f.page(p.name, { path: p.path, hideHeader: p.hideHeader }, (pv: any) => {
                    if (p.components) {
                        for (const c of p.components) {
                            pv.component(c.name, (comp: any) => {
                                // Copy properties from preset to runtime component
                                Object.assign(comp, c);
                            });
                        }
                    }
                });
            }
        }

        const current = (globalThis as any).__IR_CURRENT_FRONTEND;

        // 4. Apply basePath from preset when available
        if (current && preset.basePath) {
            current.basePath = preset.basePath;
        }

        // 4b. Apply auth config from preset when available
        if (current && preset.auth) {
            current.auth = preset.auth;
        }

        // 4b.1 Apply metadata from preset when available
        if (current && preset.meta) {
            current.meta = {
                ...(current.meta || {}),
                ...preset.meta,
            };
        }

        // 4c. Inject frontend build policy to copy admin build into backend public folder
        //     and ensure build output uses the admin basePath.
        if (typeof f.policy === "function" && preset.basePath) {
            f.policy("frontend", {
                styling: {
                    themePack: "admin",
                },
                framework: {
                    rendering: {
                        basePath: preset.basePath,
                    },
                },
                build: {
                    copyTo: {
                        enabled: true,
                        targetRoot: "../php-shared-hosting/public",
                        basePath: preset.basePath,
                    },
                },
            });
        }

        // 5. Preserve requiredComponentKeys (Workaround for v0.2.2)
        if (preset.requiredComponentKeys) {
            if (current) {
                current.requiredComponentKeys = Array.from(new Set([
                    ...(current.requiredComponentKeys || []),
                    ...preset.requiredComponentKeys
                ]));
            }
        }
    };
}

/**
 * Main Entry Point: Presets as a function.
 * Use this directly in frontend(name, adminPreset({...}))
 */
export function adminPreset(options: AdminPresetOptions): (a: FrontendCallbackArgs) => void {
    const decl = createAdminPreset(options);
    return applyAdminPreset(decl);
}

/**
 * Serialize preset to JSON (Utility)
 */
export function serializeAdminPreset(preset: DeclFrontendApp): string {
    return JSON.stringify(preset, null, 2);
}

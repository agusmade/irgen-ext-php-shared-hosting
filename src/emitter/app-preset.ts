/**
 * App Preset Emitter
 * Generates user-facing application preset definition
 */

import type { PhpSharedHostingOptions } from '../index';
import { resolveOptions } from '../index';

interface FrontendCallbackArgs {
    page: any;
    component: any;
    datasource: any;
    operation: any;
    resource: any;
    meta: any;
    policy: any;
}

/**
 * Adapter: Applies a preset configuration to a frontend() builder callback.
 */
export function appPreset(userOptions: PhpSharedHostingOptions = {}): (a: FrontendCallbackArgs) => void {
    const options = resolveOptions(userOptions);
    const { publicBasePath } = options;

    return (f: FrontendCallbackArgs) => {
        const current = (globalThis as any).__IR_CURRENT_FRONTEND;

        // 1. Configure the primary DataSource for the internal API
        // By default, it points to /api/ where the Entity REST endpoints are located.
        f.datasource('api', {
            baseUrl: '/api',
            withCredentials: true,
            defaultHeaders: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        });

        // 2. Apply Build Policy
        // Consumer apps are typically deployed to the root or a specific public path.
        if (typeof f.policy === "function") {
            f.policy("frontend", {
                framework: {
                    rendering: {
                        basePath: publicBasePath,
                    },
                },
                build: {
                    copyTo: {
                        enabled: true,
                        targetRoot: "../php-shared-hosting/public",
                        basePath: publicBasePath,
                    },
                },
            });
        }

        // 3. Inject Metadata & Sync basePath
        if (current) {
            current.basePath = publicBasePath;
            current.meta = current.meta || {};
            current.meta["php-shared-hosting"] = {
                ...(current.meta["php-shared-hosting"] || {}),
                isUserApp: true,
                publicBasePath
            };
        }
    };
}

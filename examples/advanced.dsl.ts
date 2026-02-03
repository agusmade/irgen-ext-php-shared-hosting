/**
 * Advanced Usage Example
 * 
 * This DSL demonstrates how to "Inspect, Modify, then Apply" the preset.
 * We use `createAdminPreset` to get the raw object, modify it, and then
 * use `applyAdminPreset` to feed it into the builder.
 */

import { frontend } from 'ir-codegen';
import { createAdminPreset, applyAdminPreset } from '../src/index';

// 1. Create the preset object (Factory)
const decl = createAdminPreset({
    adminBasePath: "/admin",
    adminApiBasePath: "/admin-api"
});

// 2. Modify the preset object (Inspect & Patch)
decl.name = "Enterprise Blog Admin";

// Inject a custom page
decl.pages.unshift({
    type: "page",
    name: "custom-dashboard",
    path: "/custom-dashboard",
    components: [
        {
            type: "component",
            name: "WelcomeCard",
            macro: {
                type: "Card",
                props: {
                    title: "Welcome Administrator",
                    content: "This customization was injected via DSL!"
                }
            }
        }
    ]
});

// 3. Apply the modified preset (Adapter)
frontend("admin", applyAdminPreset(decl));

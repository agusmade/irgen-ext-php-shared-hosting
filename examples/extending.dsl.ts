/**
 * Extending Example
 * 
 * This DSL demonstrates the "Composition" pattern:
 * 1. Invoke the preset to populate the builder with default pages.
 * 2. Use the standard DSL builder to ADD more pages or components on top of it.
 * 
 * This is useful when you want the standard admin panel PLUS some custom features.
 */

// @ts-ignore
import { frontend } from 'ir-codegen';
import { adminPreset } from '../src/index';

frontend("admin", (f: any) => {
    // 1. Apply the Preset
    // The preset returns a function `(f) => void`, so we call it immediately with our builder instance.
    adminPreset({
        adminBasePath: "/admin",
        adminApiBasePath: "/admin-api"
    })(f);

    // 2. Add Custom Pages (Extending)
    f.page("members", { path: "/members" }, (p: any) => {
        p.component("MembersTable", (c: any) => {
            // We can use Macros manually by setting the 'macro' property
            // (Using 'any' cast because DSL types might strictly follow basic components)
            c.macro = {
                type: "TablePage",
                props: {
                    title: "Members",
                    queryOperationId: "members.list",
                    columns: [
                        { key: "name", label: "Name" },
                        { key: "email", label: "Email" },
                        { key: "joinedAt", label: "Joined", type: "date" }
                    ],
                    filters: [
                        { name: "q", label: "Search", type: "text" }
                    ]
                }
            };
        });
    });
});

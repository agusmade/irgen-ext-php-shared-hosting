/**
 * Basic Usage Example
 * 
 * This DSL demonstrates the new "Ergonomic API" for consuming the extension.
 * Instead of manually mapping the preset JSON, we assume the extension library provides
 * a helper function `adminPreset` that does the heavy lifting.
 * 
 * Note: Since this example runs in "user land" where the extension library is not installed
 * as a node module, we import from the local source path for demonstration. 
 * In a real project, this would be: import { adminPreset } from 'irgen-ext-php-shared-hosting';
 */

import { frontend } from 'irgen';

// Import from the extension source directly (simulating package import)
import { adminPreset } from '../src/index';

frontend("admin", adminPreset({
    // Pass options to configure the preset
    adminBasePath: "/admin",
    adminApiBasePath: "/admin-api",

    // Note: These options are passed to createAdminPreset(), which returns a DeclFrontendApp,
    // which is then passed to applyAdminPreset(), which returns the callback.
}));

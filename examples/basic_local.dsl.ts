import { frontend } from '../../../src/index.js';
import { adminPreset } from '../src/index.js';

frontend("admin", adminPreset({
    adminBasePath: "/admin",
    adminApiBasePath: "/admin-api",
}));

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const mod = require("./dist/index.js");

export const adminPreset = mod.adminPreset;
export const appPreset = mod.appPreset;
export const createAdminPreset = mod.createAdminPreset;
export const applyAdminPreset = mod.applyAdminPreset;
export const emitPhpBackend = mod.emitPhpBackend;
export const emitConfig = mod.emitConfig;
export const emitHtaccess = mod.emitHtaccess;
export const generate = mod.generate;
export const emitPhpSharedHosting = mod.emitPhpSharedHosting;
export const extensionMetadata = mod.extensionMetadata;
export const defaultOptions = mod.defaultOptions;
export const resolveOptions = mod.resolveOptions;
export default mod;

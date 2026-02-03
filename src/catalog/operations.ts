/**
 * Default Operation Catalog v0
 * Defines all API operations for the PHP shared hosting admin backend
 */

export interface Operation {
    id: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    path: string;
    requestContentType?: string;
    responseContentType: string;
    description: string;
}

/**
 * Auth Operations
 */
export const authOperations: Operation[] = [
    {
        id: 'auth.me',
        method: 'GET',
        path: '/auth/me',
        responseContentType: 'application/json',
        description: 'Get current session user',
    },
    {
        id: 'auth.login',
        method: 'POST',
        path: '/auth/login',
        requestContentType: 'application/x-www-form-urlencoded',
        responseContentType: 'application/json',
        description: 'Login with username and password',
    },
    {
        id: 'auth.logout',
        method: 'POST',
        path: '/auth/logout',
        responseContentType: 'application/json',
        description: 'Logout current session',
    },
];

/**
 * Posts Operations
 */
export const postsOperations: Operation[] = [
    {
        id: 'posts.list',
        method: 'GET',
        path: '/posts',
        responseContentType: 'application/json',
        description: 'List all posts with optional filtering',
    },
    {
        id: 'posts.create',
        method: 'POST',
        path: '/posts',
        requestContentType: 'application/json',
        responseContentType: 'application/json',
        description: 'Create a new post',
    },
    {
        id: 'posts.getRaw',
        method: 'GET',
        path: '/posts/:slug/raw',
        responseContentType: 'text/plain',
        description: 'Get raw markdown content of a post',
    },
    {
        id: 'posts.saveRaw',
        method: 'PUT',
        path: '/posts/:slug/raw',
        requestContentType: 'text/plain',
        responseContentType: 'application/json',
        description: 'Save raw markdown content of a post',
    },
    {
        id: 'posts.preview',
        method: 'POST',
        path: '/posts/:slug/preview',
        responseContentType: 'text/html',
        description: 'Preview rendered HTML of a post',
    },
    {
        id: 'posts.publish',
        method: 'POST',
        path: '/posts/:slug/publish',
        responseContentType: 'application/json',
        description: 'Publish a single post (and rebuild index)',
    },
    {
        id: 'posts.delete',
        method: 'DELETE',
        path: '/posts/:slug',
        responseContentType: 'application/json',
        description: 'Delete a post (hard delete)',
    },
];

/**
 * System Operations
 */
export const systemOperations: Operation[] = [
    {
        id: 'system.publishAll',
        method: 'POST',
        path: '/publish',
        responseContentType: 'application/json',
        description: 'Rebuild entire static site',
    },
];

/**
 * Media Operations
 */
export const mediaOperations: Operation[] = [
    {
        id: 'media.upload',
        method: 'POST',
        path: '/media',
        requestContentType: 'multipart/form-data',
        responseContentType: 'application/json',
        description: 'Upload a media file',
    },
];

/**
 * Diagnostic Operations (optional but recommended)
 */
export const diagnosticOperations: Operation[] = [
    {
        id: 'system.health',
        method: 'GET',
        path: '/health',
        responseContentType: 'application/json',
        description: 'Health check endpoint',
    },
    {
        id: 'system.info',
        method: 'GET',
        path: '/info',
        responseContentType: 'application/json',
        description: 'System information and manifest version',
    },
];

/**
 * All operations combined
 */
export const allOperations: Operation[] = [
    ...authOperations,
    ...postsOperations,
    ...systemOperations,
    ...mediaOperations,
    ...diagnosticOperations,
];

/**
 * Get operation by ID
 */
export function getOperationById(id: string): Operation | undefined {
    return allOperations.find(op => op.id === id);
}

/**
 * Get operations by category
 */
export function getOperationsByCategory(category: 'auth' | 'posts' | 'system' | 'media' | 'diagnostic'): Operation[] {
    switch (category) {
        case 'auth': return authOperations;
        case 'posts': return postsOperations;
        case 'system': return systemOperations;
        case 'media': return mediaOperations;
        case 'diagnostic': return diagnosticOperations;
        default: return [];
    }
}

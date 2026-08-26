/**
 * Production settings. The API is expected behind the same origin at `/api`
 * (reverse proxy), so the built app carries no hard-coded host name.
 */
export const environment = {
  production: true,
  apiUrl: '/api',
};

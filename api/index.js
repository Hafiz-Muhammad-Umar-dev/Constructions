const { createNestApplication } = require('../apps/api/dist/bootstrap');

let cachedApp = null;

function getApp() {
  if (!cachedApp) {
    cachedApp = createNestApplication().then((app) => app.getHttpAdapter().getInstance());
  }
  return cachedApp;
}

module.exports = async function handler(request, response) {
  const parsed = new URL(request.url || '/', 'http://localhost');
  if (parsed.pathname === '/api' || parsed.pathname === '/api/index') {
    const originalPath = parsed.searchParams.get('path');
    if (originalPath !== null) {
      parsed.searchParams.delete('path');
      const query = parsed.searchParams.toString();
      request.url =
        (originalPath.startsWith('/') ? originalPath : `/${originalPath}`) +
        (query ? `?${query}` : '');
    }
  }

  const app = await getApp();
  app(request, response);
};

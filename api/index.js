const { createNestApplication } = require('../apps/api/dist/bootstrap');

let cachedApp = null;

function getApp() {
  if (!cachedApp) {
    cachedApp = createNestApplication().then((app) => app.getHttpAdapter().getInstance());
  }
  return cachedApp;
}

module.exports = async function handler(request, response) {
  const app = await getApp();
  app(request, response);
};

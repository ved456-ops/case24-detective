import { Hono } from 'hono';
import { createApiRouter, type ApiRouterDeps } from './routes/api';
import { attachErrorHandlers } from './routes/healthRouter';
import { menu } from './routes/menu';
import { triggers } from './routes/triggers';

export const createApp = (apiDeps?: ApiRouterDeps) => {
  const app = new Hono();
  const internal = new Hono();

  internal.route('/menu', menu);
  internal.route('/triggers', triggers);

  app.route('/api', createApiRouter(apiDeps));
  app.route('/internal', internal);

  return attachErrorHandlers(app);
};

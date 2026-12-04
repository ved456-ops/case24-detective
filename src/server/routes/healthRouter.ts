import { Hono } from 'hono';
import type {
  ApiErrorResponse,
  HealthResponse,
} from '../../shared/types/health.ts';

export type HealthDeps = {
  caseId: string;
  getContext: () => {
    userId?: string | undefined;
    postId?: string | undefined;
    subredditName?: string | undefined;
  };
  getCurrentUsername: () => Promise<string | undefined>;
};

export const createHealthRouter = (deps: HealthDeps) => {
  const router = new Hono();

  router.get('/health', async (c) => {
    try {
      const ctx = deps.getContext();
      const isAuthenticated = Boolean(ctx.userId);
      let username: string | null = null;

      if (isAuthenticated) {
        const currentUsername = await deps.getCurrentUsername();
        username = currentUsername ?? null;
      }

      return c.json<HealthResponse>({
        status: 'ok',
        service: 'case24-server',
        framework: 'hono',
        caseId: deps.caseId,
        postId: ctx.postId ?? null,
        subredditName: ctx.subredditName ?? null,
        isAuthenticated,
        username,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('API Health Error:', error);
      const message =
        error instanceof Error ? error.message : 'Unexpected server error';
      return c.json<ApiErrorResponse>({ status: 'error', message }, 500);
    }
  });

  return router;
};

export const attachErrorHandlers = (app: Hono) => {
  app.notFound((c) =>
    c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: `Route not found: ${c.req.path}`,
      },
      404
    )
  );

  app.onError((err, c) => {
    console.error('Unhandled Hono server error:', err);
    return c.json<ApiErrorResponse>(
      {
        status: 'error',
        message: err instanceof Error ? err.message : 'Internal server error',
      },
      500
    );
  });

  return app;
};

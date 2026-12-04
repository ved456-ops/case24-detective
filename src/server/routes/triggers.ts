import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createCasePost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createCasePost();
    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `CASE 24 post created in r/${context.subredditName ?? 'unknown'} (${post.id}, trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error('Error handling onAppInstall:', error);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create initial CASE 24 post',
      },
      400
    );
  }
});

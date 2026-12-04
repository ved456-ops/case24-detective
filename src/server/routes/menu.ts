import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createCasePost } from '../core/post';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createCasePost();
    const subredditName = context.subredditName;

    if (subredditName) {
      return c.json<UiResponse>(
        {
          navigateTo: `https://reddit.com/r/${subredditName}/comments/${post.id}`,
        },
        200
      );
    }

    return c.json<UiResponse>(
      {
        showToast: 'Created CASE 24 post',
      },
      200
    );
  } catch (error) {
    console.error('Error creating CASE 24 post:', error);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to create CASE 24 post',
      },
      400
    );
  }
});

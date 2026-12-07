import { context, reddit } from '@devvit/web/server';

export const DEFAULT_CASE_ID = 'case-01-917';
export const DEFAULT_POST_TITLE = 'CASE 24 — Case #01: THE 9:17 CASE';

export const createCasePost = async (title: string = DEFAULT_POST_TITLE) => {
  const subredditName = context.subredditName;
  return await reddit.submitCustomPost({
    ...(subredditName ? { subredditName } : {}),
    title,
    entry: 'default',
    postData: {
      caseId: DEFAULT_CASE_ID,
    },
    textFallback: {
      text: 'CASE 24 — Case #01: THE 9:17 CASE. Open this post on Reddit to inspect the evidence, expose contradictions, and submit your final accusation.',
    },
  });
};

export const buildPostNavigateUrl = (
  post: { id: string; url?: string | undefined; permalink?: string | undefined },
  subredditName?: string | undefined
): string | null => {
  if (typeof post.url === 'string' && post.url.startsWith('https://')) {
    return post.url;
  }
  if (typeof post.permalink === 'string' && post.permalink.startsWith('/')) {
    return `https://www.reddit.com${post.permalink}`;
  }
  if (subredditName && post.id) {
    const bareId = post.id.replace(/^t3_/i, '');
    return `https://www.reddit.com/r/${subredditName}/comments/${bareId}`;
  }
  return null;
};

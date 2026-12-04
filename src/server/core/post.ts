import { reddit } from '@devvit/web/server';

export const DEFAULT_CASE_ID = 'case-01-917';
export const DEFAULT_POST_TITLE = 'CASE 24 — Case #01: THE 9:17 CASE';

export const createCasePost = async (title: string = DEFAULT_POST_TITLE) => {
  return await reddit.submitCustomPost({
    title,
  });
};

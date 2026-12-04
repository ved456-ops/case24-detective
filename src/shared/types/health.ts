export type HealthResponse = {
  status: 'ok';
  service: 'case24-server';
  framework: 'hono';
  caseId: string;
  postId: string | null;
  subredditName: string | null;
  isAuthenticated: boolean;
  username: string | null;
  timestamp: string;
};

export type ApiErrorResponse = {
  status: 'error';
  message: string;
  code?: string;
};

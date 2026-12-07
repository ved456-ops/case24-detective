import './index.css';

import { getWebViewMode, showShareSheet, showToast } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CaseWorkspace } from './components/CaseWorkspace.tsx';
import type { NativeShareHandler } from './utils/shareResult.ts';

const getInitialWebViewMode = (): string => {
  try {
    return getWebViewMode();
  } catch {
    return 'standalone';
  }
};

type DevvitGlobalShape = {
  devvit?: {
    context?: {
      postId?: string;
    };
  };
};

const getDevvitPostId = (): string | undefined =>
  (globalThis as unknown as DevvitGlobalShape).devvit?.context?.postId;

const createDevvitNativeShare = (): NativeShareHandler | undefined => {
  const postId = getDevvitPostId();
  if (!postId) {
    return undefined;
  }
  return async ({ title, text }) => {
    await showShareSheet({ title, text });
    try {
      showToast('Case result ready to share.');
    } catch {
      // Toast feedback is optional outside active Devvit host.
    }
  };
};

export const GameApp = () => (
  <CaseWorkspace
    webViewMode={getInitialWebViewMode()}
    onNativeShare={createDevvitNativeShare()}
  />
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>
);

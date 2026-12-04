import './index.css';

import { getWebViewMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CaseWorkspace } from './components/CaseWorkspace.tsx';

const getInitialWebViewMode = (): string => {
  try {
    return getWebViewMode();
  } catch {
    return 'standalone';
  }
};

export const GameApp = () => (
  <CaseWorkspace webViewMode={getInitialWebViewMode()} />
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameApp />
  </StrictMode>
);

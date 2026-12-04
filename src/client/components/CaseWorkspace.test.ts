import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { CASE_01_917 } from '../../server/cases/case-01-917.ts';
import {
  createEmptyInvestigationState,
  sanitizeCaseForPlayer,
  toPlayerProgress,
} from '../../server/engine/sanitizer.ts';
import {
  createInitialInvestigationState,
  type InvestigationState,
} from '../state/investigationState.ts';
import type { InvestigationController } from '../state/useInvestigation.ts';

type CaseWorkspaceViewComponent = (props: {
  controller: InvestigationController;
  webViewMode?: string;
}) => React.ReactElement;

const noopAsync = async () => {};
const noop = () => {};

const makeController = (state: InvestigationState): InvestigationController => ({
  state,
  reloadCase: noopAsync,
  refreshProgress: noopAsync,
  setActiveTab: noop,
  selectEvidence: noop,
  inspectEvidenceItem: noopAsync,
  selectSuspect: noop,
  selectBoardStatement: noop,
  selectBoardEvidence: noop,
  challengeStatementOnBoard: noop,
  useEvidenceOnBoard: noop,
  submitSelectedContradiction: noopAsync,
  clearInspectError: noop,
  clearContradictionFeedback: noop,
});

void describe('Phase 4 rendered React UI components (Steps 1-5 & 360px mobile checks)', () => {
  let viteServer: ViteDevServer;
  let CaseWorkspaceView: CaseWorkspaceViewComponent;

  before(async () => {
    viteServer = await createServer({
      configFile: false,
      plugins: [react()],
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    const mod = (await viteServer.ssrLoadModule(
      '/src/client/components/CaseWorkspace.tsx'
    )) as { CaseWorkspaceView: CaseWorkspaceViewComponent };
    CaseWorkspaceView = mod.CaseWorkspaceView;
  });

  after(async () => {
    await viteServer.close();
  });

  void it('Step 1: renders public Case Briefing without leaking culprit, motive, or hidden findings', () => {
    const sanitized = sanitizeCaseForPlayer(CASE_01_917, null);
    const state: InvestigationState = {
      ...createInitialInvestigationState(),
      status: 'ready',
      isAuthenticated: false,
      caseData: sanitized,
      progress: null,
      activeTab: 'briefing',
    };

    const html = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController(state),
      })
    );

    assert.ok(html.includes('THE 9:17 CASE'));
    assert.ok(html.includes('Aegis-7 Solid-State Micro-Cell'));
    assert.ok(html.includes('Vault Unit B'));
    assert.ok(html.includes('9:17 PM'));
    assert.ok(html.includes('Start Investigation'));
    assert.ok(html.includes('Guest Preview Mode'));

    // Zero solution or uninspected secrets in briefing HTML
    assert.equal(html.includes('Kestrel Acquisition'), false);
    assert.equal(html.includes('$140,000'), false);
    assert.equal(html.includes('Amber Cryo-Gel'), false);
    assert.equal(html.includes('Cryo-Purge Maintenance Mode'), false);
    assert.equal(html.includes('culpritId'), false);
  });

  void it('Step 2: renders all 6 exhibits E1-E6 and reveals findings only for inspected exhibits', () => {
    const fresh = sanitizeCaseForPlayer(CASE_01_917, null);
    const lockerHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: fresh,
          progress: toPlayerProgress(
            CASE_01_917,
            createEmptyInvestigationState('case-01-917')
          ),
          activeTab: 'evidence',
        }),
      })
    );

    for (const code of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6']) {
      assert.ok(lockerHtml.includes(`>${code}<`), `Expected exhibit ${code}`);
    }
    assert.equal(lockerHtml.includes('Amber Cryo-Gel'), false);

    // Guest opening uninspected E4 sees sealed notice and zero findings
    const guestPreviewHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: false,
          caseData: fresh,
          progress: null,
          activeTab: 'evidence',
          selectedEvidenceId: 'ev-forensics',
        }),
      })
    );
    assert.ok(guestPreviewHtml.includes('Forensic Report Sealed'));
    assert.equal(guestPreviewHtml.includes('Amber Cryo-Gel'), false);

    // Authenticated user after server inspection of E4 sees forensic findings & fact tags
    const inspectedServerState = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-forensics'],
      inspectedEvidenceTimestamps: {
        'ev-forensics': '2026-12-04T15:05:00.000Z',
      },
    };
    const inspectedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, inspectedServerState),
          progress: toPlayerProgress(CASE_01_917, inspectedServerState),
          activeTab: 'evidence',
          selectedEvidenceId: 'ev-forensics',
        }),
      })
    );
    assert.ok(inspectedHtml.includes('Amber Cryo-Gel'));
    assert.ok(inspectedHtml.includes('8.0°C ± 0.5°C'));
    assert.ok(inspectedHtml.includes('Use E4 on Investigation Board'));
  });

  void it('Step 3: renders all 3 suspects and 9 canonical statements, gating confrontation lines', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');
    const freshData = sanitizeCaseForPlayer(CASE_01_917, emptyServer);

    for (const suspect of freshData.suspects) {
      const html = renderToStaticMarkup(
        React.createElement(CaseWorkspaceView, {
          controller: makeController({
            ...createInitialInvestigationState(),
            status: 'ready',
            isAuthenticated: true,
            caseData: freshData,
            progress: toPlayerProgress(CASE_01_917, emptyServer),
            activeTab: 'suspects',
            selectedSuspectId: suspect.id,
          }),
        })
      );

      assert.ok(html.includes(suspect.name));
      for (const stmt of suspect.statements) {
        assert.ok(html.includes(stmt.id));
        assert.ok(html.includes(stmt.text.slice(0, 32)));
      }
      assert.equal(html.includes('Unlocked Confrontation Response'), false);
    }

    // After server confirms c-alibi, confrontation unlocks ONLY for sarah-s1
    const discoveredServer = {
      ...emptyServer,
      inspectedEvidenceIds: ['ev-door-log'],
      inspectedEvidenceTimestamps: {
        'ev-door-log': '2026-12-04T15:05:00.000Z',
      },
      discoveredContradictionIds: ['c-alibi'],
      discoveredContradictionTimestamps: {
        'c-alibi': '2026-12-04T15:06:00.000Z',
      },
    };
    const sarahAfterHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, discoveredServer),
          progress: toPlayerProgress(CASE_01_917, discoveredServer),
          activeTab: 'suspects',
          selectedSuspectId: 'suspect-sarah',
        }),
      })
    );
    assert.ok(sarahAfterHtml.includes('Unlocked Confrontation Response'));
    assert.ok(sarahAfterHtml.includes('HVAC pressure shift'));
    assert.equal(sarahAfterHtml.includes('SOP binder'), false);
  });

  void it('Steps 4 & 5: renders Red-String Board, non-spoiler mismatch, restored contradictions, timeline, hints notice, and error/locked states', () => {
    const fullServerState = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
      inspectedEvidenceTimestamps: Object.fromEntries(
        CASE_01_917.evidence.map((e) => [e.id, '2026-12-04T15:05:00.000Z'])
      ),
      discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
      discoveredContradictionTimestamps: {
        'c-alibi': '2026-12-04T15:06:00.000Z',
        'c-method': '2026-12-04T15:07:00.000Z',
        'c-forensic': '2026-12-04T15:08:00.000Z',
      },
      wrongLinkAttempts: 1,
    };

    const boardHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, fullServerState),
          progress: toPlayerProgress(CASE_01_917, fullServerState),
          activeTab: 'board',
          boardStatementId: 'miller-s1',
          boardEvidenceId: 'ev-door-log',
          contradictionFeedback: {
            kind: 'mismatch',
            statementId: 'miller-s1',
            evidenceId: 'ev-door-log',
            feedback:
              'No direct contradiction established. This evidence does not directly refute the selected statement.',
          },
        }),
      })
    );

    // Restored 3/3 red-string contradictions + 18 timeline events + 6/6 exhibits
    assert.ok(boardHtml.includes('data-contradiction-id="c-alibi"'));
    assert.ok(boardHtml.includes('data-contradiction-id="c-method"'));
    assert.ok(boardHtml.includes('data-contradiction-id="c-forensic"'));
    assert.ok(boardHtml.includes('6/6'));
    assert.ok(boardHtml.includes('3/3'));
    assert.ok(boardHtml.includes('18 Events'));
    assert.ok(boardHtml.includes('No Direct Contradiction Established'));
    assert.ok(boardHtml.includes('UNAVAILABLE · API DEPENDENCY'));
    assert.ok(boardHtml.includes('POST /api/case/hint'));

    // Locked state and network error state render clear actionable alerts
    const lockedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, {
            ...fullServerState,
            isLocked: true,
          }),
          progress: toPlayerProgress(CASE_01_917, {
            ...fullServerState,
            isLocked: true,
          }),
          activeTab: 'board',
        }),
      })
    );
    assert.ok(lockedHtml.includes('CASE LOCKED'));

    const errorHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'error',
          loadError: 'Unable to reach the case server.',
        }),
      })
    );
    assert.ok(errorHtml.includes('Unable to Load Case File'));
    assert.ok(errorHtml.includes('Retry Connection'));

    // Mobile 360px overflow & touch-target safeguards
    assert.ok(boardHtml.includes('overflow-x-hidden'));
    assert.ok(boardHtml.includes('grid-cols-4'));
    assert.ok(boardHtml.includes('min-h-[44px]'));
    assert.equal(/\bw-\[(?:[4-9]\d\d|\d{4,})px\]/.test(boardHtml), false);
    assert.equal(/\bmin-w-\[(?:[4-9]\d\d|\d{4,})px\]/.test(boardHtml), false);
  });
});

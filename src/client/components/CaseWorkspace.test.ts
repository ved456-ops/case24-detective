import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import react from '@vitejs/plugin-react';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';
import { CASE_01_917 } from '../../server/cases/case-01-917.ts';
import { buildFinalVerdictResult } from '../../server/engine/accusation.ts';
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
  requestNextHint: noopAsync,
  clearHintError: noop,
  selectAccuseSuspect: noop,
  toggleAccuseEvidence: noop,
  submitFinalAccusation: noopAsync,
  clearAccusationError: noop,
  loadLeaderboard: noopAsync,
  refreshLeaderboard: noopAsync,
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

  void it('Step 1: renders Classified Case Folder opening and revealed Case Briefing without leaking culprit, motive, or hidden findings', () => {
    const sanitized = sanitizeCaseForPlayer(CASE_01_917, null);
    const sealedState: InvestigationState = {
      ...createInitialInvestigationState(),
      status: 'ready',
      isAuthenticated: false,
      caseData: sanitized,
      progress: null,
      activeTab: 'briefing',
    };

    const sealedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController(sealedState),
      })
    );

    // Closed Classified Case Folder full-screen opening stage
    assert.ok(sealedHtml.includes('noir-opening-screen'));
    assert.ok(sealedHtml.includes('CASE 24'));
    assert.ok(sealedHtml.includes('CASE #01'));
    assert.ok(sealedHtml.includes('CLASSIFIED INVESTIGATION'));
    assert.ok(sealedHtml.includes('OPEN CLASSIFIED FILE'));
    assert.ok(sealedHtml.includes('Guest Preview Mode'));

    // Opened Case Briefing stage (returning session or post-opening transition)
    const openedServerState = {
      ...createEmptyInvestigationState('case-01-917'),
      inspectedEvidenceIds: ['ev-corridor-log'],
      inspectedEvidenceTimestamps: {
        'ev-corridor-log': '2026-12-04T15:01:00.000Z',
      },
    };
    const openedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, openedServerState),
          progress: toPlayerProgress(CASE_01_917, openedServerState),
          activeTab: 'briefing',
        }),
      })
    );

    assert.ok(openedHtml.includes('THE 9:17 CASE'));
    assert.ok(openedHtml.includes('Aegis-7 Solid-State Micro-Cell'));
    assert.ok(openedHtml.includes('Vault Unit B'));
    assert.ok(openedHtml.includes('9:17 PM'));
    assert.ok(openedHtml.includes('Replay Opening'));
    assert.ok(openedHtml.includes('ACTIVE INVESTIGATION'));

    // Closed/locked briefing displays CASE CLOSED and View Case Report CTA
    const closedBriefingHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, {
            ...openedServerState,
            isLocked: true,
          }),
          progress: toPlayerProgress(CASE_01_917, {
            ...openedServerState,
            isLocked: true,
          }),
          activeTab: 'briefing',
        }),
      })
    );
    assert.ok(closedBriefingHtml.includes('CASE CLOSED'));
    assert.ok(closedBriefingHtml.includes('View Case Report &amp; Score'));

    // Zero solution or uninspected secrets in either opening stage
    for (const html of [sealedHtml, openedHtml]) {
      assert.equal(html.includes('Kestrel Acquisition'), false);
      assert.equal(html.includes('$140,000'), false);
      assert.equal(html.includes('Amber Cryo-Gel'), false);
      assert.equal(html.includes('Cryo-Purge Maintenance Mode'), false);
      assert.equal(html.includes('culpritId'), false);
    }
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
    assert.ok(boardHtml.includes('Level 0 / 3'));
    assert.ok(boardHtml.includes('Request Hint · Level 1 (Gentle Nudge)'));
    // Unrevealed hints must remain absent from rendered HTML
    for (const h of CASE_01_917.solution.hints) {
      assert.equal(boardHtml.includes(h.title), false);
      assert.equal(boardHtml.includes(h.text), false);
    }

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
    assert.ok(boardHtml.includes('grid-cols-6'));
    assert.ok(boardHtml.includes('min-h-[44px]'));
    assert.equal(/\bw-\[(?:[4-9]\d\d|\d{4,})px\]/.test(boardHtml), false);
    assert.equal(/\bmin-w-\[(?:[4-9]\d\d|\d{4,})px\]/.test(boardHtml), false);
  });

  void it('Steps 6-8: renders Final Accusation builder without solution leaks, and renders Case Reveal & Detective Score after submission', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');
    const builderHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, emptyServer),
          progress: toPlayerProgress(CASE_01_917, emptyServer),
          finalVerdict: null,
          activeTab: 'accuse',
        }),
      })
    );

    assert.ok(builderHtml.includes('Name the Culprit'));
    assert.ok(builderHtml.includes('Investigation Incomplete'));
    assert.ok(builderHtml.includes('Dr. Arthur Miller'));
    assert.ok(builderHtml.includes('Sarah Vance'));
    assert.ok(builderHtml.includes('James Mercer'));
    // Must not leak culprit or motive before submission
    assert.equal(builderHtml.includes('Kestrel Acquisition'), false);
    assert.equal(builderHtml.includes('$140,000'), false);
    assert.equal(builderHtml.includes('CASE SOLVED'), false);

    // Correct accusation verdict -> CASE SOLVED, Grade S, 1000/1000, complete Case Reveal
    const fullMetrics = {
      inspectedEvidenceIds: CASE_01_917.evidence.map((e) => e.id),
      discoveredContradictionIds: ['c-alibi', 'c-method', 'c-forensic'],
      revealedHintIds: [],
      wrongLinkAttempts: 0,
    };
    const solvedVerdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-sarah', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      fullMetrics,
      '2026-12-05T10:30:00.000Z'
    );
    const solvedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, {
            ...emptyServer,
            ...fullMetrics,
            isLocked: true,
          }),
          progress: toPlayerProgress(CASE_01_917, {
            ...emptyServer,
            ...fullMetrics,
            isLocked: true,
          }),
          finalVerdict: solvedVerdict,
          activeTab: 'accuse',
        }),
      })
    );

    assert.ok(solvedHtml.includes('CASE SOLVED'));
    assert.ok(solvedHtml.includes('1000'));
    assert.ok(solvedHtml.includes('Grade S'));
    assert.ok(solvedHtml.includes('Share My Result'));
    assert.ok(solvedHtml.includes('Copy Result Text'));
    assert.ok(solvedHtml.includes('View Leaderboard →'));
    assert.ok(solvedHtml.includes('Culprit: Sarah Vance'));
    assert.ok(solvedHtml.includes('Kestrel Acquisition'));
    assert.ok(solvedHtml.includes('Complete Verified Crime Timeline (18 Events)'));
    assert.ok(solvedHtml.includes('Why the Other Two Suspects Are Innocent'));

    // Incorrect accusation verdict -> CASE UNSOLVED, Grade C, reveals actual culprit
    const wrongVerdict = buildFinalVerdictResult(
      CASE_01_917,
      { suspectId: 'suspect-miller', evidenceIds: ['ev-forensics', 'ev-door-log'] },
      fullMetrics,
      '2026-12-05T10:31:00.000Z'
    );
    const wrongHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, {
            ...emptyServer,
            ...fullMetrics,
            isLocked: true,
          }),
          progress: toPlayerProgress(CASE_01_917, {
            ...emptyServer,
            ...fullMetrics,
            isLocked: true,
          }),
          finalVerdict: wrongVerdict,
          activeTab: 'accuse',
        }),
      })
    );

    assert.ok(wrongHtml.includes('CASE UNSOLVED'));
    assert.ok(wrongHtml.includes('250'));
    assert.ok(wrongHtml.includes('Grade C'));
    assert.ok(wrongHtml.includes('Dr. Arthur Miller'));
    assert.ok(wrongHtml.includes('Sarah Vance'));
  });

  void it('Step 5 Hints UI: renders sequential levels, loading/error states, guest secrecy, and all-unlocked completion', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');

    // Level 1 unlocked: shows Hint 1 only, next button is Level 2, Hints 2 & 3 stay hidden
    const level1Server = {
      ...emptyServer,
      revealedHintIds: ['hint-1'],
      revealedHintTimestamps: { 'hint-1': '2026-12-05T11:00:00.000Z' },
    };
    const level1Html = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, level1Server),
          progress: toPlayerProgress(CASE_01_917, level1Server),
          activeTab: 'board',
          lastUnlockedHintId: 'hint-1',
        }),
      })
    );
    assert.ok(level1Html.includes('Level 1 / 3'));
    assert.ok(level1Html.includes('-15 pts Precision'));
    assert.ok(level1Html.includes('Newly Unlocked'));
    assert.ok(level1Html.includes(CASE_01_917.solution.hints[0]?.title ?? ''));
    assert.ok(
      level1Html.includes('Request Hint · Level 2 (Investigative Direction)')
    );
    assert.equal(
      level1Html.includes(CASE_01_917.solution.hints[1]?.title ?? ''),
      false
    );
    assert.equal(
      level1Html.includes(CASE_01_917.solution.hints[2]?.title ?? ''),
      false
    );

    // Loading & error states
    const loadingErrorHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, level1Server),
          progress: toPlayerProgress(CASE_01_917, level1Server),
          activeTab: 'board',
          requestingHint: true,
          hintError: {
            status: 500,
            code: 'STORAGE_ERROR',
            message: 'Unable to save hint progress right now.',
          },
        }),
      })
    );
    assert.ok(loadingErrorHtml.includes('Unlocking Level 2 from Server...'));
    assert.ok(loadingErrorHtml.includes('Hint Request Failed'));
    assert.ok(loadingErrorHtml.includes('STORAGE_ERROR'));

    // All 3 hints unlocked: shows completion banner and hides Request Hint button
    const allHintsServer = {
      ...emptyServer,
      revealedHintIds: ['hint-1', 'hint-2', 'hint-3'],
      revealedHintTimestamps: {
        'hint-1': '2026-12-05T11:00:00.000Z',
        'hint-2': '2026-12-05T11:02:00.000Z',
        'hint-3': '2026-12-05T11:04:00.000Z',
      },
    };
    const allUnlockedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData: sanitizeCaseForPlayer(CASE_01_917, allHintsServer),
          progress: toPlayerProgress(CASE_01_917, allHintsServer),
          activeTab: 'board',
        }),
      })
    );
    assert.ok(allUnlockedHtml.includes('Level 3 / 3'));
    assert.ok(allUnlockedHtml.includes('-45 pts Precision'));
    assert.ok(allUnlockedHtml.includes('All 3 Progressive Hints Unlocked'));
    assert.ok(allUnlockedHtml.includes('Complete (3/3)'));
    assert.equal(allUnlockedHtml.includes('Request Hint ·'), false);

    // Guest preview shows Hints Sealed and zero hint content
    const guestHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: false,
          caseData: sanitizeCaseForPlayer(CASE_01_917, null),
          progress: null,
          activeTab: 'board',
        }),
      })
    );
    assert.ok(guestHtml.includes('Guest Preview Mode · Hints Sealed'));
    assert.equal(guestHtml.includes('Request Hint ·'), false);
  });

  void it('Leaderboard UI: renders empty, loading, error, guest, and ranked standings with current-player highlighting', () => {
    const emptyServer = createEmptyInvestigationState('case-01-917');
    const caseData = sanitizeCaseForPlayer(CASE_01_917, emptyServer);
    const progress = toPlayerProgress(CASE_01_917, emptyServer);

    // Loading state
    const loadingHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData,
          progress,
          activeTab: 'leaderboard',
          leaderboardStatus: 'loading',
        }),
      })
    );
    assert.ok(loadingHtml.includes('Loading Verified Standings...'));

    // Error state
    const errorHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData,
          progress,
          activeTab: 'leaderboard',
          leaderboardStatus: 'error',
          leaderboardError: 'Unable to load the detective leaderboard right now.',
        }),
      })
    );
    assert.ok(errorHtml.includes('Unable to Load Leaderboard'));
    assert.ok(errorHtml.includes('Retry'));

    // Empty leaderboard
    const emptyHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData,
          progress,
          activeTab: 'leaderboard',
          leaderboardStatus: 'ready',
          leaderboard: {
            isAuthenticated: true,
            caseId: 'case-01-917',
            totalPlayers: 0,
            offset: 0,
            limit: 20,
            hasMore: false,
            entries: [],
            currentPlayer: null,
          },
        }),
      })
    );
    assert.ok(emptyHtml.includes('No Completed Cases Recorded Yet'));
    assert.ok(emptyHtml.includes('Not Ranked Yet'));

    // Populated leaderboard with current player highlight + pagination
    const populatedHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: true,
          caseData,
          progress,
          activeTab: 'leaderboard',
          leaderboardStatus: 'ready',
          leaderboard: {
            isAuthenticated: true,
            caseId: 'case-01-917',
            totalPlayers: 25,
            offset: 0,
            limit: 20,
            hasMore: true,
            entries: [
              {
                rank: 1,
                displayName: 'u/TopSleuth',
                totalScore: 1000,
                grade: 'S',
                verdict: 'SOLVED',
                completedAt: '2026-12-05T10:00:00.000Z',
                isCurrentUser: false,
              },
              {
                rank: 2,
                displayName: 'u/YouDetective',
                totalScore: 875,
                grade: 'A',
                verdict: 'SOLVED',
                completedAt: '2026-12-05T10:05:00.000Z',
                isCurrentUser: true,
              },
            ],
            currentPlayer: {
              rank: 2,
              displayName: 'u/YouDetective',
              totalScore: 875,
              grade: 'A',
              verdict: 'SOLVED',
              completedAt: '2026-12-05T10:05:00.000Z',
              isCurrentUser: true,
            },
          },
        }),
      })
    );
    assert.ok(populatedHtml.includes('Your Verified Position'));
    assert.ok(populatedHtml.includes('u/TopSleuth'));
    assert.ok(populatedHtml.includes('u/YouDetective'));
    assert.ok(populatedHtml.includes('data-current-user="true"'));
    assert.ok(populatedHtml.includes('Grade S'));
    assert.ok(populatedHtml.includes('Grade A'));
    assert.ok(populatedHtml.includes('Next →'));

    // Guest read-only leaderboard
    const guestLbHtml = renderToStaticMarkup(
      React.createElement(CaseWorkspaceView, {
        controller: makeController({
          ...createInitialInvestigationState(),
          status: 'ready',
          isAuthenticated: false,
          caseData: sanitizeCaseForPlayer(CASE_01_917, null),
          progress: null,
          activeTab: 'leaderboard',
          leaderboardStatus: 'ready',
          leaderboard: {
            isAuthenticated: false,
            caseId: 'case-01-917',
            totalPlayers: 1,
            offset: 0,
            limit: 20,
            hasMore: false,
            entries: [
              {
                rank: 1,
                displayName: 'u/TopSleuth',
                totalScore: 1000,
                grade: 'S',
                verdict: 'SOLVED',
                completedAt: '2026-12-05T10:00:00.000Z',
                isCurrentUser: false,
              },
            ],
            currentPlayer: null,
          },
        }),
      })
    );
    assert.ok(guestLbHtml.includes('Guest Preview Mode · Read-Only Leaderboard'));
    assert.ok(guestLbHtml.includes('u/TopSleuth'));
  });
});

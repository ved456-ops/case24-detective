import type {
  InspectedPublicEvidenceItem,
  PublicCaseData,
  PublicDiscoveredContradiction,
  PublicEvidenceItem,
  PublicSuspect,
  PublicSuspectStatement,
  PublicTimelineEvent,
} from '../../shared/types/case';
import type {
  PlayerInvestigationState,
  PlayerProgress,
} from '../../shared/types/session';
import type { ServerCaseDefinition, ServerEvidenceItem } from '../cases/types';
import { getSequentialHintSnapshot } from './hints.ts';

export const createEmptyInvestigationState = (
  caseId: string
): PlayerInvestigationState => ({
  caseId,
  startedAt: null,
  updatedAt: null,
  inspectedEvidenceIds: [],
  inspectedEvidenceTimestamps: {},
  discoveredContradictionIds: [],
  discoveredContradictionTimestamps: {},
  wrongLinkAttempts: 0,
  revealedHintIds: [],
  revealedHintTimestamps: {},
  isLocked: false,
});

export const toPlayerProgress = (
  caseDef: ServerCaseDefinition,
  state: PlayerInvestigationState
): PlayerProgress => ({
  caseId: caseDef.metadata.id,
  startedAt: state.startedAt,
  updatedAt: state.updatedAt,
  evidence: {
    inspectedIds: [...state.inspectedEvidenceIds],
    inspectedTimestamps: { ...state.inspectedEvidenceTimestamps },
    inspectedCount: state.inspectedEvidenceIds.length,
    totalCount: caseDef.evidence.length,
  },
  contradictions: {
    discoveredIds: [...state.discoveredContradictionIds],
    discoveredTimestamps: { ...state.discoveredContradictionTimestamps },
    discoveredCount: state.discoveredContradictionIds.length,
    totalCount: caseDef.solution.contradictions.length,
    wrongAttempts: state.wrongLinkAttempts,
  },
  hintsUsedCount: state.revealedHintIds.length,
  maxHints: caseDef.metadata.maxHints,
  revealedHintIds: [...state.revealedHintIds],
  isLocked: state.isLocked,
});

export const shapeInspectedEvidence = (
  item: ServerEvidenceItem,
  inspectedAt: string
): InspectedPublicEvidenceItem => ({
  id: item.id,
  code: item.code,
  title: item.title,
  category: item.category,
  location: item.location,
  teaser: item.teaser,
  inspected: true,
  inspectedAt,
  findings: [...item.findings],
  factTags: [...item.factTags],
});

const shapeEvidenceForState = (
  item: ServerEvidenceItem,
  inspectedSet: ReadonlySet<string>,
  inspectedTimestamps: Readonly<Record<string, string>>
): PublicEvidenceItem => {
  if (!inspectedSet.has(item.id)) {
    return {
      id: item.id,
      code: item.code,
      title: item.title,
      category: item.category,
      location: item.location,
      teaser: item.teaser,
      inspected: false,
    };
  }

  return shapeInspectedEvidence(
    item,
    inspectedTimestamps[item.id] ?? ''
  );
};

export const getTimelineEventsUnlockedByEvidence = (
  caseDef: ServerCaseDefinition,
  evidenceId: string
): readonly PublicTimelineEvent[] =>
  caseDef.timeline
    .filter((event) => event.requiredEvidenceId === evidenceId)
    .map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      actor: event.actor,
      summary: event.summary,
      sourceEvidenceCode: event.sourceEvidenceCode,
    }));

/**
 * Explicitly shapes PublicCaseData field-by-field so no PrivateCaseSolution,
 * hidden forensic findings, uninspected timeline events, or undiscovered
 * confrontation lines can leak to the client.
 */
export const sanitizeCaseForPlayer = (
  caseDef: ServerCaseDefinition,
  state?: PlayerInvestigationState | null
): PublicCaseData => {
  const effectiveState =
    state ?? createEmptyInvestigationState(caseDef.metadata.id);
  const inspectedSet = new Set(effectiveState.inspectedEvidenceIds);
  const discoveredContradictions = new Set(
    effectiveState.discoveredContradictionIds
  );

  // Map statementId -> confrontationResponse AND collect discovered contradiction links
  // strictly for contradictions already verified and persisted by the server.
  const unlockedConfrontationByStatement = new Map<string, string>();
  const discoveredContradictionsList: PublicDiscoveredContradiction[] = [];
  for (const rule of caseDef.solution.contradictions) {
    if (discoveredContradictions.has(rule.id)) {
      unlockedConfrontationByStatement.set(
        rule.statementId,
        rule.confrontationResponse
      );
      discoveredContradictionsList.push({
        id: rule.id,
        statementId: rule.statementId,
        suspectId: rule.suspectId,
        evidenceId: rule.evidenceId,
        deductionSummary: rule.deductionSummary,
        confrontationResponse: rule.confrontationResponse,
        discoveredAt:
          effectiveState.discoveredContradictionTimestamps[rule.id] ?? '',
      });
    }
  }

  const suspects: PublicSuspect[] = caseDef.suspects.map((suspect) => ({
    id: suspect.id,
    name: suspect.name,
    role: suspect.role,
    relationshipToAsset: suspect.relationshipToAsset,
    initialNote: suspect.initialNote,
    statedAlibi: suspect.statedAlibi,
    statements: suspect.statements.map(
      (stmt): PublicSuspectStatement => {
        const confrontation = unlockedConfrontationByStatement.get(stmt.id);
        return {
          id: stmt.id,
          suspectId: stmt.suspectId,
          text: stmt.text,
          contradicted: confrontation !== undefined,
          confrontationResponse: confrontation ?? null,
        };
      }
    ),
  }));

  const evidence: PublicEvidenceItem[] = caseDef.evidence.map((item) =>
    shapeEvidenceForState(
      item,
      inspectedSet,
      effectiveState.inspectedEvidenceTimestamps
    )
  );

  const timeline: PublicTimelineEvent[] = caseDef.timeline
    .filter(
      (event) =>
        event.requiredEvidenceId === null ||
        inspectedSet.has(event.requiredEvidenceId)
    )
    .map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      actor: event.actor,
      summary: event.summary,
      sourceEvidenceCode: event.sourceEvidenceCode,
    }));

  return {
    metadata: {
      id: caseDef.metadata.id,
      caseNumber: caseDef.metadata.caseNumber,
      title: caseDef.metadata.title,
      date: caseDef.metadata.date,
      incidentTime: caseDef.metadata.incidentTime,
      location: caseDef.metadata.location,
      missingAsset: caseDef.metadata.missingAsset,
      totalEvidenceCount: caseDef.metadata.totalEvidenceCount,
      totalContradictionCount: caseDef.metadata.totalContradictionCount,
      maxHints: caseDef.metadata.maxHints,
    },
    incidentSummary: [...caseDef.incidentSummary],
    floorplan: caseDef.floorplan.map((floor) => ({
      floor: floor.floor,
      label: floor.label,
      description: floor.description,
    })),
    transitBenchmarks: caseDef.transitBenchmarks.map((benchmark) => ({
      route: benchmark.route,
      minimumTime: benchmark.minimumTime,
    })),
    suspects,
    evidence,
    timeline,
    discoveredContradictions: discoveredContradictionsList,
    revealedHints: getSequentialHintSnapshot(caseDef, state).revealedHints,
    hintPenaltyPoints: caseDef.solution.scoringRules.hintPenaltyPoints,
  };
};

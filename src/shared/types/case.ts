export type CaseMetadata = {
  id: string;
  caseNumber: string;
  title: string;
  date: string;
  incidentTime: string;
  location: string;
  missingAsset: string;
  totalEvidenceCount: number;
  totalContradictionCount: number;
  maxHints: number;
};

export type BuildingFloorInfo = {
  floor: string;
  label: string;
  description: string;
};

export type TransitBenchmark = {
  route: string;
  minimumTime: string;
};

export type EvidenceCategory =
  | 'Digital / Access Log'
  | 'Facilities Telemetry'
  | 'Technical / Forensic Dump'
  | 'Physical Forensics'
  | 'Digital Telemetry & Records'
  | 'Security Audit';

export type UninspectedPublicEvidenceItem = {
  id: string;
  code: string;
  title: string;
  category: EvidenceCategory;
  location: string;
  teaser: string;
  inspected: false;
};

export type InspectedPublicEvidenceItem = {
  id: string;
  code: string;
  title: string;
  category: EvidenceCategory;
  location: string;
  teaser: string;
  inspected: true;
  inspectedAt: string;
  findings: readonly string[];
  factTags: readonly string[];
};

export type PublicEvidenceItem =
  | UninspectedPublicEvidenceItem
  | InspectedPublicEvidenceItem;

export type PublicSuspectStatement = {
  id: string;
  suspectId: string;
  text: string;
  contradicted: boolean;
  confrontationResponse: string | null;
};

export type PublicSuspect = {
  id: string;
  name: string;
  role: string;
  relationshipToAsset: string;
  initialNote: string;
  statedAlibi: string;
  statements: readonly PublicSuspectStatement[];
};

export type PublicTimelineEvent = {
  id: string;
  timestamp: string;
  actor: string;
  summary: string;
  sourceEvidenceCode: string | null;
};

export type PublicDiscoveredContradiction = {
  id: string;
  statementId: string;
  suspectId: string;
  evidenceId: string;
  deductionSummary: string;
  confrontationResponse: string;
  discoveredAt: string;
};

export type PublicRevealedHint = {
  id: string;
  order: number;
  levelLabel: string;
  title: string;
  text: string;
  revealedAt: string;
};

export type PublicCaseData = {
  metadata: CaseMetadata;
  incidentSummary: readonly string[];
  floorplan: readonly BuildingFloorInfo[];
  transitBenchmarks: readonly TransitBenchmark[];
  suspects: readonly PublicSuspect[];
  evidence: readonly PublicEvidenceItem[];
  timeline: readonly PublicTimelineEvent[];
  discoveredContradictions: readonly PublicDiscoveredContradiction[];
  revealedHints: readonly PublicRevealedHint[];
  hintPenaltyPoints: number;
};

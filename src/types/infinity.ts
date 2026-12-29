export type ScreenMode = 'landing' | 'host' | 'city' | 'profile' | 'vibe' | 'projects';

export type BeingMode = 'MK-1' | 'MK-2' | 'MK-3';

export interface BeingModeConfig {
  mode: BeingMode;
  name: string;
  label: string;
  humanityRatio: number; // e.g. 90, 50, 10
  agentRatio: number;    // e.g. 10, 50, 90
  prefixLabel: string;   // 'Имя', 'Позывной', 'Код Агента'
  description: string;
  badgeColor: string;
}

export interface DigitalImmortalityState {
  digitalTwinEnabled: boolean;
  digitalTwinAutonomous: boolean;
  immortalityUnlocked: boolean;
  gen0ImprintId: string;
  lastAutonomousActionEpoch?: number;
  willpowerQuotient: number; // 100 max
}

export interface PlanStep {
  id: string;
  action: 'analyze' | 'create-folder' | 'create-file' | 'edit-file' | 'verify';
  target?: string;
  label: string;
  status: 'queued' | 'running' | 'done' | 'failed';
}

export interface RecursivePlan {
  id: string;
  title: string;
  rationale?: string;
  depth: number;
  hasNext: boolean;
  status: 'pending' | 'running' | 'approved' | 'rejected' | 'done' | 'failed';
  steps: PlanStep[];
  taskId?: string;
  channelId?: string;
  keyFingerprint?: string;
  createdAt: number;
}

export interface VirtualFile {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  content?: string;
  children?: VirtualFile[];
}

export interface FilePresence {
  agentId: string;
  agentName: string;
  filePath: string;
  mode: 'viewing' | 'editing';
  color: string;
  avatarText: string;
  beingMode: BeingMode;
  updatedAt: number;
}

export interface FileLockout {
  filePath: string;
  lockedBy: string;
  lockedByName: string;
  lockedByGid: string;
  lockedAt: number;
  expiresAt: number;
  reason: string;
  beingMode: BeingMode;
}

export interface SecurityVulnerability {
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  line?: number;
}

export interface FsdAdherence {
  score: number;
  layer: 'app' | 'pages' | 'widgets' | 'features' | 'entities' | 'shared' | 'unknown';
  publicApiCompliant: boolean;
  circularDepsDetected: boolean;
  suggestions: string[];
}

export interface CodeReviewDiffHunk {
  line: number;
  removed: string;
  added: string;
  reason: string;
}

export interface CodeReviewReport {
  id: string;
  filePath: string;
  timestamp: number;
  overallScore: number;
  securityStatus: 'pass' | 'warn' | 'fail';
  fsdStatus: 'pass' | 'warn' | 'fail';
  syntaxStatus: 'pass' | 'warn' | 'fail';
  securityVulnerabilities: SecurityVulnerability[];
  fsdAdherence: FsdAdherence;
  syntaxErrors: Array<{ line: number; message: string; codeSnippet?: string }>;
  remediation: string;
  auditorModel: string;
  beingMode: BeingMode;
  diffPatch?: CodeReviewDiffHunk[];
  patchedContent?: string;
  patchApplied?: boolean;
}

export interface AgentConfig {
  name: string;
  gender: 'female' | 'male' | 'neutral';
  voice: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  gid: string;
  callsign?: string;
  agentCode?: string;
  beingMode: BeingMode;
  digitalTwin: DigitalImmortalityState;
}

export interface ApiProviderChannel {
  id: string;
  channelId: string;
  provider: 'gemini' | 'openai' | 'anthropic' | 'local_inf';
  apiKey?: string;
  hasKey: boolean;
  keyFingerprint?: string;
  endpoint: string;
  priority: number;
  isActive: boolean;
  status: 'active' | 'cooldown' | 'auth_failed' | 'disabled';
  manualResetRequired?: boolean;
  cooldownUntilEpoch?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot' | 'system';
  text: string;
  createdAt: number;
  planId?: string;
  plan?: RecursivePlan;
  reviewReport?: CodeReviewReport;
  model?: string;
  beingMode?: BeingMode;
  authorPrefix?: string;
}

export interface CrewAgentNode {
  id: string;
  name: string;
  model: string;
  role: string;
  status: 'active' | 'syncing' | 'standby';
  color: string;
  orbitRadius: number;
  orbitSpeed: number;
  height: number;
  computeLoad: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  category: 'core' | 'sentinel' | 'workspace' | '3d';
  fileCount: number;
  stars: number;
  tag: string;
  previewHue: string;
  files: VirtualFile[];
}

export interface GitModuleItem {
  id: string;
  repoName: string;
  url: string;
  author: string;
  description: string;
  category: 'fsd-architecture' | 'sentinel-security' | 'three-shaders' | 'gemini-interact' | 'quantum-bus';
  securityAudit: {
    score: number;
    status: 'verified' | 'audit_passed' | 'warning';
    checks: string[];
  };
  codeSnippets: Array<{
    filename: string;
    code: string;
    language: string;
  }>;
  isIntegrated: boolean;
}

export interface IntegrationProgress {
  moduleId: string;
  stage: 'audit' | 'download' | 'fsd_validation' | 'sentinel_gate' | 'completed';
  progress: number;
  activeLog: string;
}

export type SpacetimeConnectionStatus = 'connecting' | 'ws-hub' | 'spacetimedb' | 'offline';

export interface AgentSessionPresence extends FilePresence {
  sessionId: string;
  activeScreen: ScreenMode;
  isSystemAgent?: boolean;
}

export interface NavigationEvent {
  id: string;
  agentId: string;
  agentName: string;
  color: string;
  beingMode: BeingMode;
  kind: 'screen' | 'file-open' | 'file-edit' | 'file-save' | 'lock-acquire' | 'lock-release' | 'connect';
  target: string;
  timestamp: number;
}


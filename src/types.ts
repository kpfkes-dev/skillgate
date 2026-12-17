export type CapabilityKind = 'skill' | 'rule' | 'subagent' | 'mcp';

export type CapabilityDomain =
  | 'security'
  | 'cloud-deploy'
  | 'media-gen'
  | 'bio-science'
  | 'code-quality'
  | 'mobile-android'
  | 'reverse-eng'
  | 'desktop-ui'
  | 'comms'
  | 'sourcing-web'
  | 'automation'
  | 'general';

export interface CapabilityEntry {
  id: string;
  name: string;
  kind: CapabilityKind;
  domain: CapabilityDomain;
  source: string;
  path: string;
  description: string;
  triggers: string[];
  body: string;
  pinned: boolean;
  /** Tokens of the metadata entry injected at startup in naive/baseline mode (name + description / rule text). */
  tokensPromptHeader: number;
  /** Tokens of the full body when loaded on demand. */
  tokensFull: number;
}

export interface CapabilityIndex {
  version: number;
  generatedAt: string;
  roots: string[];
  totalEntries: number;
  baselineTokensByKind: Record<CapabilityKind, number>;
  baselineTotalTokens: number;
  entries: CapabilityEntry[];
}

export interface RouteOptions {
  maxResults?: number;
  maxTokens?: number;
  minScore?: number;
  kinds?: CapabilityKind[];
  cwd?: string;
  projectFiles?: string[];
  includePinned?: boolean;
}

export interface RouteMatch {
  entry: CapabilityEntry;
  score: number;
  matchedTerms: string[];
  reason: string;
  /** Delivered body after respecting remaining maxTokens budget (may be excerpted for oversized files). */
  deliveredBody?: string;
  deliveredTokens?: number;
  truncated?: boolean;
}

export interface RouteResult {
  query: string;
  matches: RouteMatch[];
  pinned: CapabilityEntry[];
  baselineTokens: number;
  /** Static catalog + tool schema overhead (~380 tokens) + routed capability payloads. */
  routedTokens: number;
  savedTokens: number;
  savedPct: number;
  latencyMs: number;
}

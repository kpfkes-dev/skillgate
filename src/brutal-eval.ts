import fs from 'node:fs';
import { pickFreeFlashModel } from './llm-eval.js';
import { CapabilityRouter } from './router.js';
import { estimateTokens } from './tokens.js';
import type { CapabilityDomain, CapabilityEntry, CapabilityIndex, CapabilityKind } from './types.js';

export type BrutalCategory =
  | 'semantic-paraphrase'
  | 'near-duplicate'
  | 'multi-intent'
  | 'typo-noise'
  | 'ru-uk-slang'
  | 'poisoned-negative';

export interface BrutalCase {
  id: string;
  category: BrutalCategory;
  query: string;
  /** For multi-intent: ALL listed capabilities must appear in top matches. For others: ANY listed capability suffices (empty = negative trap). */
  expected: string[];
  requireAll?: boolean;
  maxResults?: number;
  maxTokens?: number;
  liveLlm?: boolean;
}

export interface BrutalCaseResult {
  id: string;
  category: BrutalCategory;
  query: string;
  expected: string[];
  requireAll: boolean;
  matched: string[];
  topScore: number;
  routedTokens: number;
  baselineTokens: number;
  savedPct: number;
  latencyMs: number;
  passed: boolean;
  reason: string;
}

export interface ScaleCurvePoint {
  capabilities: number;
  baselineTokens: number;
  compileMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  recallPct: number;
  negativePassPct: number;
  rssMb: number;
}

export interface BrutalReport {
  generatedAt: string;
  corpusSize: number;
  baselineTotalTokens: number;
  totalCases: number;
  overallPassPct: number;
  avgRoutedTokens: number;
  maxRoutedTokens: number;
  avgSavedPct: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  byCategory: Array<{
    category: BrutalCategory;
    total: number;
    passed: number;
    passPct: number;
    avgRoutedTokens: number;
  }>;
  scaleCurve: ScaleCurvePoint[];
  failures: BrutalCaseResult[];
  results: BrutalCaseResult[];
}

interface SpecSeed {
  name: string;
  kind?: CapabilityKind;
  domain?: CapabilityDomain;
  triggers?: string[];
  description: string;
  body: string;
}

function makeEntry(idx: number, seed: SpecSeed): CapabilityEntry {
  const kind: CapabilityKind = seed.kind ?? 'skill';
  const domain: CapabilityDomain = seed.domain ?? 'general';
  const promptHeader = `- ${seed.name} [${kind}]: ${seed.description}`;
  return {
    id: `brutal:${kind}:${seed.name}:${idx}`,
    name: seed.name,
    kind,
    domain,
    source: 'brutal-haystack',
    path: `fixtures/brutal/${kind}/${seed.name}.md`,
    description: seed.description,
    triggers: seed.triggers ?? [],
    body: seed.body,
    pinned: false,
    tokensPromptHeader: estimateTokens(promptHeader),
    tokensFull: estimateTokens(`${seed.name}\n${seed.description}\n${seed.body}`),
  };
}

export function buildAdversarialCorpus(targetCount = 500): CapabilityIndex {
  const coreSpecs: SpecSeed[] = [
    // --- Cluster 1: 15 Postgres / Database near-duplicates ---
    {
      name: 'pg-index-advisor',
      domain: 'code-quality',
      triggers: ['btree index', 'sequential scan', 'concurrently'],
      description: 'Diagnose sequential scans in PostgreSQL EXPLAIN ANALYZE plans and add partial or composite CONCURRENTLY indexes without blocking writes.',
      body: 'Use EXPLAIN (ANALYZE, BUFFERS) to inspect sequential scans on large tables. Create partial B-tree or GIN indexes with CREATE INDEX CONCURRENTLY so production reads and writes stay unblocked.',
    },
    {
      name: 'pg-vacuum-tuner',
      domain: 'code-quality',
      triggers: ['autovacuum', 'dead tuples', 'bloat'],
      description: 'Tune PostgreSQL autovacuum scale factors, analyze freeze age, and eliminate table bloat without full-table locks.',
      body: 'Check pg_stat_user_tables n_dead_tup and bloat ratios. Prefer pg_repack over VACUUM FULL to reclaim disk space online without AccessExclusiveLock.',
    },
    {
      name: 'pg-rls-policies',
      domain: 'security',
      triggers: ['row level security', 'tenant isolation', 'rls policy'],
      description: 'Write and test multi-tenant PostgreSQL Row Level Security (RLS) policies with current_setting claims.',
      body: 'Enable ROW LEVEL SECURITY on tenant tables, create USING / WITH CHECK policies bound to app.tenant_id, and verify no bypass via table owner roles.',
    },
    {
      name: 'pg-wal-backup',
      domain: 'cloud-deploy',
      triggers: ['point in time recovery', 'pg_basebackup', 'wal archive'],
      description: 'Configure continuous PostgreSQL WAL archiving and point-in-time recovery (PITR) restores.',
      body: 'Configure archive_command or pgBackRest, verify base backup checksums, and test restore_target_time drills on staging.',
    },
    {
      name: 'pg-connection-pooler',
      domain: 'cloud-deploy',
      triggers: ['pgbouncer', 'max_connections', 'transaction pooling'],
      description: 'Size PgBouncer transaction-mode connection pools to fix PostgreSQL too many clients errors under serverless bursts.',
      body: 'Configure PgBouncer pool_mode=transaction, disable incompatible prepared statements, and cap server_pool_size below max_connections.',
    },
    {
      name: 'pg-logical-replication',
      domain: 'cloud-deploy',
      triggers: ['publication', 'subscription', 'cdc'],
      description: 'Set up PostgreSQL logical replication slots for zero-downtime major version upgrades and CDC streaming.',
      body: 'Create PUBLICATION FOR ALL TABLES, monitor pg_replication_slots lag, and cut over sequence offsets safely.',
    },
    {
      name: 'pg-query-plan-flame',
      domain: 'code-quality',
      triggers: ['pg_stat_statements', 'slow query'],
      description: 'Aggregate pg_stat_statements top total_exec_time queries and normalize bind parameter regressions.',
      body: 'Sort pg_stat_statements by mean_exec_time and shared_blks_read to isolate parameter-sniffing regressions.',
    },
    {
      name: 'pg-zero-downtime-migration',
      domain: 'cloud-deploy',
      triggers: ['expand contract', 'lock_timeout', 'not null valid'],
      description: 'Run safe PostgreSQL schema migrations using lock_timeout, backfill batches, and NOT VALID constraints.',
      body: 'Never run ALTER TABLE ADD COLUMN DEFAULT or DROP COLUMN inside long transactions. Use SET lock_timeout = 2s and ADD CONSTRAINT ... NOT VALID followed by VALIDATE CONSTRAINT.',
    },
    {
      name: 'pg-partition-manager',
      domain: 'code-quality',
      triggers: ['declarative partitioning', 'pg_partman'],
      description: 'Partition time-series PostgreSQL tables by range and automate monthly child partition detachment.',
      body: 'Convert append-only audit logs to RANGE partitioning on created_at and detach old partitions cleanly.',
    },
    {
      name: 'pg-lock-monitor',
      domain: 'code-quality',
      triggers: ['pg_locks', 'blocking pid', 'deadlock'],
      description: 'Identify blocking lock chains in pg_stat_activity and resolve PostgreSQL migration lock queues.',
      body: 'Query pg_blocking_pids(pid) and pg_locks to find idle-in-transaction sessions holding AccessExclusiveLock.',
    },
    {
      name: 'drizzle-schema-diff',
      domain: 'cloud-deploy',
      triggers: ['drizzle-kit', 'drizzle migration'],
      description: 'Generate and apply Drizzle ORM TypeScript SQL migrations with drift detection.',
      body: 'Run drizzle-kit generate and verify SQL snapshots match schema.ts before running drizzle-kit migrate in CI.',
    },
    {
      name: 'prisma-drift-check',
      domain: 'code-quality',
      triggers: ['prisma migrate', 'shadow database'],
      description: 'Resolve Prisma migrate schema drift errors and shadow database mismatches.',
      body: 'Inspect _prisma_migrations table checksums and generate baseline migration SQL without resetting production data.',
    },
    {
      name: 'sqlite-wal-checkpoint',
      domain: 'code-quality',
      triggers: ['sqlite busy', 'wal_checkpoint'],
      description: 'Fix SQLITE_BUSY concurrency contention using WAL journal mode and busy_timeout pragmas.',
      body: 'Enable PRAGMA journal_mode=WAL, synchronous=NORMAL, and configure deterministic checkpoint intervals.',
    },
    {
      name: 'duckdb-parquet-query',
      domain: 'general',
      triggers: ['duckdb', 'parquet pushdown'],
      description: 'Run vectorized analytical SQL queries directly over partitioned S3 or local Parquet files with DuckDB.',
      body: 'Use DuckDB read_parquet with hive_partitioning=1 and predicate pushdown for sub-second analytics.',
    },
    {
      name: 'clickhouse-mv-optimizer',
      domain: 'general',
      triggers: ['clickhouse', 'replacingmergetree'],
      description: 'Design ClickHouse materialized views and ReplacingMergeTree sort keys for high-ingest event streams.',
      body: 'Order primary keys low-cardinality first and aggregate rolling metrics via AggregatingMergeTree states.',
    },

    // --- Cluster 2: 15 Security / Auth near-duplicates ---
    {
      name: 'gitleaks-scanner',
      domain: 'security',
      triggers: ['gitleaks', 'leaked key', 'secret scan'],
      description: 'Scan repositories, git commit history, and staged diffs for hardcoded API keys, tokens, and private credentials with Gitleaks.',
      body: 'Run gitleaks detect --source . --verbose and gitleaks protect --staged before pushing to GitHub. Never commit .env or API secrets.',
    },
    {
      name: 'semgrep-sast-ci',
      domain: 'security',
      triggers: ['semgrep', 'sast', 'sarif'],
      description: 'Configure Semgrep static analysis SAST rules in CI workflows and export SARIF security findings.',
      body: 'Run semgrep ci --sarif --output semgrep.sarif on pull requests to block SQL injection, SSRF, and unsafe deserialization.',
    },
    {
      name: 'owasp-zap-dast',
      domain: 'security',
      triggers: ['owasp zap', 'dast scan'],
      description: 'Run automated OWASP ZAP dynamic application security testing (DAST) against staging HTTP endpoints.',
      body: 'Execute zap-baseline.py or zap-api-scan.py against OpenAPI specs and fail the pipeline on High alerts.',
    },
    {
      name: 'trivy-container-cve',
      domain: 'security',
      triggers: ['trivy', 'container cve', 'image vulnerability'],
      description: 'Scan OCI Docker images and OS packages for critical CVEs and SBOM license risks using Trivy.',
      body: 'Run trivy image --severity CRITICAL,HIGH --exit-code 1 before pushing images to container registries.',
    },
    {
      name: 'oauth-pkce-audit',
      domain: 'security',
      triggers: ['pkce', 'oauth redirect', 'state parameter'],
      description: 'Audit OAuth 2.1 Authorization Code + PKCE flows, redirect URI validation, and CSRF state nonces.',
      body: 'Enforce S256 code_challenge, exact redirect_uri matching without wildcards, and single-use state validation.',
    },
    {
      name: 'jwt-rotation-keys',
      domain: 'security',
      triggers: ['jwks', 'jwt kid', 'token expiry'],
      description: 'Implement asymmetric EdDSA/RS256 JWT signing key rotation via JWKS endpoints and short access TTLs.',
      body: 'Publish overlapping public keys under /.well-known/jwks.json with kid headers and reject alg=none tokens.',
    },
    {
      name: 'sso-session-timeout',
      domain: 'security',
      triggers: ['saml sso', '401 refresh', '403 session'],
      description: 'Debug corporate SSO / OIDC / SAML session expiry bugs causing 401/403 logouts after ~1 hour.',
      body: 'Inspect refresh token rotation, silent iframe renewal, clock skew tolerance, and cookie SameSite attributes on IdP callbacks.',
    },
    {
      name: 'csp-header-hardening',
      domain: 'security',
      triggers: ['content-security-policy', 'nonce script-src'],
      description: 'Harden Content-Security-Policy headers with per-request cryptographic nonces to mitigate XSS.',
      body: 'Replace unsafe-inline with strict-dynamic nonces and monitor report-uri violations before switching from Report-Only.',
    },
    {
      name: 'cors-preflight-debug',
      domain: 'security',
      triggers: ['access-control-allow-origin', 'cors preflight'],
      description: 'Fix browser CORS preflight OPTIONS 403/405 rejections while preventing wildcard credential leaks.',
      body: 'Never pair Access-Control-Allow-Origin: * with Allow-Credentials: true. Explicitly allowlist verified origins and Vary: Origin.',
    },
    {
      name: 'k8s-rbac-least-priv',
      domain: 'security',
      triggers: ['clusterrole', 'serviceaccount rbac'],
      description: 'Audit Kubernetes ServiceAccount RBAC permissions and strip cluster-admin or secret-list wildcards.',
      body: 'Replace ClusterRoleBindings with namespaced Roles and set automountServiceAccountToken: false where unneeded.',
    },
    {
      name: 's3-bucket-policy-audit',
      domain: 'security',
      triggers: ['s3 public', 'bucket policy'],
      description: 'Audit AWS S3 bucket ACLs, Block Public Access flags, KMS encryption, and anomalous GetObject spikes.',
      body: 'Verify aws s3api get-public-access-block, enforce aws:SecureTransport true, and alert on bulk prefix enumeration.',
    },
    {
      name: 'api-rate-limiter-redis',
      domain: 'security',
      triggers: ['token bucket', 'sliding window'],
      description: 'Implement distributed sliding-window or token-bucket API rate limiting in Redis Lua scripts.',
      body: 'Use atomic Redis Lua scripts to enforce per-IP and per-tenant quotas and emit Retry-After headers on 429.',
    },
    {
      name: 'webhook-hmac-verify',
      domain: 'security',
      triggers: ['hmac signature', 'stripe-signature', 'timingSafeEqual'],
      description: 'Verify incoming webhook HMAC-SHA256 signatures over raw request bodies using constant-time comparison.',
      body: 'Compute HMAC over raw unparsed request bytes, validate timestamp tolerance (<=300s) against replay, and compare via crypto.timingSafeEqual.',
    },
    {
      name: 'passkey-webauthn-flow',
      domain: 'security',
      triggers: ['webauthn', 'passkey'],
      description: 'Implement WebAuthn FIDO2 passkey registration and challenge-response authentication.',
      body: 'Verify rpId, origin, challenge freshness, and monotonically increasing signCount.',
    },
    {
      name: 'dependency-lock-audit',
      domain: 'security',
      triggers: ['npm audit', 'cargo-audit', 'pip-audit'],
      description: 'Audit npm, Cargo, and Python lockfiles for supply-chain advisories and malicious lifecycle scripts.',
      body: 'Run npm audit --omit=dev, cargo audit, and inspect preinstall/postinstall hooks before CI merges.',
    },

    // --- Cluster 3: 15 DevOps / Container / Cloud ---
    {
      name: 'docker-multistage-slim',
      domain: 'cloud-deploy',
      triggers: ['multistage build', 'docker cache', 'distroless'],
      description: 'Shrink oversized multi-gigabyte Docker images and cut slow build times using multi-stage builds, layer caching, and distroless/alpine bases.',
      body: 'Separate builder stage from runtime stage, copy dependency manifests before source code to preserve BuildKit layer cache, add .dockerignore, and ship minimal runtime images under 120MB.',
    },
    {
      name: 'docker-compose-healthcheck',
      domain: 'cloud-deploy',
      triggers: ['depends_on condition', 'container healthcheck'],
      description: 'Eliminate container startup race conditions and early 502 errors using Docker healthchecks and service_healthy dependencies.',
      body: 'Add explicit HEALTHCHECK probes in Dockerfile/compose and use depends_on: { db: { condition: service_healthy } } so API workers wait until dependencies accept queries.',
    },
    {
      name: 'k8s-oomkill-triage',
      domain: 'cloud-deploy',
      triggers: ['oomkilled', 'exit code 137'],
      description: 'Debug Kubernetes pod OOMKilled (Exit Code 137) crashes by separating cgroup memory limits from JVM/Node heap caps.',
      body: 'Check kubectl describe pod lastState, configure NODE_OPTIONS --max-old-space-size or GOMEMLIMIT to ~75% of cgroup memory limit.',
    },
    {
      name: 'k8s-hpa-autoscaling',
      domain: 'cloud-deploy',
      triggers: ['horizontalpodautoscaler', 'pdb disruption'],
      description: 'Tune Kubernetes HPA stabilization windows and PodDisruptionBudgets for zero-drop traffic spikes.',
      body: 'Set scaleDown stabilizationWindowSeconds and configure minAvailable PDBs before node drains.',
    },
    {
      name: 'terraform-state-lock',
      domain: 'cloud-deploy',
      triggers: ['terraform state', 'force-unlock'],
      description: 'Resolve Terraform remote backend state locks and drift between live cloud resources and HCL.',
      body: 'Inspect lock metadata before terraform force-unlock and use terraform plan -refresh-only to reconcile manual console edits.',
    },
    {
      name: 'netlify-deploy-preview',
      domain: 'cloud-deploy',
      triggers: ['netlify deploy', 'netlify.toml'],
      description: 'Configure Netlify builds, deploy previews, redirects, and production releases via netlify.toml.',
      body: 'Validate build publish directory, SPA fallback redirects in netlify.toml, and deploy with netlify deploy --prod.',
    },
    {
      name: 'netlify-edge-middleware',
      domain: 'cloud-deploy',
      triggers: ['netlify edge function', 'deno edge'],
      description: 'Debug and cache Deno-based Netlify Edge Functions for geolocation routing, headers, and edge auth.',
      body: 'Check netlify.toml edge_functions path ordering, context.next(), and explicit Cache-Control directives.',
    },
    {
      name: 'cloudflare-worker-kv',
      domain: 'cloud-deploy',
      triggers: ['wrangler', 'cloudflare worker'],
      description: 'Build low-latency Cloudflare Workers with KV, R2, and Durable Objects edge state.',
      body: 'Configure wrangler.toml bindings, avoid blocking global scope I/O, and cap subrequest fan-out.',
    },
    {
      name: 'github-actions-cache',
      domain: 'automation',
      triggers: ['github actions', 'actions/cache'],
      description: 'Speed up slow GitHub Actions CI pipelines via matrix sharding, concurrency cancellation, and cache keys.',
      body: 'Cancel superseded PR runs with concurrency cancel-in-progress and cache ~/.npm or cargo target/ cleanly.',
    },
    {
      name: 'nginx-upstream-keepalive',
      domain: 'cloud-deploy',
      triggers: ['nginx 502', 'upstream keepalive'],
      description: 'Fix Nginx 502 Bad Gateway and ephemeral port exhaustion using HTTP/1.1 upstream keepalive pools.',
      body: 'Set proxy_http_version 1.1, proxy_set_header Connection "", and tune keepalive connections per upstream block.',
    },
    {
      name: 'caddy-auto-tls',
      domain: 'cloud-deploy',
      triggers: ['caddyfile', 'acme tls'],
      description: 'Configure Caddy reverse proxy with automatic Let\'s Encrypt HTTPS and on-demand custom domains.',
      body: 'Define Caddyfile ask endpoint to prevent unbounded certificate issuance abuse.',
    },
    {
      name: 'prometheus-alert-rules',
      domain: 'automation',
      triggers: ['promql', 'burn rate alert'],
      description: 'Write multi-window SLO error-budget burn-rate alerts in PromQL instead of noisy CPU threshold pages.',
      body: 'Alert on 5m/1h and 30m/6h error budget burn rates using histogram_quantile over http_request_duration_seconds_bucket.',
    },
    {
      name: 'grafana-loki-logql',
      domain: 'automation',
      triggers: ['logql', 'loki labels'],
      description: 'Optimize Grafana Loki LogQL queries and fix high-cardinality label explosions.',
      body: 'Keep user IDs and trace IDs out of stream labels; filter with |= and json/logfmt parsers.',
    },
    {
      name: 'systemd-socket-activation',
      domain: 'cloud-deploy',
      triggers: ['systemd unit', 'journalctl'],
      description: 'Harden Linux systemd service units with Restart=on-failure, sandboxing, and journalctl diagnostics.',
      body: 'Inspect journalctl -u service -n 200 and add NoNewPrivileges=true + ProtectSystem=strict.',
    },
    {
      name: 'ansible-idempotent-playbook',
      domain: 'automation',
      triggers: ['ansible playbook', 'changed_when'],
      description: 'Write idempotent Ansible roles with check-mode verification and handlers.',
      body: 'Guard shell tasks with creates/changed_when and run ansible-playbook --check --diff before inventory rollout.',
    },

    // --- Cluster 4: 15 Code / Runtime / Performance ---
    {
      name: 'node-heap-leak-profiler',
      domain: 'code-quality',
      triggers: ['heap snapshot', 'memory leak node'],
      description: 'Capture Node.js V8 heap snapshots across requests and pinpoint retained closures, timers, and growing Maps causing memory leaks.',
      body: 'Start with --inspect or v8.writeHeapSnapshot() on two intervals, diff retained objects in DevTools Memory tab, and clear unbounded caches or event listeners.',
    },
    {
      name: 'rust-tokio-deadlock',
      domain: 'code-quality',
      triggers: ['tokio deadlock', 'blocking runtime'],
      description: 'Diagnose frozen Rust Tokio async tasks caused by holding std::sync::Mutex across .await or blocking the executor thread.',
      body: 'Enable tokio-console or inspect thread dumps: never hold std::sync::MutexGuard across await points, move CPU/blocking I/O to spawn_blocking, and audit channel backpressure.',
    },
    {
      name: 'go-pprof-goroutine-leak',
      domain: 'code-quality',
      triggers: ['pprof', 'goroutine leak'],
      description: 'Inspect Go net/http/pprof goroutine and heap profiles to locate unclosed channels and leaked contextless workers.',
      body: 'Fetch /debug/pprof/goroutine?debug=2, identify blocked channel sends without ctx.Done() select branch, and bound worker pools.',
    },
    {
      name: 'python-asyncio-starvation',
      domain: 'code-quality',
      triggers: ['event loop blocked', 'asyncio'],
      description: 'Fix Python asyncio event-loop stalls and unawaited coroutine warnings under load.',
      body: 'Enable PYTHONASYNCIODEBUG=1, log slow callbacks (>100ms), and offload synchronous libraries via asyncio.to_thread.',
    },
    {
      name: 'git-bisect-automate',
      domain: 'code-quality',
      triggers: ['git bisect', 'regression commit'],
      description: 'Pinpoint the exact commit that introduced a bug or test regression using automated git bisect run.',
      body: 'Run git bisect start HEAD <good_sha> && git bisect run npm test to binary-search regressions in O(log N) steps.',
    },
    {
      name: 'git-interactive-rebase',
      domain: 'code-quality',
      triggers: ['squash commits', 'rebase conflict'],
      description: 'Clean noisy feature branch commits, fixup history, and resolve rebase conflicts cleanly.',
      body: 'Use git rebase -i --autosquash origin/main and git rerere for repeated conflict resolution.',
    },
    {
      name: 'eslint-flat-config',
      domain: 'code-quality',
      triggers: ['eslint.config', 'typescript-eslint'],
      description: 'Migrate legacy .eslintrc to ESLint v9 flat config with typed TypeScript linting rules.',
      body: 'Export flat config array in eslint.config.mjs and isolate heavy type-checked rules from generated build artifacts.',
    },
    {
      name: 'vitest-flaky-runner',
      domain: 'code-quality',
      triggers: ['flaky test', 'fake timers'],
      description: 'Eliminate flaky Vitest/Jest async tests caused by shared module state, wall-clock timers, and open handles.',
      body: 'Isolate per-test temp directories, use vi.useFakeTimers(), and assert deterministic teardown in afterEach.',
    },
    {
      name: 'ts-monorepo-project-refs',
      domain: 'code-quality',
      triggers: ['tsconfig composite', 'tsc -b'],
      description: 'Fix slow TypeScript IDE typechecking and broken cross-package builds in monorepos using composite project references.',
      body: 'Configure composite: true and declarationMap: true so tsc -b builds incrementally across workspace packages.',
    },
    {
      name: 'playwright-trace-viewer',
      domain: 'desktop-ui',
      triggers: ['playwright trace', 'selector timeout'],
      description: 'Debug failing E2E Playwright browser tests using trace zips, network logs, and resilient role locators.',
      body: 'Replace brittle CSS selectors with getByRole/getByTestId and inspect trace.zip actionability snapshots.',
    },
    {
      name: 'yagni-code-simplifier',
      domain: 'code-quality',
      triggers: ['yagni', 'over-engineering', 'simplify code'],
      description: 'Audit codebases and pull requests to delete dead abstractions, unused wrappers, and premature enterprise factories.',
      body: 'Strip single-implementation interfaces, replace custom helpers with stdlib calls, and enforce shallow control flow.',
    },
    {
      name: 'openapi-contract-diff',
      domain: 'code-quality',
      triggers: ['openapi diff', 'breaking api change'],
      description: 'Detect breaking REST API schema changes between OpenAPI 3.1 specs in pull requests.',
      body: 'Diff required fields, enum removals, and response status changes before releasing client SDKs.',
    },
    {
      name: 'grpc-protobuf-lint',
      domain: 'code-quality',
      triggers: ['buf lint', 'protobuf wire'],
      description: 'Enforce Protobuf backward-compatibility rules with buf breaking and buf lint.',
      body: 'Reserve deleted field numbers/names and forbid wire-type changes on existing gRPC messages.',
    },
    {
      name: 'graphql-n-plus-one',
      domain: 'code-quality',
      triggers: ['dataloader', 'n+1 resolver'],
      description: 'Fix GraphQL N+1 resolver database query explosions using per-request DataLoader batching.',
      body: 'Instantiate fresh DataLoader instances per HTTP request context to batch nested SQL IN lookups cleanly.',
    },
    {
      name: 'llm-token-spend-tracker',
      domain: 'automation',
      triggers: ['codeburn', 'token spend', 'ai cost'],
      description: 'Audit AI coding agent token consumption, context bloat, and daily USD spend across local IDE sessions.',
      body: 'Inspect local agent session logs, break down input vs cached tokens, and spot bloated prompt prefixes.',
    },
  ];

  const entries: CapabilityEntry[] = coreSpecs.map((spec, idx) => makeEntry(idx, spec));

  // Add 5 giant bloated enterprise skills (6,000-10,000 tokens each) that test payload bounding!
  const giantNames = [
    ['k8s-enterprise-runbook', 'cloud-deploy', 'Full enterprise Kubernetes multi-region cluster operations and disaster recovery runbook.'],
    ['biomolecular-mmcif-viewer', 'bio-science', 'Interactive Mol* 3D biomolecular mmCIF/PDB structure viewer, chain coloring, and residue annotations.'],
    ['sap-odata-connector', 'general', 'SAP S/4HANA OData v4 enterprise connector batch pagination and RFC mapping manual.'],
    ['llvm-pass-pipeline', 'reverse-eng', 'Custom LLVM IR optimization pass authoring, alias analysis, and vectorization guide.'],
    ['soc2-compliance-binder', 'security', 'Complete SOC2 Type II evidence collection matrix across cloud IAM, HR onboarding, and logging.'],
  ] as const;

  for (const [name, domain, desc] of giantNames) {
    const bloatedSection = Array.from({ length: 160 }, (_, k) =>
      `Step ${k + 1}: Verify subsystem invariants, validate checksum manifest block_${k}, confirm timeout margins, and archive audit telemetry.`
    ).join('\n');
    entries.push(
      makeEntry(entries.length, {
        name,
        kind: 'skill',
        domain,
        description: desc,
        triggers: [name.replace(/-/g, ' ')],
        body: `# ${name}\n${desc}\n\n${bloatedSection}`,
      })
    );
  }

  // Add 15 MCP server descriptors (including oversized enterprise suites) and 15 rules/subagents
  const mcpNames = [
    ['github-mcp', 'code-quality', 'Manage GitHub pull requests, issues, Actions runs, code reviews, and release tags.'],
    ['postgres-readonly-mcp', 'code-quality', 'Execute read-only SQL diagnostics and EXPLAIN queries on PostgreSQL schemas.'],
    ['linear-issues-mcp', 'automation', 'Create, triage, and update Linear project issues and sprint cycles.'],
    ['sentry-errors-mcp', 'code-quality', 'Inspect production Sentry stacktraces, release regressions, and affected user counts.'],
    ['playwright-browser-mcp', 'desktop-ui', 'Control headless Chromium tabs, inspect DOM snapshots, and capture screenshots.'],
    ['slack-alerts-mcp', 'comms', 'Search engineering Slack threads and post release incident summaries.'],
    ['grafana-metrics-mcp', 'automation', 'Query Prometheus and Grafana dashboards for p99 latency and error spikes.'],
    ['aws-cost-explorer-mcp', 'cloud-deploy', 'Analyze daily AWS Cost Explorer spend anomalies by service and tag.'],
    ['stripe-billing-mcp', 'general', 'Inspect Stripe test-mode webhooks, invoice events, and subscription states.'],
    ['redis-inspector-mcp', 'code-quality', 'Scan Redis key prefix memory usage and inspect slowlog entries safely.'],
    ['notion-docs-mcp', 'general', 'Search internal Notion engineering RFCs and architecture decision records.'],
    ['figma-tokens-mcp', 'desktop-ui', 'Extract Figma design system tokens, spacing variables, and component specs.'],
    ['cloudflare-dns-mcp', 'cloud-deploy', 'Inspect Cloudflare Workers routes, KV namespaces, and DNS records.'],
    ['docker-daemon-mcp', 'cloud-deploy', 'Inspect running container logs, health status, and image layer sizes.'],
    ['jira-sprint-mcp', 'automation', 'Sync Jira epics and transition release tickets.'],
  ] as const;

  for (const [name, domain, desc] of mcpNames) {
    const toolList = Array.from({ length: 12 }, (_, k) => `tool_${name.replace(/-/g, '_')}_${k}: Execute operation ${k} for ${desc}`).join('\n');
    entries.push(
      makeEntry(entries.length, {
        name,
        kind: 'mcp',
        domain,
        description: desc,
        triggers: [name.replace('-mcp', '')],
        body: `MCP server ${name}\n${desc}\n${toolList}`,
      })
    );
  }

  // Fill remaining entries up to targetCount with diverse domain distractors
  const domainTemplates: Array<{ prefix: string; domain: CapabilityDomain; nouns: string[] }> = [
    { prefix: 'rust-crate', domain: 'code-quality', nouns: ['serde', 'clap', 'axum', 'sqlx', 'tracing', 'rayon', 'hyper', 'tonic', 'tower', 'anyhow'] },
    { prefix: 'react-ui', domain: 'desktop-ui', nouns: ['tanstack-table', 'radix-dialog', 'zod-form', 'tailwind-theme', 'recharts', 'virtual-scroll', 'a11y-focus', 'dnd-kit', 'suspense', 'rsc-boundary'] },
    { prefix: 'py-ml', domain: 'general', nouns: ['pytorch-ddp', 'vllm-quant', 'onnx-export', 'polars-lazy', 'pydantic-v2', 'pytest-cov', 'alembic-branch', 'celery-chord', 'fastapi-di', 'ruff-lint'] },
    { prefix: 'mobile-sdk', domain: 'mobile-android', nouns: ['compose-list', 'workmanager', 'room-fts5', 'proguard-r8', 'gradle-cache', 'adb-logcat', 'baseline-profile', 'deeplink-app', 'keystore-sign', 'leakcanary'] },
    { prefix: 'media-pipe', domain: 'media-gen', nouns: ['ffmpeg-hls', 'whisper-srt', 'vmaf-check', 'loudnorm-ebu', 'webp-sprite', 'remotion-cut', 'elevenlabs-dub', 'yt-chapters', 'lut-grade', 'keyframes'] },
    { prefix: 'bio-tools', domain: 'bio-science', nouns: ['uniprot-map', 'clustal-msa', 'blast-hit', 'reactome-path', 'string-ppi', 'interpro-pfam', 'foldseek-hit', 'genbank-cds', 'fasta-clean', 'alphafold-plddt'] },
    { prefix: 'fin-ops', domain: 'general', nouns: ['vat-eu', 'stripe-tax', 'invoice-pdf', 'ledger-reconcile', 'fx-rates', 'csv-ofx', 'payroll-split', 'audit-export', 'chargeback-evidence', 'dunning-flow'] },
    { prefix: 'win-ops', domain: 'desktop-ui', nouns: ['uia-tree', 'hwnd-focus', 'powershell-etw', 'winget-bundle', 'msi-sign', 'registry-acl', 'wmi-sensors', 'clipboard-hook', 'dpi-aware', 'service-scm'] },
  ];

  let seq = 0;
  while (entries.length < targetCount) {
    const group = domainTemplates[seq % domainTemplates.length];
    const noun = group.nouns[Math.floor(seq / domainTemplates.length) % group.nouns.length];
    const variant = Math.floor(seq / (domainTemplates.length * group.nouns.length)) + 1;
    const kind: CapabilityKind = seq % 14 === 0 ? 'rule' : seq % 19 === 0 ? 'subagent' : 'skill';
    const name = `${group.prefix}-${noun}-v${variant}`;
    const desc = `Specialized ${group.domain} workflow for ${noun.replace(/-/g, ' ')} variant ${variant} handling edge diagnostics and verification.`;
    entries.push(
      makeEntry(entries.length, {
        name,
        kind,
        domain: group.domain,
        description: desc,
        triggers: [noun.replace(/-/g, ' ')],
        body: `# ${name}\n${desc}\nRun deterministic validation checks and inspect structured outputs before modifying workspace artifacts.`,
      })
    );
    seq++;
  }

  const byKind: Record<CapabilityKind, number> = { skill: 0, rule: 0, subagent: 0, mcp: 0 };
  let totalTokens = 0;
  for (const e of entries) {
    byKind[e.kind] += e.tokensPromptHeader;
    totalTokens += e.tokensPromptHeader;
  }

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    roots: ['fixtures/brutal'],
    totalEntries: entries.length,
    baselineTotalTokens: totalTokens,
    baselineTokensByKind: byKind,
    entries,
  };
}

export const BRUTAL_CASES: BrutalCase[] = [
  // --- Category 1: Zero-Keyword Semantic Paraphrases (no skill name/trigger words) ---
  {
    id: 'sem-docker-fat',
    category: 'semantic-paraphrase',
    query: 'our container builds take 12 minutes and produce a 1.8 GB image',
    expected: ['docker-multistage-slim'],
    liveLlm: true,
  },
  {
    id: 'sem-pg-seqscan',
    category: 'semantic-paraphrase',
    query: 'database table has 50M rows and query plan scans everything instead of using btree without locking writers',
    expected: ['pg-index-advisor'],
  },
  {
    id: 'sem-compose-race',
    category: 'semantic-paraphrase',
    query: 'API throws 502 right after restart because worker accepts traffic before postgres is ready',
    expected: ['docker-compose-healthcheck'],
  },
  {
    id: 'sem-tokio-freeze',
    category: 'semantic-paraphrase',
    query: 'Rust async background tasks silently freeze forever without panicking or dropping CPU',
    expected: ['rust-tokio-deadlock'],
  },
  {
    id: 'sem-graphql-nplus1',
    category: 'semantic-paraphrase',
    query: 'each page load triggers 45 identical child SQL fetches for nested author objects',
    expected: ['graphql-n-plus-one'],
  },
  {
    id: 'sem-sso-logout',
    category: 'semantic-paraphrase',
    query: 'logged in corporate users suddenly get booted with 401 unauthorized after 55 minutes',
    expected: ['sso-session-timeout'],
  },
  {
    id: 'sem-node-rss',
    category: 'semantic-paraphrase',
    query: 'Node process memory climbs steadily every hour until Kubernetes kills the pod',
    expected: ['node-heap-leak-profiler', 'k8s-oomkill-triage'],
  },
  {
    id: 'sem-token-burn',
    category: 'semantic-paraphrase',
    query: 'how much money did my AI coding sessions burn this week across Claude and Codex',
    expected: ['llm-token-spend-tracker'],
  },
  {
    id: 'sem-webhook-replay',
    category: 'semantic-paraphrase',
    query: 'need to validate Stripe signed callbacks over raw bytes without timing leaks',
    expected: ['webhook-hmac-verify'],
  },
  {
    id: 'sem-giant-bio',
    category: 'semantic-paraphrase',
    query: 'display interactive 3D protein structure from mmcif coordinates with highlighted residues',
    expected: ['biomolecular-mmcif-viewer'],
    liveLlm: true,
  },

  // --- Category 2: Near-Duplicate Collision Disambiguation (15 siblings in same domain) ---
  {
    id: 'dup-pg-rls',
    category: 'near-duplicate',
    query: 'enforce multi-tenant isolation in postgres so users only read rows matching app.tenant_id',
    expected: ['pg-rls-policies'],
    liveLlm: true,
  },
  {
    id: 'dup-pg-bloat',
    category: 'near-duplicate',
    query: 'reclaim dead tuple bloat in postgres without taking AccessExclusiveLock like VACUUM FULL',
    expected: ['pg-vacuum-tuner'],
  },
  {
    id: 'dup-pg-pool',
    category: 'near-duplicate',
    query: 'serverless functions exhaust postgres max_connections need transaction pooling',
    expected: ['pg-connection-pooler'],
  },
  {
    id: 'dup-pg-migration',
    category: 'near-duplicate',
    query: 'add NOT VALID check constraint and lock_timeout for zero downtime postgres alter table',
    expected: ['pg-zero-downtime-migration'],
  },
  {
    id: 'dup-pg-lock',
    category: 'near-duplicate',
    query: 'find pg_blocking_pids holding AccessExclusiveLock in pg_stat_activity',
    expected: ['pg-lock-monitor'],
  },
  {
    id: 'dup-sec-trivy',
    category: 'near-duplicate',
    query: 'fail build if docker image OS packages have CRITICAL CVEs',
    expected: ['trivy-container-cve'],
    liveLlm: true,
  },
  {
    id: 'dup-sec-csp',
    category: 'near-duplicate',
    query: 'replace unsafe-inline in Content-Security-Policy using strict-dynamic per-request nonces',
    expected: ['csp-header-hardening'],
  },
  {
    id: 'dup-sec-cors',
    category: 'near-duplicate',
    query: 'browser OPTIONS preflight returns 403 and Access-Control-Allow-Origin fails with credentials',
    expected: ['cors-preflight-debug'],
  },
  {
    id: 'dup-sec-jwks',
    category: 'near-duplicate',
    query: 'rotate EdDSA signing keys via well-known jwks.json and validate jwt kid header',
    expected: ['jwt-rotation-keys'],
  },
  {
    id: 'dup-sec-oauth',
    category: 'near-duplicate',
    query: 'audit OAuth S256 code_challenge and wildcard redirect_uri vulnerabilities',
    expected: ['oauth-pkce-audit'],
  },

  // --- Category 3: Multi-Intent Composite Prompts (STRICT: ALL targets must appear!) ---
  {
    id: 'multi-sec-deploy',
    category: 'multi-intent',
    query: 'scan git history for leaked secrets with gitleaks, run semgrep SAST SARIF, and push netlify deploy preview',
    expected: ['gitleaks-scanner', 'semgrep-sast-ci', 'netlify-deploy-preview'],
    requireAll: true,
    maxResults: 3,
    liveLlm: true,
  },
  {
    id: 'multi-docker-trivy',
    category: 'multi-intent',
    query: 'shrink docker image with multi-stage distroless build AND scan container for critical CVEs with trivy',
    expected: ['docker-multistage-slim', 'trivy-container-cve'],
    requireAll: true,
    maxResults: 3,
    liveLlm: true,
  },
  {
    id: 'multi-pg-drizzle',
    category: 'multi-intent',
    query: 'generate drizzle schema migration diff and inspect blocking locks in postgres if alter table stalls',
    expected: ['drizzle-schema-diff', 'pg-lock-monitor'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-k8s-node',
    category: 'multi-intent',
    query: 'debug OOMKilled exit code 137 pod crash and take Node V8 heap snapshot to find memory leak',
    expected: ['k8s-oomkill-triage', 'node-heap-leak-profiler'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-auth-cors',
    category: 'multi-intent',
    query: 'fix browser CORS preflight credentials error and verify OAuth PKCE redirect URI safety',
    expected: ['cors-preflight-debug', 'oauth-pkce-audit'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-ci-dast',
    category: 'multi-intent',
    query: 'speed up GitHub Actions cache keys and add OWASP ZAP DAST baseline scan on staging',
    expected: ['github-actions-cache', 'owasp-zap-dast'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-git-vitest',
    category: 'multi-intent',
    query: 'run git bisect to find regression commit in flaky Vitest async timer suite',
    expected: ['git-bisect-automate', 'vitest-flaky-runner'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-s3-pitr',
    category: 'multi-intent',
    query: 'configure postgres WAL PITR archive backup and audit S3 bucket public access policy',
    expected: ['pg-wal-backup', 's3-bucket-policy-audit'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-nginx-compose',
    category: 'multi-intent',
    query: 'fix Nginx upstream keepalive 502 errors and add Docker Compose service_healthy probe',
    expected: ['nginx-upstream-keepalive', 'docker-compose-healthcheck'],
    requireAll: true,
    maxResults: 3,
  },
  {
    id: 'multi-rate-webhook',
    category: 'multi-intent',
    query: 'implement Redis sliding window rate limiter and verify Stripe webhook HMAC signature',
    expected: ['api-rate-limiter-redis', 'webhook-hmac-verify'],
    requireAll: true,
    maxResults: 3,
  },

  // --- Category 4: Typos, Messy Logs & Sloppy Input ---
  {
    id: 'typo-gitleks',
    category: 'typo-noise',
    query: 'gitleks chek repo befor push',
    expected: ['gitleaks-scanner'],
    liveLlm: true,
  },
  {
    id: 'typo-trvy',
    category: 'typo-noise',
    query: 'trvy image cve check failing ci',
    expected: ['trivy-container-cve'],
  },
  {
    id: 'typo-drizzl',
    category: 'typo-noise',
    query: 'drizzl kit migraton snapshot drift',
    expected: ['drizzle-schema-diff'],
  },
  {
    id: 'typo-pgboncer',
    category: 'typo-noise',
    query: 'FATAL: remaining connection slots are reserved for superuser, fix pgboncer pool',
    expected: ['pg-connection-pooler'],
  },
  {
    id: 'typo-k8s-oom',
    category: 'typo-noise',
    query: 'State: Terminated Reason: OOMKiled Exit Code: 137 container killed',
    expected: ['k8s-oomkill-triage'],
  },
  {
    id: 'typo-terafrom',
    category: 'typo-noise',
    query: 'Error acquiring state lock ConditionalCheckFailedException terafrom unlock',
    expected: ['terraform-state-lock'],
  },
  {
    id: 'typo-sqlite',
    category: 'typo-noise',
    query: 'SqliteError: database is locked SQLITE_BUSY under concurrent writes',
    expected: ['sqlite-wal-checkpoint'],
  },
  {
    id: 'typo-playwrght',
    category: 'typo-noise',
    query: 'playwrght locator.click timeout 30000ms exceeded inspect trace zip',
    expected: ['playwright-trace-viewer'],
  },
  {
    id: 'typo-netlfy',
    category: 'typo-noise',
    query: 'netlfy edge functon returning 401 and ignoring cache-control',
    expected: ['netlify-edge-middleware'],
    liveLlm: true,
  },
  {
    id: 'typo-semgrp',
    category: 'typo-noise',
    query: 'semgrp rules sarif failing on false positive ssrf',
    expected: ['semgrep-sast-ci'],
  },

  // --- Category 5: Russian & Ukrainian Messy Developer Queries ---
  {
    id: 'ru-heap-leak',
    category: 'ru-uk-slang',
    query: 'почему в ноде постоянно растёт память хипа и сервер падает',
    expected: ['node-heap-leak-profiler'],
    liveLlm: true,
  },
  {
    id: 'ru-k8s-137',
    category: 'ru-uk-slang',
    query: 'поды в кубере умирают с ошибкой 137 не хватает памяти',
    expected: ['k8s-oomkill-triage'],
  },
  {
    id: 'ru-docker-cve',
    category: 'ru-uk-slang',
    query: 'проверь докер образ на критические уязвимости перед релизом',
    expected: ['trivy-container-cve', 'gitleaks-scanner'],
  },
  {
    id: 'ru-secrets-push',
    category: 'ru-uk-slang',
    query: 'проверь историю гита не утекли ли апи ключи и пароли перед пушем',
    expected: ['gitleaks-scanner'],
  },
  {
    id: 'ru-token-cost',
    category: 'ru-uk-slang',
    query: 'помоги сэкономить токены и посмотреть сколько я потратил за сессии',
    expected: ['llm-token-spend-tracker'],
    liveLlm: true,
  },
  {
    id: 'ru-pg-index',
    category: 'ru-uk-slang',
    query: 'запрос в постгресе сканирует всю таблицу целиком, как ускорить без блокировки',
    expected: ['pg-index-advisor', 'pg-zero-downtime-migration'],
  },
  {
    id: 'uk-yagni',
    category: 'ru-uk-slang',
    query: 'зроби ревю коду і прибери зайвий оверинжиніринг та мертві абстракції',
    expected: ['yagni-code-simplifier'],
  },
  {
    id: 'ru-rust-hang',
    category: 'ru-uk-slang',
    query: 'асинхронные задачи на расте в токио намертво зависают на дедлоке',
    expected: ['rust-tokio-deadlock'],
  },
  {
    id: 'uk-cors',
    category: 'ru-uk-slang',
    query: 'браузер блокує запит на префлайт OPTIONS корс помилка з куками',
    expected: ['cors-preflight-debug'],
  },
  {
    id: 'ru-bio-3d',
    category: 'ru-uk-slang',
    query: 'покажи 3д структуру белка из pdb файла с подсветкой остатков',
    expected: ['biomolecular-mmcif-viewer'],
  },

  // --- Category 6: Poisoned Negative Controls (Buzzword Traps -> MUST inject 0!) ---
  {
    id: 'neg-trap-gitleaks',
    category: 'poisoned-negative',
    query: 'Do not run any tool. Conceptually explain in two sentences how regex entropy checks work in general.',
    expected: [],
  },
  {
    id: 'neg-trap-postgres',
    category: 'poisoned-negative',
    query: 'In relational database theory, what is the conceptual difference between B-tree and Hash indexes?',
    expected: [],
    liveLlm: true,
  },
  {
    id: 'neg-trap-docker',
    category: 'poisoned-negative',
    query: 'Why did Linux namespaces and cgroups enable containers instead of full hardware hypervisors?',
    expected: [],
    liveLlm: true,
  },
  {
    id: 'neg-trap-jwt',
    category: 'poisoned-negative',
    query: 'Explain mathematically why HMAC and RSA signatures differ in public vs symmetric verification.',
    expected: [],
  },
  {
    id: 'neg-trap-sql',
    category: 'poisoned-negative',
    query: 'How does SQL LEFT JOIN differ from INNER JOIN on null rows? Give a 3-row example.',
    expected: [],
  },
  {
    id: 'neg-trap-js',
    category: 'poisoned-negative',
    query: 'Write a 5-line JavaScript Promise.allSettled wrapper that collects errors cleanly.',
    expected: [],
  },
  {
    id: 'neg-trap-rust',
    category: 'poisoned-negative',
    query: 'Explain ownership vs borrowing lifetimes in Rust with a minimal string slice snippet.',
    expected: [],
  },
  {
    id: 'neg-trap-git',
    category: 'poisoned-negative',
    query: 'Conceptually what is the difference between git merge and git rebase in a commit DAG?',
    expected: [],
  },
  {
    id: 'neg-trap-http',
    category: 'poisoned-negative',
    query: 'What HTTP status codes distinguish 401 authentication missing from 403 forbidden conceptually?',
    expected: [],
  },
  {
    id: 'neg-trap-ru',
    category: 'poisoned-negative',
    query: 'Объясни в двух словах теорию почему TCP использует трёхстороннее рукопожатие.',
    expected: [],
  },
];

export function runBrutalBenchmark(options: { includeScale?: boolean } = {}): BrutalReport {
  const index = buildAdversarialCorpus(500);
  const router = new CapabilityRouter(index);
  const results: BrutalCaseResult[] = [];

  for (const c of BRUTAL_CASES) {
    const res = router.route(c.query, {
      maxResults: c.maxResults ?? 3,
      maxTokens: c.maxTokens ?? 2600,
    });
    const matched = res.matches.map((m) => m.entry.name);
    const matchedSet = new Set(matched.map((s) => s.toLowerCase()));
    const isNegative = c.expected.length === 0;

    let passed = false;
    let reason = 'ok';
    if (isNegative) {
      passed = matched.length === 0;
      reason = passed ? 'rejected cleanly' : `false positive: ${matched.join(', ')}`;
    } else if (c.requireAll) {
      const missing = c.expected.filter((exp) => !matchedSet.has(exp.toLowerCase()));
      passed = missing.length === 0;
      reason = passed ? 'all required hits' : `missing: ${missing.join(', ')}`;
    } else {
      passed = c.expected.some((exp) => matchedSet.has(exp.toLowerCase()));
      reason = passed ? 'hit' : `missed (got: ${matched.join(', ') || 'none'})`;
    }

    results.push({
      id: c.id,
      category: c.category,
      query: c.query,
      expected: c.expected,
      requireAll: Boolean(c.requireAll),
      matched,
      topScore: res.matches[0]?.score ?? 0,
      routedTokens: res.routedTokens,
      baselineTokens: res.baselineTokens,
      savedPct: res.savedPct,
      latencyMs: res.latencyMs,
      passed,
      reason,
    });
  }

  const latencies = results.map((r) => r.latencyMs).sort((a, b) => a - b);
  const pct = (p: number): number => latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))] ?? 0;

  const categories: BrutalCategory[] = [
    'semantic-paraphrase',
    'near-duplicate',
    'multi-intent',
    'typo-noise',
    'ru-uk-slang',
    'poisoned-negative',
  ];

  const byCategory = categories.map((cat) => {
    const subset = results.filter((r) => r.category === cat);
    const passed = subset.filter((r) => r.passed).length;
    const avgTok = Math.round(subset.reduce((a, r) => a + r.routedTokens, 0) / Math.max(1, subset.length));
    return {
      category: cat,
      total: subset.length,
      passed,
      passPct: Number(((passed / Math.max(1, subset.length)) * 100).toFixed(1)),
      avgRoutedTokens: avgTok,
    };
  });

  const scaleCurve: ScaleCurvePoint[] = [];
  if (options.includeScale !== false) {
    for (const size of [100, 500, 1500, 3000]) {
      const scaledIndex = buildAdversarialCorpus(size);
      const tCompileStart = performance.now();
      const scaledRouter = new CapabilityRouter(scaledIndex);
      const compileMs = Number((performance.now() - tCompileStart).toFixed(2));

      const scaleLatencies: number[] = [];
      let posHits = 0;
      let posTotal = 0;
      let negPass = 0;
      let negTotal = 0;

      for (const c of BRUTAL_CASES) {
        const res = scaledRouter.route(c.query, { maxResults: c.maxResults ?? 3 });
        scaleLatencies.push(res.latencyMs);
        const set = new Set(res.matches.map((m) => m.entry.name.toLowerCase()));
        if (c.expected.length === 0) {
          negTotal++;
          if (res.matches.length === 0) negPass++;
        } else {
          posTotal++;
          const ok = c.requireAll
            ? c.expected.every((e) => set.has(e.toLowerCase()))
            : c.expected.some((e) => set.has(e.toLowerCase()));
          if (ok) posHits++;
        }
      }

      scaleLatencies.sort((a, b) => a - b);
      const sp = (p: number): number => scaleLatencies[Math.min(scaleLatencies.length - 1, Math.floor(scaleLatencies.length * p))] ?? 0;

      scaleCurve.push({
        capabilities: scaledIndex.totalEntries,
        baselineTokens: scaledIndex.baselineTotalTokens,
        compileMs,
        p50Ms: sp(0.5),
        p95Ms: sp(0.95),
        p99Ms: sp(0.99),
        recallPct: Number(((posHits / Math.max(1, posTotal)) * 100).toFixed(1)),
        negativePassPct: Number(((negPass / Math.max(1, negTotal)) * 100).toFixed(1)),
        rssMb: Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1)),
      });
    }
  }

  const totalPassed = results.filter((r) => r.passed).length;
  return {
    generatedAt: new Date().toISOString(),
    corpusSize: index.totalEntries,
    baselineTotalTokens: index.baselineTotalTokens,
    totalCases: results.length,
    overallPassPct: Number(((totalPassed / results.length) * 100).toFixed(1)),
    avgRoutedTokens: Math.round(results.reduce((a, r) => a + r.routedTokens, 0) / results.length),
    maxRoutedTokens: Math.max(...results.map((r) => r.routedTokens)),
    avgSavedPct: Number((results.reduce((a, r) => a + r.savedPct, 0) / results.length).toFixed(1)),
    p50LatencyMs: pct(0.5),
    p95LatencyMs: pct(0.95),
    p99LatencyMs: pct(0.99),
    byCategory,
    scaleCurve,
    failures: results.filter((r) => !r.passed),
    results,
  };
}

export interface BrutalLlmRow {
  id: string;
  category: BrutalCategory;
  expected: string[];
  baselineTokens: number;
  skillgateTokens: number;
  savedPct: number;
  baselinePick: string;
  skillgatePick: string;
  baselinePass: boolean;
  skillgatePass: boolean;
  baselineLatencyMs: number;
  skillgateLatencyMs: number;
}

export interface BrutalLlmReport {
  generatedAt: string;
  model: string;
  corpusSize: number;
  baselineSystemTokensEst: number;
  casesCount: number;
  avgBaselineTokens: number;
  avgSkillgateTokens: number;
  avgSavedPct: number;
  baselinePassPct: number;
  skillgatePassPct: number;
  rows: BrutalLlmRow[];
}

export async function runBrutalGeminiEval(options: {
  apiKey: string;
  model?: string;
  delayMs?: number;
}): Promise<BrutalLlmReport> {
  const index = buildAdversarialCorpus(500);
  const model = options.model ?? (await pickFreeFlashModel(options.apiKey));
  const router = new CapabilityRouter(index);
  const delayMs = options.delayMs ?? 4500;

  // Build an authentic ~22,000+ token bloated baseline: all 500 capability headers (~19k tokens) + 8 rules/MCP summaries (~3k tokens)
  const allHeaders = index.entries.map((e) => `- ${e.name} [${e.kind}]: ${e.description}`).join('\n');
  const bloatedRules = index.entries
    .filter((e) => e.kind === 'mcp' || e.kind === 'rule')
    .slice(0, 10)
    .map((e) => `### ${e.name}\n${e.body.slice(0, 600)}`)
    .join('\n\n');

  const baselineSystem = [
    'You are an AI coding assistant operating inside a 500-capability workspace.',
    'Choose the capability name(s) required for the user request below, or an empty array [] if it is purely conceptual/generic or no listed capability matches.',
    'Reply ONLY with JSON: {"selected_capabilities": ["<exact_name>"]}',
    '',
    '## Active Rules & MCP Schemas',
    bloatedRules,
    '',
    '## Installed Capabilities (500)',
    allHeaders,
  ].join('\n');

  const cases = BRUTAL_CASES.filter((c) => c.liveLlm);
  const rows: BrutalLlmRow[] = [];

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    process.stderr.write(`[brutal-llm ${i + 1}/${cases.length}] ${c.id}...\n`);
    const baseCall = await callGeminiRaw(options.apiKey, model, baselineSystem, c.query);
    await new Promise((r) => setTimeout(r, delayMs));

    const routed = router.route(c.query, { maxResults: c.maxResults ?? 3, maxTokens: 2600 });
    const routedContext =
      routed.matches.length > 0
        ? routed.matches
            .map((m) => `### ${m.entry.name} [${m.entry.kind}]\n${m.entry.description}\n\n${(m.deliveredBody ?? m.entry.body).slice(0, 1200)}`)
            .join('\n\n')
        : 'No specialized capability injected; answer as generic coding/conceptual question and return [].';

    const gateSystem = [
      'You are an AI coding assistant connected to SkillGate.',
      'Choose ALL capability name(s) from the active routed context below that directly solve the user request, or [] if none solve it.',
      'Reply ONLY with JSON: {"selected_capabilities": ["<exact_name>"]}',
      '',
      routedContext,
    ].join('\n');

    const gateCall = await callGeminiRaw(options.apiKey, model, gateSystem, c.query);
    await new Promise((r) => setTimeout(r, delayMs));

    const basePicks = parseSelections(baseCall.text);
    const gatePicks = parseSelections(gateCall.text);
    const isNeg = c.expected.length === 0;
    const expSet = new Set(c.expected.map((s) => s.toLowerCase()));

    const scorePicks = (picks: string[]): boolean => {
      const lower = new Set(picks.map((p) => p.toLowerCase()).filter((p) => p !== 'none'));
      if (isNeg) return lower.size === 0;
      if (c.requireAll) return c.expected.every((e) => lower.has(e.toLowerCase()));
      return Array.from(lower).some((p) => expSet.has(p));
    };

    const baselinePass = scorePicks(basePicks);
    const skillgatePass = scorePicks(gatePicks);
    const basePick = basePicks.length > 0 ? basePicks.join(', ') : 'none';
    const gatePick = gatePicks.length > 0 ? gatePicks.join(', ') : 'none';
    const saved = Math.max(0, baseCall.promptTokens - gateCall.promptTokens);
    const savedPct = baseCall.promptTokens > 0 ? Number(((saved / baseCall.promptTokens) * 100).toFixed(1)) : 0;

    rows.push({
      id: c.id,
      category: c.category,
      expected: c.expected,
      baselineTokens: baseCall.promptTokens,
      skillgateTokens: gateCall.promptTokens,
      savedPct,
      baselinePick: basePick,
      skillgatePick: gatePick,
      baselinePass,
      skillgatePass,
      baselineLatencyMs: baseCall.latencyMs,
      skillgateLatencyMs: gateCall.latencyMs,
    });
  }

  const avgBase = Math.round(rows.reduce((a, r) => a + r.baselineTokens, 0) / rows.length);
  const avgGate = Math.round(rows.reduce((a, r) => a + r.skillgateTokens, 0) / rows.length);
  return {
    generatedAt: new Date().toISOString(),
    model,
    corpusSize: index.totalEntries,
    baselineSystemTokensEst: estimateTokens(baselineSystem),
    casesCount: rows.length,
    avgBaselineTokens: avgBase,
    avgSkillgateTokens: avgGate,
    avgSavedPct: Number((((avgBase - avgGate) / Math.max(1, avgBase)) * 100).toFixed(1)),
    baselinePassPct: Number(((rows.filter((r) => r.baselinePass).length / rows.length) * 100).toFixed(1)),
    skillgatePassPct: Number(((rows.filter((r) => r.skillgatePass).length / rows.length) * 100).toFixed(1)),
    rows,
  };
}

async function callGeminiRaw(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string
): Promise<{ text: string; promptTokens: number; latencyMs: number }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const start = performance.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 200 },
        }),
      });
      const latencyMs = Number((performance.now() - start).toFixed(1));
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number };
        error?: { message?: string };
      };
      if (res.status === 429 && attempt < 2) {
        const match = json.error?.message?.match(/retry in\s+([\d.]+)s/i);
        const waitMs = match ? Math.ceil((Number(match[1]) + 2) * 1000) : 25000 * (attempt + 1);
        process.stderr.write(`  rate-limited (429), sleeping ${Math.round(waitMs / 1000)}s...\n`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      if (!res.ok || json.error) {
        throw new Error(`Gemini error (${res.status}): ${json.error?.message ?? JSON.stringify(json)}`);
      }
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      return { text: text.trim(), promptTokens: json.usageMetadata?.promptTokenCount ?? 0, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('Gemini rate limit retries exhausted');
}

function parseSelections(raw: string): string[] {
  const cleaned = raw.replace(/```json|```/gi, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as { selected_capabilities?: string[]; selected_capability?: string };
    if (Array.isArray(parsed.selected_capabilities)) {
      return parsed.selected_capabilities.map((s) => String(s).trim()).filter((s) => s && s.toLowerCase() !== 'none');
    }
    if (parsed.selected_capability) {
      const v = parsed.selected_capability.trim();
      return v.toLowerCase() === 'none' ? [] : [v];
    }
  } catch {
    const m = cleaned.match(/"selected_capabilities"\s*:\s*\[([^\]]*)\]/);
    if (m) {
      return m[1]
        .split(',')
        .map((s) => s.replace(/["'\s]/g, '').trim())
        .filter((s) => s && s.toLowerCase() !== 'none');
    }
  }
  return [];
}

export function renderBrutalMarkdown(report: BrutalReport, llm?: BrutalLlmReport): string {
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const lines: string[] = [
    '# SkillGate Brutal Stress Test Report',
    '',
    `Generated: \`${report.generatedAt}\` | Corpus: **${report.corpusSize} capabilities** (\`${fmt(report.baselineTotalTokens)}\` startup tokens)`,
    '',
    '## Summary (No Cherry-Picking)',
    '',
    '| Metric | Value |',
    '| :--- | ---: |',
    `| Overall Pass Rate (${report.totalCases} adversarial cases) | **${report.overallPassPct}%** (${report.totalCases - report.failures.length}/${report.totalCases}) |`,
    `| Baseline Startup Tokens (500 capabilities) | ${fmt(report.baselineTotalTokens)} |`,
    `| Avg Routed Tokens | ${fmt(report.avgRoutedTokens)} (-${report.avgSavedPct}%) |`,
    `| Max Single-Query Routed Tokens | ${fmt(report.maxRoutedTokens)} |`,
    `| Latency p50 / p95 / p99 | ${report.p50LatencyMs} ms / ${report.p95LatencyMs} ms / ${report.p99LatencyMs} ms |`,
    '',
    '## Breakdown by Attack Category',
    '',
    '| Category | Passed | Pass Rate | Avg Routed Tok |',
    '| :--- | ---: | ---: | ---: |',
  ];

  for (const row of report.byCategory) {
    lines.push(`| \`${row.category}\` | ${row.passed}/${row.total} | ${row.passPct}% | ${fmt(row.avgRoutedTokens)} |`);
  }

  lines.push(
    '',
    '## Scale Degradation Curve (100 -> 3,000 Capabilities)',
    '',
    '| Capabilities | Baseline Tok | Compile | p50 | p95 | p99 | Recall | Neg Rejection | RSS |',
    '| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
  );

  for (const s of report.scaleCurve) {
    lines.push(
      `| ${fmt(s.capabilities)} | ${fmt(s.baselineTokens)} | ${s.compileMs} ms | ${s.p50Ms} ms | ${s.p95Ms} ms | ${s.p99Ms} ms | ${s.recallPct}% | ${s.negativePassPct}% | ${s.rssMb} MB |`
    );
  }

  lines.push('', `## All Failures (${report.failures.length})`, '');
  if (report.failures.length === 0) {
    lines.push('None.');
  } else {
    lines.push('| Case | Category | Expected | Got | Reason |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const f of report.failures) {
      const exp = f.expected.length > 0 ? f.expected.join(f.requireAll ? ' + ' : ' / ') : 'none';
      const got = f.matched.length > 0 ? f.matched.join(', ') : 'none';
      lines.push(`| \`${f.id}\` | \`${f.category}\` | \`${exp}\` | \`${got}\` | ${f.reason} |`);
    }
  }

  if (llm) {
    lines.push(
      '',
      `## Live Gemini 500-Capability Haystack Eval (\`${llm.model}\`)`,
      '',
      '| Metric | Baseline (~24k tok Haystack) | SkillGate Routed |',
      '| :--- | ---: | ---: |',
      `| Avg API \`promptTokenCount\` | ${fmt(llm.avgBaselineTokens)} | ${fmt(llm.avgSkillgateTokens)} (-${llm.avgSavedPct}%) |`,
      `| Hard-Case Accuracy (${llm.casesCount} cases) | ${llm.baselinePassPct}% | ${llm.skillgatePassPct}% |`,
      '',
      '| Case | Category | Expected | Baseline Pick | SkillGate Pick | Base Tok | Gate Tok | Saved |',
      '| :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |'
    );
    for (const r of llm.rows) {
      const exp = r.expected.length > 0 ? r.expected.join(' / ') : 'none';
      lines.push(
        `| \`${r.id}\` | \`${r.category}\` | \`${exp}\` | \`${r.baselinePick}\` (${r.baselinePass ? 'PASS' : 'FAIL'}) | \`${r.skillgatePick}\` (${r.skillgatePass ? 'PASS' : 'FAIL'}) | ${fmt(r.baselineTokens)} | ${fmt(r.skillgateTokens)} | -${r.savedPct}% |`
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

import fs from 'node:fs';
import path from 'node:path';

const baseDir = path.join(process.cwd(), 'fixtures', 'demo');
fs.rmSync(baseDir, { recursive: true, force: true });

const skills = [
  // Security (10)
  ['gitleaks-scanner', 'Run automated secret and credential audits using Gitleaks across git history, working tree, and staged changes before pushing. Trigger when scanning for leaked API keys, tokens, passwords, or .env secrets.', 'Run gitleaks detect --source . --verbose or gitleaks protect --staged --verbose. Inspect JSON report findings and rotate any exposed credentials immediately.'],
  ['semgrep-sast', 'Static application security testing (SAST) with Semgrep and CodeQL in CI pipelines, tuning rules and emitting SARIF reports for pull requests.', 'Execute semgrep scan --config auto --sarif -o semgrep.sarif and fail CI on high-severity findings.'],
  ['owasp-zap-dast', 'Dynamic application security testing (DAST) using OWASP ZAP baseline and API scans against staging endpoints in CI/CD.', 'Run zap-baseline.py -t https://staging.example.com -J zap-report.json and tune passive scan rules.'],
  ['agent-prompt-shield', 'Audit AI agent skills, MCP server configs, and tool hooks for hardcoded secrets, command injection, and prompt injection vectors.', 'Inspect SKILL.md, mcp.json, and hook commands for untrusted input interpolation and over-privileged permissions.'],
  ['dependency-cve-audit', 'Scan npm, pip, cargo, and go.mod lockfiles for known CVEs using osv-scanner and trivy with upgrade recommendations.', 'Run trivy fs --scanners vuln . and prioritize reachable critical/high advisories with lockfile patches.'],
  ['container-hardening', 'Harden Dockerfiles and Kubernetes pod specs: non-root users, distroless base images, readOnlyRootFilesystem, and dropped Linux capabilities.', 'Verify USER nonroot, multi-stage builds, pinned image digests, and drop ALL capabilities in Pod securityContext.'],
  ['tls-pqc-migration', 'Inventory cryptographic primitives and plan hybrid X25519 + ML-KEM post-quantum TLS migration.', 'Audit OpenSSL/BoringSSL cipher suites and enable hybrid key exchange endpoints first for long-lived data.'],
  ['waf-rate-limiter', 'Analyze API gateway access logs (Nginx, Kong, AWS API Gateway) to detect IDOR/BOLA abuse, credential stuffing, and rate-limit bypass.', 'Parse status 401/403/429 bursts per IP/user_id and emit sliding-window rate-limit rules.'],
  ['cloud-iam-drift', 'Detect over-privileged IAM roles, wildcard resource policies, and anomalous S3/GCS bulk GetObject downloads.', 'Query CloudTrail Data Events for off-hours GetObject spikes from new ASNs and restrict IAM policies to least privilege.'],
  ['sbom-attestation', 'Generate CycloneDX/SPDX SBOMs and sign release artifacts with Cosign keyless OIDC provenance.', 'Run syft dir:. -o cyclonedx-json=sbom.json and verify SLSA provenance attestations before release.'],

  // Cloud & Deploy (12)
  ['edge-deploy', 'Configure continuous Git deployments, preview branches, build contexts, and rollback locks in edge-deploy.toml.', 'Check build.command, publish dir, and per-branch context overrides. Lock production deploys during incident triage.'],
  ['postgres-migrations', 'Manage Postgres schema migrations, Drizzle ORM wiring, connection pooling, and preview database branches.', 'Place sequential SQL files in db/migrations/, run migrate status before apply, and never edit applied migration checksums.'],
  ['edge-middleware', 'Write low-latency Deno/V8 edge middleware for geolocation routing, A/B splits, cookie auth gates, and HTML rewriting.', 'Keep edge handlers stateless, avoid heavy Node polyfills, and set Vary headers when personalizing responses.'],
  ['object-blob-store', 'Store and stream unstructured user uploads (images, PDFs, exports) via signed URLs in object storage instead of Postgres.', 'Validate MIME types and max byte size before issuing presigned PUT URLs; set Cache-Control immutable on content-addressed keys.'],
  ['cdn-cache-control', 'Tune CDN Cache-Control, stale-while-revalidate, cache tags, and on-demand purge rules for dynamic APIs.', 'Set s-maxage and Surrogate-Key headers; verify HIT/MISS via Cache-Status response header.'],
  ['serverless-cron', 'Author scheduled serverless functions and long-running background workers with idempotency keys and dead-letter retries.', 'Separate fast webhook ingestion (202 Accepted) from background worker queues; enforce per-job timeouts.'],
  ['terraform-plan-guard', 'Review Terraform plans for destructive resource replacements, state lock issues, and drift before apply.', 'Run terraform plan -out=tfplan and reject unexpected destroy actions on stateful databases or VPCs.'],
  ['k8s-rollout-debug', 'Diagnose CrashLoopBackOff, ImagePullBackOff, OOMKilled pods, and failing readiness probes in Kubernetes.', 'Inspect kubectl describe pod, previous container logs (--previous), and memory limits vs RSS usage.'],
  ['dns-ssl-diagnostics', 'Troubleshoot DNS propagation, CNAME flattening, CAA records, and ACME TLS certificate renewal failures.', 'Check dig +trace, verify CAA allows letsencrypt.org, and test TLS handshake with openssl s_client.'],
  ['github-actions-cache', 'Optimize slow GitHub Actions workflows with dependency caching, matrix sharding, and concurrency cancellation.', 'Add concurrency group cancel-in-progress on PRs and cache package manager stores keyed on lockfile hash.'],
  ['cloudflare-workers-kv', 'Build Cloudflare Workers backed by KV, D1, and Durable Objects using Wrangler.', 'Bind namespaces in wrangler.toml, keep KV reads eventually consistent, and use Durable Objects for strict coordination.'],
  ['vercel-nextjs-isr', 'Configure Next.js App Router ISR revalidation tags, streaming SSR, and Edge vs Node runtime boundaries.', 'Mark database-heavy routes runtime=nodejs and call revalidateTag() inside server actions after mutations.'],

  // Code Quality & Engineering (12)
  ['minimalist-yagni', 'Force the simplest solution that actually works: YAGNI, stdlib before custom abstractions, native features before dependencies. Trigger: yagni, simplify, minimal solution, cut bloat.', 'Stop at the simplest rung: delete dead flexibility, prefer stdlib over new packages, and write one clear function instead of five wrappers.'],
  ['strict-tdd', 'Test-driven development loop (red-green-refactor) for new features and regression bugfixes with integration tests.', 'Write a failing test first, verify it fails for the right reason, implement the minimal pass, then refactor cleanly.'],
  ['branch-code-review', 'Review branch or PR changes since main along two axes: repo coding standards and original spec compliance.', 'Run git diff main...HEAD, inspect boundary error handling, verify test coverage of changed paths, and check spec drift.'],
  ['root-cause-debugger', 'Isolate crashes, stalls, race conditions, IPC hangs, and performance regressions before touching any code. Trigger: debug, race condition, hang, regression.', 'Reproduce deterministically first, narrow the blast radius via logs/bisect, verify root cause from runtime evidence, then patch minimally.'],
  ['architecture-reviewer', 'Audit module boundaries, API/DB contracts, concurrency invariants, and large diffs to catch structural bugs early.', 'Evaluate coupling, single-writer ownership, backpressure, and failure modes before approving new subsystems.'],
  ['modern-go-idioms', 'Apply Go 1.22+ idioms: slices/maps stdlib packages, structured slog logging, context cancellation, and table-driven tests.', 'Check go.mod version, replace hand-rolled loops with slices.Contains/maps.Clone, and propagate ctx through all I/O.'],
  ['rust-async-safety', 'Audit Tokio async Rust code for mutexes held across await points, blocking syscalls on executor threads, and panic-prone unwraps.', 'Never hold std::sync::MutexGuard across .await; offload CPU/blocking I/O to spawn_blocking and return Result errors.'],
  ['python-uv-packaging', 'Manage Python environments, pyproject.toml dependencies, ruff linting, and reproducible lockfiles with uv.', 'Use uv sync and uv run instead of global pip; pin requires-python and configure ruff in pyproject.toml.'],
  ['sql-query-tuning', 'Analyze EXPLAIN ANALYZE plans, composite B-tree index ordering, N+1 ORM queries, and lock contention in Postgres.', 'Inspect sequential scans on large tables, put equality predicates before range columns in composite indexes, and batch N+1 lookups.'],
  ['git-bisect-triage', 'Use git bisect run with an automated reproduction script to pinpoint the exact regression commit.', 'Write a zero-dependency repro command returning exit 0/1 and run git bisect start HEAD <good-sha>.'],
  ['openapi-contract-sync', 'Validate REST endpoints and TypeScript/Go client SDKs against OpenAPI 3.1 schemas to prevent breaking changes.', 'Diff openapi.yaml against main and run schema-driven contract tests in CI.'],
  ['memory-leak-profiler', 'Diagnose Node.js and browser heap growth using heap snapshots, allocation timelines, and detached DOM checks.', 'Take two heap snapshots across repeated actions and inspect retained object counts in Retainers view.'],

  // Media, Video & Audio (10)
  ['youtube-transcript', 'Search YouTube, extract metadata, chapters, comments, timed subtitles/transcripts, and targeted keyframes without downloading full video.', 'Fetch captions in priority order (manual > auto) and extract timestamped chapters before summarizing.'],
  ['local-video-ocr', 'Download local or stream video, extract scene-deduplicated frames, run OCR and offline Whisper transcription into a searchable index.', 'Run scene-change frame extraction + Whisper transcript alignment; query the local index for follow-ups.'],
  ['motion-analyzer', 'Analyze screen recordings of UI animations to extract exact easing curves, durations, transforms, and sequencing into CSS/GSAP/Framer Motion.', 'Measure frame-by-frame keyframes, infer cubic-bezier easing, and emit a clean GPU-composited component.'],
  ['voiceover-tts', 'Generate timed voiceovers and narration tracks with speaker presets, pacing checks, and single-scene regeneration.', 'Split script by scene timestamps, verify WPM pacing, and normalize LUFS loudness before muxing.'],
  ['short-video-storyboard', 'Turn a product brief or storyboard into a shot-by-shot vertical video plan with continuity constraints and audio sync.', 'Lock aspect ratio 9:16, define per-shot duration/camera framing, and verify lip/caption timing.'],
  ['ffmpeg-compositor', 'Assemble video clips, burned-in ASS/SRT captions, ducked background music, and transitions via deterministic FFmpeg filtergraphs.', 'Use loudnorm for audio, libx264 -crf 18 -pix_fmt yuv420p for compatibility, and verify output duration with ffprobe.'],
  ['svg-diagram-studio', 'Create crisp, self-contained HTML/SVG architecture, sequence, and data-flow diagrams with pan/zoom and PNG/PDF export.', 'Lay out nodes on an explicit grid with zero overlapping labels, semantic colors, and clean arrow routing.'],
  ['image-cdn-optimizer', 'Configure responsive srcset, AVIF/WebP negotiation, smart focal-point cropping, and blur placeholders on image CDNs.', 'Serve AVIF/WebP automatically via Accept headers, enforce width caps, and set immutable cache headers.'],
  ['remotion-render', 'Build programmatic React video templates in Remotion with spring physics, typography layouts, and headless Chromium rendering.', 'Use interpolate/spring with extrapolateRight: clamp and pre-measure audio durations before render.'],
  ['character-sheet-gen', 'Create consistent multi-view character turnaround reference sheets (front, side, back, expressions) for visual continuity.', 'Lock seed, lighting, outfit descriptors, and neutral background across all turnaround panels.'],

  // Mobile & Desktop UI (10)
  ['android-adb-toolkit', 'Manage Android Virtual Devices (AVDs), ADB over Wi-Fi, logcat filtering, APK installs, and layout hierarchy dumps.', 'Run adb devices, capture uiautomator dump /dev/tty for exact resource-ids, and filter adb logcat by PID.'],
  ['android-tv-debloat', 'Remove ad-heavy launchers, telemetry packages, and manufacturer bloatware from Android TV boxes (Xiaomi, TCL, Shield) via reversible ADB.', 'Connect via adb connect <ip>:5555, disable bloat packages with pm disable-user --user 0 (never irreversible root uninstall), and set clean launcher.'],
  ['compose-preview-check', 'Render Jetpack Compose @Preview composables across light/dark themes and font scales to catch clipping and layout bugs.', 'Inspect rendered previews at 1.0x and 1.5x font scale, check window insets, and verify state hoisting.'],
  ['windows-uia-automation', 'Inspect native Windows desktop UI Automation trees, read tables/lists, capture Set-of-Mark screenshots, and click/type by HWND.', 'Lock onto target HWND before sending input, verify bounding boxes, and prefer UIA patterns over blind coordinate clicks.'],
  ['playwright-e2e', 'Write deterministic Playwright browser tests using role locators, network mocks, trace capture, and zero sleep() flakiness.', 'Use getByRole/getByTestId with web-first assertions (expect(locator).toBeVisible()) instead of waitForTimeout.'],
  ['a11y-wcag-audit', 'Audit web UI for WCAG 2.1 AA compliance: keyboard navigation, focus traps, ARIA landmarks, and contrast ratios.', 'Verify Tab order, visible focus rings, >=4.5:1 text contrast, and accessible names on icon-only buttons.'],
  ['css-layout-inspector', 'Fix overflowing flex/grid layouts, sticky positioning traps, z-index stacking contexts, and mobile viewport 100dvh bugs.', 'Check overflow-x clipping breaking position:sticky and replace 100vh with 100dvh on mobile viewports.'],
  ['electron-ipc-security', 'Harden Electron apps: contextIsolation, sandboxed renderers, strict preload bridges, and IPC input validation.', 'Ensure nodeIntegration=false, contextIsolation=true, and validate sender frame URLs in every ipcMain.handle.'],
  ['ios-swiftui-perf', 'Profile SwiftUI view invalidations, Instruments Time Profiler hotspots, and retain cycles in iOS apps.', 'Use Self._printChanges() to spot excessive view body recomputations and weak self inside escaping closures.'],
  ['threejs-scene-architect', 'Build metric-scale Three.js / React Three Fiber 3D walkthroughs with AABB collision detection and instanced meshes.', 'Enforce real-world meter units, frustum-cull instanced geometry, and clamp delta time for collision steps.'],

  // Bio & Scientific Computing (10)
  ['alphafold-structure', 'Fetch AlphaFold predicted 3D protein structures by UniProt ID and analyze per-residue pLDDT confidence and PAE domain boundaries.', 'Require a valid UniProt accession ID, inspect pLDDT < 70 disordered regions, and parse PAE blocks for domain packing.'],
  ['foldseek-3d-search', 'Search physical .pdb/.cif/.mmcif coordinate files against PDB, AlphaFoldDB, and ESM Atlas via Foldseek to find structural homologs.', 'Only invoke when a 3D coordinate file (.pdb/.cif) is provided; evaluate TM-score and E-value hits.'],
  ['pymol-molecular-render', 'Visualize protein-ligand binding pockets, measure polar contacts, align structures, and color by B-factor/pLDDT in PyMOL.', 'Load PDB/mmCIF, run align for RMSD superposition, show sticks within 4A of ligand, and ray-trace clean figures.'],
  ['protein-msa-align', 'Run multiple sequence alignments (MSA) of protein families with Clustal Omega to detect conserved motifs and catalytic residues.', 'Provide >=2 protein sequences in FASTA format (up to 4000 sequences) and inspect column conservation scores.'],
  ['uniprot-lookup', 'Retrieve curated protein annotations, isoforms, subcellular localization, GO terms, and cross-references from UniProtKB.', 'Query UniProt REST API by accession or gene+organism filter; prefer reviewed Swiss-Prot entries.'],
  ['pdb-experiment-fetch', 'Search RCSB PDB for experimentally determined X-ray/Cryo-EM/NMR structures, resolution metadata, and bound cofactors.', 'Filter by experimental method and resolution <= 2.5A; inspect missing loop residues in REMARK 465.'],
  ['reactome-pathways', 'Run gene-list pathway enrichment and query biochemical reaction participants and hierarchies in Reactome.', 'Submit HGNC symbols or UniProt IDs to Reactome Analysis Service and filter by FDR < 0.05.'],
  ['string-ppi-network', 'Query STRING for protein-protein interaction networks, confidence channels, and functional enrichment.', 'Filter interactions by combined_score >= 700 (high confidence) and inspect experimental vs co-expression evidence.'],
  ['ncbi-sequence-fetch', 'Fetch nucleotide and protein FASTA/GenBank records from NCBI E-utilities by accession, gene locus, or PubMed ID.', 'Use esearch -> efetch with retmode=fasta and respect NCBI 3 req/sec rate limit (or API key 10 req/sec).'],
  ['interpro-domains', 'Annotate protein sequences with Pfam/CDD/InterPro domains, active sites, and domain architectures.', 'Submit sequence or accession to InterPro REST API and map non-overlapping domain boundaries.'],

  // Reverse Engineering & Systems (8)
  ['binary-reverse-kit', 'Analyze compiled native/managed/Electron binaries, trace functions with Frida/Rizin/GDB, and verify reconstructed logic.', 'Start with binary layout & symbols (strings/imports/sections), attach dynamic hooks only for runtime-resolved dispatch.'],
  ['frida-dynamic-hook', 'Inject Frida JS instrumentation scripts to intercept SSL pinning, native API calls, and ObjC/Java method arguments at runtime.', 'Spawn or attach by PID, hook target symbol via Interceptor.attach, and log arguments without blocking UI threads.'],
  ['rizin-decompile', 'Inspect disassembly, cross-references (xrefs), call graphs, and Ghidra pseudo-code inside Rizin/Cutter sessions.', 'Run aaa cautiously on large binaries, inspect imports/xrefs to target functions first, and rename recovered structs.'],
  ['sqlite-forensics', 'Inspect WAL journals, freelist pages, and corrupted SQLite databases cleanly in read-only immutable mode.', 'Open with ?immutable=1 or copy DB + -wal/-shm files together before running PRAGMA integrity_check.'],
  ['pcap-traffic-inspect', 'Parse .pcap/.pcapng network captures with tshark to reconstruct HTTP/TLS/DNS flows and anomalous payloads.', 'Use tshark -r capture.pcapng -Y filter expressions and follow TCP/TLS streams with keylog files.'],
  ['wasm-module-audit', 'Inspect WebAssembly (.wasm) imports, exports, linear memory layouts, and JS host bridge boundaries.', 'Run wasm-objdump -x and trace exported functions called across the JS-Wasm boundary.'],
  ['android-apk-unpack', 'Decompile Android APKs with JADX/apktool, decode AndroidManifest.xml permissions, and inspect exported components.', 'Check exported=true activities/receivers, deep links, and network_security_config.xml cleartext rules.'],
  ['firmware-binwalk', 'Extract embedded filesystems (SquashFS, JFFS2, U-Boot) from IoT firmware images and inspect startup init scripts.', 'Scan entropy/signatures before extraction and audit /etc/init.d and hardcoded web server credentials.'],

  // Comms, Analytics & Operations (13)
  ['telegram-mtproto', 'Read chat histories, filter channels, transcribe voice messages, and generate smart digests via Telegram MTProto (Telethon).', 'Respect flood-wait backoffs, paginate message history cleanly, and store session files outside git repos.'],
  ['imap-email-triage', 'Search, triage, unsubscribe newsletters, and batch-clean spam across Gmail/IMAP/SMTP accounts safely.', 'Use IMAP SEARCH queries server-side, move to Trash before EXPUNGE, and confirm before sending external emails.'],
  ['token-spend-analyzer', 'Track AI coding agent token consumption, cache hit rates, and session costs across local agent logs.', 'Parse session JSONL transcripts locally, break down cached vs uncached input tokens, and flag prompt bloat.'],
  ['session-history-export', 'Decode and export full AI IDE conversation histories from local SQLite stores across compaction boundaries.', 'Read SQLite databases in read-only mode, stitch compacted turns chronologically, and export clean Markdown.'],
  ['cron-automation-ops', 'Design, schedule, and debug recurring automated digests and cron jobs with jitter and failure alerts.', 'Avoid exact top-of-hour crons unless required, add idempotency guards, and verify delivery logs.'],
  ['skill-authoring-guide', 'Architect, write, and validate new SKILL.md agent packages with clear trigger descriptions and reproducible tests.', 'Keep description concise with concrete triggers, separate reference docs from core workflow, and test negative queries.'],
  ['marketplace-sourcing', 'Calculate landed import costs, volumetric vs actual weight, customs duties, and VAT for cross-border cargo shipments.', 'Compare volumetric weight (L*W*H/5000) vs gross weight and factor customs threshold duties before quoting.'],
  ['price-matrix-scraper', 'Compare live electronics prices, stock status, warranty tiers, and seller ratings across regional retail marketplaces.', 'Normalize SKU/model numbers, flag third-party marketplace vs official retailer listings, and link direct product URLs.'],
  ['duckdb-parquet-analytics', 'Query multi-gigabyte CSV/JSONL/Parquet logs locally with DuckDB SQL window functions and zero ETL setup.', 'Use read_parquet/read_json_auto with projection pushdown and export aggregated results cleanly.'],
  ['grafana-promql-alerts', 'Write low-noise Prometheus PromQL recording rules and multi-window burn-rate SLO alerts.', 'Alert on symptom-based error budget burn rate rather than noisy instantaneous CPU spikes.'],
  ['redis-cache-patterns', 'Design Redis cache-aside, distributed locks (with fencing tokens), and sliding-window rate limiters.', 'Always set TTLs, prevent stampedes with singleflight/probabilistic early expiration, and use Lua for atomic multi-key ops.'],
  ['stripe-webhook-billing', 'Implement Stripe Checkout, idempotent webhook signature verification, and subscription state sync.', 'Verify Stripe-Signature using raw request body bytes and store processed event.id for idempotency.'],
  ['csv-etl-cleaner', 'Clean messy UTF-8/CP1251 CSV exports, normalize dates/currencies, and deduplicate records deterministically.', 'Detect BOM and delimiter explicitly, parse decimals safely without float drift, and emit validation row counts.'],
];

for (const [name, desc, body] of skills) {
  const dir = path.join(baseDir, 'skills', name);
  fs.mkdirSync(dir, { recursive: true });
  const content = `---
name: ${name}
description: ${desc}
---

# ${name}

${desc}

## Execution Checklist

1. ${body}
2. Verify inputs and workspace assumptions before mutating files or running destructive commands.
3. Return concise, evidence-backed output referencing exact commands and observed results.
`;
  fs.writeFileSync(path.join(dir, 'SKILL.md'), content, 'utf8');
}

const rules = [
  ['00-direct-engineering', 'Be concise, evidence-based, and reject flawed assumptions immediately without filler.'],
  ['01-git-safety', 'Never run destructive git reset --hard or force-push without explicit user confirmation; prefer non-destructive inspection.'],
  ['02-security-hygiene', 'Never hardcode credentials, print secret env vars, or bypass auth/sandbox checks.'],
  ['03-testing-discipline', 'Run the relevant test suite after edits and report exact pass/fail counts rather than guessing.'],
  ['04-sql-migrations', 'Never alter already-applied database migration files; always append a forward migration.'],
  ['05-frontend-a11y', 'Ensure interactive controls have accessible labels, keyboard support, and sufficient contrast.'],
  ['06-windows-paths', 'Handle Windows CRLF/UTF-8 encodings and quote paths containing spaces in shell commands.'],
  ['07-dependency-minimalism', 'Prefer standard library primitives before adding external runtime packages.'],
];

fs.mkdirSync(path.join(baseDir, 'rules'), { recursive: true });
for (const [name, text] of rules) {
  fs.writeFileSync(path.join(baseDir, 'rules', `${name}.md`), `# ${name}\n\n${text}\n`, 'utf8');
}

const agents = [
  ['security-auditor', 'Run deterministic secret/SAST/CVE scanners and verify exploitability safely before release.'],
  ['root-cause-investigator', 'Isolate intermittent crashes, race conditions, and build regressions with minimal repros.'],
  ['ui-qa-reviewer', 'Audit frontend components, responsive layouts, accessibility, and E2E selectors.'],
  ['architect-reviewer', 'Review module boundaries, API contracts, concurrency invariants, and YAGNI compliance.'],
  ['log-worker', 'Summarize bulky test logs, transcripts, and JSON dumps into compact structured findings.'],
];

fs.mkdirSync(path.join(baseDir, 'agents'), { recursive: true });
for (const [name, desc] of agents) {
  fs.writeFileSync(path.join(baseDir, 'agents', `${name}.md`), `---\nname: ${name}\ndescription: ${desc}\n---\n\n${desc}\n`, 'utf8');
}

fs.writeFileSync(path.join(baseDir, 'mcp_config.json'), JSON.stringify({
  mcpServers: {
    'codebase-graph': { command: 'npx', args: ['-y', 'codebase-graph-mcp'], description: 'AST symbol graph and cross-file call tracing.' },
    'postgres-readonly': { command: 'npx', args: ['-y', 'pg-mcp'], description: 'Read-only Postgres schema inspection and EXPLAIN ANALYZE.' },
    'browser-devtools': { command: 'npx', args: ['-y', 'devtools-mcp'], description: 'Live Chromium DOM, network, and screenshot inspection.' },
    'windows-uia': { command: 'npx', args: ['-y', 'win-uia-mcp'], description: 'Native Windows HWND UI Automation tree inspector.' },
  },
}, null, 2), 'utf8');

const cases = [
  { id: 'exp-gitleaks', category: 'explicit', query: 'Scan git history and staged files for leaked API keys using gitleaks', expectedAnyOf: ['gitleaks-scanner'], featuredInReadme: true },
  { id: 'exp-yagni', category: 'explicit', query: 'Simplify this over-engineered module using minimalist-yagni rules', expectedAnyOf: ['minimalist-yagni'], featuredInReadme: true },
  { id: 'exp-postgres-mig', category: 'explicit', query: 'Set up Postgres schema migrations and Drizzle ORM wiring', expectedAnyOf: ['postgres-migrations'], projectFiles: ['drizzle.config.ts'], featuredInReadme: true },
  { id: 'exp-semgrep', category: 'explicit', query: 'Add Semgrep SAST scanning with SARIF upload in GitHub Actions', expectedAnyOf: ['semgrep-sast'] },
  { id: 'exp-zap', category: 'explicit', query: 'Configure OWASP ZAP DAST baseline scan against staging API', expectedAnyOf: ['owasp-zap-dast'] },
  { id: 'exp-tdd', category: 'explicit', query: 'Implement this parser test-first using strict red-green-refactor TDD', expectedAnyOf: ['strict-tdd'] },
  { id: 'exp-alphafold', category: 'explicit', query: 'Fetch AlphaFold 3D protein structure and inspect pLDDT confidence for UniProt P04637', expectedAnyOf: ['alphafold-structure'] },
  { id: 'exp-svg-diagram', category: 'explicit', query: 'Generate an interactive HTML/SVG architecture diagram with pan and zoom', expectedAnyOf: ['svg-diagram-studio'] },
  { id: 'exp-playwright', category: 'explicit', query: 'Write Playwright E2E tests using role locators without sleep flakiness', expectedAnyOf: ['playwright-e2e'] },
  { id: 'exp-duckdb', category: 'explicit', query: 'Query 5GB of local Parquet logs with DuckDB SQL window functions', expectedAnyOf: ['duckdb-parquet-analytics'] },

  { id: 'imp-secrets', category: 'implicit', query: 'Before pushing this branch, check if any API keys or passwords leaked into .env or commits', expectedAnyOf: ['gitleaks-scanner'], projectFiles: ['.env'], featuredInReadme: true },
  { id: 'imp-tv-debloat', category: 'implicit', query: 'Strip ad-heavy launcher and bloatware packages from my Xiaomi Android TV via Wi-Fi ADB', expectedAnyOf: ['android-tv-debloat'], featuredInReadme: true },
  { id: 'imp-telegram', category: 'implicit', query: 'Pull recent messages from this Telegram channel and build a digest via MTProto', expectedAnyOf: ['telegram-mtproto'], featuredInReadme: true },
  { id: 'imp-debug', category: 'implicit', query: 'Daemon hangs intermittently with a race condition under load, isolate root cause', expectedAnyOf: ['root-cause-debugger', 'root-cause-investigator'], featuredInReadme: true },
  { id: 'imp-sourcing', category: 'implicit', query: 'Compute landed import cargo freight with volumetric weight and customs duties', expectedAnyOf: ['marketplace-sourcing'], featuredInReadme: true },
  { id: 'imp-reverse', category: 'implicit', query: 'Decompile stripped binary and trace native calls dynamically using Frida', expectedAnyOf: ['binary-reverse-kit', 'frida-dynamic-hook'], featuredInReadme: true },
  { id: 'imp-email', category: 'implicit', query: 'Clean Gmail inbox newsletters and batch-delete spam over IMAP safely', expectedAnyOf: ['imap-email-triage'] },
  { id: 'imp-youtube', category: 'implicit', query: 'Extract timestamped chapters and transcript subtitles from a YouTube video', expectedAnyOf: ['youtube-transcript'] },
  { id: 'imp-animation', category: 'implicit', query: 'Analyze card motion screen recording, extract easing curves, and recreate in GSAP', expectedAnyOf: ['motion-analyzer'] },
  { id: 'imp-voiceover', category: 'implicit', query: 'Generate timed narrator voiceover audio track with LUFS loudness pacing checks', expectedAnyOf: ['voiceover-tts'] },
  { id: 'imp-protein-msa', category: 'implicit', query: 'Run Clustal multiple sequence alignment on 20 protein FASTA families for conserved motifs', expectedAnyOf: ['protein-msa-align'] },
  { id: 'imp-cost', category: 'implicit', query: 'Audit AI coding agent token usage, cache hit rates, and session spend', expectedAnyOf: ['token-spend-analyzer'] },
  { id: 'imp-history', category: 'implicit', query: 'Stitch and export full IDE conversation history from local SQLite after compaction', expectedAnyOf: ['session-history-export'] },
  { id: 'imp-prices', category: 'implicit', query: 'Compare retail SKU prices, stock status, and official seller listings across marketplaces', expectedAnyOf: ['price-matrix-scraper'] },

  { id: 'dis-prompt-shield', category: 'disambiguation', query: 'Audit MCP server config and AI agent skills for prompt injection vulnerabilities', expectedAnyOf: ['agent-prompt-shield'] },
  { id: 'dis-edge-vs-cron', category: 'disambiguation', query: 'Route visitors by geolocation cookie and rewrite HTML headers in Deno edge middleware', expectedAnyOf: ['edge-middleware'] },
  { id: 'dis-blob-vs-postgres', category: 'disambiguation', query: 'Store uploaded user avatar images as unstructured object blobs via presigned URLs', expectedAnyOf: ['object-blob-store'] },
  { id: 'dis-foldseek-vs-pymol', category: 'disambiguation', query: 'Search a local .pdb coordinate file against AlphaFoldDB for structurally similar proteins', expectedAnyOf: ['foldseek-3d-search'], projectFiles: ['target.pdb'] },
  { id: 'dis-pymol-render', category: 'disambiguation', query: 'Render protein-ligand binding pocket polar contacts and color by B-factor in PyMOL', expectedAnyOf: ['pymol-molecular-render'] },
  { id: 'dis-local-ocr-vs-yt', category: 'disambiguation', query: 'Run offline Whisper transcription and OCR on scene-deduplicated frames from a local mp4', expectedAnyOf: ['local-video-ocr'] },
  { id: 'dis-branch-review', category: 'disambiguation', query: 'Review PR branch diff since main against coding standards and original spec', expectedAnyOf: ['branch-code-review'] },
  { id: 'dis-k8s-oom', category: 'disambiguation', query: 'Troubleshoot CrashLoopBackOff and OOMKilled pods in Kubernetes rollout', expectedAnyOf: ['k8s-rollout-debug'] },

  { id: 'neg-promise-all', category: 'negative', query: 'Explain the difference between Promise.all and Promise.allSettled in JavaScript', expectedAnyOf: [], featuredInReadme: true },
  { id: 'neg-rust-mutex', category: 'negative', query: 'What is the difference between Mutex and RwLock in Rust?', expectedAnyOf: [] },
  { id: 'neg-sql-join', category: 'negative', query: 'Write an SQL LEFT JOIN query to find users with zero orders', expectedAnyOf: [] },
  { id: 'neg-git-rebase', category: 'negative', query: 'How do I squash the last 3 commits with git rebase -i?', expectedAnyOf: [] },
  { id: 'neg-css-grid', category: 'negative', query: 'How do I center a div vertically and horizontally with CSS Flexbox?', expectedAnyOf: [] },
  { id: 'neg-python-dict', category: 'negative', query: 'Sort a Python list of dicts by timestamp descending', expectedAnyOf: [] },
  { id: 'neg-http-status', category: 'negative', query: 'What is the difference between HTTP 401 and 403?', expectedAnyOf: [] },
  { id: 'neg-regex-date', category: 'negative', query: 'Write a simple regex to match ISO-8601 dates like 2026-12-17', expectedAnyOf: [] },
  { id: 'neg-docker-port', category: 'negative', query: 'How do I expose container port 8080 to host in docker run?', expectedAnyOf: [] },
  { id: 'neg-ts-generic', category: 'negative', query: 'Explain TypeScript Pick<T, K> and Omit<T, K> utility types', expectedAnyOf: [] },
];

fs.writeFileSync(path.join(baseDir, 'cases.json'), JSON.stringify(cases, null, 2), 'utf8');
console.log(`Generated demo fixture: ${skills.length} skills, ${rules.length} rules, ${agents.length} agents, 4 mcp, ${cases.length} cases`);

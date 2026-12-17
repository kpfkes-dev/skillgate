import fs from 'node:fs';
import { getOrBuildRouter } from './mcp.js';

interface HookInput {
  prompt?: string;
  user_prompt?: string;
  cwd?: string;
}

/**
 * Runs as a Claude Code / OpenCode `UserPromptSubmit` hook.
 * Reads JSON payload from stdin, routes the prompt in <50ms, and emits
 * `hookSpecificOutput.additionalContext` only when a capability matches cleanly.
 */
export async function runPromptHook(): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    process.stdout.write('{}\n');
    return;
  }

  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    process.stdout.write('{}\n');
    return;
  }

  const query = (input.prompt ?? input.user_prompt ?? '').trim();
  if (!query) {
    process.stdout.write('{}\n');
    return;
  }

  const projectFiles = listTopWorkspaceFiles(input.cwd);
  const router = getOrBuildRouter();
  const res = router.route(query, {
    cwd: input.cwd,
    projectFiles,
    maxResults: 2,
    maxTokens: 2000,
  });

  if (res.matches.length === 0) {
    process.stdout.write('{}\n');
    return;
  }

  const contextText = res.matches
    .map((m) => `[SkillGate: ${m.entry.name} (${m.entry.kind}) | ${m.entry.path}]\n${m.deliveredBody ?? m.entry.body}`)
    .join('\n\n---\n\n');

  const output = {
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: contextText,
    },
  };
  process.stdout.write(JSON.stringify(output) + '\n');
}

function listTopWorkspaceFiles(cwd?: string): string[] {
  if (!cwd || !fs.existsSync(cwd)) return [];
  try {
    return fs.readdirSync(cwd).slice(0, 40);
  } catch {
    return [];
  }
}

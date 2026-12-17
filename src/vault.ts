import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getDefaultIndexPath, saveIndex, scanCapabilities } from './scanner.js';
import type { CapabilityEntry } from './types.js';

export interface VaultedItem {
  name: string;
  source: string;
  originalPath: string;
  vaultPath: string;
  tokensPromptHeader: number;
  vaultedAt: string;
}

export interface VaultManifest {
  version: number;
  updatedAt: string;
  items: VaultedItem[];
}

export interface VaultOptions {
  homeDir?: string;
  vaultRoot?: string;
  keepNames?: string[];
  dryRun?: boolean;
  includePlugins?: boolean;
}

export interface VaultActionResult {
  dryRun: boolean;
  moved: VaultedItem[];
  skipped: Array<{ name: string; reason: string }>;
  tokensFreed: number;
  manifestPath: string;
}

export interface RestoreResult {
  dryRun: boolean;
  restored: VaultedItem[];
  skipped: Array<{ name: string; reason: string }>;
  manifestPath: string;
}

export function getDefaultVaultRoot(homeDir = os.homedir()): string {
  return path.join(homeDir, '.skillgate', 'vault');
}

export function getDefaultManifestPath(homeDir = os.homedir()): string {
  return path.join(homeDir, '.skillgate', 'vault-manifest.json');
}

export function loadVaultManifest(manifestPath = getDefaultManifestPath()): VaultManifest {
  if (!fs.existsSync(manifestPath)) {
    return { version: 1, updatedAt: new Date().toISOString(), items: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as VaultManifest;
  } catch {
    return { version: 1, updatedAt: new Date().toISOString(), items: [] };
  }
}

export function saveVaultManifest(manifest: VaultManifest, manifestPath = getDefaultManifestPath()): void {
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
}

/**
 * Safely moves standalone IDE skills out of auto-loaded `skills/` directories into `~/.skillgate/vault/`
 * so IDE startup token bloat drops near zero while SkillGate continues indexing and routing them on demand.
 */
export function vaultSkills(options: VaultOptions = {}): VaultActionResult {
  const home = options.homeDir ?? os.homedir();
  const vaultRoot = options.vaultRoot ?? getDefaultVaultRoot(home);
  const manifestPath = getDefaultManifestPath(home);
  const manifest = loadVaultManifest(manifestPath);
  const keepSet = new Set((options.keepNames ?? []).map((s) => s.toLowerCase()));
  keepSet.add('skillgate');
  keepSet.add('skillgate-mcp');

  // Scan current skills (with extraRoots including vaultRoot so index stays complete)
  const index = scanCapabilities({ homeDir: home, extraRoots: [vaultRoot] });
  const moved: VaultedItem[] = [];
  const skipped: Array<{ name: string; reason: string }> = [];
  let tokensFreed = 0;

  const skillEntries = index.entries.filter((e) => e.kind === 'skill');
  for (const entry of skillEntries) {
    if (isInsidePath(entry.path, vaultRoot)) {
      continue;
    }

    if (keepSet.has(entry.name.toLowerCase())) {
      skipped.push({ name: entry.name, reason: 'pinned/kept' });
      continue;
    }

    const skillDir = path.dirname(entry.path);
    const parentName = path.basename(path.dirname(skillDir)).toLowerCase();
    const insidePluginBundle = /[\\/]plugins[\\/]/i.test(skillDir);
    // Only move standalone skill folders directly under .../skills/<skill-name>/SKILL.md
    // unless includePlugins is explicitly set, so plugin bundles remain intact.
    if ((parentName !== 'skills' || insidePluginBundle) && !options.includePlugins) {
      skipped.push({ name: entry.name, reason: 'inside-plugin-bundle' });
      continue;
    }

    const targetDir = path.join(vaultRoot, 'skills', entry.source, path.basename(skillDir));
    if (fs.existsSync(targetDir)) {
      skipped.push({ name: entry.name, reason: 'already-in-vault' });
      continue;
    }

    const item: VaultedItem = {
      name: entry.name,
      source: entry.source,
      originalPath: skillDir,
      vaultPath: targetDir,
      tokensPromptHeader: entry.tokensPromptHeader,
      vaultedAt: new Date().toISOString(),
    };

    if (!options.dryRun) {
      moveDirectorySafe(skillDir, targetDir);
      manifest.items.push(item);
    }

    moved.push(item);
    tokensFreed += entry.tokensPromptHeader;
  }

  if (!options.dryRun && moved.length > 0) {
    manifest.updatedAt = new Date().toISOString();
    saveVaultManifest(manifest, manifestPath);
    const refreshed = scanCapabilities({ homeDir: home, extraRoots: [vaultRoot] });
    saveIndex(refreshed, getDefaultIndexPathForHome(home));
  }

  return {
    dryRun: Boolean(options.dryRun),
    moved,
    skipped,
    tokensFreed,
    manifestPath,
  };
}

/**
 * Restores vaulted skills back to their exact original IDE directories.
 */
export function restoreSkills(options: {
  homeDir?: string;
  vaultRoot?: string;
  names?: string[];
  dryRun?: boolean;
} = {}): RestoreResult {
  const home = options.homeDir ?? os.homedir();
  const vaultRoot = options.vaultRoot ?? getDefaultVaultRoot(home);
  const manifestPath = getDefaultManifestPath(home);
  const manifest = loadVaultManifest(manifestPath);
  const filterSet = options.names && options.names.length > 0
    ? new Set(options.names.map((n) => n.toLowerCase()))
    : null;

  const restored: VaultedItem[] = [];
  const skipped: Array<{ name: string; reason: string }> = [];
  const remaining: VaultedItem[] = [];

  for (const item of manifest.items) {
    if (filterSet && !filterSet.has(item.name.toLowerCase())) {
      remaining.push(item);
      continue;
    }

    if (!fs.existsSync(item.vaultPath)) {
      skipped.push({ name: item.name, reason: 'missing-in-vault' });
      continue;
    }

    if (fs.existsSync(item.originalPath)) {
      skipped.push({ name: item.name, reason: 'target-already-exists' });
      remaining.push(item);
      continue;
    }

    if (!options.dryRun) {
      moveDirectorySafe(item.vaultPath, item.originalPath);
    }
    restored.push(item);
  }

  if (!options.dryRun) {
    manifest.items = remaining;
    manifest.updatedAt = new Date().toISOString();
    saveVaultManifest(manifest, manifestPath);
    const refreshed = scanCapabilities({ homeDir: home, extraRoots: [vaultRoot] });
    saveIndex(refreshed, getDefaultIndexPathForHome(home));
  }

  return {
    dryRun: Boolean(options.dryRun),
    restored,
    skipped,
    manifestPath,
  };
}

export function getVaultCapabilityDirs(homeDir = os.homedir()): string[] {
  const vaultRoot = getDefaultVaultRoot(homeDir);
  return fs.existsSync(vaultRoot) ? [vaultRoot] : [];
}

function getDefaultIndexPathForHome(homeDir: string): string {
  return homeDir === os.homedir()
    ? getDefaultIndexPath()
    : path.join(homeDir, '.skillgate', 'index.json');
}

function isInsidePath(target: string, root: string): boolean {
  const rel = path.relative(path.resolve(root), path.resolve(target));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function moveDirectorySafe(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
  } catch (err) {
    // Cross-device fallback (e.g. C: -> D: or EXDEV)
    if ((err as NodeJS.ErrnoException).code === 'EXDEV') {
      fs.cpSync(src, dest, { recursive: true });
      fs.rmSync(src, { recursive: true, force: true });
      return;
    }
    throw err;
  }
}

export function formatVaultSummary(entries: CapabilityEntry[], manifest: VaultManifest): string {
  return `Active indexed: ${entries.length} | Vaulted (hidden from IDE startup): ${manifest.items.length}`;
}

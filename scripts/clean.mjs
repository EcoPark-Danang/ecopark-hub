import { lstat, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

const buildArtifactNames = [
  '.next',
  '.output',
  '.playwright-cli',
  '.tanstack',
  '.turbo',
  '.eslintcache',
  '.prettiercache',
  'build',
  'coverage',
  'dist',
  'out',
  'playwright-report',
  'storybook-static',
  'test-results',
];

const generatedPaths = ['apps/api/src/generated'];

const args = new Set(process.argv.slice(2));
const help = args.has('--help') || args.has('-h');
const dryRun = args.has('--dry-run');
const includeDeps = args.has('--deps') || args.has('--all');
const includeGenerated = args.has('--all');

if (help) {
  console.log(
    [
      'Remove build artifacts and caches from the workspace.',
      '',
      'Usage: pnpm clean [options]',
      '',
      'Options:',
      '  --deps       Also remove every node_modules directory',
      '  --all        Remove dependencies and generated code',
      '  --dry-run    Print what would be removed without deleting it',
      '  -h, --help   Show this help message',
    ].join('\n'),
  );
  process.exit(0);
}

function isInsideRoot(target) {
  const relative = path.relative(rootDir, target);
  return (
    relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
  );
}

async function discoverWorkspaceDirs() {
  const workspaceFile = path.join(rootDir, 'pnpm-workspace.yaml');
  const patterns = [];

  try {
    const content = await readFile(workspaceFile, 'utf8');
    let inPackages = false;

    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      if (/^packages:\s*$/.test(line)) {
        inPackages = true;
        continue;
      }

      if (inPackages) {
        const entry = line.match(/^\s*-\s*(.+?)\s*$/);
        if (entry) {
          patterns.push(entry[1].replace(/^['"]|['"]$/g, ''));
          continue;
        }
        if (/^\S/.test(line)) inPackages = false;
      }
    }
  } catch {
    return [];
  }

  const dirs = new Set();

  for (const pattern of patterns) {
    if (pattern.endsWith('/*')) {
      const base = pattern.slice(0, -2);
      try {
        const entries = await readdir(path.join(rootDir, base), {
          withFileTypes: true,
        });
        for (const entry of entries) {
          if (entry.isDirectory() && entry.name !== 'node_modules') {
            dirs.add(path.join(rootDir, base, entry.name));
          }
        }
      } catch {
        continue;
      }
      continue;
    }

    dirs.add(path.join(rootDir, pattern));
  }

  return [...dirs].filter((dir) => isInsideRoot(dir));
}

async function collectTsBuildInfo(dir, depth = 0) {
  if (depth > 3) return [];

  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const entryPath = path.join(dir, entry.name);
    if (entry.isFile() && entry.name.endsWith('.tsbuildinfo')) {
      files.push(entryPath);
    } else if (entry.isDirectory()) {
      files.push(...(await collectTsBuildInfo(entryPath, depth + 1)));
    }
  }
  return files;
}

async function collectTargets() {
  const workspaceDirs = await discoverWorkspaceDirs();
  const dirs = [rootDir, ...workspaceDirs];
  const targets = new Set();

  for (const dir of dirs) {
    for (const name of buildArtifactNames) {
      targets.add(path.join(dir, name));
    }
    for (const file of await collectTsBuildInfo(dir)) {
      targets.add(file);
    }
    targets.add(path.join(dir, 'node_modules', '.cache'));
    if (includeDeps) {
      targets.add(path.join(dir, 'node_modules'));
    }
  }

  if (includeGenerated) {
    for (const relativePath of generatedPaths) {
      targets.add(path.join(rootDir, relativePath));
    }
  }

  return [...targets].filter(isInsideRoot);
}

async function pathExists(target) {
  try {
    await lstat(target);
    return true;
  } catch {
    return false;
  }
}

function filterNestedTargets(targets) {
  const sorted = [...targets].sort((a, b) => a.length - b.length);
  const roots = [];

  for (const target of sorted) {
    if (roots.some((parent) => target.startsWith(`${parent}${path.sep}`)))
      continue;
    roots.push(target);
  }

  return roots;
}

async function removeTargets() {
  const targets = filterNestedTargets(await collectTargets());
  const existing = [];

  for (const target of targets) {
    if (await pathExists(target)) existing.push(target);
  }

  if (existing.length === 0) {
    console.log('Nothing to clean.');
    return;
  }

  let removed = 0;
  const failures = [];
  const startedAt = Date.now();

  for (const target of existing) {
    const relative = path.relative(rootDir, target);
    if (dryRun) {
      console.log(`would remove ${relative}`);
      removed += 1;
      continue;
    }

    try {
      await rm(target, {
        force: true,
        maxRetries: 3,
        recursive: true,
        retryDelay: 100,
      });
      console.log(`removed ${relative}`);
      removed += 1;
    } catch (error) {
      failures.push({ relative, error });
    }
  }

  const duration = ((Date.now() - startedAt) / 1000).toFixed(2);
  console.log(
    `\n${dryRun ? 'Would remove' : 'Removed'} ${removed} path(s) in ${duration}s.`,
  );

  if (failures.length > 0) {
    for (const { relative, error } of failures) {
      console.error(
        `failed to remove ${relative}: ${error instanceof Error ? error.message : error}`,
      );
    }
    process.exitCode = 1;
  }
}

await removeTargets();

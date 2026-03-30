#!/usr/bin/env node

import { loadConfig } from './lib/config-loader.mjs';
import { extractDiff } from './lib/diff-extractor.mjs';
import { buildContext } from './lib/context-builder.mjs';

const args = process.argv.slice(2);
let baseBranch = null;
let repoDir = process.cwd();

for (const arg of args) {
  if (arg.startsWith('--base=')) {
    baseBranch = arg.slice('--base='.length);
  } else if (arg.startsWith('--dir=')) {
    repoDir = arg.slice('--dir='.length);
  }
}

const config = loadConfig(repoDir);
if (!baseBranch) baseBranch = config.base_branch;

const diffResult = extractDiff(repoDir, baseBranch);

if (diffResult.files.length === 0) {
  console.log(JSON.stringify({
    metadata: { branch: diffResult.branch, baseBranch, commitCount: 0, filesChanged: 0 },
    summary: { high: 0, medium: 0, low: 0 },
    changes: [],
    message: 'No changes detected between current branch and ' + baseBranch,
  }, null, 2));
  process.exit(0);
}

const ignorePatterns = config.ignore || [];
diffResult.files = diffResult.files.filter(file => {
  const fileName = file.path.split('/').pop();
  for (const pattern of ignorePatterns) {
    // Extension match: *.lock, *.snap
    if (pattern.startsWith('*.') && file.path.endsWith(pattern.slice(1))) return false;
    // Prefix wildcard: test_* matches test_conn.js
    if (pattern.endsWith('*') && !pattern.startsWith('*')) {
      const prefix = pattern.slice(0, -1);
      if (fileName.startsWith(prefix) || file.path.includes('/' + prefix)) return false;
    }
    // Exact filename match: .DS_Store, package-lock.json
    if (!pattern.includes('*') && !pattern.includes('/') && fileName === pattern) return false;
    // Directory/substring match: tmp/, node_modules/
    if (!pattern.includes('*') && pattern.includes('/') && file.path.includes(pattern.replace(/\/$/, ''))) return false;
  }
  return true;
});

const context = buildContext(diffResult, config);
console.log(JSON.stringify(context, null, 2));

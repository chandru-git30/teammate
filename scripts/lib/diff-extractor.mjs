import { execSync } from 'node:child_process';

function git(cmd, cwd) {
  try {
    return execSync(`git ${cmd}`, { cwd, encoding: 'utf-8', timeout: 30000 }).trim();
  } catch (e) {
    return '';
  }
}

export function extractDiff(repoDir, baseBranch) {
  const branch = git('rev-parse --abbrev-ref HEAD', repoDir) || 'unknown';
  const mergeBase = git(`merge-base ${baseBranch} HEAD`, repoDir);
  const diffRef = mergeBase || baseBranch;

  const numstat = git(`diff --numstat ${diffRef}...HEAD`, repoDir);
  const nameStatus = git(`diff --name-status ${diffRef}...HEAD`, repoDir);
  const logOutput = git(`log ${diffRef}..HEAD --oneline`, repoDir);
  const commitCount = logOutput ? logOutput.split('\n').filter(l => l.trim()).length : 0;

  const statusMap = new Map();
  for (const line of nameStatus.split('\n').filter(l => l.trim())) {
    const parts = line.split('\t');
    const statusChar = parts[0].charAt(0);
    const filePath = statusChar === 'R' ? parts[2] : parts[1];
    const status = statusChar === 'A' ? 'added'
      : statusChar === 'D' ? 'deleted'
      : statusChar === 'R' ? 'renamed'
      : 'modified';
    statusMap.set(filePath, status);
  }

  const files = [];
  const directoriesSet = new Set();

  for (const line of numstat.split('\n').filter(l => l.trim())) {
    const [added, deleted, filePath] = line.split('\t');
    if (!filePath) continue;

    const linesAdded = added === '-' ? 0 : parseInt(added, 10);
    const linesDeleted = deleted === '-' ? 0 : parseInt(deleted, 10);
    const status = statusMap.get(filePath) || 'modified';

    const churnOutput = git(`log --since="6 months ago" --oneline -- "${filePath}"`, repoDir);
    const churnCount = churnOutput ? churnOutput.split('\n').filter(l => l.trim()).length : 0;

    const authorOutput = git(`log --since="6 months ago" --format="%ae" -- "${filePath}"`, repoDir);
    const authorCount = authorOutput
      ? new Set(authorOutput.split('\n').filter(l => l.trim())).size
      : 0;

    const dir = filePath.includes('/') ? filePath.substring(0, filePath.lastIndexOf('/')) : '.';
    directoriesSet.add(dir);

    files.push({
      path: filePath,
      status,
      linesAdded,
      linesDeleted,
      churnCount,
      authorCount,
    });
  }

  return {
    branch,
    baseBranch,
    commitCount,
    files,
    directoriesChanged: [...directoriesSet],
  };
}

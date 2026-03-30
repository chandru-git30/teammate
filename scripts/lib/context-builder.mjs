import { categorizeFile, getFileWeight } from './file-categorizer.mjs';
import {
  calculateScore,
  getImpactLevel,
  getChangeSizeMultiplier,
  getChangeTypeMultiplier,
  getBlastRadiusMultiplier,
  getEntropyBonus,
  getChurnFactor,
  getMultiAuthorFactor,
} from './score-calculator.mjs';

function countDependents(filePath, allFiles) {
  const baseName = filePath.replace(/\.[^/.]+$/, '').split('/').pop();
  let count = 0;
  for (const other of allFiles) {
    if (other.path === filePath) continue;
    const otherDir = other.path.substring(0, other.path.lastIndexOf('/'));
    const fileDir = filePath.substring(0, filePath.lastIndexOf('/'));
    if (otherDir !== fileDir && other.status !== 'deleted') {
      count++;
    }
  }
  return Math.min(count, Math.floor(allFiles.length / 2));
}

/**
 * Detect if this is a focused feature branch (most files under one top-level dir).
 * If >70% of files share the same top-level directory, entropy is suppressed.
 */
function isFocusedFeature(files) {
  if (files.length === 0) return false;

  const topDirCounts = {};
  for (const file of files) {
    const topDir = file.path.includes('/') ? file.path.split('/')[0] : '.';
    topDirCounts[topDir] = (topDirCounts[topDir] || 0) + 1;
  }

  const maxCount = Math.max(...Object.values(topDirCounts));
  return maxCount / files.length >= 0.7;
}

export function buildContext(diffResult, config) {
  const { branch, baseBranch, commitCount, files, directoriesChanged } = diffResult;
  const dirCount = directoriesChanged.length;
  const focusedFeature = isFocusedFeature(files);

  const changes = files.map(file => {
    const { category } = categorizeFile(file.path, config);
    const fileWeight = getFileWeight(file.path, config);
    const linesChanged = file.linesAdded + file.linesDeleted;
    const dependentCount = countDependents(file.path, files);

    const score = calculateScore({
      fileWeight,
      linesChanged,
      changeType: file.status,
      dependentCount,
      directoriesChanged: dirCount,
      churnCount: file.churnCount,
      authorCount: file.authorCount,
      focusedFeature,
    });

    const impact = getImpactLevel(score, config.thresholds);

    return {
      path: file.path,
      category,
      status: file.status,
      linesAdded: file.linesAdded,
      linesDeleted: file.linesDeleted,
      score,
      impact,
      breakdown: {
        fileWeight,
        changeSize: getChangeSizeMultiplier(linesChanged),
        changeType: getChangeTypeMultiplier(file.status),
        blastRadius: getBlastRadiusMultiplier(dependentCount),
        entropy: focusedFeature ? 1.0 : getEntropyBonus(dirCount),
        churn: getChurnFactor(file.churnCount),
        multiAuthor: getMultiAuthorFactor(file.authorCount),
      },
    };
  });

  changes.sort((a, b) => b.score - a.score);

  const summary = {
    high: changes.filter(c => c.impact === 'HIGH').length,
    medium: changes.filter(c => c.impact === 'MEDIUM').length,
    low: changes.filter(c => c.impact === 'LOW').length,
  };

  return {
    metadata: {
      branch,
      baseBranch,
      commitCount,
      filesChanged: files.length,
      directoriesChanged: dirCount,
      analysisTimestamp: new Date().toISOString(),
    },
    summary,
    changes,
  };
}

export function getChangeSizeMultiplier(linesChanged) {
  if (linesChanged <= 10) return 0.5;
  if (linesChanged <= 50) return 1.0;
  if (linesChanged <= 200) return 1.5;
  return 2.0;
}

export function getChangeTypeMultiplier(status) {
  switch (status) {
    case 'deleted': return 1.5;
    case 'added': return 1.3;
    case 'renamed': return 0.5;
    default: return 1.0;
  }
}

export function getBlastRadiusMultiplier(dependentCount) {
  if (dependentCount === 0) return 1.0;
  if (dependentCount <= 2) return 1.2;
  if (dependentCount <= 5) return 1.3;
  return 1.6;
}

export function getEntropyBonus(directoriesChanged) {
  if (directoriesChanged <= 1) return 1.0;
  if (directoriesChanged <= 3) return 1.1;
  if (directoriesChanged <= 5) return 1.3;
  return 1.5;
}

export function getChurnFactor(churnCount) {
  if (churnCount <= 5) return 1.0;
  if (churnCount <= 15) return 1.2;
  if (churnCount <= 30) return 1.4;
  return 1.5;
}

export function getMultiAuthorFactor(authorCount) {
  if (authorCount <= 1) return 1.0;
  if (authorCount <= 3) return 1.1;
  if (authorCount <= 5) return 1.2;
  return 1.3;
}

/**
 * Calculate the impact score for a single file.
 *
 * Options:
 *   focusedFeature: if true, entropy bonus is suppressed (1.0) because
 *     the branch is a coherent feature, not scattered changes.
 *   weightCeiling: if true, final score is capped at fileWeight * 1.5
 *     so low-weight files (docs, styles) can't inflate to HIGH.
 */
export function calculateScore({
  fileWeight,
  linesChanged,
  changeType,
  dependentCount,
  directoriesChanged,
  churnCount,
  authorCount,
  focusedFeature = false,
  weightCeiling = true,
}) {
  const base = fileWeight
    * getChangeSizeMultiplier(linesChanged)
    * getChangeTypeMultiplier(changeType);

  const entropy = focusedFeature ? 1.0 : getEntropyBonus(directoriesChanged);

  const context = getBlastRadiusMultiplier(dependentCount)
    * entropy
    * getChurnFactor(churnCount)
    * getMultiAuthorFactor(authorCount);

  const raw = base * context;

  // Weight ceiling: a file can't score more than 1.5x its base weight
  // This prevents docs (weight 2) from scoring 10 due to multipliers
  const ceiling = weightCeiling ? fileWeight * 1.5 : 10.0;

  return Math.round(Math.min(raw, 10.0, ceiling) * 10) / 10;
}

export function getImpactLevel(score, thresholds) {
  if (score >= thresholds.high) return 'HIGH';
  if (score >= thresholds.medium) return 'MEDIUM';
  return 'LOW';
}

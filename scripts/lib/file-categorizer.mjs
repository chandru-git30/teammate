function globToRegex(pattern) {
  let result = '';
  for (const ch of pattern) {
    if (ch === '*') result += '.*';
    else if ('.+^${}()|[]\\'.includes(ch)) result += '\\' + ch;
    else result += ch;
  }
  return new RegExp(result);
}

function matchGlob(pattern, filePath) {
  // No wildcards: substring match
  if (!pattern.includes('*')) {
    return filePath.includes(pattern);
  }
  // Directory glob like 'auth/*': match any file under that dir
  if (pattern.endsWith('/*')) {
    const dir = pattern.slice(0, -2);
    return filePath.includes(dir + '/');
  }
  // Wildcard pattern: match against filename or full path
  const regex = globToRegex(pattern);
  const fileName = filePath.split('/').pop();
  return regex.test(fileName) || regex.test(filePath);
}

export function categorizeFile(filePath, config) {
  for (const [category, patterns] of Object.entries(config.categories)) {
    for (const pattern of patterns) {
      if (matchGlob(pattern, filePath)) {
        return { category };
      }
    }
  }
  return { category: 'other' };
}

export function getFileWeight(filePath, config) {
  let maxWeight = 0;
  let matched = false;
  for (const [pattern, weight] of Object.entries(config.weights)) {
    if (matchGlob(pattern, filePath)) {
      if (weight > maxWeight) {
        maxWeight = weight;
        matched = true;
      }
    }
  }
  return matched ? maxWeight : 3;
}

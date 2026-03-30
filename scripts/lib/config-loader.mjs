import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULT_CONFIG = {
  base_branch: 'main',
  weights: {
    'migrations/': 10,
    '*.sql': 10,
    'schema.*': 10,
    'auth/': 9,
    'permissions/': 9,
    'crypto/': 9,
    'routes/': 8,
    'controllers/': 8,
    'graphql/': 8,
    'services/': 7,
    'domain/': 7,
    'lib/': 7,
    '.env': 6,
    'docker': 6,
    'ci/': 6,
    'utils/': 5,
    'helpers/': 5,
    'common/': 5,
    'components/': 4,
    'views/': 4,
    'pages/': 4,
    '*.test.*': 3,
    '*.spec.*': 3,
    '__tests__/': 3,
    'docs/': 2,
    '*.md': 2,
    'CHANGELOG': 2,
    '*.css': 1,
    '*.scss': 1,
    'assets/': 1,
    '*.snap': 1,
  },
  ignore: ['*.lock', '.github/', '*.snap', 'node_modules/', 'tmp/', 'temp/', 'test_*', '.DS_Store', 'package-lock.json'],
  categories: {
    security: ['auth/*', 'permissions/*', 'crypto/*'],
    data: ['migrations/*', 'models/*', 'schema.*'],
    api: ['routes/*', 'controllers/*', 'graphql/*'],
    logic: ['services/*', 'domain/*', 'lib/*'],
    config: ['.env*', 'docker*', 'ci/*'],
    utils: ['utils/*', 'helpers/*', 'common/*'],
    ui: ['components/*', 'views/*', 'pages/*'],
    test: ['*.test.*', '*.spec.*', '__tests__/*'],
    docs: ['docs/*', '*.md'],
    style: ['*.css', '*.scss', 'assets/*'],
  },
  thresholds: {
    high: 7.0,
    medium: 4.0,
  },
};

function parseSimpleYaml(text) {
  const result = {};
  const lines = text.split('\n');
  let currentKey = null;
  let currentObj = null;
  let currentList = null;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\r$/, '');
    if (line.trim() === '' || line.trim().startsWith('#')) continue;

    if (line.match(/^\s+-\s+/)) {
      const value = line.replace(/^\s+-\s+/, '').replace(/^["']|["']$/g, '');
      if (currentList !== null) {
        currentList.push(value);
      }
      continue;
    }

    const nestedMatch = line.match(/^\s+(["']?)([^"':]+)\1:\s*(.+)/);
    if (nestedMatch && currentObj !== null) {
      const key = nestedMatch[2].trim();
      let value = nestedMatch[3].trim().replace(/^["']|["']$/g, '');
      const num = Number(value);
      if (!isNaN(num) && value !== '') value = num;
      currentObj[key] = value;
      continue;
    }

    const topMatch = line.match(/^([a-z_]+):\s*(.*)/);
    if (topMatch) {
      const key = topMatch[1];
      const value = topMatch[2].trim();

      if (currentKey && currentObj && Object.keys(currentObj).length > 0) result[currentKey] = currentObj;
      if (currentKey && currentList && currentList.length > 0) result[currentKey] = currentList;

      currentObj = null;
      currentList = null;
      currentKey = key;

      if (value === '' || value === '|') {
        currentObj = {};
        currentList = [];
      } else {
        let parsed = value.replace(/^["']|["']$/g, '');
        const num = Number(parsed);
        if (!isNaN(num) && parsed !== '') parsed = num;
        result[key] = parsed;
        currentKey = null;
      }
      continue;
    }
  }

  if (currentKey && currentObj && Object.keys(currentObj).length > 0) {
    result[currentKey] = currentObj;
  } else if (currentKey && currentList && currentList.length > 0) {
    result[currentKey] = currentList;
  }

  return result;
}

export function loadConfig(dir) {
  const configPath = join(dir, '.teammate.yml');

  if (!existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }

  const raw = readFileSync(configPath, 'utf-8');
  const userConfig = parseSimpleYaml(raw);

  const merged = { ...DEFAULT_CONFIG };

  if (userConfig.base_branch) merged.base_branch = userConfig.base_branch;
  if (userConfig.ignore) merged.ignore = userConfig.ignore;
  if (userConfig.thresholds) merged.thresholds = { ...DEFAULT_CONFIG.thresholds, ...userConfig.thresholds };
  if (userConfig.categories) merged.categories = { ...DEFAULT_CONFIG.categories, ...userConfig.categories };
  if (userConfig.weights) merged.weights = { ...DEFAULT_CONFIG.weights, ...userConfig.weights };

  return merged;
}

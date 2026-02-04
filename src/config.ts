/**
 * Configuration handling for Release Notes CLI
 */

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ReleaseNotesConfig, CLIOptions, CommitType } from './types.js';

/** Default configuration values */
export const DEFAULT_CONFIG: ReleaseNotesConfig = {
  header: '# Release Notes',
  groupBy: 'type',
  includeEmoji: true,
  linkCommits: true,
  linkPRs: true,
  excludeTypes: [],
  template: null,
  repoUrl: null,
};

/** Default CLI options */
export const DEFAULT_CLI_OPTIONS: CLIOptions = {
  from: null,
  to: 'HEAD',
  output: 'RELEASE_NOTES.md',
  format: 'markdown',
  config: null,
  dryRun: false,
  verbose: false,
};

/**
 * Load configuration from a JSON file
 * @param configPath - Path to the config file
 * @returns Parsed configuration object
 */
export async function loadConfigFile(configPath: string): Promise<Partial<ReleaseNotesConfig>> {
  const absolutePath = resolve(configPath);
  
  if (!existsSync(absolutePath)) {
    throw new Error(`Configuration file not found: ${absolutePath}`);
  }

  const content = await readFile(absolutePath, 'utf-8');
  
  try {
    return JSON.parse(content) as Partial<ReleaseNotesConfig>;
  } catch {
    throw new Error(`Invalid JSON in configuration file: ${absolutePath}`);
  }
}

/**
 * Try to load config from package.json "release-notes" field
 * @param cwd - Current working directory
 * @returns Configuration from package.json or empty object
 */
export async function loadPackageJsonConfig(cwd: string = process.cwd()): Promise<Partial<ReleaseNotesConfig>> {
  const packageJsonPath = resolve(cwd, 'package.json');
  
  if (!existsSync(packageJsonPath)) {
    return {};
  }

  try {
    const content = await readFile(packageJsonPath, 'utf-8');
    const packageJson = JSON.parse(content) as { 'release-notes'?: Partial<ReleaseNotesConfig> };
    return packageJson['release-notes'] ?? {};
  } catch {
    return {};
  }
}

/**
 * Auto-detect repository URL from git remote or package.json
 * @param cwd - Current working directory
 * @returns GitHub repository URL or null
 */
export async function detectRepoUrl(cwd: string = process.cwd()): Promise<string | null> {
  // Try package.json first
  const packageJsonPath = resolve(cwd, 'package.json');
  
  if (existsSync(packageJsonPath)) {
    try {
      const content = await readFile(packageJsonPath, 'utf-8');
      const packageJson = JSON.parse(content) as { repository?: { url?: string } | string };
      
      if (typeof packageJson.repository === 'string') {
        return normalizeRepoUrl(packageJson.repository);
      }
      if (packageJson.repository?.url) {
        return normalizeRepoUrl(packageJson.repository.url);
      }
    } catch {
      // Ignore and continue
    }
  }

  return null;
}

/**
 * Normalize various repository URL formats to HTTPS URL
 * @param url - Repository URL in various formats
 * @returns Normalized HTTPS URL
 */
function normalizeRepoUrl(url: string): string {
  // Handle git+https:// prefix
  if (url.startsWith('git+')) {
    url = url.slice(4);
  }
  
  // Handle SSH format: git@github.com:user/repo.git
  const sshMatch = url.match(/^git@github\.com:(.+?)(?:\.git)?$/);
  if (sshMatch?.[1]) {
    return `https://github.com/${sshMatch[1]}`;
  }
  
  // Remove .git suffix
  if (url.endsWith('.git')) {
    url = url.slice(0, -4);
  }
  
  return url;
}

/**
 * Validate configuration object
 * @param config - Configuration to validate
 * @returns Validated configuration
 * @throws Error if configuration is invalid
 */
export function validateConfig(config: Partial<ReleaseNotesConfig>): Partial<ReleaseNotesConfig> {
  const validTypes: CommitType[] = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore'];
  
  if (config.groupBy && !['type', 'scope'].includes(config.groupBy)) {
    throw new Error(`Invalid groupBy value: ${config.groupBy}. Must be 'type' or 'scope'.`);
  }

  if (config.excludeTypes) {
    for (const type of config.excludeTypes) {
      if (!validTypes.includes(type)) {
        throw new Error(`Invalid commit type in excludeTypes: ${type}`);
      }
    }
  }

  return config;
}

/**
 * Merge configuration sources with proper precedence
 * CLI options > config file > package.json > defaults
 * 
 * @param cliOptions - Options from command line
 * @returns Merged configuration
 */
export async function resolveConfig(cliOptions: Partial<CLIOptions> = {}): Promise<{
  config: ReleaseNotesConfig;
  options: CLIOptions;
}> {
  // Start with defaults
  let config: ReleaseNotesConfig = { ...DEFAULT_CONFIG };
  const options: CLIOptions = { ...DEFAULT_CLI_OPTIONS, ...cliOptions };

  // Load from package.json
  const packageConfig = await loadPackageJsonConfig();
  config = { ...config, ...validateConfig(packageConfig) };

  // Load from config file if specified
  if (options.config) {
    const fileConfig = await loadConfigFile(options.config);
    config = { ...config, ...validateConfig(fileConfig) };
  } else {
    // Try default config file locations
    const defaultPaths = ['.release-notes.json', '.release-notesrc.json'];
    for (const path of defaultPaths) {
      if (existsSync(resolve(path))) {
        const fileConfig = await loadConfigFile(path);
        config = { ...config, ...validateConfig(fileConfig) };
        break;
      }
    }
  }

  // Auto-detect repo URL if not set
  if (!config.repoUrl) {
    config.repoUrl = await detectRepoUrl();
  }

  return { config, options };
}

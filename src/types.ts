/**
 * Type definitions for the Release Notes CLI
 */

/** Supported conventional commit types */
export type CommitType =
  | 'feat'
  | 'fix'
  | 'docs'
  | 'style'
  | 'refactor'
  | 'perf'
  | 'test'
  | 'build'
  | 'ci'
  | 'chore';

/** Emoji mapping for commit types */
export const COMMIT_TYPE_EMOJI: Record<CommitType, string> = {
  feat: '✨',
  fix: '🐛',
  docs: '📚',
  style: '💄',
  refactor: '♻️',
  perf: '⚡',
  test: '✅',
  build: '📦',
  ci: '🔧',
  chore: '🔨',
} as const;

/** Human-readable labels for commit types */
export const COMMIT_TYPE_LABELS: Record<CommitType, string> = {
  feat: 'Features',
  fix: 'Bug Fixes',
  docs: 'Documentation',
  style: 'Styling',
  refactor: 'Refactoring',
  perf: 'Performance',
  test: 'Tests',
  build: 'Build',
  ci: 'CI/CD',
  chore: 'Chores',
} as const;

/** A parsed conventional commit */
export interface ParsedCommit {
  /** Full commit hash */
  hash: string;
  /** Short commit hash (7 chars) */
  shortHash: string;
  /** Commit type (feat, fix, etc.) */
  type: CommitType;
  /** Optional scope in parentheses */
  scope: string | null;
  /** Commit subject/description */
  subject: string;
  /** Full original message */
  message: string;
  /** Commit date (ISO string) */
  date: string;
  /** Author name */
  author: string;
  /** Whether this is a breaking change */
  breaking: boolean;
}

/** Raw git log entry before parsing */
export interface RawCommit {
  hash: string;
  message: string;
  date: string;
  author: string;
}

/** Configuration options for the CLI */
export interface ReleaseNotesConfig {
  /** Header text for the release notes */
  header: string;
  /** Group commits by 'type' or 'scope' */
  groupBy: 'type' | 'scope';
  /** Include emoji prefixes */
  includeEmoji: boolean;
  /** Link commit hashes to GitHub */
  linkCommits: boolean;
  /** Link PR references to GitHub */
  linkPRs: boolean;
  /** Commit types to exclude from output */
  excludeTypes: CommitType[];
  /** Custom Handlebars template path */
  template: string | null;
  /** GitHub repository URL for links */
  repoUrl: string | null;
}

/** CLI options from command line arguments */
export interface CLIOptions {
  /** Starting git ref (tag or commit) */
  from: string | null;
  /** Ending git ref (tag or commit) */
  to: string;
  /** Output file path */
  output: string;
  /** Output format */
  format: 'markdown' | 'json';
  /** Path to config file */
  config: string | null;
  /** Dry run - print to stdout instead of file */
  dryRun: boolean;
  /** Verbose logging */
  verbose: boolean;
}

/** Grouped commits for output generation */
export interface GroupedCommits {
  type: CommitType;
  label: string;
  emoji: string;
  commits: ParsedCommit[];
}

/** Result of generating release notes */
export interface GeneratorResult {
  /** Generated markdown/json content */
  content: string;
  /** Statistics about the release */
  stats: {
    totalCommits: number;
    byType: Record<CommitType, number>;
    breakingChanges: number;
    contributors: string[];
  };
}

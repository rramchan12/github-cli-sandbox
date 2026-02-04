/**
 * Release notes markdown generator
 */

import type {
  ParsedCommit,
  ReleaseNotesConfig,
  GroupedCommits,
  GeneratorResult,
  CommitType,
} from './types.js';
import { COMMIT_TYPE_EMOJI, COMMIT_TYPE_LABELS } from './types.js';

/** Order of commit types in output */
const TYPE_ORDER: CommitType[] = [
  'feat',
  'fix',
  'perf',
  'refactor',
  'docs',
  'test',
  'build',
  'ci',
  'style',
  'chore',
];

/**
 * Group commits by their type
 * @param commits - Array of parsed commits
 * @param excludeTypes - Types to exclude from grouping
 * @returns Array of grouped commits
 */
export function groupCommitsByType(
  commits: ParsedCommit[],
  excludeTypes: CommitType[] = []
): GroupedCommits[] {
  const groups = new Map<CommitType, ParsedCommit[]>();

  for (const commit of commits) {
    if (excludeTypes.includes(commit.type)) {
      continue;
    }

    const existing = groups.get(commit.type) ?? [];
    existing.push(commit);
    groups.set(commit.type, existing);
  }

  // Sort groups by predefined order and filter empty groups
  return TYPE_ORDER
    .filter((type) => groups.has(type))
    .map((type) => ({
      type,
      label: COMMIT_TYPE_LABELS[type],
      emoji: COMMIT_TYPE_EMOJI[type],
      commits: groups.get(type) ?? [],
    }));
}

/**
 * Group commits by their scope
 * @param commits - Array of parsed commits
 * @param excludeTypes - Types to exclude from grouping
 * @returns Array of grouped commits (by scope)
 */
export function groupCommitsByScope(
  commits: ParsedCommit[],
  excludeTypes: CommitType[] = []
): GroupedCommits[] {
  const groups = new Map<string, ParsedCommit[]>();

  for (const commit of commits) {
    if (excludeTypes.includes(commit.type)) {
      continue;
    }

    const scope = commit.scope ?? 'Other';
    const existing = groups.get(scope) ?? [];
    existing.push(commit);
    groups.set(scope, existing);
  }

  // Sort scopes alphabetically, but put "Other" last
  const sortedScopes = [...groups.keys()].sort((a, b) => {
    if (a === 'Other') return 1;
    if (b === 'Other') return -1;
    return a.localeCompare(b);
  });

  return sortedScopes.map((scope) => ({
    type: 'feat' as CommitType, // Default type for scope grouping
    label: scope,
    emoji: '📦',
    commits: groups.get(scope) ?? [],
  }));
}

/**
 * Format a single commit as a markdown list item
 * @param commit - Parsed commit
 * @param config - Generator configuration
 * @returns Formatted markdown string
 */
export function formatCommit(commit: ParsedCommit, config: ReleaseNotesConfig): string {
  const parts: string[] = [];

  // Breaking change indicator
  if (commit.breaking) {
    parts.push('**BREAKING**');
  }

  // Scope
  if (commit.scope) {
    parts.push(`**${commit.scope}:**`);
  }

  // Subject
  parts.push(commit.subject);

  // Commit link
  if (config.linkCommits && config.repoUrl) {
    parts.push(`([${commit.shortHash}](${config.repoUrl}/commit/${commit.hash}))`);
  } else if (config.linkCommits) {
    parts.push(`(${commit.shortHash})`);
  }

  return `- ${parts.join(' ')}`;
}

/**
 * Format a group of commits as a markdown section
 * @param group - Grouped commits
 * @param config - Generator configuration
 * @returns Formatted markdown string
 */
export function formatGroup(group: GroupedCommits, config: ReleaseNotesConfig): string {
  const lines: string[] = [];

  // Section header
  const emoji = config.includeEmoji ? `${group.emoji} ` : '';
  lines.push(`### ${emoji}${group.label}`);
  lines.push('');

  // Commits
  for (const commit of group.commits) {
    lines.push(formatCommit(commit, config));
  }

  return lines.join('\n');
}

/**
 * Calculate statistics about the commits
 * @param commits - Array of parsed commits
 * @returns Statistics object
 */
export function calculateStats(commits: ParsedCommit[]): GeneratorResult['stats'] {
  const byType = {} as Record<CommitType, number>;
  const contributors = new Set<string>();

  for (const commit of commits) {
    byType[commit.type] = (byType[commit.type] ?? 0) + 1;
    contributors.add(commit.author);
  }

  return {
    totalCommits: commits.length,
    byType,
    breakingChanges: commits.filter((c) => c.breaking).length,
    contributors: [...contributors].sort(),
  };
}

/**
 * Generate release notes markdown
 * @param commits - Array of parsed commits
 * @param config - Generator configuration
 * @returns Generated content and statistics
 */
export function generateReleaseNotes(
  commits: ParsedCommit[],
  config: ReleaseNotesConfig
): GeneratorResult {
  const lines: string[] = [];

  // Header
  lines.push(config.header);
  lines.push('');

  // Group commits
  const groups = config.groupBy === 'scope'
    ? groupCommitsByScope(commits, config.excludeTypes)
    : groupCommitsByType(commits, config.excludeTypes);

  // Handle empty case
  if (groups.length === 0) {
    lines.push('No notable changes in this release.');
    lines.push('');
    return {
      content: lines.join('\n'),
      stats: calculateStats(commits),
    };
  }

  // Breaking changes section (if any)
  const breakingCommits = commits.filter((c) => c.breaking);
  if (breakingCommits.length > 0) {
    lines.push('### ⚠️ Breaking Changes');
    lines.push('');
    for (const commit of breakingCommits) {
      lines.push(formatCommit(commit, config));
    }
    lines.push('');
  }

  // Regular groups
  for (const group of groups) {
    // Skip if all commits in this group are already shown in breaking changes
    const nonBreakingCommits = group.commits.filter((c) => !c.breaking);
    if (nonBreakingCommits.length === 0 && breakingCommits.length > 0) {
      continue;
    }

    lines.push(formatGroup(
      { ...group, commits: breakingCommits.length > 0 ? nonBreakingCommits : group.commits },
      config
    ));
    lines.push('');
  }

  return {
    content: lines.join('\n'),
    stats: calculateStats(commits),
  };
}

/**
 * Generate release notes as JSON
 * @param commits - Array of parsed commits
 * @param config - Generator configuration
 * @returns JSON string
 */
export function generateReleaseNotesJson(
  commits: ParsedCommit[],
  config: ReleaseNotesConfig
): GeneratorResult {
  const groups = config.groupBy === 'scope'
    ? groupCommitsByScope(commits, config.excludeTypes)
    : groupCommitsByType(commits, config.excludeTypes);

  const stats = calculateStats(commits);

  const output = {
    generated: new Date().toISOString(),
    stats,
    groups: groups.map((g) => ({
      type: g.type,
      label: g.label,
      commits: g.commits.map((c) => ({
        hash: c.hash,
        shortHash: c.shortHash,
        type: c.type,
        scope: c.scope,
        subject: c.subject,
        date: c.date,
        author: c.author,
        breaking: c.breaking,
      })),
    })),
  };

  return {
    content: JSON.stringify(output, null, 2),
    stats,
  };
}

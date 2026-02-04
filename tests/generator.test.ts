/**
 * Tests for the release notes generator module
 */

import { describe, it, expect } from 'vitest';
import {
  groupCommitsByType,
  groupCommitsByScope,
  formatCommit,
  formatGroup,
  calculateStats,
  generateReleaseNotes,
  generateReleaseNotesJson,
} from '../src/generator.js';
import { parseCommitsFromArray } from '../src/parser.js';
import type { ParsedCommit, ReleaseNotesConfig, RawCommit } from '../src/types.js';
import sampleCommits from './fixtures/sample-commits.json';

const DEFAULT_CONFIG: ReleaseNotesConfig = {
  header: '# Release Notes',
  groupBy: 'type',
  includeEmoji: true,
  linkCommits: true,
  linkPRs: true,
  excludeTypes: [],
  template: null,
  repoUrl: null,
};

function createCommit(overrides: Partial<ParsedCommit> = {}): ParsedCommit {
  return {
    hash: 'abc123def456789',
    shortHash: 'abc123d',
    type: 'feat',
    scope: null,
    subject: 'test commit',
    message: 'feat: test commit',
    date: '2026-01-15T10:00:00Z',
    author: 'Test User',
    breaking: false,
    ...overrides,
  };
}

describe('groupCommitsByType', () => {
  it('should group commits by their type', () => {
    const commits: ParsedCommit[] = [
      createCommit({ type: 'feat', subject: 'feature 1' }),
      createCommit({ type: 'fix', subject: 'fix 1' }),
      createCommit({ type: 'feat', subject: 'feature 2' }),
      createCommit({ type: 'docs', subject: 'docs 1' }),
    ];

    const groups = groupCommitsByType(commits);

    expect(groups).toHaveLength(3);
    expect(groups[0]?.type).toBe('feat');
    expect(groups[0]?.commits).toHaveLength(2);
    expect(groups[1]?.type).toBe('fix');
    expect(groups[1]?.commits).toHaveLength(1);
  });

  it('should exclude specified types', () => {
    const commits: ParsedCommit[] = [
      createCommit({ type: 'feat' }),
      createCommit({ type: 'chore' }),
      createCommit({ type: 'style' }),
    ];

    const groups = groupCommitsByType(commits, ['chore', 'style']);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.type).toBe('feat');
  });

  it('should return groups in predefined order', () => {
    const commits: ParsedCommit[] = [
      createCommit({ type: 'chore' }),
      createCommit({ type: 'docs' }),
      createCommit({ type: 'feat' }),
      createCommit({ type: 'fix' }),
    ];

    const groups = groupCommitsByType(commits);
    const typeOrder = groups.map((g) => g.type);

    expect(typeOrder).toEqual(['feat', 'fix', 'docs', 'chore']);
  });

  it('should include emoji and label for each group', () => {
    const commits: ParsedCommit[] = [createCommit({ type: 'feat' })];

    const groups = groupCommitsByType(commits);

    expect(groups[0]?.emoji).toBe('✨');
    expect(groups[0]?.label).toBe('Features');
  });

  it('should return empty array for no commits', () => {
    const groups = groupCommitsByType([]);

    expect(groups).toEqual([]);
  });
});

describe('groupCommitsByScope', () => {
  it('should group commits by their scope', () => {
    const commits: ParsedCommit[] = [
      createCommit({ scope: 'api', subject: 'api change 1' }),
      createCommit({ scope: 'ui', subject: 'ui change' }),
      createCommit({ scope: 'api', subject: 'api change 2' }),
    ];

    const groups = groupCommitsByScope(commits);

    expect(groups).toHaveLength(2);
    const apiGroup = groups.find((g) => g.label === 'api');
    expect(apiGroup?.commits).toHaveLength(2);
  });

  it('should group commits without scope under "Other"', () => {
    const commits: ParsedCommit[] = [
      createCommit({ scope: 'api' }),
      createCommit({ scope: null }),
    ];

    const groups = groupCommitsByScope(commits);
    const otherGroup = groups.find((g) => g.label === 'Other');

    expect(otherGroup).toBeDefined();
    expect(otherGroup?.commits).toHaveLength(1);
  });

  it('should put "Other" group last', () => {
    const commits: ParsedCommit[] = [
      createCommit({ scope: null }),
      createCommit({ scope: 'api' }),
      createCommit({ scope: 'ui' }),
    ];

    const groups = groupCommitsByScope(commits);
    const lastGroup = groups[groups.length - 1];

    expect(lastGroup?.label).toBe('Other');
  });

  it('should sort scopes alphabetically', () => {
    const commits: ParsedCommit[] = [
      createCommit({ scope: 'zebra' }),
      createCommit({ scope: 'apple' }),
      createCommit({ scope: 'mango' }),
    ];

    const groups = groupCommitsByScope(commits);
    const labels = groups.map((g) => g.label);

    expect(labels).toEqual(['apple', 'mango', 'zebra']);
  });
});

describe('formatCommit', () => {
  it('should format a basic commit', () => {
    const commit = createCommit({ subject: 'add feature' });

    const result = formatCommit(commit, DEFAULT_CONFIG);

    expect(result).toBe('- add feature (abc123d)');
  });

  it('should include scope in bold', () => {
    const commit = createCommit({ scope: 'api', subject: 'add endpoint' });

    const result = formatCommit(commit, DEFAULT_CONFIG);

    expect(result).toBe('- **api:** add endpoint (abc123d)');
  });

  it('should include BREAKING marker for breaking changes', () => {
    const commit = createCommit({ breaking: true, subject: 'change api' });

    const result = formatCommit(commit, DEFAULT_CONFIG);

    expect(result).toContain('**BREAKING**');
  });

  it('should link commit hash when repoUrl is set', () => {
    const commit = createCommit();
    const config = { ...DEFAULT_CONFIG, repoUrl: 'https://github.com/user/repo' };

    const result = formatCommit(commit, config);

    expect(result).toContain('[abc123d](https://github.com/user/repo/commit/abc123def456789)');
  });

  it('should not link commit when linkCommits is false', () => {
    const commit = createCommit();
    const config = { ...DEFAULT_CONFIG, linkCommits: false };

    const result = formatCommit(commit, config);

    expect(result).toBe('- test commit');
  });
});

describe('formatGroup', () => {
  it('should format a group with emoji header', () => {
    const group = {
      type: 'feat' as const,
      label: 'Features',
      emoji: '✨',
      commits: [createCommit({ subject: 'feature 1' })],
    };

    const result = formatGroup(group, DEFAULT_CONFIG);

    expect(result).toContain('### ✨ Features');
    expect(result).toContain('- feature 1');
  });

  it('should format without emoji when disabled', () => {
    const group = {
      type: 'feat' as const,
      label: 'Features',
      emoji: '✨',
      commits: [createCommit()],
    };
    const config = { ...DEFAULT_CONFIG, includeEmoji: false };

    const result = formatGroup(group, config);

    expect(result).toContain('### Features');
    expect(result).not.toContain('✨');
  });

  it('should include all commits in group', () => {
    const group = {
      type: 'feat' as const,
      label: 'Features',
      emoji: '✨',
      commits: [
        createCommit({ subject: 'feature 1' }),
        createCommit({ subject: 'feature 2' }),
        createCommit({ subject: 'feature 3' }),
      ],
    };

    const result = formatGroup(group, DEFAULT_CONFIG);
    const lines = result.split('\n').filter((l) => l.startsWith('-'));

    expect(lines).toHaveLength(3);
  });
});

describe('calculateStats', () => {
  it('should calculate total commits', () => {
    const commits = [createCommit(), createCommit(), createCommit()];

    const stats = calculateStats(commits);

    expect(stats.totalCommits).toBe(3);
  });

  it('should count commits by type', () => {
    const commits = [
      createCommit({ type: 'feat' }),
      createCommit({ type: 'feat' }),
      createCommit({ type: 'fix' }),
    ];

    const stats = calculateStats(commits);

    expect(stats.byType.feat).toBe(2);
    expect(stats.byType.fix).toBe(1);
  });

  it('should count breaking changes', () => {
    const commits = [
      createCommit({ breaking: true }),
      createCommit({ breaking: false }),
      createCommit({ breaking: true }),
    ];

    const stats = calculateStats(commits);

    expect(stats.breakingChanges).toBe(2);
  });

  it('should collect unique contributors', () => {
    const commits = [
      createCommit({ author: 'Alice' }),
      createCommit({ author: 'Bob' }),
      createCommit({ author: 'Alice' }),
    ];

    const stats = calculateStats(commits);

    expect(stats.contributors).toEqual(['Alice', 'Bob']);
  });

  it('should sort contributors alphabetically', () => {
    const commits = [
      createCommit({ author: 'Zoe' }),
      createCommit({ author: 'Alice' }),
      createCommit({ author: 'Mike' }),
    ];

    const stats = calculateStats(commits);

    expect(stats.contributors).toEqual(['Alice', 'Mike', 'Zoe']);
  });
});

describe('generateReleaseNotes', () => {
  it('should generate markdown with header', () => {
    const commits = [createCommit()];

    const result = generateReleaseNotes(commits, DEFAULT_CONFIG);

    expect(result.content).toContain('# Release Notes');
  });

  it('should use custom header from config', () => {
    const commits = [createCommit()];
    const config = { ...DEFAULT_CONFIG, header: '# Changelog v2.0' };

    const result = generateReleaseNotes(commits, config);

    expect(result.content).toContain('# Changelog v2.0');
  });

  it('should include breaking changes section', () => {
    const commits = [
      createCommit({ breaking: true, subject: 'breaking change' }),
      createCommit({ subject: 'normal change' }),
    ];

    const result = generateReleaseNotes(commits, DEFAULT_CONFIG);

    expect(result.content).toContain('### ⚠️ Breaking Changes');
    expect(result.content).toContain('breaking change');
  });

  it('should handle empty commits gracefully', () => {
    const result = generateReleaseNotes([], DEFAULT_CONFIG);

    expect(result.content).toContain('No notable changes in this release.');
    expect(result.stats.totalCommits).toBe(0);
  });

  it('should exclude specified types', () => {
    const commits = [
      createCommit({ type: 'feat', subject: 'feature' }),
      createCommit({ type: 'chore', subject: 'chore task' }),
    ];
    const config = { ...DEFAULT_CONFIG, excludeTypes: ['chore' as const] };

    const result = generateReleaseNotes(commits, config);

    expect(result.content).toContain('feature');
    expect(result.content).not.toContain('chore task');
  });

  it('should work with sample commits fixture', () => {
    const commits = parseCommitsFromArray(sampleCommits as RawCommit[]);

    const result = generateReleaseNotes(commits, DEFAULT_CONFIG);

    expect(result.content).toContain('### ✨ Features');
    expect(result.content).toContain('### 🐛 Bug Fixes');
    expect(result.stats.totalCommits).toBe(10);
  });

  it('should return stats with generated content', () => {
    const commits = parseCommitsFromArray(sampleCommits as RawCommit[]);

    const result = generateReleaseNotes(commits, DEFAULT_CONFIG);

    expect(result.stats.totalCommits).toBe(10);
    expect(result.stats.breakingChanges).toBe(1);
    expect(result.stats.contributors.length).toBeGreaterThan(0);
  });
});

describe('generateReleaseNotesJson', () => {
  it('should generate valid JSON', () => {
    const commits = [createCommit()];

    const result = generateReleaseNotesJson(commits, DEFAULT_CONFIG);
    const parsed = JSON.parse(result.content);

    expect(parsed).toHaveProperty('generated');
    expect(parsed).toHaveProperty('stats');
    expect(parsed).toHaveProperty('groups');
  });

  it('should include stats in JSON output', () => {
    const commits = [
      createCommit({ type: 'feat' }),
      createCommit({ type: 'fix' }),
    ];

    const result = generateReleaseNotesJson(commits, DEFAULT_CONFIG);
    const parsed = JSON.parse(result.content);

    expect(parsed.stats.totalCommits).toBe(2);
    expect(parsed.stats.byType.feat).toBe(1);
    expect(parsed.stats.byType.fix).toBe(1);
  });

  it('should include grouped commits', () => {
    const commits = [
      createCommit({ type: 'feat', subject: 'feature 1' }),
      createCommit({ type: 'feat', subject: 'feature 2' }),
    ];

    const result = generateReleaseNotesJson(commits, DEFAULT_CONFIG);
    const parsed = JSON.parse(result.content);

    const featGroup = parsed.groups.find((g: { type: string }) => g.type === 'feat');
    expect(featGroup.commits).toHaveLength(2);
  });

  it('should include ISO timestamp', () => {
    const commits = [createCommit()];

    const result = generateReleaseNotesJson(commits, DEFAULT_CONFIG);
    const parsed = JSON.parse(result.content);

    expect(parsed.generated).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('should respect excludeTypes in JSON output', () => {
    const commits = [
      createCommit({ type: 'feat' }),
      createCommit({ type: 'chore' }),
    ];
    const config = { ...DEFAULT_CONFIG, excludeTypes: ['chore' as const] };

    const result = generateReleaseNotesJson(commits, config);
    const parsed = JSON.parse(result.content);

    expect(parsed.groups).toHaveLength(1);
    expect(parsed.groups[0].type).toBe('feat');
  });
});

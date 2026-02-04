/**
 * Tests for the commit parser module
 */

import { describe, it, expect } from 'vitest';
import {
  parseCommitMessage,
  parseCommitsFromArray,
  isValidCommitType,
} from '../src/parser.js';
import type { RawCommit } from '../src/types.js';
import sampleCommits from './fixtures/sample-commits.json';

describe('isValidCommitType', () => {
  it('should return true for valid commit types', () => {
    const validTypes = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore'];
    for (const type of validTypes) {
      expect(isValidCommitType(type)).toBe(true);
    }
  });

  it('should return false for invalid commit types', () => {
    expect(isValidCommitType('feature')).toBe(false);
    expect(isValidCommitType('bugfix')).toBe(false);
    expect(isValidCommitType('update')).toBe(false);
    expect(isValidCommitType('')).toBe(false);
  });
});

describe('parseCommitMessage', () => {
  it('should parse a simple feat commit', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'feat: add new feature',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('feat');
    expect(result?.scope).toBeNull();
    expect(result?.subject).toBe('add new feature');
    expect(result?.shortHash).toBe('abc123d');
    expect(result?.breaking).toBe(false);
  });

  it('should parse a commit with scope', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'fix(auth): resolve login issue',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('fix');
    expect(result?.scope).toBe('auth');
    expect(result?.subject).toBe('resolve login issue');
  });

  it('should detect breaking change with ! marker', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'feat!: breaking change',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.breaking).toBe(true);
  });

  it('should detect breaking change with scope and ! marker', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'feat(api)!: breaking API change',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('feat');
    expect(result?.scope).toBe('api');
    expect(result?.breaking).toBe(true);
  });

  it('should detect BREAKING CHANGE in commit body', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'refactor: change data structure\n\nBREAKING CHANGE: The response format has changed.',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.breaking).toBe(true);
  });

  it('should detect BREAKING-CHANGE in commit body', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'feat: new feature\n\nBREAKING-CHANGE: Something changed.',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result?.breaking).toBe(true);
  });

  it('should return null for non-conventional commits', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'Update readme',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).toBeNull();
  });

  it('should return null for commits with invalid type', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'feature: not a valid type',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).toBeNull();
  });

  it('should return null for empty message', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: '',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).toBeNull();
  });

  it('should handle multiline commit messages', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'docs: update documentation\n\nThis adds more details to the API docs.\n\nRelated: #123',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.type).toBe('docs');
    expect(result?.subject).toBe('update documentation');
    expect(result?.message).toContain('Related: #123');
  });

  it('should handle special characters in subject', () => {
    const raw: RawCommit = {
      hash: 'abc123def456',
      message: 'fix(ui): handle special chars like `code` and "quotes"',
      date: '2026-01-15T10:00:00Z',
      author: 'Test User',
    };

    const result = parseCommitMessage(raw);

    expect(result).not.toBeNull();
    expect(result?.subject).toBe('handle special chars like `code` and "quotes"');
  });
});

describe('parseCommitsFromArray', () => {
  it('should parse sample commits fixture', () => {
    const results = parseCommitsFromArray(sampleCommits as RawCommit[]);

    expect(results).toHaveLength(10);
    expect(results[0]?.type).toBe('feat');
    expect(results[0]?.scope).toBe('api');
  });

  it('should filter out non-conventional commits', () => {
    const commits: RawCommit[] = [
      { hash: 'a1', message: 'feat: valid', date: '2026-01-01', author: 'User' },
      { hash: 'a2', message: 'invalid commit', date: '2026-01-02', author: 'User' },
      { hash: 'a3', message: 'fix: also valid', date: '2026-01-03', author: 'User' },
    ];

    const results = parseCommitsFromArray(commits);

    expect(results).toHaveLength(2);
    expect(results[0]?.type).toBe('feat');
    expect(results[1]?.type).toBe('fix');
  });

  it('should return empty array for empty input', () => {
    const results = parseCommitsFromArray([]);

    expect(results).toEqual([]);
  });

  it('should identify breaking changes in fixture', () => {
    const results = parseCommitsFromArray(sampleCommits as RawCommit[]);
    const breakingChanges = results.filter((c) => c.breaking);

    expect(breakingChanges).toHaveLength(1);
    expect(breakingChanges[0]?.subject).toBe('change API response format');
  });

  it('should preserve author information', () => {
    const results = parseCommitsFromArray(sampleCommits as RawCommit[]);
    const authors = [...new Set(results.map((c) => c.author))];

    expect(authors).toContain('Alice Developer');
    expect(authors).toContain('Bob Engineer');
    expect(authors).toContain('Charlie Architect');
  });
});

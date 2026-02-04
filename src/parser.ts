/**
 * Git commit parser for conventional commits
 */

import { execSync } from 'node:child_process';
import type { ParsedCommit, RawCommit, CommitType } from './types.js';

/** Regex pattern for conventional commit format */
const CONVENTIONAL_COMMIT_REGEX = /^(?<type>feat|fix|docs|style|refactor|perf|test|build|ci|chore)(?:\((?<scope>[^)]+)\))?(?<breaking>!)?: (?<subject>.+)$/;

/** Valid conventional commit types */
const VALID_TYPES: CommitType[] = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore'];

/**
 * Check if a string is a valid commit type
 */
export function isValidCommitType(type: string): type is CommitType {
  return VALID_TYPES.includes(type as CommitType);
}

/**
 * Parse a single commit message into a ParsedCommit object
 * @param raw - Raw commit data from git log
 * @returns Parsed commit or null if not a conventional commit
 */
export function parseCommitMessage(raw: RawCommit): ParsedCommit | null {
  const firstLine = raw.message.split('\n')[0]?.trim() ?? '';
  const match = CONVENTIONAL_COMMIT_REGEX.exec(firstLine);

  if (!match?.groups) {
    return null;
  }

  const { type, scope, breaking, subject } = match.groups;

  if (!type || !isValidCommitType(type) || !subject) {
    return null;
  }

  // Check for BREAKING CHANGE in commit body
  const hasBreakingBody = raw.message.includes('BREAKING CHANGE:') || raw.message.includes('BREAKING-CHANGE:');

  return {
    hash: raw.hash,
    shortHash: raw.hash.slice(0, 7),
    type,
    scope: scope ?? null,
    subject,
    message: raw.message,
    date: raw.date,
    author: raw.author,
    breaking: breaking === '!' || hasBreakingBody,
  };
}

/**
 * Get git log output between two refs
 * @param from - Starting ref (tag or commit), null for all history
 * @param to - Ending ref (default: HEAD)
 * @param cwd - Working directory
 * @returns Array of raw commits
 */
export function getGitLog(from: string | null, to: string = 'HEAD', cwd: string = process.cwd()): RawCommit[] {
  // Format: hash<SEP>message<SEP>date<SEP>author<END>
  const separator = '<SEP>';
  const endMarker = '<END>';
  const format = `%H${separator}%B${separator}%aI${separator}%an${endMarker}`;

  const range = from ? `${from}..${to}` : to;

  try {
    const output = execSync(`git log --format="${format}" ${range}`, {
      cwd,
      encoding: 'utf-8',
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer for large repos
      shell: true,
    });

    return output
      .split(endMarker)
      .filter((entry) => entry.trim())
      .map((entry) => {
        const parts = entry.trim().split(separator);
        return {
          hash: parts[0] ?? '',
          message: parts[1]?.trim() ?? '',
          date: parts[2] ?? '',
          author: parts[3] ?? '',
        };
      })
      .filter((commit) => commit.hash && commit.message);
  } catch (error) {
    if (error instanceof Error && error.message.includes('unknown revision')) {
      throw new Error(`Git ref not found: ${from ?? to}`);
    }
    throw error;
  }
}

/**
 * Get the latest git tag
 * @param cwd - Working directory
 * @returns Latest tag name or null if no tags exist
 */
export function getLatestTag(cwd: string = process.cwd()): string | null {
  try {
    const tag = execSync('git describe --tags --abbrev=0', {
      cwd,
      encoding: 'utf-8',
    }).trim();
    return tag || null;
  } catch {
    return null;
  }
}

/**
 * Get the previous tag before a given ref
 * @param ref - Reference point (default: HEAD)
 * @param cwd - Working directory
 * @returns Previous tag name or null
 */
export function getPreviousTag(ref: string = 'HEAD', cwd: string = process.cwd()): string | null {
  try {
    const tag = execSync(`git describe --tags --abbrev=0 ${ref}^`, {
      cwd,
      encoding: 'utf-8',
    }).trim();
    return tag || null;
  } catch {
    return null;
  }
}

/**
 * Parse commits between two git refs
 * @param from - Starting ref (tag or commit), null for all history
 * @param to - Ending ref (default: HEAD)
 * @param cwd - Working directory
 * @returns Array of parsed conventional commits (non-conventional commits are filtered out)
 */
export function parseCommits(from: string | null, to: string = 'HEAD', cwd: string = process.cwd()): ParsedCommit[] {
  const rawCommits = getGitLog(from, to, cwd);
  
  return rawCommits
    .map((raw) => parseCommitMessage(raw))
    .filter((commit): commit is ParsedCommit => commit !== null);
}

/**
 * Parse commits from a JSON fixture (for testing)
 * @param commits - Array of raw commit objects
 * @returns Array of parsed conventional commits
 */
export function parseCommitsFromArray(commits: RawCommit[]): ParsedCommit[] {
  return commits
    .map((raw) => parseCommitMessage(raw))
    .filter((commit): commit is ParsedCommit => commit !== null);
}

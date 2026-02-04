/**
 * Release Notes CLI - Generate release notes from conventional commits
 */

import { parseArgs } from 'node:util';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseCommits, getLatestTag, getPreviousTag } from './parser.js';
import { generateReleaseNotes, generateReleaseNotesJson } from './generator.js';
import { resolveConfig, DEFAULT_CLI_OPTIONS } from './config.js';
import type { CLIOptions } from './types.js';

/** CLI version from package.json */
const VERSION = '0.1.0';

/** Help text */
const HELP = `
release-notes-cli v${VERSION}

Generate release notes from conventional commits.

USAGE:
  release-notes [options]

OPTIONS:
  --from <ref>       Starting git ref (tag or commit). Defaults to latest tag.
  --to <ref>         Ending git ref. Defaults to HEAD.
  --output <file>    Output file path. Defaults to RELEASE_NOTES.md.
  --format <fmt>     Output format: 'markdown' or 'json'. Defaults to markdown.
  --config <file>    Path to config file (.release-notes.json).
  --dry-run          Print to stdout instead of writing file.
  --verbose          Enable verbose logging.
  --help, -h         Show this help message.
  --version, -v      Show version number.

EXAMPLES:
  # Generate notes from last tag to HEAD
  release-notes

  # Generate notes between two tags
  release-notes --from v1.0.0 --to v1.1.0

  # Output as JSON
  release-notes --format json --output release.json

  # Preview without writing file
  release-notes --dry-run

CONFIGURATION:
  Create a .release-notes.json file or add "release-notes" to package.json:

  {
    "header": "# Changelog",
    "groupBy": "type",
    "includeEmoji": true,
    "excludeTypes": ["chore", "style"]
  }

For more information, visit: https://github.com/your-org/release-notes-cli
`;

/**
 * Parse command line arguments
 */
function parseCliArgs(): CLIOptions & { help: boolean; version: boolean } {
  const { values } = parseArgs({
    options: {
      from: { type: 'string' },
      to: { type: 'string', default: DEFAULT_CLI_OPTIONS.to },
      output: { type: 'string', short: 'o', default: DEFAULT_CLI_OPTIONS.output },
      format: { type: 'string', short: 'f', default: DEFAULT_CLI_OPTIONS.format },
      config: { type: 'string', short: 'c' },
      'dry-run': { type: 'boolean', default: false },
      verbose: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', short: 'v', default: false },
    },
    strict: true,
  });

  return {
    from: values.from ?? null,
    to: values.to ?? DEFAULT_CLI_OPTIONS.to,
    output: values.output ?? DEFAULT_CLI_OPTIONS.output,
    format: (values.format === 'json' ? 'json' : 'markdown') as 'markdown' | 'json',
    config: values.config ?? null,
    dryRun: values['dry-run'] ?? false,
    verbose: values.verbose ?? false,
    help: values.help ?? false,
    version: values.version ?? false,
  };
}

/**
 * Log message if verbose mode is enabled
 */
function log(message: string, verbose: boolean): void {
  if (verbose) {
    console.error(`[release-notes] ${message}`);
  }
}

/**
 * Main CLI entry point
 */
async function main(): Promise<void> {
  const args = parseCliArgs();

  // Handle help and version flags
  if (args.help) {
    console.log(HELP);
    process.exit(0);
  }

  if (args.version) {
    console.log(VERSION);
    process.exit(0);
  }

  try {
    log('Resolving configuration...', args.verbose);
    const { config, options } = await resolveConfig(args);

    // Determine the "from" ref
    let fromRef = options.from;
    if (!fromRef) {
      // Try to get the latest tag, or previous tag if we're on a tag
      fromRef = getPreviousTag(options.to) ?? getLatestTag();
      log(`Auto-detected from ref: ${fromRef ?? 'beginning of history'}`, args.verbose);
    }

    // Parse commits
    log(`Parsing commits from ${fromRef ?? 'start'} to ${options.to}...`, args.verbose);
    const commits = parseCommits(fromRef, options.to);
    log(`Found ${commits.length} conventional commits`, args.verbose);

    if (commits.length === 0) {
      console.warn('Warning: No conventional commits found in the specified range.');
      console.warn('Make sure your commits follow the format: type(scope): subject');
    }

    // Generate release notes
    log(`Generating ${options.format} output...`, args.verbose);
    const result = options.format === 'json'
      ? generateReleaseNotesJson(commits, config)
      : generateReleaseNotes(commits, config);

    // Output
    if (options.dryRun) {
      console.log(result.content);
    } else {
      const outputPath = resolve(options.output);
      await writeFile(outputPath, result.content, 'utf-8');
      console.log(`✅ Release notes written to ${outputPath}`);
    }

    // Print stats
    if (!options.dryRun) {
      console.log(`\n📊 Stats:`);
      console.log(`   Total commits: ${result.stats.totalCommits}`);
      console.log(`   Breaking changes: ${result.stats.breakingChanges}`);
      console.log(`   Contributors: ${result.stats.contributors.length}`);
    }
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

// Run the CLI
main();

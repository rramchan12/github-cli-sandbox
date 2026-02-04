# Release Notes CLI

[![CI](https://github.com/your-org/release-notes-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/release-notes-cli/actions/workflows/ci.yml)
[![npm version](https://badge.fury.io/js/release-notes-cli.svg)](https://www.npmjs.com/package/release-notes-cli)

Generate beautiful release notes from conventional commits.

## Features

- ✨ Parses [conventional commits](https://www.conventionalcommits.org/) from git history
- 📝 Generates structured Markdown or JSON output
- 🏷️ Automatic grouping by commit type with emoji support
- ⚠️ Highlights breaking changes
- 🔗 Links commits to GitHub
- ⚙️ Configurable via JSON or package.json

## Installation

```bash
# Global installation
npm install -g release-notes-cli

# Or use with npx
npx release-notes-cli
```

## Usage

### Basic Usage

```bash
# Generate release notes from the last tag to HEAD
release-notes

# Preview without writing to file
release-notes --dry-run
```

### With Options

```bash
# Generate notes between two tags
release-notes --from v1.0.0 --to v1.1.0

# Output as JSON
release-notes --format json --output release.json

# Custom output file
release-notes --output CHANGELOG.md

# Verbose logging
release-notes --verbose
```

### CLI Options

| Option | Short | Description | Default |
|--------|-------|-------------|---------|
| `--from <ref>` | | Starting git ref (tag or commit) | Latest tag |
| `--to <ref>` | | Ending git ref | `HEAD` |
| `--output <file>` | `-o` | Output file path | `RELEASE_NOTES.md` |
| `--format <fmt>` | `-f` | Output format: `markdown` or `json` | `markdown` |
| `--config <file>` | `-c` | Path to config file | Auto-detected |
| `--dry-run` | | Print to stdout instead of file | `false` |
| `--verbose` | | Enable verbose logging | `false` |
| `--help` | `-h` | Show help message | |
| `--version` | `-v` | Show version number | |

## Configuration

Create a `.release-notes.json` file in your project root:

```json
{
  "header": "# Changelog",
  "groupBy": "type",
  "includeEmoji": true,
  "linkCommits": true,
  "excludeTypes": ["chore", "style"],
  "repoUrl": "https://github.com/your-org/your-repo"
}
```

Or add a `release-notes` field to your `package.json`:

```json
{
  "name": "my-project",
  "release-notes": {
    "header": "# What's New",
    "excludeTypes": ["chore"]
  }
}
```

### Configuration Options

| Option | Type | Description | Default |
|--------|------|-------------|---------|
| `header` | `string` | Header text for release notes | `# Release Notes` |
| `groupBy` | `"type" \| "scope"` | How to group commits | `type` |
| `includeEmoji` | `boolean` | Include emoji in section headers | `true` |
| `linkCommits` | `boolean` | Link commit hashes | `true` |
| `linkPRs` | `boolean` | Link PR references | `true` |
| `excludeTypes` | `string[]` | Commit types to exclude | `[]` |
| `template` | `string` | Custom Handlebars template path | `null` |
| `repoUrl` | `string` | GitHub repo URL for links | Auto-detected |

## Supported Commit Types

| Type | Emoji | Label |
|------|-------|-------|
| `feat` | ✨ | Features |
| `fix` | 🐛 | Bug Fixes |
| `docs` | 📚 | Documentation |
| `style` | 💄 | Styling |
| `refactor` | ♻️ | Refactoring |
| `perf` | ⚡ | Performance |
| `test` | ✅ | Tests |
| `build` | 📦 | Build |
| `ci` | 🔧 | CI/CD |
| `chore` | 🔨 | Chores |

## Example Output

```markdown
# Release Notes

### ⚠️ Breaking Changes

- **BREAKING** **api:** change response format ([abc123d](https://github.com/...))

### ✨ Features

- **api:** add user endpoint ([def456e](https://github.com/...))
- **auth:** implement OAuth2 flow ([ghi789f](https://github.com/...))

### 🐛 Bug Fixes

- **auth:** resolve token expiry issue ([jkl012g](https://github.com/...))

### 📚 Documentation

- update README with examples ([mno345h](https://github.com/...))
```

## GitHub Actions Integration

Add to your release workflow:

```yaml
name: Release
on:
  push:
    tags: ['v*']

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - run: npm ci && npm run build

      - name: Generate release notes
        run: |
          PREV_TAG=$(git describe --tags --abbrev=0 HEAD^)
          npx release-notes-cli --from $PREV_TAG --to HEAD

      - uses: softprops/action-gh-release@v2
        with:
          body_path: RELEASE_NOTES.md
```

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm run test

# Run tests in watch mode
npm run test:watch

# Type check
npm run typecheck

# Lint
npm run lint

# Build
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Commit using conventional commits: `git commit -m "feat: add new feature"`
4. Push and open a PR

## License

MIT © [Your Name]

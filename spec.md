# Copilot CLI Demonstrator Spec

> **Project**: Commit-to-Ship CLI Showcase  
> **Goal**: Demonstrate GitHub Copilot CLI capabilities by building a practical TypeScript tool from scratch  
> **Version**: 0.2.0 (Draft - Iteration 2 - Research Complete)

---

## 🔍 Research Summary: Existing Landscape

### Established Release Automation Tools

| Tool | Stars | Approach | Key Insight for Our Demo |
|------|-------|----------|--------------------------|
| **[release-it](https://github.com/release-it/release-it)** | 8.8k | Interactive CLI, plugins, hooks | Great UX patterns—prompts, dry-run, hooks |
| **[semantic-release](https://github.com/semantic-release/semantic-release)** | 23.3k | Fully automated CI/CD | "Unromantic versioning"—removes human emotion |
| **[release-please](https://github.com/googleapis/release-please)** | 6.3k | Release PRs, multi-language | GitHub-native workflow, PR-based releases |
| **[changesets](https://github.com/changesets/changesets)** | 11.3k | Intent-based changesets | Monorepo focus, declarative changes |
| **[conventional-changelog](https://github.com/conventional-changelog/conventional-changelog)** | 8.4k | Core parsing library | Foundation many tools build on |
| **standard-version** | Deprecated | Local-only, no auto-push | Recommends release-please as replacement |

### GitHub Copilot CLI (Public Preview - 2026)

**Key Findings from Official Docs:**
- New standalone CLI: `copilot` command (not `gh copilot`)
- **Modes**: Interactive, Plan, Programmatic (`-p` flag)
- **Custom Instructions**: `.github/copilot-instructions.md` + path-specific `.instructions.md`
- **MCP Servers**: Built-in GitHub MCP, extensible with custom servers
- **Custom Agents**: Specialized versions for different tasks
- **Default Model**: Claude Sonnet 4.5 (changeable via `/model`)
- **Tool Approval**: `--allow-tool`, `--deny-tool`, `--allow-all-tools`
- **Security**: Trusted directories, scoped permissions

### Demo Differentiation Strategy

**Why not just use existing tools?** The goal isn't to compete—it's to **showcase Copilot CLI building something practical**.

Our demo should:
1. **Be simpler** than production tools (educational focus)
2. **Highlight CLI moments** (planning, approvals, multi-file edits)
3. **Use modern patterns** (TypeScript, ESM, Vitest)
4. **Integrate with Copilot's strengths** (custom instructions, MCP)

---

## 🎯 Executive Summary

Build a **Release Notes Generator** CLI tool that:
1. Parses conventional commits from git history
2. Generates structured `RELEASE_NOTES.md`
3. Auto-publishes on git tag
4. Ships with tests, CI/CD, and reusable prompt files

**Why this demo?** It showcases the complete Copilot CLI workflow—from blank repo to published package—highlighting interactive planning, multi-file edits, test execution, and session export.

---

## 📋 CLI Moments to Highlight

| Moment | Copilot CLI Feature | Demo Value |
|--------|---------------------|------------|
| **Project scaffolding** | Interactive plan generation | Shows AI reasoning & structure |
| **File creation** | Multi-file edits with approvals | User control over changes |
| **Test authoring** | Plan agent + code generation | Quality-first approach |
| **Test execution** | Shell tool approval (`--allow-tool 'shell(npm)'`) | Safe command execution |
| **CI/CD setup** | GitHub Actions generation | Production-ready output |
| **Session export** | `/feedback` or programmatic output | Blog-ready transcript |
| **Custom instructions** | `.github/copilot-instructions.md` | Team standardization |
| **Plan mode** | `Shift+Tab` to toggle | Structured implementation |

### New Copilot CLI Commands to Demonstrate

```bash
# Launch interactive mode
copilot

# Programmatic mode with tool approval
copilot -p "Create a TypeScript parser for conventional commits" --allow-tool 'shell(npm)'

# Model selection
/model  # Then choose from Claude Sonnet 4.5, GPT-5, etc.

# Context management
/context  # View token usage
/compact  # Compress conversation history

# Custom agents
/agents  # List available agents
```

---

## 🏗️ Target Repository Structure

```
github-cli-sandbox/
├── .github/
│   ├── copilot-instructions.md      # Repository-wide Copilot instructions
│   ├── instructions/
│   │   ├── typescript.instructions.md  # Path-specific for *.ts files
│   │   └── tests.instructions.md       # Path-specific for tests/
│   └── workflows/
│       ├── ci.yml                     # Test & lint on PR
│       └── release.yml                # Publish on tag
├── src/
│   ├── index.ts                       # CLI entry point
│   ├── parser.ts                      # Commit parser (conventional commits)
│   ├── generator.ts                   # Markdown generator
│   ├── config.ts                      # Configuration handling
│   └── types.ts                       # TypeScript interfaces
├── tests/
│   ├── parser.test.ts
│   ├── generator.test.ts
│   └── fixtures/
│       └── sample-commits.json
├── templates/
│   └── release-notes.hbs              # Handlebars template (optional)
├── AGENTS.md                          # Agent instructions (alternative to copilot-instructions.md)
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .gitignore
├── README.md
├── RELEASE_NOTES.md                   # Generated output
└── CHANGELOG.md
```

### Custom Instructions Strategy

**Option 1: `.github/copilot-instructions.md`** (Recommended)
- Repository-wide instructions
- Automatically used by Copilot in this repo context

**Option 2: `AGENTS.md`** (OpenAI compatible)
- Placed anywhere in repo
- Nearest file in directory tree takes precedence

**Path-Specific Instructions** (`.github/instructions/*.instructions.md`)
```yaml
---
applyTo: "**/*.ts"
excludeAgent: "code-review"  # Optional: only for coding-agent
---
# TypeScript Guidelines
- Use strict mode
- Prefer const over let
- Add JSDoc comments for public APIs
```

---

## 🔧 Technical Specifications

### Core Tool: `release-notes-cli`

**Input Sources:**
- Git commit history (conventional commits format)
- Optional: GitHub PR data via API
- Configuration file (`.release-notes.json` or `package.json` field)

**Output:**
- `RELEASE_NOTES.md` - Structured by version/type
- Console summary
- Optional JSON export

**Conventional Commit Types Supported:**
```
feat:     → ✨ Features
fix:      → 🐛 Bug Fixes
docs:     → 📚 Documentation
style:    → 💄 Styling
refactor: → ♻️ Refactoring
perf:     → ⚡ Performance
test:     → ✅ Tests
build:    → 📦 Build
ci:       → 🔧 CI/CD
chore:    → 🔨 Chores
```

### CLI Interface

```bash
# Basic usage
npx release-notes-cli

# With options
npx release-notes-cli \
  --from v1.0.0 \
  --to HEAD \
  --output RELEASE_NOTES.md \
  --format markdown \
  --group-by type

# Configuration via file
npx release-notes-cli --config .release-notes.json
```

### Configuration Schema

```json
{
  "header": "# Release Notes",
  "groupBy": "type",
  "includeEmoji": true,
  "linkCommits": true,
  "linkPRs": true,
  "excludeTypes": ["chore", "style"],
  "template": "templates/release-notes.hbs"
}
```

---

## 🧪 Test Strategy

### Unit Tests (Vitest)

| Module | Test Coverage |
|--------|---------------|
| `parser.ts` | Parse valid commits, handle malformed, edge cases |
| `generator.ts` | Markdown output, grouping, emoji mapping |
| `config.ts` | Default merging, validation, file loading |

### Integration Tests

- End-to-end: git repo → RELEASE_NOTES.md
- CI workflow validation (act local runner)

### Test Fixtures

```json
// tests/fixtures/sample-commits.json
[
  { "hash": "abc123", "message": "feat(api): add user endpoint", "date": "2026-01-15" },
  { "hash": "def456", "message": "fix(auth): resolve token expiry", "date": "2026-01-16" },
  { "hash": "ghi789", "message": "docs: update README", "date": "2026-01-17" }
]
```

---

## 🚀 GitHub Actions Workflows

### CI Workflow (`ci.yml`)

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build
```

### Release Workflow (`release.yml`)

```yaml
name: Release
on:
  push:
    tags: ['v*']
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }  # Full history for commits
      - uses: actions/setup-node@v4
      - run: npm ci && npm run build
      - run: npx release-notes-cli --from $(git describe --tags --abbrev=0 HEAD^) --to HEAD
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## 📝 Custom Instructions Files

### `.github/copilot-instructions.md` (Main)

```markdown
# Release Notes CLI - Copilot Instructions

## Project Overview
This is a TypeScript CLI tool that generates release notes from conventional commits.

## Tech Stack
- **Runtime**: Node.js 20+
- **Language**: TypeScript 5.x with ESM modules
- **Testing**: Vitest
- **Build**: tsup (esbuild-based bundler)
- **Package Manager**: npm

## Build Commands
Always run in this order:
1. `npm install` - Install dependencies
2. `npm run build` - Compile TypeScript
3. `npm run test` - Run Vitest tests
4. `npm run lint` - ESLint checks

## Code Conventions
- Use strict TypeScript (no `any` types)
- Prefer `const` over `let`
- Use named exports, not default exports
- Add JSDoc comments for public APIs
- Follow conventional commits for all changes

## File Locations
- Source code: `src/`
- Tests: `tests/` (mirror src structure)
- Generated output: `RELEASE_NOTES.md` in repo root

## Testing Requirements
- Every public function needs a test
- Use descriptive test names: `it('should parse feat: commits as features')`
- Test fixtures go in `tests/fixtures/`
```

### `.github/instructions/typescript.instructions.md`

```markdown
---
applyTo: "**/*.ts"
---

# TypeScript Coding Standards

## Type Safety
- Enable `strict: true` in tsconfig
- No explicit `any` - use `unknown` if needed
- Define interfaces for all data structures

## Imports
- Use ESM: `import { x } from './module.js'` (note .js extension)
- Group imports: external, then internal, then types

## Error Handling
- Create custom error classes extending Error
- Use Result<T, E> pattern for recoverable errors
- Never swallow errors silently
```

---

## 🎬 Demo Script (CLI Session Flow)

### Prerequisites
```bash
# Install Copilot CLI (pick one method)
winget install GitHub.Copilot          # Windows
brew install copilot-cli               # macOS/Linux
npm install -g @github/copilot         # Any platform

# Verify installation
copilot --version
```

### Phase 1: Initialize & Scaffold (5 min)

```bash
# Start with empty repo
cd github-cli-sandbox
git init

# Launch Copilot CLI in interactive mode
copilot

# First prompt - scaffold the project
> Create a new TypeScript CLI project for generating release notes from 
> conventional commits. Include:
> - src/ with parser.ts, generator.ts, and index.ts
> - Vitest for testing  
> - ESM modules targeting Node.js 20+
> - tsconfig.json with strict mode
> - package.json with proper scripts

# Copilot will show a PLAN - review and approve
# Press Enter to approve each file creation
```

### Phase 2: Implement Core Logic (10 min)

```bash
# Stay in the same session, or use programmatic mode:
copilot -p "Implement src/parser.ts to parse conventional commits from git log output. 
Support feat:, fix:, docs:, chore:, refactor:, perf:, test:, build:, ci: prefixes.
Return an array of ParsedCommit objects." --allow-tool 'write'

# Ask for the generator
copilot -p "Implement src/generator.ts to convert ParsedCommit[] into 
a Markdown RELEASE_NOTES.md with emoji prefixes and grouped by type."
```

### Phase 3: Add Tests (5 min)

```bash
# Use Plan mode for complex task
copilot
> Press Shift+Tab to enter Plan mode
> Create comprehensive Vitest tests for parser.ts and generator.ts.
> Include edge cases: malformed commits, empty input, special characters.
> Add test fixtures in tests/fixtures/sample-commits.json

# Approve the test files, then run them
# Copilot will ask to run: npm run test
# Choose option 2 to approve npm for the session
```

### Phase 4: CI/CD & Documentation (5 min)

```bash
# Continue in same session
> Create GitHub Actions workflows:
> 1. ci.yml - runs on push/PR, does lint + test + build
> 2. release.yml - runs on tag push, builds and creates GitHub release

# Add README
> Write a comprehensive README.md with usage examples, 
> installation instructions, and configuration options
```

### Phase 5: Ship It (3 min)

```bash
# Commit and tag
copilot -p "Stage all files, create an initial commit with message 
'feat: initial release notes generator CLI', and create tag v0.1.0" \
  --allow-tool 'shell(git)'

# Create the release notes for ourselves!
copilot -p "Run the CLI we just built to generate RELEASE_NOTES.md 
for this repository"
```

### Bonus: Export Session for Blog

```bash
# Use /feedback in interactive mode to access options
/feedback
# Or capture terminal output manually
script -q session.log copilot  # Linux/macOS
Start-Transcript session.log   # PowerShell
```

---

## 📊 Success Metrics

| Metric | Target |
|--------|--------|
| Files generated | 15+ |
| Test coverage | >80% |
| CI passing | ✅ |
| CLI moments demonstrated | 6+ |
| Session exportable | ✅ |
| Reusable prompts created | 3 |

---

## 🔄 Iteration Plan

### Iteration 1 (Current)
- [ ] Finalize spec structure
- [ ] Review with user
- [ ] Adjust scope/complexity

### Iteration 2
- [ ] Create prompt files
- [ ] Scaffold basic structure
- [ ] Validate CLI workflow

### Iteration 3
- [ ] Complete implementation
- [ ] Add stretch goals
- [ ] Document session transcript

---

## 💡 Stretch Goals

1. **MCP Integration**: Add `.mcp.json` to connect GitHub MCP server for PR data enrichment
2. **Copilot Memory**: Let Copilot learn project conventions across sessions
3. **Custom template engine**: Support organization branding via Handlebars
4. **Monorepo support**: Handle `packages/*/` structures like changesets
5. **Compare with existing tools**: Show side-by-side with release-it output

### MCP Server Configuration (Stretch)

```json
// .mcp.json
{
  "servers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_PERSONAL_ACCESS_TOKEN": "${GITHUB_TOKEN}"
      }
    }
  }
}
```

Then in Copilot CLI:
```bash
> Use the GitHub MCP server to fetch PR titles and include them in the release notes
```

---

## ❓ Open Questions for Iteration

1. **Scope**: Is the TypeScript CLI tool the right complexity? Too simple/complex?
2. **Instructions**: Should we use `AGENTS.md` (OpenAI compatible) or `.github/copilot-instructions.md`?
3. **Blog integration**: Do you want a `BLOG_TEMPLATE.md` template generated?
4. **Comparison**: Include a section comparing Copilot CLI workflow vs. manual coding?
5. **Video script**: Should the demo script include timing markers for a video recording?

---

## 📚 References

- [GitHub Copilot CLI (Official Repo)](https://github.com/github/copilot-cli) - 7.8k stars, active development
- [About GitHub Copilot CLI (Docs)](https://docs.github.com/en/copilot/concepts/agents/about-copilot-cli)
- [Adding Repository Custom Instructions](https://docs.github.com/en/copilot/customizing-copilot/adding-custom-instructions-for-github-copilot)
- [Conventional Commits Spec](https://www.conventionalcommits.org/)
- [release-it](https://github.com/release-it/release-it) - Inspiration for CLI UX patterns
- [release-please](https://github.com/googleapis/release-please) - PR-based release workflow

---

*Spec Version: 0.2.0 | Last Updated: 2026-02-02 | Research Complete*

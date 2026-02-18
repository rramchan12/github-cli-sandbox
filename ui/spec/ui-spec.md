# Release Notes UI — Specification

> **Project**: Release Notes Generator — Desktop UI  
> **Parent**: `release-notes-cli` (TypeScript CLI)  
> **Version**: 1.0.0 (Draft)  
> **Date**: 2026-02-18

---

## 1. Overview

Build a lightweight, local desktop UI that wraps the existing `release-notes-cli` core library. A user should be able to **point the UI at any local Git repository**, configure options, generate release notes, preview them, and export them — all without touching the terminal.

### 1.1 Goals

| # | Goal | Success Criteria |
|---|------|-----------------|
| 1 | Point to any local repo | User can browse/select a folder; UI validates it is a Git repo |
| 2 | Configure generation options | All `ReleaseNotesConfig` + `CLIOptions` fields are exposed in the UI |
| 3 | Generate & preview | Rendered Markdown preview appears in < 3 s for repos with < 5 000 commits |
| 4 | Export | Save to file (Markdown or JSON) or copy to clipboard |
| 5 | Testable by an automated agent | The spec includes clear test cases so a background agent can build, run tests, and validate the implementation |

### 1.2 Non-Goals (v1)

- Cloud/remote repository support (GitHub API fetch) — local Git only.
- Publishing to GitHub Releases.
- Auto-update / self-update mechanism.
- User accounts or authentication.

---

## 2. Tech Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Framework** | [Electron](https://www.electronjs.org/) | Cross-platform desktop app; same Node.js runtime as the CLI core |
| **Renderer** | React 18 + TypeScript | Modern component model; large ecosystem |
| **Bundler** | Vite | Fast HMR for renderer; pairs well with React |
| **Electron Tooling** | electron-builder | Packaging & distribution |
| **Styling** | Tailwind CSS | Utility-first; fast to prototype |
| **Markdown Preview** | `react-markdown` + `remark-gfm` | Renders the generated Markdown in-app |
| **Testing — Unit** | Vitest | Matches existing CLI test stack |
| **Testing — Component** | @testing-library/react | Standard React component testing |
| **Testing — E2E** | Playwright (Electron mode) | First-class Electron support; headless CI |
| **Package Manager** | npm | Matches existing CLI project |

> **Important**: The UI project lives in `ui/` at the repo root. It has its own `package.json` but **imports the core library from `../src/`** (via TypeScript path aliases or a workspace reference) so there is zero code duplication.

---

## 3. Architecture

```
┌────────────────────────────────────────────────────┐
│                  Electron Main Process             │
│                                                    │
│  ┌──────────────┐  ┌───────────────────────────┐   │
│  │ IPC Handlers │  │ Core Library (../src/)     │   │
│  │              │──│  • parser.ts               │   │
│  │  repo:open   │  │  • generator.ts            │   │
│  │  repo:validate│ │  • config.ts               │   │
│  │  notes:gen   │  │  • types.ts                │   │
│  │  notes:export│  └───────────────────────────┘   │
│  │  tags:list   │                                  │
│  │  file:save   │                                  │
│  └──────┬───────┘                                  │
│         │ IPC (contextBridge)                      │
├─────────┼──────────────────────────────────────────┤
│         ▼          Renderer Process (React)        │
│  ┌─────────────────────────────────────────────┐   │
│  │  App                                        │   │
│  │  ├── RepoSelector                           │   │
│  │  ├── ConfigPanel                            │   │
│  │  ├── GenerateButton                         │   │
│  │  ├── MarkdownPreview                        │   │
│  │  ├── StatsBar                               │   │
│  │  └── ExportActions                          │   │
│  └─────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────┘
```

### 3.1 Main Process (`ui/src/main/`)

| File | Responsibility |
|------|----------------|
| `main.ts` | App lifecycle, window creation |
| `ipc-handlers.ts` | Register all `ipcMain.handle()` channels |
| `preload.ts` | `contextBridge.exposeInMainWorld()` — expose a safe `window.api` object |

### 3.2 Renderer Process (`ui/src/renderer/`)

| File / Folder | Responsibility |
|---------------|----------------|
| `App.tsx` | Root layout: sidebar + main content |
| `components/RepoSelector.tsx` | Folder picker + validation badge |
| `components/ConfigPanel.tsx` | Form for all config/CLI options |
| `components/GenerateButton.tsx` | Trigger generation; show spinner |
| `components/MarkdownPreview.tsx` | Render Markdown or raw JSON |
| `components/StatsBar.tsx` | Show commit stats (total, breaking, contributors) |
| `components/ExportActions.tsx` | Save-to-file / Copy-to-clipboard buttons |
| `hooks/useReleaseNotes.ts` | React hook orchestrating IPC calls |
| `hooks/useRepoInfo.ts` | Hook for repo validation + tag listing |

### 3.3 Shared Types (`ui/src/shared/`)

| File | Contents |
|------|----------|
| `ipc-channels.ts` | String constants for IPC channel names |
| `ipc-types.ts` | Request/response payload interfaces for each channel |

---

## 4. IPC API Contract

Every IPC channel uses the **invoke/handle** pattern (Promise-based).

### 4.1 Channels

| Channel | Request Payload | Response Payload | Description |
|---------|----------------|-----------------|-------------|
| `repo:open` | _none_ | `{ path: string } \| null` | Open native folder-picker dialog |
| `repo:validate` | `{ path: string }` | `{ valid: boolean; error?: string }` | Check the path is a Git repo |
| `tags:list` | `{ repoPath: string }` | `{ tags: string[] }` | List all tags in the repo |
| `notes:generate` | `GenerateRequest` | `GenerateResponse` | Run the core parser + generator |
| `file:save` | `{ content: string; defaultName: string; format: 'md' \| 'json' }` | `{ filePath: string } \| null` | Show Save dialog, write file |
| `clipboard:copy` | `{ text: string }` | `void` | Copy text to system clipboard |

### 4.2 `GenerateRequest`

```typescript
interface GenerateRequest {
  /** Absolute path to the Git repository */
  repoPath: string;
  /** Starting git ref (tag or commit hash). null = auto-detect */
  from: string | null;
  /** Ending git ref. Default "HEAD" */
  to: string;
  /** Output format */
  format: 'markdown' | 'json';
  /** Overrides for ReleaseNotesConfig */
  config: Partial<ReleaseNotesConfig>;
}
```

### 4.3 `GenerateResponse`

```typescript
interface GenerateResponse {
  /** Generated content (markdown or JSON string) */
  content: string;
  /** Generation statistics */
  stats: {
    totalCommits: number;
    byType: Record<string, number>;
    breakingChanges: number;
    contributors: string[];
  };
}
```

---

## 5. UI Layout & Screens

The app is a **single-window, single-page** application with a left sidebar and a main content area.

### 5.1 Wireframe

```
┌──────────────────────────────────────────────────────────────┐
│  Release Notes Generator                          [—][□][✕]  │
├──────────────────┬───────────────────────────────────────────┤
│                  │                                           │
│  REPOSITORY      │   PREVIEW                                │
│  ┌────────────┐  │   ┌───────────────────────────────────┐   │
│  │ Browse...  │  │   │                                   │   │
│  └────────────┘  │   │   # Release Notes                 │   │
│  ✅ valid repo   │   │                                   │   │
│                  │   │   ## ✨ Features                   │   │
│  RANGE           │   │   - **parser:** add scope support │   │
│  From: [v1.0.0▾] │   │                                   │   │
│  To:   [HEAD   ] │   │   ## 🐛 Bug Fixes                │   │
│                  │   │   - fix null date handling         │   │
│  OPTIONS         │   │                                   │   │
│  Group by: [type▾]│   │   ---                             │   │
│  ☑ Emoji         │   │   📊 3 commits, 1 contributor     │   │
│  ☑ Link commits  │   │                                   │   │
│  ☑ Link PRs      │   │                                   │   │
│  Exclude: ☐chore │   │                                   │   │
│           ☐style │   └───────────────────────────────────┘   │
│           ☐ci    │                                           │
│                  │   ┌──────────┐  ┌──────────┐              │
│  Format: [md ▾]  │   │ 💾 Save  │  │ 📋 Copy  │              │
│                  │   └──────────┘  └──────────┘              │
│  [▶ Generate]    │                                           │
│                  │   STATS                                   │
│                  │   Total: 12  Breaking: 1  Authors: 3      │
└──────────────────┴───────────────────────────────────────────┘
```

### 5.2 Interaction Flow

1. **Open repo** → User clicks "Browse", selects a folder.
2. **Validate** → UI calls `repo:validate`. Shows ✅ or ❌ with error message.
3. **Load tags** → On valid repo, calls `tags:list` to populate From/To dropdowns.
4. **Configure** → User adjusts options (all optional; defaults from `DEFAULT_CONFIG`).
5. **Generate** → Clicks "Generate". Spinner shown. Calls `notes:generate`.
6. **Preview** → Rendered Markdown (or formatted JSON) appears in the right pane.
7. **Export** → "Save" opens a native file dialog. "Copy" copies raw content to clipboard.

### 5.3 Error States

| Scenario | UI Behavior |
|----------|-------------|
| Selected folder is not a Git repo | Red badge + message: "Not a Git repository" |
| No conventional commits found | Warning banner in preview area: "No conventional commits found in range. Ensure commits use the `type: subject` format." |
| Invalid git ref (from/to) | Inline error below the ref input |
| Generation fails (unexpected) | Toast/notification with error message |

---

## 6. File Structure

```
ui/
├── package.json
├── tsconfig.json
├── vite.config.ts              # Renderer bundling
├── electron-builder.yml        # Packaging config
├── index.html                  # Vite entry HTML
├── spec/
│   └── ui-spec.md              # This file
├── src/
│   ├── main/
│   │   ├── main.ts
│   │   ├── ipc-handlers.ts
│   │   └── preload.ts
│   ├── renderer/
│   │   ├── App.tsx
│   │   ├── main.tsx            # React entry point
│   │   ├── index.css           # Tailwind directives
│   │   ├── components/
│   │   │   ├── RepoSelector.tsx
│   │   │   ├── ConfigPanel.tsx
│   │   │   ├── GenerateButton.tsx
│   │   │   ├── MarkdownPreview.tsx
│   │   │   ├── StatsBar.tsx
│   │   │   └── ExportActions.tsx
│   │   └── hooks/
│   │       ├── useReleaseNotes.ts
│   │       └── useRepoInfo.ts
│   └── shared/
│       ├── ipc-channels.ts
│       └── ipc-types.ts
└── tests/
    ├── unit/
    │   ├── ipc-handlers.test.ts
    │   └── hooks/
    │       ├── useReleaseNotes.test.ts
    │       └── useRepoInfo.test.ts
    ├── components/
    │   ├── RepoSelector.test.tsx
    │   ├── ConfigPanel.test.tsx
    │   ├── GenerateButton.test.tsx
    │   ├── MarkdownPreview.test.tsx
    │   ├── StatsBar.test.tsx
    │   └── ExportActions.test.tsx
    ├── e2e/
    │   ├── app.e2e.test.ts
    │   └── generate-flow.e2e.test.ts
    └── fixtures/
        └── sample-repo/          # Tiny Git repo for testing (setup script)
```

---

## 7. Implementation Plan (Ordered Steps)

The implementing agent should follow these steps **in order**. Each step should be committed separately.

### Phase 1 — Project Scaffold

| Step | Task | Validation |
|------|------|------------|
| 1.1 | Create `ui/package.json` with all dependencies (see §2) | `npm install` succeeds |
| 1.2 | Create `ui/tsconfig.json` with strict mode, path aliases for `../src/` | `npx tsc --noEmit` passes |
| 1.3 | Create `ui/vite.config.ts` for the renderer | `npx vite build` produces output |
| 1.4 | Create `ui/index.html` with `<div id="root">` | File exists, references `src/renderer/main.tsx` |
| 1.5 | Create shared types: `ipc-channels.ts`, `ipc-types.ts` | TypeScript compiles clean |

### Phase 2 — Electron Main Process

| Step | Task | Validation |
|------|------|------------|
| 2.1 | Create `main.ts` — app ready, create `BrowserWindow`, load Vite dev URL or built HTML | Electron window opens |
| 2.2 | Create `preload.ts` — expose `window.api` via `contextBridge` | `window.api` is defined in renderer console |
| 2.3 | Create `ipc-handlers.ts` — implement all 6 IPC channels (§4.1) using core library imports | Unit tests pass (Step 4.1) |

### Phase 3 — React Renderer

| Step | Task | Validation |
|------|------|------------|
| 3.1 | Create `main.tsx` + `App.tsx` — basic layout with sidebar + content | App renders in Electron |
| 3.2 | Build `RepoSelector` — folder picker button + validation display | Component test passes |
| 3.3 | Build `ConfigPanel` — form controls for all options | Component test passes |
| 3.4 | Build `GenerateButton` — triggers IPC, shows loading state | Component test passes |
| 3.5 | Build `MarkdownPreview` — renders Markdown with `react-markdown` | Component test passes |
| 3.6 | Build `StatsBar` — displays stats from `GenerateResponse` | Component test passes |
| 3.7 | Build `ExportActions` — save + copy buttons | Component test passes |
| 3.8 | Wire hooks (`useReleaseNotes`, `useRepoInfo`) to connect components via IPC | Integration works end-to-end in dev mode |
| 3.9 | Add Tailwind CSS styling to match wireframe layout | Visual inspection |

### Phase 4 — Testing

| Step | Task | Validation |
|------|------|------------|
| 4.1 | Write unit tests for `ipc-handlers.ts` (mock core library calls) | `npm test` — all pass |
| 4.2 | Write component tests for all 6 components | `npm test` — all pass |
| 4.3 | Write hook tests for `useReleaseNotes` and `useRepoInfo` | `npm test` — all pass |
| 4.4 | Create `tests/fixtures/sample-repo/` setup script (init Git repo, add conventional commits) | Script runs without error |
| 4.5 | Write E2E tests: full generate flow with Playwright | `npm run test:e2e` — all pass |

### Phase 5 — Polish & Package

| Step | Task | Validation |
|------|------|------------|
| 5.1 | Add loading spinners, error toasts, empty states | Visual review |
| 5.2 | Add `electron-builder.yml` config | `npm run package` produces an executable |
| 5.3 | Add npm scripts: `dev`, `build`, `test`, `test:e2e`, `package` | All scripts work |
| 5.4 | Final validation: open app, select a real repo, generate notes, save file | Output file matches CLI output |

---

## 8. Test Plan

This section provides concrete test cases for the implementing agent to validate.

### 8.1 Unit Tests — IPC Handlers (`tests/unit/ipc-handlers.test.ts`)

```
describe('ipc-handlers')

  describe('repo:validate')
    it('should return valid:true for a directory containing a .git folder')
    it('should return valid:false with error for a non-git directory')
    it('should return valid:false with error for a non-existent path')

  describe('tags:list')
    it('should return an array of tag names sorted newest-first')
    it('should return an empty array for a repo with no tags')

  describe('notes:generate')
    it('should return markdown content and stats for a valid repo with conventional commits')
    it('should return json content when format is "json"')
    it('should respect excludeTypes config')
    it('should handle from:null by auto-detecting the latest tag')
    it('should return empty content message for zero conventional commits')
```

### 8.2 Component Tests

```
describe('RepoSelector')
  it('should render a "Browse" button')
  it('should display the selected path after picking a folder')
  it('should show a green badge for a valid repo')
  it('should show a red badge with error message for an invalid path')

describe('ConfigPanel')
  it('should render all config fields with default values')
  it('should populate the "from" dropdown with tags from the repo')
  it('should allow toggling emoji, linkCommits, linkPRs checkboxes')
  it('should allow selecting multiple excludeTypes')

describe('GenerateButton')
  it('should be disabled when no repo is selected')
  it('should show a spinner while generating')
  it('should call the generate handler on click')

describe('MarkdownPreview')
  it('should render markdown content as formatted HTML')
  it('should render raw JSON when format is "json"')
  it('should show an empty state when content is empty')

describe('StatsBar')
  it('should display total commits, breaking changes, and contributor count')
  it('should handle zero stats gracefully')

describe('ExportActions')
  it('should be disabled when there is no content')
  it('should call file:save IPC on Save click')
  it('should call clipboard:copy IPC on Copy click')
```

### 8.3 E2E Tests (`tests/e2e/`)

These tests use Playwright with Electron. They operate against a fixture Git repo created by a setup script.

```
describe('Full Generate Flow')
  beforeAll: run fixture setup script to create a temp Git repo with known conventional commits

  it('should open the app window with the correct title')
  it('should select a repository folder and show it as valid')
  it('should populate the tag dropdown after selecting a valid repo')
  it('should generate release notes and display them in the preview pane')
  it('should display correct stats (total commits, breaking changes, contributors)')
  it('should save the generated notes to a file via Save button')
  it('should copy the generated notes to clipboard via Copy button')
  it('should show an error when pointing to a non-git directory')
```

### 8.4 Fixture Setup Script (`tests/fixtures/setup-sample-repo.ts`)

Creates a temporary Git repository with the following commits (in order):

```
feat: initial project setup
feat(parser): add conventional commit parsing
fix: handle null date in commit log
feat(generator)!: change output format to use sections
docs: add README with usage instructions
chore: update dependencies
test: add parser unit tests
fix(parser): handle empty commit messages
```

The script should:
1. Create a temp directory.
2. `git init` the repo.
3. Create a dummy file, commit each message above as a separate commit.
4. Create a tag `v1.0.0` after the 3rd commit.
5. Return the path to the temp directory.
6. Provide a teardown function to delete the temp directory.

---

## 9. npm Scripts (`ui/package.json`)

```json
{
  "scripts": {
    "dev": "concurrently \"vite\" \"wait-on http://localhost:5173 && electron .\"",
    "build": "vite build && tsc -p tsconfig.main.json",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "package": "electron-builder",
    "lint": "eslint src/",
    "typecheck": "tsc --noEmit"
  }
}
```

---

## 10. Dependencies

### Production

| Package | Purpose |
|---------|---------|
| `electron` | Desktop shell |
| `react` | UI framework |
| `react-dom` | React renderer |
| `react-markdown` | Markdown → HTML |
| `remark-gfm` | GitHub-flavored Markdown |

### Development

| Package | Purpose |
|---------|---------|
| `typescript` | Type checking |
| `vite` | Renderer bundler |
| `@vitejs/plugin-react` | Vite React plugin |
| `tailwindcss` | Styling |
| `postcss` | Tailwind dependency |
| `autoprefixer` | Tailwind dependency |
| `vitest` | Unit/component tests |
| `@testing-library/react` | Component tests |
| `@testing-library/jest-dom` | DOM matchers |
| `jsdom` | DOM environment for Vitest |
| `@playwright/test` | E2E tests |
| `electron-builder` | Packaging |
| `concurrently` | Run Vite + Electron together |
| `wait-on` | Wait for Vite server before launching Electron |

---

## 11. Acceptance Criteria

The implementation is **complete** when:

1. `cd ui && npm install` — installs without errors.
2. `npm run build` — compiles both main and renderer without TypeScript errors.
3. `npm run dev` — launches an Electron window showing the UI.
4. User can browse to a **real local Git repository** and generate release notes.
5. Generated output in the UI **matches** the output of the existing CLI tool (`npm run release-notes`) for the same repo and options.
6. `npm test` — all unit and component tests pass.
7. `npm run test:e2e` — all E2E tests pass.
8. `npm run package` — produces a runnable executable.

---

## 12. Agent Instructions

This spec is designed to be consumed by an automated coding agent. Key guidance for the agent:

1. **Follow the implementation plan (§7) in order.** Do not skip phases.
2. **Run validation commands after each step** to catch issues early.
3. **Import the core library from `../src/`** — do NOT copy or duplicate `parser.ts`, `generator.ts`, `config.ts`, or `types.ts`.
4. **Use TypeScript strict mode** (`strict: true` in `tsconfig.json`).
5. **Use ESM modules** (`"type": "module"` in `package.json`), matching the parent project.
6. **Write tests as you go** — each component should have tests before moving to the next.
7. **Use the test plan in §8** as your checklist. Every test case listed must be implemented.
8. **After completing each phase**, run `npm test` and fix any failures before proceeding.
9. **For E2E tests**, use the fixture setup script (§8.4) to create a deterministic test repo.
10. **Final validation**: after all phases, run the full acceptance criteria (§11) and report results.

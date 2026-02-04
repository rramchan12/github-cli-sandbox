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

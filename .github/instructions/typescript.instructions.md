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

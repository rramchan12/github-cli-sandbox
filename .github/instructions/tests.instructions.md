---
applyTo: "tests/**/*.ts"
---

# Test Writing Standards

## Test Structure
- Use `describe` blocks to group related tests
- Use `it` with descriptive names starting with "should"
- Keep tests focused on a single behavior

## Fixtures
- Store test fixtures in `tests/fixtures/`
- Use JSON for structured test data
- Create helper functions for common test object creation

## Coverage Goals
- Every public function should have tests
- Include edge cases: empty input, invalid input, boundary conditions
- Test error conditions and error messages

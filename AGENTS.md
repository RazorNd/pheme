
You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Visual Verification

- After UI changes, verify the result visually with Playwright whenever feasible.
- Save Playwright screenshots, accessibility snapshots, console logs, and related temporary output in `.playwright-artifacts/`.
- Do not commit files from `.playwright-artifacts/`; the directory is intentionally ignored by Git.
- Check both desktop and mobile viewport sizes for layout regressions.
- Review browser console warnings/errors and mention any unresolved visual or runtime issues in the final response.

## Mock Server MCP

- The project configures a `mock-server` MCP server in `opencode.json`; it runs `npm run mock:mcp` and controls the local mock REST API used by the chat UI.
- Prefer the `mock-server` MCP tools over manual API calls when inspecting or changing mock chat behavior during debugging.
- Use it to check server status, list/reset chats, inspect messages, switch assistant response presets, set custom streamed responses, tune streaming delays, or simulate stream failures.
- If you temporarily change mock behavior for a visual/debugging scenario, restore the previous/default behavior before finishing unless the user explicitly wants the new behavior to remain.
- When changing MCP configuration in `opencode.json`, remind the user to restart opencode because config-time files are not hot-reloaded.

## Commit Messages

- Use a concise imperative subject line.
- Add a commit body for non-trivial changes that briefly summarizes the main implementation details and verification performed.

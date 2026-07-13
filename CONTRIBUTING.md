# Contributing

## Prerequisites

- Node.js compatible with Angular 22
- npm 11.13.0 or newer

Install dependencies with:

```bash
npm install
```

## Development

Run the demo application with `npm start`. Run the local mock API in another terminal with `npm run mock:start`.

Build the projects before opening a pull request:

```bash
ng build simple-chat
ng build @pheme/chat
ng build @pheme/auth
```

Run all test targets:

```bash
ng test simple-chat --watch=false
ng test @pheme/chat --watch=false
ng test @pheme/auth --watch=false
```

## Pull Requests

- Keep changes focused and include tests for behavior changes.
- Update `docs/openapi.yaml` and `CHANGELOG.md` when the API contract changes.
- Do not commit generated `dist/`, coverage, or Playwright artifact files.

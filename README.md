<p align="center">
  <img src="public/branding/pheme-lockup.svg" width="320" alt="Pheme" />
</p>

# Pheme

Pheme is an Angular component library for quickly prototyping AI chat applications. It provides reusable chat UI building blocks, session-auth helpers, and API-facing services that make it easier to assemble a working chat experience without starting from a blank Angular app.

This repository also contains `simple-chat`, a demo application used as a development playground for the library. The app shows the current components in a real routed shell and makes it convenient to test layout, authentication, streaming responses, and mock API contracts while the library evolves.

## Workspace

- `simple-chat` - demo Angular application for developing and validating Pheme components.
- `@pheme-ai/chat` - chat components, models, store/client services, NDJSON stream parsing, and optional routed pages.
- `@pheme-ai/auth` - session-based authentication utilities, login page, route guard, and HTTP interceptor.
- `docs/openapi.yaml` - API contract used by the demo and mock backend.
- `mock/` - local Express mock API server for chat UI development.

## Features

- Chat shell with sidebar navigation and chat summaries.
- Message list with user and assistant message states.
- Composer with fast keyboard input and multiline support.
- Markdown rendering for assistant messages.
- NDJSON parsing for streamed assistant responses.
- Session login flow with XSRF-aware requests.
- Standalone Angular components and lazy-loaded demo routes.

## Requirements

- Node.js compatible with Angular 22.
- npm 11.13.0 or newer, matching the checked-in `packageManager` field.

Install dependencies:

```bash
npm install
```

## Development

Start the demo app:

```bash
npm start
```

The application is served at `http://localhost:4200/` and proxies `/api` requests to `http://localhost:8080` through `proxy.conf.json`.

Run unit tests:

```bash
npm test
```

Build the demo app:

```bash
npm run build
```

Build a library package:

```bash
ng build @pheme-ai/chat
ng build @pheme-ai/auth
```

## Mock API Server

Start the local chat API mock server:

```bash
npm run mock:start
```

By default it listens on `http://localhost:8080/api`, which matches the Angular proxy configuration. See `mock/README.md` for endpoint details, NDJSON streaming behavior, and mock configuration examples.

## Local API Contract

The demo expects a session-authenticated chat API under `/api`. The OpenAPI description is stored in `docs/openapi.yaml` and covers:

- `GET /csrf` for XSRF cookie setup.
- `POST /login` and `POST /logout` for session handling.
- `GET /chats` and `POST /chats` for chat summaries and first-message creation.
- `GET /chats/{chatId}/messages` and `POST /chats/{chatId}/messages` for message history and streamed assistant responses.

Streaming endpoints return newline-delimited JSON events such as `user.message.saved`, `assistant.message.started`, `assistant.message.delta`, and `assistant.message.completed`.

## Using The Libraries

The demo app is intentionally thin and wires the packages the same way a consuming application would:

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideSessionAuth, sessionAuthInterceptor } from '@pheme-ai/auth';
import { provideChat } from '@pheme-ai/chat';

export const appConfig = {
  providers: [
    provideChat({ apiBaseUrl: '/api' }),
    provideSessionAuth({ apiBaseUrl: '/api' }),
    provideHttpClient(withInterceptors([sessionAuthInterceptor])),
  ],
};
```

Use `@pheme-ai/chat` for composable chat primitives and `@pheme-ai/chat/pages` when you want the prebuilt demo-style pages.

## Project Status

Pheme is an early-stage prototyping library. The current focus is a polished chat baseline: reliable message state, practical auth integration, accessible Material-based UI, and a documented API contract for local experimentation.

## License

MIT. See [LICENSE](LICENSE).

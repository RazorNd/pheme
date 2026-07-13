# Changelog

All notable changes to Pheme are documented in this file.

## 0.2.0 - 2026-07-13

### Added

- `@pheme-ai/chat` support for streamed assistant text and tool-call events.
- `@pheme-ai/auth` session authentication helpers, guard, interceptor, and login page.
- OpenAPI 3.1 contract for the demo chat API.

### Changed

- The streamed chat protocol now uses NDJSON events, including `chat.created`, `chat.updated`, `user.message.saved`, `assistant.message.started`, `assistant.message.text.delta`, `assistant.message.tool.call`, `assistant.message.tool.result`, and `assistant.message.completed`.
- `@pheme-ai/chat` and `@pheme-ai/auth` now require Angular 22.0.6 or newer within major version 22.

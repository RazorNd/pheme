# Release plan

## Goal

Make the mock server realistic enough for chat UI development and streaming scenario testing.

## Scope

- `GET /api/chats` and `GET /api/chats/:chatId/messages` return stable seed data.
- `POST /api/chats` creates a new chat and streams creation events.
- `POST /api/chats/:chatId/messages` saves the user message and streams the assistant response.
- Behavior is configured through mock endpoints separately for future chats and specific `chatId` values.

## Acceptance criteria

- [ ] A markdown response preset can be selected.
- [ ] A custom markdown response can be provided.
- [ ] Per-stage stream delays can be configured.
- [ ] An error after N chunks can be reproduced.
- [ ] The UI renders a long markdown response correctly.

# Mock API Server

The `mock/` directory contains a local Express mock server for the chat API described in `../docs/openapi.yaml`. It also exposes mock-only endpoints for controlling assistant streaming behavior during local development.

## Running

Start the mock server with:

```bash
npm run mock:start
```

By default it listens on `http://localhost:8080/api`. The port and host can be overridden:

```bash
MOCK_PORT=18080 MOCK_HOST=localhost npm run mock:start
```

The server runs directly on Node.js TypeScript support, so no transpiler such as `tsx` is required. Its TypeScript project is configured in `mock/tsconfig.json`.

## API Endpoints

- `GET /api/csrf`
- `POST /api/login`
- `POST /api/logout`
- `GET /api/chats`
- `POST /api/chats`
- `DELETE /api/chats/:chatId`
- `GET /api/chats/:chatId/messages`
- `POST /api/chats/:chatId/messages`

Authentication is intentionally lightweight for local development. Login always succeeds and state-changing API endpoints do not enforce session or XSRF validation yet.

## Streaming

`POST /api/chats` and `POST /api/chats/:chatId/messages` return `application/x-ndjson` streams. Each line is a complete JSON event matching the OpenAPI stream event shape.

The server stores chat history as events are emitted:

- `chat.created` adds the new chat.
- `user.message.saved` saves the user message.
- `assistant.message.started` creates an empty assistant message.
- `assistant.message.delta` appends content to the assistant message.
- `assistant.message.completed` finishes the stream.
- `error` ends the stream without emitting `assistant.message.completed`.

Assistant responses are split into token-like chunks. The tokenizer preserves whitespace, splits by words, and then splits words into chunks between `tokenMinLength` and `tokenMaxLength` characters.

## Behavior Configuration

Mock behavior can be configured globally for future chats or per existing chat:

- `GET /api/mock/default-behavior`
- `PUT /api/mock/default-behavior`
- `GET /api/mock/chats/:chatId/behavior`
- `PUT /api/mock/chats/:chatId/behavior`
- `POST /api/mock/reset`
- `GET /api/mock/assistant-responses`

Example behavior payload:

```json
{
  "delays": {
    "chatCreatedMs": 500,
    "userMessageSavedMs": 1500,
    "assistantMessageStartedMs": 5000,
    "chunkMs": 400,
    "assistantMessageCompletedMs": 320,
    "errorMs": 320
  },
  "response": {
    "type": "preset",
    "name": "short-summary"
  },
  "failAfterChunks": null,
  "errorCode": "llm_generation_failed",
  "errorMessage": "Failed to generate assistant response.",
  "tokenMinLength": 4,
  "tokenMaxLength": 6
}
```

Use a custom markdown response instead of a preset with:

```json
{
  "response": {
    "type": "custom",
    "content": "# Custom response\n\nHello **markdown**."
  }
}
```

Available markdown presets are stored in `mock/responses/` and can be listed with `GET /api/mock/assistant-responses`.

## Smoke Testing

List chats:

```bash
curl http://localhost:8080/api/chats
```

Create a chat and print the NDJSON stream:

```bash
curl -N \
  -H 'Content-Type: application/json' \
  -d '{"content":"Plan the release"}' \
  http://localhost:8080/api/chats
```

Type-check the mock server:

```bash
npx tsc --project mock/tsconfig.json
```

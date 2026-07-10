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
- `assistant.message.text.delta` appends or extends a text block.
- `assistant.message.tool.call` appends a running tool-call block.
- `assistant.message.tool.result` updates the matching block by `toolCallId`.
- `assistant.message.completed` finishes the stream.
- `error` cancels unresolved tool calls and ends the stream without emitting `assistant.message.completed`.

Text blocks are split into token-like chunks. Tool calls and results are emitted atomically. The tokenizer preserves whitespace, splits by words, and then splits words into chunks between `tokenMinLength` and `tokenMaxLength` characters.

## Behavior Configuration

Mock behavior can be patched globally for future chats or per existing chat:

- `GET /api/mock/default-behavior`
- `PUT /api/mock/default-behavior`
- `GET /api/mock/chats/:chatId/behavior`
- `PUT /api/mock/chats/:chatId/behavior`
- `POST /api/mock/reset`
- `GET /api/mock/assistant-responses`

Example behavior patch payload:

```json
{
  "delays": {
    "chunkMs": 400
  },
  "response": {
    "type": "preset",
    "name": "short-summary"
  }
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

Use a scripted response for ordered text and tool calls:

```json
{
  "delays": {
    "toolCallMs": 300,
    "toolResultMs": 1000
  },
  "response": {
    "type": "scripted",
    "content": [
      {
        "type": "text",
        "text": "I'll inspect the file."
      },
      {
        "type": "toolCall",
        "name": "Read",
        "input": {
          "filePath": "/project/mock/types.mts"
        },
        "result": {
          "content": "export interface Message { ... }",
          "isError": false
        }
      },
      {
        "type": "text",
        "text": " The file defines the message contract."
      }
    ]
  }
}
```

`toolCallId` is optional in scripted responses; the mock generates one when it is omitted. Set `result.isError` to `true` to simulate a tool failure without terminating assistant generation. `failAfterEvents` counts text chunks, tool calls, and tool results, so it can reproduce a terminal stream error between a tool call and its result.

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

## MCP Server

Agents can control the running mock server through a stdio MCP server:

```bash
npm run mock:mcp
```

The MCP server does not mutate mock state directly. It calls the mock REST API configured by `MOCK_API_BASE_URL`, which defaults to `http://localhost:8080/api`.

Available MCP tools:

- `get_mock_status`
- `list_chats`
- `list_chat_messages`
- `list_assistant_responses`
- `get_default_behavior`
- `set_default_behavior`
- `get_chat_behavior`
- `set_chat_behavior`
- `reset_mock_state`

`set_default_behavior` and `set_chat_behavior` accept the same `scripted` response shown above. This is the preferred way for an agent to prepare tool-call UI scenarios.

Example environment override:

```bash
MOCK_API_BASE_URL=http://localhost:18080/api npm run mock:mcp
```

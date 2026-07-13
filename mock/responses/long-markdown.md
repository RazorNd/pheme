# Long markdown response

This response is useful for checking rendering, autoscroll, and gradual generation behavior.

## Context

The mock server is not only for the happy path. It should help reproduce states that are inconvenient to trigger on a real backend:

- slow generation;
- long formatted responses;
- errors after the response has started;
- empty responses;
- partial token-like chunks;
- multiple sequential messages in the same chat.

## How it can work

1. The user sends a message.
2. The server saves the user message and emits `user.message.saved`.
3. The server creates an assistant message and emits `assistant.message.started`.
4. The response content is split into small chunks.
5. Each chunk is emitted as `assistant.message.text.delta`.
6. The stream ends with `assistant.message.completed` or `error`.

## Delay table

| Event                          | Purpose                                              |
| ------------------------------ | ---------------------------------------------------- |
| `chat.created`                 | Verify that a new chat appears before assistant text |
| `user.message.saved`           | Verify replacement of the temporary client id        |
| `assistant.message.started`    | Verify assistant placeholder creation                |
| `assistant.message.text.delta` | Verify incremental markdown accumulation             |
| `assistant.message.completed`  | Verify the final message status                      |

## Code sample

```ts
response.ndjson(mockState.sendMessageStream(chatId, content));
```

## Summary

This mock server makes frontend development more predictable: complex states can be tested before the real backend is ready and without manually patching application code.

# What happened

Assistant generation can fail after the HTTP response has already started streaming.

In that case, the backend cannot return a normal `4xx` or `5xx` JSON body. Instead, it should emit a terminal event:

```json
{
  "type": "error",
  "code": "llm_generation_failed",
  "message": "Failed to generate assistant response."
}
```

The UI should:

- stop the generation indicator;
- mark the assistant message as failed;
- stop waiting for `assistant.message.completed`;
- provide a clear way to retry the request.

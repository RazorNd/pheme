# Pheme Roadmap

This list tracks the remaining work for turning the current demo-driven prototype into a more complete Angular AI chat component library.

## Chat Experience

- [x] Add a clear toolbar action for starting a new chat from anywhere in the app.
- [x] Make the chat composer faster to use, including sending messages with `Enter`.
- [x] Preserve multiline message input with an intuitive shortcut such as `Shift+Enter`.
- [x] Keep the message list anchored to the latest message when new messages arrive.

## Message State And Rendering

- [x] Extend the message model so the UI can show whether a user message has been saved on the backend.
- [x] Show a clear loading state while an assistant message is being generated.
- [ ] Design explicit `ChatStore` error handling instead of silently swallowing load/create/send failures.
- [x] Render Markdown content in assistant messages.

## Navigation And Layout

- [x] Improve sidebar spacing so chat navigation feels less cramped.
- [ ] Remember whether the sidebar was open or closed after page reloads.

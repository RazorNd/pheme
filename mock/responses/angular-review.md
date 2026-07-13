# Angular review

The main implementation notes are:

| Area      | Risk                          | Recommendation                                    |
| --------- | ----------------------------- | ------------------------------------------------- |
| State     | Mixing transport and UI state | Keep HTTP in the client and reducers in the store |
| Template  | Heavy calculations            | Move derived data into `computed()`               |
| Lists     | Unstable DOM                  | Use `@for (...; track item.id)`                   |
| Streaming | Partial chunks                | Test the parser against split JSON lines          |

Modern control flow example:

```html
@for (message of messages(); track message.id) {
<ph-message [message]="message" />
} @empty {
<p>No messages yet.</p>
}
```

The key rule: streaming should update message state only. It should not directly control navigation or layout.

import type { Chat } from './types.mts';

interface SeedMessageBase {
  id: string;
  createdAt: string;
}

interface SeedUserMessage extends SeedMessageBase {
  role: 'user';
  content: string;
}

interface SeedAssistantMessage extends SeedMessageBase {
  role: 'assistant';
  content: string;
}

export type SeedMessage = SeedUserMessage | SeedAssistantMessage;

export interface SeedChatHistory {
  chat: Chat;
  messages: SeedMessage[];
}

function md(...lines: string[]): string {
  return lines.join('\n');
}

export const seedChatHistories: SeedChatHistory[] = [
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000040',
      title: 'Release planning',
      createdAt: '2026-06-12T09:15:00.000Z',
      updatedAt: '2026-06-13T10:40:00.000Z',
      lastMessagePreview: 'Let us lock down the task list for the next release.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000001',
        role: 'user',
        content: 'Hi! Help me quickly understand the current release context.',
        createdAt: '2026-06-13T10:21:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000002',
        role: 'assistant',
        content:
          'Sure. I can summarize the context, propose next steps, or help turn it into a concise release note.',
        createdAt: '2026-06-13T10:21:06.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000003',
        role: 'user',
        content: 'Start with the task list and highlight the highest-risk items.',
        createdAt: '2026-06-13T10:22:18.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000004',
        role: 'assistant',
        content: md(
          '## Release priorities',
          '',
          '1. Freeze the API contract and keep response examples in sync.',
          '2. Test message streaming on a slow connection.',
          '3. Add a clear error state for failed generation.',
          '',
          '| Risk | What to check |',
          '| --- | --- |',
          '| Unstable streaming | Parsing of partial NDJSON chunks |',
          '| Outdated mock data | Consistency of `chatId` and `messageId` |',
          '| UI regressions | Long markdown responses and autoscroll |',
        ),
        createdAt: '2026-06-13T10:22:31.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000005',
        role: 'user',
        content: 'Turn that into a short release checklist.',
        createdAt: '2026-06-13T10:31:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000006',
        role: 'assistant',
        content: md(
          '### Release checklist',
          '',
          '- [ ] `openapi.yaml` is aligned with the mock server.',
          '- [ ] `GET /api/chats` returns a stable order.',
          '- [ ] `POST /api/chats/:chatId/messages` has a smoke test.',
          '- [ ] Markdown renders without layout breaks.',
          '- [ ] Stream errors are visible to the user.',
          '',
          '**Minimum readiness bar:** create a chat, send a message, and see the final assistant response without manual data edits.',
        ),
        createdAt: '2026-06-13T10:40:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000039',
      title: 'Landing page ideas',
      createdAt: '2026-06-11T14:20:00.000Z',
      updatedAt: '2026-06-13T09:55:00.000Z',
      lastMessagePreview: 'The hero section needs a sharper message and a clearer CTA.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000007',
        role: 'user',
        content: 'The hero section needs a sharper message and a clearer CTA.',
        createdAt: '2026-06-13T09:52:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000008',
        role: 'assistant',
        content:
          'Make the first screen more focused: one strong headline, a short promise, and a CTA that describes the exact action.',
        createdAt: '2026-06-13T09:55:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000009',
        role: 'user',
        content: 'Give me three hero block variants for a B2B SaaS product.',
        createdAt: '2026-06-13T09:57:30.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000010',
        role: 'assistant',
        content: md(
          'Here are three different directions:',
          '',
          '### 1. Rational',
          '**Headline:** Manage customer conversations without chaos',
          '**Subheadline:** All requests, context, and AI suggestions in one workspace.',
          '**CTA:** Try it with demo data',
          '',
          '### 2. Contrast-driven',
          '**Headline:** Fewer context switches. More resolved requests.',
          '**CTA:** Build the first inbox',
          '',
          '### 3. Product-led',
          '**Headline:** A team chat that remembers the context',
          '**CTA:** View the support workflow',
        ),
        createdAt: '2026-06-13T10:02:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000038',
      title: 'Build error analysis',
      createdAt: '2026-06-10T18:05:00.000Z',
      updatedAt: '2026-06-13T08:31:00.000Z',
      lastMessagePreview: 'This looks like a package version mismatch.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000011',
        role: 'user',
        content: 'This looks like a package version mismatch.',
        createdAt: '2026-06-13T08:28:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000012',
        role: 'assistant',
        content:
          'Start with the lockfile and peer dependencies. If the error appeared after an update, roll back one package and check the changelog.',
        createdAt: '2026-06-13T08:31:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000013',
        role: 'user',
        content: 'Show me a short diagnostic sequence for an Angular project.',
        createdAt: '2026-06-13T08:34:12.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000014',
        role: 'assistant',
        content: md(
          'Short sequence:',
          '',
          '```bash',
          'npm ci',
          'npm run build',
          'npm test',
          'npm ls @angular/core typescript rxjs',
          '```',
          '',
          'If `npm ls` shows multiple Angular versions or a TypeScript version outside the supported range, align dependencies first and then return to the build error.',
        ),
        createdAt: '2026-06-13T08:39:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000037',
      title: 'Barcelona itinerary',
      createdAt: '2026-06-09T07:45:00.000Z',
      updatedAt: '2026-06-12T21:12:00.000Z',
      lastMessagePreview: 'Day two should focus on the Gothic Quarter and the waterfront.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000015',
        role: 'user',
        content: 'Day two should focus on the Gothic Quarter and the waterfront.',
        createdAt: '2026-06-12T21:08:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000016',
        role: 'assistant',
        content:
          'Yes, that is a good balance: the Gothic Quarter in the morning, a slow cafe break, and an evening walk by the sea without a rigid schedule.',
        createdAt: '2026-06-12T21:12:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000017',
        role: 'user',
        content: 'Build a time-based plan, but keep it relaxed.',
        createdAt: '2026-06-12T21:15:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000018',
        role: 'assistant',
        content: md(
          '| Time | Plan | Note |',
          '| --- | --- | --- |',
          '| 10:00 | Barcelona Cathedral | Start before the crowd |',
          '| 11:30 | Gothic Quarter | Walk without a strict route |',
          '| 13:00 | Lunch | Book a table if possible |',
          '| 16:30 | Waterfront | Leave room for improvisation |',
          '| 19:00 | Barceloneta | Sunset and dinner near the sea |',
          '',
          '> The key: do not schedule more than two must-do stops in one day.',
        ),
        createdAt: '2026-06-12T21:20:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000036',
      title: 'Angular app optimization',
      createdAt: '2026-06-08T11:30:00.000Z',
      updatedAt: '2026-06-12T19:04:00.000Z',
      lastMessagePreview: 'Start with list profiling and change detection checks.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000019',
        role: 'user',
        content: 'Start with list profiling and change detection checks.',
        createdAt: '2026-06-12T18:58:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000020',
        role: 'assistant',
        content:
          'Check track expressions in lists, how often components are recreated, and whether heavy calculations run directly in templates.',
        createdAt: '2026-06-12T19:04:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000021',
        role: 'user',
        content: 'Show an example of rewriting a list with modern Angular control flow.',
        createdAt: '2026-06-12T19:09:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000022',
        role: 'assistant',
        content: md(
          'Minimal example:',
          '',
          '```html',
          '@for (chat of chats(); track chat.id) {',
          '  <a [routerLink]="[chat.id]">{{ chat.title }}</a>',
          '} @empty {',
          '  <p>No chats yet.</p>',
          '}',
          '```',
          '',
          'Important details:',
          '',
          '- `track chat.id` is required for a stable list.',
          '- Avoid heavy function calls from templates.',
          '- Keep derived data in `computed()`.',
        ),
        createdAt: '2026-06-12T19:15:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000035',
      title: 'Mock streaming design',
      createdAt: '2026-06-07T16:10:00.000Z',
      updatedAt: '2026-06-12T16:22:00.000Z',
      lastMessagePreview: 'I want to control delays and response failures per chat.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000023',
        role: 'user',
        content: 'I want to control delays and response failures per chat.',
        createdAt: '2026-06-12T16:12:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000024',
        role: 'assistant',
        content: md(
          'Per-chat behavior is the right direction:',
          '',
          '```ts',
          'interface ChatMockBehavior {',
          '  delays: ChatMockDelays;',
          '  response: AssistantResponseSource;',
          '  failAfterEvents: number | null;',
          '}',
          '```',
          '',
          'This makes these scenarios reproducible:',
          '',
          '- a fast short answer;',
          '- a long markdown answer;',
          '- an error after the first chunk;',
          '- an empty answer followed by `assistant.message.completed`.',
        ),
        createdAt: '2026-06-12T16:18:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000025',
        role: 'user',
        content: 'What should the behavior configuration endpoint be called?',
        createdAt: '2026-06-12T16:20:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000026',
        role: 'assistant',
        content: md(
          'I would keep the names direct:',
          '',
          '- `GET /api/mock/default-behavior`',
          '- `PUT /api/mock/default-behavior`',
          '- `GET /api/mock/chats/:chatId/behavior`',
          '- `PUT /api/mock/chats/:chatId/behavior`',
          '',
          'They do not conflict with the product API and clearly mark the mock-only control surface.',
        ),
        createdAt: '2026-06-12T16:22:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000034',
      title: 'Demo script',
      createdAt: '2026-06-06T12:00:00.000Z',
      updatedAt: '2026-06-12T13:18:00.000Z',
      lastMessagePreview: 'Show the problem first, then the fastest path to the result.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000027',
        role: 'user',
        content: 'Show the problem first, then the fastest path to the result.',
        createdAt: '2026-06-12T13:08:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000028',
        role: 'assistant',
        content: md(
          'Five-minute demo structure:',
          '',
          '1. **Problem:** local development breaks down with static mocks.',
          '2. **Contrast:** the UI needs controllable responses, delays, and errors.',
          '3. **Solution:** an Express mock server with per-chat behavior.',
          '4. **Proof:** update behavior through `/api/mock/chats/:chatId/behavior`.',
          '5. **Outcome:** the UI reproduces streaming scenarios without the backend.',
        ),
        createdAt: '2026-06-12T13:12:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000029',
        role: 'user',
        content: 'Add a short speaker note for the final slide.',
        createdAt: '2026-06-12T13:16:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000030',
        role: 'assistant',
        content: md(
          '> Main message: we are not trying to replace the backend. We are making frontend development predictable because every important scenario can be reproduced in under a minute.',
          '',
          'Closing line:',
          '',
          '**The mock server now tests not just the happy path, but also UI behavior under delay, load, and failure.**',
        ),
        createdAt: '2026-06-12T13:18:00.000Z',
      },
    ],
  },
  {
    chat: {
      id: 'chat_00000000-0000-4000-8000-000000000033',
      title: 'Chat service refactoring',
      createdAt: '2026-06-05T08:25:00.000Z',
      updatedAt: '2026-06-12T11:47:00.000Z',
      lastMessagePreview: 'It is better to separate list loading from message streaming.',
    },
    messages: [
      {
        id: 'msg_00000000-0000-4000-8000-000000000031',
        role: 'user',
        content: 'It is better to separate list loading from message streaming.',
        createdAt: '2026-06-12T11:40:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000032',
        role: 'assistant',
        content: md(
          'Yes. I would keep three layers:',
          '',
          '| Layer | Responsibility |',
          '| --- | --- |',
          '| `ChatClient` | HTTP and transport parsing |',
          '| `ChatStore` | state, pending/saved/generating transitions |',
          '| Components | rendering and user actions |',
          '',
          'This makes it easier to test the NDJSON parser and state reducers separately.',
        ),
        createdAt: '2026-06-12T11:44:00.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000033',
        role: 'user',
        content: 'What should happen when the stream fails?',
        createdAt: '2026-06-12T11:45:30.000Z',
      },
      {
        id: 'msg_00000000-0000-4000-8000-000000000034',
        role: 'assistant',
        content: md(
          'Minimal model:',
          '',
          '- error before the stream starts: a normal HTTP error;',
          '- error after `assistant.message.started`: terminal event `{ type: "error" }`;',
          '- the UI marks the assistant message as `failed`;',
          '- retrying should create a new assistant message.',
        ),
        createdAt: '2026-06-12T11:47:00.000Z',
      },
    ],
  },
];

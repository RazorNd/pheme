import { Chat } from '../models/chat';

export const initialChats: Chat[] = [
  {
    id: 1,
    title: 'Angular Material layout',
    messages: [
      { author: 'assistant', text: 'Hi! I can help you put together a chat interface quickly.' },
      { author: 'user', text: 'Make the layout feel similar to ChatGPT.' },
      { author: 'assistant', text: 'The chat list is on the left, and the selected conversation opens on the right.' },
      { author: 'user', text: 'I want to check how a long message history behaves.' },
      { author: 'assistant', text: 'We can add several short messages so the message area becomes scrollable.' },
      { author: 'user', text: 'The input should stay at the bottom of the screen.' },
      { author: 'assistant', text: 'Yes, the composer is pinned to the bottom row of the layout.' },
      { author: 'user', text: 'The toolbar at the top should stay in place too.' },
      { author: 'assistant', text: 'The toolbar is in a separate grid row, so only the main chat section scrolls.' },
      { author: 'user', text: 'Let us check a few more messages.' },
      { author: 'assistant', text: 'Assistant messages are aligned to the left and use an outlined card.' },
      { author: 'user', text: 'User messages are aligned to the right.' },
      { author: 'assistant', text: 'User messages use the container color from the Material theme.' },
      { author: 'user', text: 'There should now be enough messages to scroll on a phone.' },
      { author: 'assistant', text: 'On desktop, you can also see that the central area scrolls independently.' },
      { author: 'user', text: 'Great, let us keep this data as a temporary example.' },
      { author: 'assistant', text: 'Later it can be replaced with real data from an API or local state.' },
    ],
  },
  {
    id: 2,
    title: 'Product ideas',
    messages: [{ author: 'assistant', text: 'This could be the history of another conversation.' }],
  },
  {
    id: 3,
    title: 'Development plan',
    messages: [{ author: 'assistant', text: 'The chat list on the left switches the main content.' }],
  },
];

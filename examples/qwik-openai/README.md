# AI SDK Qwik Example

This example demonstrates how to use the AI SDK with Qwik to build an AI-powered chat application.

## Features

- **Real-time Chat**: Stream AI responses using Qwik's reactive signals
- **Built-in Components**: Use the `Chat$` component or build your own with `useChat$`
- **Error Handling**: Graceful error handling and user feedback
- **Streaming Support**: Real-time streaming of AI responses
- **TypeScript**: Full TypeScript support with proper types

## Setup

1. Clone the repository and navigate to this example:

```bash
cd examples/qwik-openai
```

2. Install dependencies:

```bash
pnpm install
```

3. Set up your OpenAI API key:

```bash
export OPENAI_API_KEY="your-openai-api-key"
```

4. Run the development server:

```bash
pnpm dev
```

5. Open [http://localhost:5173](http://localhost:5173) in your browser.

## How it Works

### API Route

The `/api/chat` route handles chat requests:

```typescript
import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';

export const onPost: RequestHandler = async ({ request, send }) => {
  const { messages } = await request.json();
  
  const result = await streamText({
    model: openai('gpt-4o-mini'),
    messages,
  });

  send(result.toDataStreamResponse());
};
```

### Qwik Component

The main page uses the `useChat$` hook:

```typescript
import { useChat$, Chat$ } from '@ai-sdk/qwik';

export default component$(() => {
  const chat = useChat$({
    api: '/api/chat',
  });

  return <Chat$ chat={chat} placeholder="Ask me anything..." />;
});
```

### Custom Implementation

You can also build your own UI using the hook directly:

```typescript
export default component$(() => {
  const chat = useChat$({ api: '/api/chat' });

  return (
    <div>
      {chat.messages.value.map((message) => (
        <div key={message.id}>
          <strong>{message.role}:</strong> {message.content}
        </div>
      ))}
      
      <form onSubmit$={chat.handleSubmit}>
        <input
          value={chat.input.value}
          onInput$={(e) => chat.handleInputChange(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
});
```

## Learn More

- [AI SDK Documentation](https://ai-sdk.dev)
- [Qwik Documentation](https://qwik.dev)
- [OpenAI API](https://platform.openai.com/docs)
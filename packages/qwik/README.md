# AI SDK Qwik Integration

The official [AI SDK](https://ai-sdk.dev) integration for [Qwik](https://qwik.dev), providing seamless AI-powered applications with Qwik's signal-based reactivity.

## Features

- 🚀 **Native Qwik Integration**: Built specifically for Qwik using signals and QRL functions
- 💬 **Chat Interface**: Ready-to-use `useChat$` hook and `Chat$` component
- 📝 **Text Completion**: `useCompletion$` hook for text generation
- 🏗️ **Structured Data**: `experimental_useObject$` for type-safe structured generation
- ⚡ **Real-time Streaming**: Support for streaming AI responses
- 🔄 **Full Reactivity**: Leverages Qwik's signal system for optimal performance
- 📘 **TypeScript First**: Complete TypeScript support with proper types

## Installation

```bash
npm install @ai-sdk/qwik ai
```

You'll also need to install an AI provider package:

```bash
npm install @ai-sdk/openai
```

## Quick Start

### 1. Create an API Route

First, create an API route to handle AI requests (e.g., `src/routes/api/chat/index.ts`):

```typescript
import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';
import type { RequestHandler } from '@builder.io/qwik-city';

export const onPost: RequestHandler = async ({ request, send, exit }) => {
  const { messages } = await request.json();

  const result = await streamText({
    model: openai('gpt-4o-mini'),
    messages,
  });

  send(result.toDataStreamResponse());
  exit();
};
```

### 2. Use the Chat Hook

Create a chat interface using the `useChat$` hook:

```typescript
import { component$ } from '@builder.io/qwik';
import { useChat$, Chat$ } from '@ai-sdk/qwik';

export default component$(() => {
  const chat = useChat$({
    api: '/api/chat',
  });

  return <Chat$ chat={chat} placeholder="Ask me anything..." />;
});
```

### 3. Custom Chat Interface

Or build your own custom interface:

```typescript
import { component$ } from '@builder.io/qwik';
import { useChat$ } from '@ai-sdk/qwik';

export default component$(() => {
  const chat = useChat$({ api: '/api/chat' });

  return (
    <div>
      {/* Messages */}
      <div>
        {chat.messages.value.map((message) => (
          <div key={message.id}>
            <strong>{message.role}:</strong> {message.content}
          </div>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit$={chat.handleSubmit}>
        <input
          value={chat.input.value}
          onInput$={(e) => chat.handleInputChange((e.target as HTMLInputElement).value)}
          placeholder="Type a message..."
        />
        <button 
          type="submit" 
          disabled={chat.status.value === 'streaming'}
        >
          Send
        </button>
      </form>

      {/* Control Buttons */}
      {chat.status.value === 'streaming' && (
        <button onClick$={chat.stop}>Stop</button>
      )}
      {chat.messages.value.length > 0 && (
        <button onClick$={chat.regenerate}>Regenerate</button>
      )}
    </div>
  );
});
```

## API Reference

### `useChat$(options)`

A Qwik hook for building chat interfaces with AI.

#### Parameters

- `api` (string): The API endpoint for chat requests
- `id` (string, optional): Unique identifier for the chat
- `initialMessages` (array, optional): Initial messages
- `experimental_throttle` (number, optional): Throttle wait time in ms
- `resume` (boolean, optional): Whether to resume ongoing stream

#### Returns

- `messages` (Signal): Current messages in the chat
- `input` (Signal): Current input value
- `status` (Signal): Current chat status ('ready' | 'streaming' | 'error')
- `error` (Signal): Current error state
- `sendMessage` (QRL): Function to send a message
- `handleSubmit` (QRL): Form submit handler
- `handleInputChange` (QRL): Input change handler
- `stop` (QRL): Stop current stream
- `regenerate` (QRL): Regenerate last response
- `clearError` (QRL): Clear current error

### `useCompletion$(options)`

A Qwik hook for text completion.

#### Parameters

- `api` (string): The API endpoint for completion requests
- `id` (string, optional): Unique identifier
- `initialCompletion` (string, optional): Initial completion text
- `initialInput` (string, optional): Initial input text

#### Returns

- `completion` (Signal): Current completion text
- `input` (Signal): Current input value
- `isLoading` (Signal): Whether request is in progress
- `error` (Signal): Current error state
- `complete` (QRL): Function to trigger completion
- `stop` (QRL): Stop current completion
- `setCompletion` (QRL): Set completion text
- `handleSubmit` (QRL): Form submit handler

### `experimental_useObject$(options)`

A Qwik hook for structured data generation.

#### Parameters

- `api` (string): The API endpoint
- `schema` (Schema): Zod schema for validation
- `id` (string, optional): Unique identifier
- `initialValue` (object, optional): Initial value

#### Returns

- `object` (Signal): Current generated object
- `isLoading` (Signal): Whether request is in progress
- `error` (Signal): Current error state
- `submit` (QRL): Function to submit input
- `stop` (QRL): Stop current generation
- `clear` (QRL): Clear current object

### `Chat$` Component

A ready-to-use chat component.

#### Props

- `chat`: Chat helpers from `useChat$`
- `class` (string, optional): CSS class name
- `placeholder` (string, optional): Input placeholder
- `disabled` (boolean, optional): Whether to disable input

## Examples

### Text Completion

```typescript
import { component$ } from '@builder.io/qwik';
import { useCompletion$ } from '@ai-sdk/qwik';

export default component$(() => {
  const completion = useCompletion$({ api: '/api/completion' });

  return (
    <div>
      <form onSubmit$={completion.handleSubmit}>
        <input
          value={completion.input.value}
          onInput$={(e) => completion.handleInputChange((e.target as HTMLInputElement).value)}
          placeholder="Enter a prompt..."
        />
        <button type="submit">Complete</button>
      </form>
      
      {completion.completion.value && (
        <div>{completion.completion.value}</div>
      )}
    </div>
  );
});
```

### Structured Data Generation

```typescript
import { component$ } from '@builder.io/qwik';
import { experimental_useObject$ } from '@ai-sdk/qwik';
import { z } from 'zod';

const schema = z.object({
  recipe: z.object({
    name: z.string(),
    ingredients: z.array(z.string()),
    steps: z.array(z.string()),
  }),
});

export default component$(() => {
  const { object, submit } = experimental_useObject$({
    api: '/api/generate-object',
    schema,
  });

  return (
    <div>
      <button 
        onClick$={() => submit('Generate a chocolate cake recipe')}
      >
        Generate Recipe
      </button>
      
      {object.value && (
        <div>
          <h3>{object.value.recipe?.name}</h3>
          <h4>Ingredients:</h4>
          <ul>
            {object.value.recipe?.ingredients?.map((ingredient, i) => (
              <li key={i}>{ingredient}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
});
```

## Supported Providers

The AI SDK supports many providers. Here are some examples:

- **OpenAI**: `@ai-sdk/openai`
- **Anthropic**: `@ai-sdk/anthropic`
- **Google**: `@ai-sdk/google`
- **And many more...**

## Learn More

- [AI SDK Documentation](https://ai-sdk.dev)
- [Qwik Documentation](https://qwik.dev)
- [Example Application](../../examples/qwik-openai)

## Contributing

Contributions are welcome! Please read our [contributing guide](../../CONTRIBUTING.md) for details.

## License

Apache 2.0
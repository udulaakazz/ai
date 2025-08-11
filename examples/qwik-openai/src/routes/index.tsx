import { component$ } from '@builder.io/qwik';
import { type DocumentHead } from '@builder.io/qwik-city';
import { useChat$, Chat$ } from '@ai-sdk/qwik';

export default component$(() => {
  const chat = useChat$({
    api: '/api/chat',
  });

  return (
    <div>
      <h1>Qwik AI SDK Chat Example</h1>
      <p>
        This example demonstrates how to use the AI SDK with Qwik to build a chat interface.
      </p>
      
      <Chat$ chat={chat} placeholder="Ask me anything..." />
      
      <div style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#666' }}>
        <h3>Features demonstrated:</h3>
        <ul>
          <li>Real-time chat with AI using Qwik signals</li>
          <li>Streaming responses</li>
          <li>Error handling</li>
          <li>Message history</li>
          <li>Stop/regenerate functionality</li>
        </ul>
        
        <h3>How to use:</h3>
        <ol>
          <li>Set your OpenAI API key in environment variable: <code>OPENAI_API_KEY</code></li>
          <li>Type a message in the input field</li>
          <li>Press Enter or click Send</li>
          <li>Watch the AI response stream in real-time</li>
        </ol>
      </div>
    </div>
  );
});

export const head: DocumentHead = {
  title: 'Qwik AI SDK Example',
  meta: [
    {
      name: 'description',
      content: 'A chat interface built with Qwik and the AI SDK',
    },
  ],
};
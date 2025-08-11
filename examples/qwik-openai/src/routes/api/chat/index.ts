import { openai } from '@ai-sdk/openai';
import { streamText } from 'ai';
import type { RequestHandler } from '@builder.io/qwik-city';

export const onPost: RequestHandler = async ({ request, send, exit }) => {
  try {
    const { messages } = await request.json();

    const result = await streamText({
      model: openai('gpt-4o-mini'),
      messages,
    });

    send(result.toDataStreamResponse());
  } catch (error) {
    console.error('Error in chat API:', error);
    send(
      new Response(
        JSON.stringify({ 
          error: error instanceof Error ? error.message : 'Unknown error' 
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );
  }
  
  exit();
};
import { component$, Slot } from '@builder.io/qwik';
import { routeLoader$ } from '@builder.io/qwik-city';

export const useServerTimeLoader = routeLoader$(() => {
  return {
    date: new Date().toISOString(),
  };
});

export default component$(() => {
  return (
    <>
      <head>
        <meta charSet="utf-8" />
        <link rel="manifest" href="/manifest.json" />
        <title>Qwik AI SDK Example</title>
        <style>
          {`
            .ai-chat {
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
              font-family: system-ui, sans-serif;
            }
            .ai-chat-messages {
              height: 400px;
              overflow-y: auto;
              border: 1px solid #ddd;
              border-radius: 8px;
              padding: 16px;
              margin-bottom: 16px;
              background: #f9f9f9;
            }
            .ai-message {
              margin-bottom: 16px;
              padding: 12px;
              border-radius: 8px;
            }
            .ai-message-user {
              background: #007bff;
              color: white;
              margin-left: 20%;
            }
            .ai-message-assistant {
              background: white;
              border: 1px solid #ddd;
              margin-right: 20%;
            }
            .ai-message-content {
              white-space: pre-wrap;
            }
            .ai-chat-form {
              display: flex;
              gap: 8px;
            }
            .ai-chat-input {
              flex: 1;
              padding: 12px;
              border: 1px solid #ddd;
              border-radius: 4px;
              font-size: 16px;
            }
            .ai-chat-submit {
              padding: 12px 24px;
              background: #007bff;
              color: white;
              border: none;
              border-radius: 4px;
              cursor: pointer;
              font-size: 16px;
            }
            .ai-chat-submit:disabled {
              background: #ccc;
              cursor: not-allowed;
            }
            .ai-error {
              background: #ff6b6b;
              color: white;
              padding: 12px;
              border-radius: 4px;
              margin-bottom: 16px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .ai-error-dismiss {
              background: none;
              border: none;
              color: white;
              cursor: pointer;
              font-size: 18px;
            }
            .ai-chat-controls {
              margin-top: 16px;
              display: flex;
              gap: 8px;
            }
            .ai-control-button {
              padding: 8px 16px;
              background: #6c757d;
              color: white;
              border: none;
              border-radius: 4px;
              cursor: pointer;
            }
            .ai-loading {
              opacity: 0.7;
              font-style: italic;
            }
          `}
        </style>
      </head>
      <body>
        <main>
          <Slot />
        </main>
      </body>
    </>
  );
});
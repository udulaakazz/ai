import { component$, type Signal } from '@builder.io/qwik';
import { type UIMessage } from 'ai';
import { useChat$, type UseChatHelpers } from './use-chat';

export interface ChatProps<UI_MESSAGE extends UIMessage = UIMessage> {
  /**
   * Chat helpers from useChat$ hook
   */
  chat: UseChatHelpers<UI_MESSAGE>;
  
  /**
   * Optional CSS class name for the chat container
   */
  class?: string;
  
  /**
   * Optional placeholder text for the input
   */
  placeholder?: string;
  
  /**
   * Optional flag to disable the input
   */
  disabled?: boolean;
}

/**
 * A basic Chat component for Qwik that renders messages and provides an input form.
 * You can customize this component or create your own using the useChat$ hook.
 */
export const Chat$ = component$<ChatProps>(({
  chat,
  class: className = '',
  placeholder = 'Type your message...',
  disabled = false,
}) => {
  return (
    <div class={`ai-chat ${className}`}>
      {/* Messages container */}
      <div class="ai-chat-messages">
        {chat.messages.value.map((message, index) => (
          <div
            key={`${message.id}-${index}`}
            class={`ai-message ai-message-${message.role}`}
          >
            <div class="ai-message-content">
              {typeof (message as any).content === 'string' 
                ? (message as any).content 
                : (message as any).content?.map((part: any, partIndex: number) => (
                    <div key={partIndex} class="ai-message-part">
                      {part.type === 'text' ? part.text : `[${part.type}]`}
                    </div>
                  ))
              }
            </div>
            {(message as any).toolInvocations && (message as any).toolInvocations.length > 0 && (
              <div class="ai-tool-invocations">
                {(message as any).toolInvocations.map((tool: any, toolIndex: number) => (
                  <div key={toolIndex} class="ai-tool-invocation">
                    <strong>{tool.toolName}</strong>
                    {tool.state === 'result' && (
                      <pre class="ai-tool-result">
                        {JSON.stringify(tool.result, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        
        {/* Loading indicator */}
        {chat.status.value === 'streaming' && (
          <div class="ai-message ai-message-assistant ai-loading">
            <div class="ai-message-content">Thinking...</div>
          </div>
        )}
      </div>

      {/* Error display */}
      {chat.error.value && (
        <div class="ai-error">
          <strong>Error:</strong> {chat.error.value.message}
          <button 
            type="button" 
            onClick$={chat.clearError}
            class="ai-error-dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Input form */}
      <form onSubmit$={chat.handleSubmit} class="ai-chat-form">
        <input
          type="text"
          value={chat.input.value}
          onInput$={(e: any) => chat.handleInputChange((e.target as HTMLInputElement).value)}
          placeholder={placeholder}
          disabled={disabled || chat.status.value === 'streaming'}
          class="ai-chat-input"
        />
        <button
          type="submit"
          disabled={disabled || chat.status.value === 'streaming' || !chat.input.value.trim()}
          class="ai-chat-submit"
        >
          {chat.status.value === 'streaming' ? 'Sending...' : 'Send'}
        </button>
      </form>

      {/* Control buttons */}
      <div class="ai-chat-controls">
        {chat.status.value === 'streaming' && (
          <button type="button" onClick$={chat.stop} class="ai-control-button">
            Stop
          </button>
        )}
        {chat.messages.value.length > 0 && (
          <button type="button" onClick$={chat.regenerate} class="ai-control-button">
            Regenerate
          </button>
        )}
      </div>
    </div>
  );
});
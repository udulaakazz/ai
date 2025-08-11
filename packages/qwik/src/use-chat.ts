import {
  AbstractChat,
  type ChatInit,
  type CreateUIMessage,
  type UIMessage,
} from 'ai';
import { 
  $, 
  useSignal, 
  useTask$, 
  useStore, 
  type QRL,
  type Signal,
  useVisibleTask$
} from '@builder.io/qwik';
import { Chat } from './chat.qwik';

export type { CreateUIMessage, UIMessage };

export type UseChatHelpers<UI_MESSAGE extends UIMessage> = {
  /**
   * The id of the chat.
   */
  readonly id: string;

  /**
   * The current messages in the chat.
   */
  readonly messages: Signal<UI_MESSAGE[]>;

  /**
   * The current input value.
   */
  readonly input: Signal<string>;

  /**
   * Update the `messages` state locally. This is useful when you want to
   * edit the messages on the client, and then trigger the `reload` method
   * manually to regenerate the AI response.
   */
  setMessages: QRL<(
    messages: UI_MESSAGE[] | ((messages: UI_MESSAGE[]) => UI_MESSAGE[]),
  ) => void>;

  /**
   * The current error, if any.
   */
  readonly error: Signal<Error | undefined>;

  /**
   * The current status of the chat.
   */
  readonly status: Signal<'submitted' | 'streaming' | 'ready' | 'error'>;

  /**
   * Send a message to the chat.
   */
  sendMessage: QRL<(message?: CreateUIMessage<UI_MESSAGE>) => void>;

  /**
   * Regenerate the last AI response.
   */
  regenerate: QRL<() => void>;

  /**
   * Stop the current streaming response.
   */
  stop: QRL<() => void>;

  /**
   * Resume a paused stream.
   */
  resumeStream: QRL<() => void>;

  /**
   * Add a tool result to the chat.
   */
  addToolResult: QRL<(toolResult: any) => void>;

  /**
   * Clear the current error.
   */
  clearError: QRL<() => void>;

  /**
   * Handle input change.
   */
  handleInputChange: QRL<(value: string) => void>;

  /**
   * Handle form submission.
   */
  handleSubmit: QRL<(event?: Event) => void>;
};

export type UseChatOptions<UI_MESSAGE extends UIMessage> = (
  | { chat: Chat<UI_MESSAGE> }
  | ChatInit<UI_MESSAGE>
) & {
  /**
   * Custom throttle wait in ms for the chat messages and data updates.
   * Default is undefined, which disables throttling.
   */
  experimental_throttle?: number;

  /**
   * Whether to resume an ongoing chat generation stream.
   */
  resume?: boolean;
};

export function useChat$<UI_MESSAGE extends UIMessage = UIMessage>(
  options: UseChatOptions<UI_MESSAGE> = {}
): UseChatHelpers<UI_MESSAGE> {
  const { experimental_throttle: throttleWaitMs, resume = false, ...rest } = options;
  
  // Initialize the chat instance
  const chatStore = useStore<{ instance: Chat<UI_MESSAGE> }>(() => ({
    instance: 'chat' in rest ? rest.chat : new Chat(rest),
  }));

  // Reactive signals for chat state
  const messages = useSignal<UI_MESSAGE[]>([]);
  const input = useSignal<string>('');
  const error = useSignal<Error | undefined>(undefined);
  const status = useSignal<'submitted' | 'streaming' | 'ready' | 'error'>('ready');

  // Check if we need to recreate the chat instance
  const shouldRecreateChat =
    ('chat' in rest && rest.chat !== chatStore.instance) ||
    ('id' in rest && chatStore.instance.id !== rest.id);

  if (shouldRecreateChat) {
    chatStore.instance = 'chat' in rest ? rest.chat : new Chat(rest);
  }

  // Set up reactivity for chat state changes
  useVisibleTask$(({ track, cleanup }) => {
    track(() => chatStore.instance);

    const chat = chatStore.instance;

    // Subscribe to messages changes
    const unsubscribeMessages = chat['~registerMessagesCallback'](() => {
      messages.value = [...chat.messages];
    }, throttleWaitMs);

    // Subscribe to status changes
    const unsubscribeStatus = chat['~registerStatusCallback'](() => {
      status.value = chat.status;
    });

    // Subscribe to error changes
    const unsubscribeError = chat['~registerErrorCallback'](() => {
      error.value = chat.error;
    });

    // Initialize values
    messages.value = [...chat.messages];
    status.value = chat.status;
    error.value = chat.error;

    cleanup(() => {
      unsubscribeMessages();
      unsubscribeStatus();
      unsubscribeError();
    });
  });

  // Resume stream on mount if needed
  useTask$(({ track }) => {
    track(() => resume);
    if (resume) {
      chatStore.instance.resumeStream();
    }
  });

  // Action functions
  const setMessages = $((
    messagesParam: UI_MESSAGE[] | ((messages: UI_MESSAGE[]) => UI_MESSAGE[])
  ) => {
    if (typeof messagesParam === 'function') {
      messagesParam = messagesParam(chatStore.instance.messages);
    }
    chatStore.instance.messages = messagesParam;
  });

  const sendMessage = $(async (message?: CreateUIMessage<UI_MESSAGE>) => {
    if (message) {
      await chatStore.instance.sendMessage(message);
    } else if (input.value.trim()) {
      await chatStore.instance.sendMessage({ content: input.value } as any);
      input.value = '';
    }
  });

  const handleInputChange = $((value: string) => {
    input.value = value;
  });

  const handleSubmit = $(async (event?: Event) => {
    event?.preventDefault();
    await sendMessage();
  });

  const regenerate = $(async () => {
    await chatStore.instance.regenerate();
  });

  const stop = $(() => {
    chatStore.instance.stop();
  });

  const resumeStream = $(async () => {
    await chatStore.instance.resumeStream();
  });

  const addToolResult = $(async (toolResult: any) => {
    await chatStore.instance.addToolResult(toolResult);
  });

  const clearError = $(() => {
    chatStore.instance.clearError();
  });

  return {
    id: chatStore.instance.id,
    messages,
    input,
    setMessages,
    error,
    status,
    sendMessage,
    regenerate,
    stop,
    resumeStream,
    addToolResult,
    clearError,
    handleInputChange,
    handleSubmit,
  };
}
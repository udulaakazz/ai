export * from './use-chat';
export * from './use-completion';
export * from './use-object';
export * from './chat.qwik';
export * from './chat-component';

// Re-export core types from the main AI package that users will need
export type {
  CreateUIMessage,
  UIMessage,
  CompletionRequestOptions,
  UseCompletionOptions,
} from 'ai';

// Re-export provider utils types that might be useful
export type {
  Schema,
  DeepPartial,
} from 'ai';
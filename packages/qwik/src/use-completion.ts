import {
  type CompletionRequestOptions,
  type UseCompletionOptions,
  callCompletionApi,
} from 'ai';
import { 
  $, 
  useSignal, 
  useStore, 
  type QRL,
  type Signal,
  useTask$
} from '@builder.io/qwik';
import { throttle } from './throttle';

export type { UseCompletionOptions };

export type UseCompletionHelpers = {
  /** The current completion result */
  readonly completion: Signal<string>;
  
  /**
   * Send a new prompt to the API endpoint and update the completion state.
   */
  complete: QRL<(
    prompt: string,
    options?: CompletionRequestOptions,
  ) => Promise<string | null | undefined>>;
  
  /** The error object of the API request */
  readonly error: Signal<undefined | Error>;
  
  /**
   * Abort the current API request but keep the generated tokens.
   */
  stop: QRL<() => void>;
  
  /**
   * Update the `completion` state locally.
   */
  setCompletion: QRL<(completion: string) => void>;
  
  /** The current value of the input */
  readonly input: Signal<string>;
  
  /** Method to update the input value */
  setInput: QRL<(input: string) => void>;
  
  /**
   * An input/textarea-ready onChange handler to control the value of the input
   */
  handleInputChange: QRL<(value: string) => void>;

  /**
   * Form submission handler to automatically reset input and append a user message
   */
  handleSubmit: QRL<(event?: Event) => void>;

  /** Whether the API request is in progress */
  readonly isLoading: Signal<boolean>;
};

export function useCompletion$({
  api = '/api/completion',
  id,
  initialCompletion = '',
  initialInput = '',
  credentials,
  headers,
  body,
  streamProtocol = 'data',
  fetch,
  onFinish,
  onError,
  experimental_throttle: throttleWaitMs,
}: UseCompletionOptions & {
  /**
   * Custom throttle wait in ms for the completion and data updates.
   * Default is undefined, which disables throttling.
   */
  experimental_throttle?: number;
} = {}): UseCompletionHelpers {
  // Generate a unique ID for the completion if not provided
  const completionId = id || Math.random().toString(36).substring(7);

  // State signals
  const completion = useSignal<string>(initialCompletion);
  const isLoading = useSignal<boolean>(false);
  const error = useSignal<undefined | Error>(undefined);
  const input = useSignal<string>(initialInput);
  
  // Store for abort controller and metadata
  const state = useStore<{
    abortController: AbortController | null;
    extraMetadata: {
      credentials?: RequestCredentials;
      headers?: Record<string, string> | Headers;
      body?: object;
    };
  }>({
    abortController: null,
    extraMetadata: {
      credentials,
      headers,
      body,
    },
  });

  // Update metadata when props change
  useTask$(({ track }) => {
    track(() => credentials);
    track(() => headers);
    track(() => body);
    
    state.extraMetadata = {
      credentials,
      headers,
      body,
    };
  });

  const triggerRequest = $(async (prompt: string, options?: CompletionRequestOptions) => {
    return callCompletionApi({
      api,
      prompt,
      credentials: state.extraMetadata.credentials,
      headers: { ...state.extraMetadata.headers, ...options?.headers },
      body: {
        ...state.extraMetadata.body,
        ...options?.body,
      },
      streamProtocol,
      fetch,
      // throttle streamed ui updates:
      setCompletion: throttle(
        (newCompletion: string) => {
          completion.value = newCompletion;
        },
        throttleWaitMs,
      ),
      setLoading: (loading: boolean) => {
        isLoading.value = loading;
      },
      setError: (err: Error | undefined) => {
        error.value = err;
      },
      setAbortController: (controller: AbortController | null) => {
        state.abortController = controller;
      },
      onFinish,
      onError,
    });
  });

  const stop = $(() => {
    if (state.abortController) {
      state.abortController.abort();
      state.abortController = null;
    }
  });

  const setCompletion = $((newCompletion: string) => {
    completion.value = newCompletion;
  });

  const complete = $(async (prompt: string, options?: CompletionRequestOptions) => {
    return triggerRequest(prompt, options);
  });

  const setInput = $((newInput: string) => {
    input.value = newInput;
  });

  const handleSubmit = $(async (event?: Event) => {
    event?.preventDefault();
    if (input.value) {
      await complete(input.value);
    }
  });

  const handleInputChange = $((value: string) => {
    input.value = value;
  });

  return {
    completion,
    complete,
    error,
    setCompletion,
    stop,
    input,
    setInput,
    handleInputChange,
    handleSubmit,
    isLoading,
  };
}